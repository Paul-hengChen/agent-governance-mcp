// Coded by @qa-engineer
// Tests for docs/tickets/E504.md S1-S6 (specs/e504-hyphen-ticket-id.md): a tracker-style ticket id
// (letters, one hyphen, digits, e.g. ABC-123) resolves to its own lane `abc-123`, through the one
// lane-name rule every consumer shares (rulings R3, R4, R7, R9, R10 in
// docs/discussions/2026-12-05-e503-e504.md). Each top-level test is titled with its scenario id;
// per-input subtests report each case on its own. Every scratch repo lives under os.tmpdir() and is
// removed in the `after` hook.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { resolveLaneName, resolveCurrentLane, LEGACY_LANE, PRIMARY_LANE } from "../dist/tools/lane-paths.js";
import { ensureTasksMigrated } from "../dist/tools/tasks-lane-migrate.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const dir of TMP_DIRS) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // best effort
    }
  }
});

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf-8" });
}
function branchExists(repo, branch) {
  return spawnSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`], { cwd: repo }).status === 0;
}

// A real primary repo on local `main` with one commit; local identity only, never the ambient
// global git config.
function makePrimaryRepo(prefix) {
  const repo = mkTmp(prefix);
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  fs.writeFileSync(path.join(repo, "README.md"), "# scratch fixture\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "init"]);
  return repo;
}

// A linked worktree of `repo` on a new branch, in its own temp dir.
function addLinkedWorktree(repo, branch, prefix) {
  const wt = path.join(mkTmp(prefix), "lane");
  git(repo, ["worktree", "add", "-q", "-b", branch, wt, "main"]);
  return wt;
}

function runAgcFeature(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
}

// ===========================================================================
// S1 — the hyphenated shape resolves (R3: hyphen kept, lower-cased; R4: no exclusion list, so
// ordinary slugs such as wave-2-x become lanes too).
// ===========================================================================

const S1_CASES = [
  ["ABC-123-fix", "abc-123"],
  ["ABC-123", "abc-123"],
  ["PROJ-7-login", "proj-7"],
  ["wave-2-x", "wave-2"],
];

test("S1: the hyphenated shape resolves", async (t) => {
  for (const [input, expected] of S1_CASES) {
    await t.test(`S1: resolveLaneName(${JSON.stringify(input)}) === ${JSON.stringify(expected)}`, () => {
      assert.equal(resolveLaneName(input), expected);
    });
  }
});

// ===========================================================================
// S2 — existing results do not change. The first block replicates every case of
// RESOLVE_LANE_NAME_CASES in test/lane-paths.test.mjs (not exported there, so copied by value; that
// file is not edited): a slug that resolves today must resolve the same, or an existing lane would
// move. Then the ticket's extra cases: the old alternative still wins first (e163-2-fix), shapes
// outside "letters-hyphen-digits then - or end" stay legacy, and a one-letter prefix counts (R9).
// ===========================================================================

const S2_CASES = [
  // replicated from RESOLVE_LANE_NAME_CASES (test/lane-paths.test.mjs)
  ["e163-ci-gate-ordering", "e163"],
  ["e123a-lane-layout-migration", "e123a"],
  ["lane-layout-migration", LEGACY_LANE],
  ["", LEGACY_LANE],
  [undefined, LEGACY_LANE],
  ["_primary", LEGACY_LANE],
  ["E99", "e99"],
  ["e1x-some-feature", "e1x"],
  ["not-a-ticket-at-all", LEGACY_LANE],
  ["e123b0-lane-runtime-resolver", "e123b0"],
  ["e123b1-core-write-path", "e123b1"],
  ["e123b9", "e123b9"],
  // the ticket's added cases
  ["e163-2-fix", "e163"],
  ["release-v4-wave9", LEGACY_LANE],
  ["abc-123x-fix", LEGACY_LANE],
  ["e-12", "e-12"],
];

test("S2: existing results do not change", async (t) => {
  for (const [input, expected] of S2_CASES) {
    await t.test(`S2: resolveLaneName(${JSON.stringify(input)}) === ${JSON.stringify(expected)}`, () => {
      assert.equal(resolveLaneName(input), expected);
    });
  }
});

// Security smoke: inputs near the new shape that must stay legacy (no digits, a non-`-`
// terminator, a path-like prefix), and an oversized near-miss that must resolve in linear time
// (the anchored, one-quantifier-per-class property test/lane-paths.test.mjs pins for the rule).
test("S1/S2 boundary: near-miss and oversized inputs stay _legacy and resolve fast", () => {
  for (const input of ["ABC-", "-123", "ABC--123", "ABC-123_x", "ABC-123.fix", "../ABC-1", " ", "ABC 123"]) {
    assert.equal(resolveLaneName(input), LEGACY_LANE, `resolveLaneName(${JSON.stringify(input)})`);
  }
  const oversized = `${"a".repeat(100_000)}-${"1".repeat(100_000)}!`;
  const t0 = process.hrtime.bigint();
  assert.equal(resolveLaneName(oversized), LEGACY_LANE);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 1000, `an oversized near-miss must resolve in linear time (took ${ms.toFixed(1)} ms)`);
});

// ===========================================================================
// S3 — the live resolver reads a real linked worktree's HEAD (gitfile -> gitdir/HEAD) and applies
// the same rule, so lane-status, the launcher and the conductor see lane `abc-123`.
// ===========================================================================

test("S3: a branch resolves to the hyphenated lane", () => {
  const repo = makePrimaryRepo("e504-s3-primary-");
  const wt = addLinkedWorktree(repo, "feat/ABC-123-fix", "e504-s3-lane-");
  assert.ok(fs.statSync(path.join(wt, ".git")).isFile(), "fixture must be a linked worktree (gitfile)");
  assert.equal(resolveCurrentLane(wt), "abc-123");
  assert.equal(resolveCurrentLane(repo), PRIMARY_LANE, "the primary checkout on main stays _primary");
});

// ===========================================================================
// S4 — the real CLI (bin/agc-init.mjs is unchanged by the ticket): start derives the default path
// and the printed lane from the shared rule; finish accepts the bare id ABC-123 because the rule
// now returns it (lower-cased) instead of _legacy.
// ===========================================================================

test("S4: agc feature start and finish accept the id", () => {
  const repo = makePrimaryRepo("e504-s4-primary-");
  const lanesDir = path.join(path.dirname(repo), `${path.basename(repo)}-lanes`);
  const expectedPath = path.join(lanesDir, "abc-123");
  try {
    const start = runAgcFeature(repo, ["start", "ABC-123-fix"]);
    assert.equal(start.status, 0, `feature start must succeed; stderr=${start.stderr}`);
    assert.ok(branchExists(repo, "feat/ABC-123-fix"), "start must create branch feat/ABC-123-fix");
    assert.ok(fs.existsSync(expectedPath), `the default worktree path must end in abc-123 (${expectedPath})`);
    const listed = git(repo, ["worktree", "list", "--porcelain"])
      .split("\n")
      .filter((l) => l.startsWith("worktree "))
      .map((l) => fs.realpathSync(l.slice("worktree ".length)));
    assert.ok(listed.includes(fs.realpathSync(expectedPath)), "the default path must be a registered worktree");
    assert.equal(start.stdout.trim().split("\n").pop(), "lane: abc-123", "start must print `lane: abc-123` last");

    const finish = runAgcFeature(repo, ["finish", "ABC-123", "--abandoned"]);
    assert.doesNotMatch(finish.stderr, /not a bare ticket id/, "finish must not refuse ABC-123 as not a bare ticket id");
    assert.equal(finish.status, 0, `feature finish --abandoned must succeed; stderr=${finish.stderr}`);
    assert.ok(!fs.existsSync(expectedPath), "finish --abandoned removes the lane worktree");
  } finally {
    spawnSync("git", ["worktree", "remove", "--force", expectedPath], { cwd: repo });
    fs.rmSync(lanesDir, { recursive: true, force: true });
  }
});

// ===========================================================================
// S5 — R10: a `##` section heading follows the same rule. In a linked worktree on
// feat/sprint-3-x (lane sprint-3), the legacy-to-lane migration moves the `## Sprint-3` section into
// .current/sprint-3/tasks.md; `## Phase-1 setup` fails the terminator (a space follows `Phase-1`)
// and stays in the legacy file.
// ===========================================================================

test("S5: a task section heading follows the same rule", () => {
  const repo = makePrimaryRepo("e504-s5-primary-");
  const wt = addLinkedWorktree(repo, "feat/sprint-3-x", "e504-s5-lane-");
  const legacyPath = path.join(wt, "tasks.md");
  fs.writeFileSync(
    legacyPath,
    [
      "<!-- schema_version: 1 -->",
      "# Tasks",
      "",
      "## Sprint-3",
      "- [ ] T-S3-01 sprint three work",
      "",
      "## Phase-1 setup",
      "- [ ] T-P1-01 phase one setup",
      "",
    ].join("\n"),
  );

  ensureTasksMigrated(wt);

  const laneLedger = path.join(wt, ".current", "sprint-3", "tasks.md");
  assert.ok(fs.existsSync(laneLedger), "lane sprint-3's ledger must be created");
  const lane = fs.readFileSync(laneLedger, "utf-8");
  assert.match(lane, /^## Sprint-3$/m, "the Sprint-3 section must move to lane sprint-3's ledger");
  assert.match(lane, /T-S3-01/);
  assert.doesNotMatch(lane, /Phase-1 setup|T-P1-01/, "Phase-1 setup must not move to the lane ledger");

  const legacy = fs.readFileSync(legacyPath, "utf-8");
  assert.match(legacy, /^## Phase-1 setup$/m, "Phase-1 setup must stay in the legacy file");
  assert.match(legacy, /T-P1-01/);
  assert.doesNotMatch(legacy, /^## Sprint-3$/m, "the Sprint-3 section must leave the legacy file");
  assert.ok(!fs.existsSync(path.join(wt, ".current", "_primary", "tasks.md")), "no _primary copy of the whole file");
});

// ===========================================================================
// S6 — R7: the install guide's `agc feature start` bullet shows the new shape, on the same line as
// the existing `e73-…` example (equivalent of the ticket's grep -F check).
// ===========================================================================

test("S6: the install guide shows the shape", () => {
  const install = fs.readFileSync(path.join(PROJECT_ROOT, "docs", "install.md"), "utf-8");
  const needle = "`ABC-123-…` → lane `abc-123`";
  assert.ok(install.includes(needle), `docs/install.md must contain ${needle}`);
  const line = install.split("\n").find((l) => l.includes(needle));
  assert.ok(line.includes("`e73-…` → lane `e73`"), "the new example sits on the same line as the e73 example");
  assert.match(line, /^- `<ticket-slug>` must start with a ticket id/, "it is the agc feature start slug bullet");
});
