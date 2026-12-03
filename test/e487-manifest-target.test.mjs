// Coded by @qa-engineer
// Tests (T-E487-01) for docs/tickets/E487.md S1, S4, S5 (specs/e487-manifest-target.md).
// WHY: a fan-out merges into one target branch, and that branch is not always `main` (a `dev` trunk, a fix cut
// from `release/2.3`). Rulings R4 / R22 record it once per fan-out as one `target: <branch>` manifest header line;
// a manifest without the line means `main`. The parser must read the line (S1), and `fanout.mjs check` (default
// base, S4) and `fanout.mjs handoff` (default target, S5) must start from it before any wave has closed, while a
// manifest without the line behaves exactly as before. Each new REF_NOT_FOUND path has its own Copy string,
// asserted verbatim. Fixtures: temp repos under os.tmpdir() and in-test manifests; nothing reads a real
// specs/fanout-*.md and nothing is compared with a fixed sha. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { validateManifest } from "../dist/tools/fanout-manifest.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e487-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

function git(cwd, ...args) {
  return execFileSync("git", ["-c", "user.name=qa", "-c", "user.email=qa@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  }).trim();
}
/** The public CLI, run from the temp primary so nothing can fall back to this checkout. */
const cli = (cwd, args) => {
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd, encoding: "utf8", timeout: 60_000 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};
const sha7 = (w, ref) => git(w.primary, "rev-parse", "--short=7", ref);

// Copy / Strings (docs/tickets/E487.md; handoff.target-line authored in specs/e487-manifest-target.md), verbatim.
const COPY_CHECK_TARGET = (b, repo) =>
  `base "${b}" is the target branch named by the manifest's target: line and does not resolve (git rev-parse --verify) in ${repo} — pass --base <ref> to check against another ref`;
const COPY_HANDOFF_TARGET = (b) =>
  `target branch "${b}" named by the manifest's target: line does not resolve to a commit (git rev-parse --verify) — pass --target <branch> to use another branch`;
const refNotFound = (msg) => `fanout: error: REF_NOT_FOUND: ${msg}`;

/** A manifest with one lane `a` (feat/a, owns tools/a.ts). `target` inserts the header line below `base:`. */
const laneManifest = ({ target, lane = "a" } = {}) =>
  [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    ...(target === undefined ? [] : [`target: ${target}`]),
    "mailbox: ../lanes/_mailbox",
    "",
    "## Lanes",
    "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 |",
    "|---|---|---|---|---|---|---|---|",
    `| ${lane} | E1 | feat/a | ../lanes/a | \`tools/a.ts\` | \`docs/**\` | 做：x。　不做：y | 無 |`,
    "",
    "## Dispatch pins",
    "- a：`sr-engineer=opus`。",
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    "| 2026-10-13 | 人類 | 開波 | s |",
    "",
  ].join("\n");

/** A lane-less manifest (the handoff fixture shape). */
const handoffManifest = ({ target } = {}) =>
  [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    ...(target === undefined ? [] : [`target: ${target}`]),
    "",
    "**狀態：人類核准 2026-10-13。**",
    "",
    "## Lanes",
    "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 |",
    "|---|---|---|---|---|---|---|---|",
    "",
    "## Dispatch pins",
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    "| 2026-10-13 | 人類 | 開波 | s |",
    "",
  ].join("\n");

let n = 0;
/**
 * A primary on `main` with a bare origin, the manifest committed at specs/fanout-fx.md, optionally a lane branch
 * feat/a (one in-bounds commit), and — unless `dev: false` — a `dev` branch one commit ahead of `main`, so a base
 * or target taken from `dev` is told apart from `main` by name and by sha.
 */
function makeRepo(text, { lane = false, dev = true } = {}) {
  const root = path.join(TMP, `r${n++}`);
  const primary = path.join(root, "primary");
  fs.mkdirSync(path.join(primary, "specs"), { recursive: true });
  git(root, "init", "-q", "--bare", "-b", "main", "origin.git");
  git(primary, "init", "-q", "-b", "main");
  const M = path.join(primary, "specs", "fanout-fx.md");
  fs.writeFileSync(M, text);
  git(primary, "add", "-A");
  git(primary, "commit", "-q", "-m", "base");
  git(primary, "remote", "add", "origin", path.join(root, "origin.git"));
  git(primary, "push", "-q", "origin", "main");
  if (lane) {
    git(primary, "checkout", "-q", "-b", "feat/a");
    fs.mkdirSync(path.join(primary, "tools"), { recursive: true });
    fs.writeFileSync(path.join(primary, "tools", "a.ts"), "x\n");
    git(primary, "add", "-A");
    git(primary, "commit", "-q", "-m", "lane");
    git(primary, "checkout", "-q", "main");
  }
  if (dev) {
    git(primary, "checkout", "-q", "-b", "dev");
    fs.writeFileSync(path.join(primary, "dev.txt"), "dev\n");
    git(primary, "add", "-A");
    git(primary, "commit", "-q", "-m", "dev work");
    git(primary, "push", "-q", "origin", "dev");
    git(primary, "checkout", "-q", "main");
  }
  return { root, primary, M };
}
/** Generate with an explicit --target and paste the section into the manifest (uncommitted, as an integrator would). */
function withSection(w, target) {
  const g = cli(w.primary, ["handoff", w.M, "--target", target]);
  assert.equal(g.status, 0, g.stderr);
  fs.appendFileSync(w.M, "\n" + g.stdout);
}
const repoOf = (w) => path.dirname(path.resolve(w.M));
const targetFact = (stdout) => /^- 目標分支：(.*)$/m.exec(stdout)?.[1];
const summary = (r) => /^fanout handoff --check: (\d+) fact\(s\) checked, (\d+) differ, (\d+) moved$/m.exec(r.stdout)?.slice(1).map(Number);

// ---------------------------------------------------------------------------------------------------------------
// S1 — the parser reads the target line
// ---------------------------------------------------------------------------------------------------------------

test("E487 S1: a target: release/2.3 line below base: parses as target release/2.3 with no error; without the line there is no target key and the errors are unchanged", () => {
  // WHY: the launcher, check and handoff all read the target branch from the parsed manifest; the key exists only
  // when the line does, so every existing parsed-manifest comparison (no line) stays byte-identical.
  const withLine = validateManifest(laneManifest({ target: "release/2.3" }));
  assert.deepEqual(withLine.errors, [], JSON.stringify(withLine.errors));
  assert.equal(withLine.manifest.target, "release/2.3");

  const without = validateManifest(laneManifest());
  assert.deepEqual(without.errors, []);
  assert.equal("target" in without.manifest, false, "no target: line -> no target key");

  // the same errors as before this change: frozen codes of an invalid fixture (bad lane id, so its pin is unknown)
  const invalid = validateManifest(laneManifest({ lane: "a b" }));
  assert.deepEqual(invalid.errors.map((e) => e.code), ["LANE_ID_INVALID", "PINS_LANE_UNKNOWN"]);
  assert.equal("target" in invalid.manifest, false);
  // the target: line adds no error. Error messages carry real source line numbers, so a line inserted below base:
  // moves every later line down by one: the errors must be the same ones with each `line N` reported as `line N+1`
  // (same codes, scopes, lanes and text), and nothing else.
  const shiftLines = (errors, by) =>
    errors.map((e) => ({ ...e, message: e.message.replace(/\bline (\d+)\b/g, (_, d) => `line ${Number(d) + by}`) }));
  const invalidWithLine = validateManifest(laneManifest({ lane: "a b", target: "release/2.3" }));
  assert.deepEqual(invalidWithLine.errors, shiftLines(invalid.errors, 1), "the target: line below base: adds no error");
  assert.equal(invalidWithLine.manifest.target, "release/2.3");
  // and placed below every error-bearing line (no line number moves), the errors are byte-identical
  const invalidLateLine = validateManifest(laneManifest({ lane: "a b" }).replace("## Decisions", "target: release/2.3\n\n## Decisions"));
  assert.deepEqual(invalidLateLine.errors, invalid.errors, "a target: line below every error-bearing line adds no error");
  assert.equal(invalidLateLine.manifest.target, "release/2.3");

  // manifest.target-line: `^target:\s*(\S+)\s*$`, first match anywhere in the file wins (like base:)
  const twice = laneManifest({ target: "dev" }).replace("## Decisions", "target: other\n\n## Decisions");
  assert.equal(validateManifest(twice).manifest.target, "dev", "the first target: line wins");
  const late = laneManifest().replace("## Decisions", "target: late-branch\n\n## Decisions");
  assert.equal(validateManifest(late).manifest.target, "late-branch", "a target: line anywhere in the file is read");
  const padded = laneManifest().replace("mailbox:", "target:   dev   \nmailbox:");
  assert.equal(validateManifest(padded).manifest.target, "dev", "surrounding whitespace is not part of the branch");

  // boundary inputs: no value, a value with a space, an indented line -> not a target: line (no key, no new error)
  for (const bad of ["target:", "target:   ", "target: a b", "  target: dev", "Target: dev"]) {
    const r = validateManifest(laneManifest().replace("mailbox:", `${bad}\nmailbox:`));
    assert.equal("target" in r.manifest, false, `${JSON.stringify(bad)} must not set target`);
    assert.deepEqual(r.errors, [], `${JSON.stringify(bad)} adds no error`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — check takes its default base from the target line
// ---------------------------------------------------------------------------------------------------------------

test("E487 S4: check without --base uses the target: line (dev) over a recorded 目標分支 of main; --base main wins; an unresolvable dev fails with check.base-target", () => {
  // WHY: the lane was cut against the fan-out's target branch; diffing against `main` (or a 目標分支 recorded for an
  // earlier wave) checks the wrong range. An explicit --base still wins, and a target that does not resolve is
  // named as coming from the target: line so the integrator knows which line to fix.
  const w = makeRepo(laneManifest({ target: "dev" }), { lane: true });
  withSection(w, "main"); // recorded 目標分支: main
  assert.equal(targetFact(fs.readFileSync(w.M, "utf8"))?.startsWith("main @ "), true, "fixture: 目標分支 records main");

  const dflt = cli(w.primary, ["check", w.M, "a"]);
  assert.equal(dflt.status, 0, dflt.stdout + dflt.stderr);
  assert.ok(dflt.stdout.includes("git diff --no-renames --name-only dev...feat/a"), dflt.stdout);
  assert.ok(!dflt.stdout.includes("main...feat/a"), dflt.stdout);

  const flagged = cli(w.primary, ["check", w.M, "a", "--base", "main"]);
  assert.equal(flagged.status, 0, flagged.stdout + flagged.stderr);
  assert.ok(flagged.stdout.includes("git diff --no-renames --name-only main...feat/a"), flagged.stdout);
  assert.ok(!flagged.stdout.includes("dev...feat/a"), flagged.stdout);

  // dev does not resolve (no dev branch); the recorded main does — the target: line still decides, so it fails
  const gone = makeRepo(laneManifest({ target: "dev" }), { lane: true, dev: false });
  withSection(gone, "main");
  const r = cli(gone.primary, ["check", gone.M, "a"]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(r.stderr, refNotFound(COPY_CHECK_TARGET("dev", repoOf(gone))) + "\n");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — handoff takes its default target from the target line
// ---------------------------------------------------------------------------------------------------------------

test("E487 S5: handoff --closing without --target prints 目標分支 dev @ <short sha>, --check compares against dev; without a target: line both behave as today", () => {
  // WHY: the closing section and its later --check describe the branch the fan-out merges into; before any wave
  // closed nothing is recorded, so the target: line is the only source that names it. A manifest without the line
  // must keep today's resolution (AC-E386-6: generate and --closing use main and ignore a recorded 目標分支).

  // the target: line drives --closing (generate shares the resolution)
  const w = makeRepo(handoffManifest({ target: "dev" }));
  const closing = cli(w.primary, ["handoff", w.M, "--closing"]);
  assert.equal(closing.status, 0, closing.stderr);
  assert.equal(targetFact(closing.stdout), `dev @ ${sha7(w, "dev")}`, closing.stdout);
  const gen = cli(w.primary, ["handoff", w.M]);
  assert.equal(gen.status, 0, gen.stderr);
  assert.equal(targetFact(gen.stdout), `dev @ ${sha7(w, "dev")}`, gen.stdout);

  // an explicit --target still wins over the target: line
  const explicit = cli(w.primary, ["handoff", w.M, "--closing", "--target", "main"]);
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.equal(targetFact(explicit.stdout), `main @ ${sha7(w, "main")}`, explicit.stdout);

  // --check compares against dev, not the recorded 目標分支 (main): the fact differs and names dev
  withSection(w, "main");
  const check = cli(w.primary, ["handoff", "--check", w.M]);
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.ok(check.stdout.includes(`dev @ ${sha7(w, "dev")}`), check.stdout);
  assert.ok(!check.stderr.includes("REF_NOT_FOUND"), check.stderr);

  // a target: line naming a branch that does not resolve -> exit 2 with handoff.target-line, in every mode
  const gone = makeRepo(handoffManifest({ target: "gone-branch" }));
  for (const args of [[gone.M, "--closing"], [gone.M]]) {
    const r = cli(gone.primary, ["handoff", ...args]);
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.ok(r.stderr.includes(refNotFound(COPY_HANDOFF_TARGET("gone-branch"))), r.stderr);
  }
  withSection(gone, "main");
  const goneCheck = cli(gone.primary, ["handoff", "--check", gone.M]);
  assert.equal(goneCheck.status, 2, goneCheck.stdout + goneCheck.stderr);
  assert.ok(goneCheck.stderr.includes(refNotFound(COPY_HANDOFF_TARGET("gone-branch"))), goneCheck.stderr);

  // no target: line -> today's behaviour: --check uses the recorded 目標分支 (dev), generate / --closing use main
  const plain = makeRepo(handoffManifest());
  withSection(plain, "dev");
  const plainCheck = cli(plain.primary, ["handoff", "--check", plain.M]);
  assert.equal(plainCheck.status, 0, plainCheck.stdout + plainCheck.stderr);
  assert.equal(summary(plainCheck)?.[1], 0, plainCheck.stdout);
  for (const extra of [[], ["--closing"]]) {
    const r = cli(plain.primary, ["handoff", plain.M, ...extra]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(targetFact(r.stdout), `main @ ${sha7(plain, "main")}`, "generate ignores the recorded dev");
  }
});
