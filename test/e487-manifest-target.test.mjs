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
const cli = (cwd, args) => {
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd, encoding: "utf8", timeout: 60_000 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};
const sha7 = (w, ref) => git(w.primary, "rev-parse", "--short=7", ref);

const COPY_CHECK_TARGET = (b, repo) =>
  `base "${b}" is the target branch named by the manifest's target: line and does not resolve (git rev-parse --verify) in ${repo} — pass --base <ref> to check against another ref`;
const COPY_HANDOFF_TARGET = (b) =>
  `target branch "${b}" named by the manifest's target: line does not resolve to a commit (git rev-parse --verify) — pass --target <branch> to use another branch`;
const refNotFound = (msg) => `fanout: error: REF_NOT_FOUND: ${msg}`;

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
function withSection(w, target) {
  const g = cli(w.primary, ["handoff", w.M, "--target", target]);
  assert.equal(g.status, 0, g.stderr);
  fs.appendFileSync(w.M, "\n" + g.stdout);
}
const repoOf = (w) => path.dirname(path.resolve(w.M));
const targetFact = (stdout) => /^- 目標分支：(.*)$/m.exec(stdout)?.[1];
const summary = (r) => /^fanout handoff --check: (\d+) fact\(s\) checked, (\d+) differ, (\d+) moved$/m.exec(r.stdout)?.slice(1).map(Number);

test("E487 S1: a target: release/2.3 line below base: parses as target release/2.3 with no error; without the line there is no target key and the errors are unchanged", () => {
  const withLine = validateManifest(laneManifest({ target: "release/2.3" }));
  assert.deepEqual(withLine.errors, [], JSON.stringify(withLine.errors));
  assert.equal(withLine.manifest.target, "release/2.3");

  const without = validateManifest(laneManifest());
  assert.deepEqual(without.errors, []);
  assert.equal("target" in without.manifest, false, "no target: line -> no target key");

  const invalid = validateManifest(laneManifest({ lane: "a b" }));
  assert.deepEqual(invalid.errors.map((e) => e.code), ["LANE_ID_INVALID", "PINS_LANE_UNKNOWN"]);
  assert.equal("target" in invalid.manifest, false);
  const shiftLines = (errors, by) =>
    errors.map((e) => ({ ...e, message: e.message.replace(/\bline (\d+)\b/g, (_, d) => `line ${Number(d) + by}`) }));
  const invalidWithLine = validateManifest(laneManifest({ lane: "a b", target: "release/2.3" }));
  assert.deepEqual(invalidWithLine.errors, shiftLines(invalid.errors, 1), "the target: line below base: adds no error");
  assert.equal(invalidWithLine.manifest.target, "release/2.3");
  const invalidLateLine = validateManifest(laneManifest({ lane: "a b" }).replace("## Decisions", "target: release/2.3\n\n## Decisions"));
  assert.deepEqual(invalidLateLine.errors, invalid.errors, "a target: line below every error-bearing line adds no error");
  assert.equal(invalidLateLine.manifest.target, "release/2.3");

  const twice = laneManifest({ target: "dev" }).replace("## Decisions", "target: other\n\n## Decisions");
  assert.equal(validateManifest(twice).manifest.target, "dev", "the first target: line wins");
  const late = laneManifest().replace("## Decisions", "target: late-branch\n\n## Decisions");
  assert.equal(validateManifest(late).manifest.target, "late-branch", "a target: line anywhere in the file is read");
  const padded = laneManifest().replace("mailbox:", "target:   dev   \nmailbox:");
  assert.equal(validateManifest(padded).manifest.target, "dev", "surrounding whitespace is not part of the branch");

  for (const bad of ["target:", "target:   ", "target: a b", "  target: dev", "Target: dev"]) {
    const r = validateManifest(laneManifest().replace("mailbox:", `${bad}\nmailbox:`));
    assert.equal("target" in r.manifest, false, `${JSON.stringify(bad)} must not set target`);
    assert.deepEqual(r.errors, [], `${JSON.stringify(bad)} adds no error`);
  }
});

test("E487 S4: check without --base uses the target: line (dev) over a recorded 目標分支 of main; --base main wins; an unresolvable dev fails with check.base-target", () => {
  const w = makeRepo(laneManifest({ target: "dev" }), { lane: true });
  withSection(w, "main");
  assert.equal(targetFact(fs.readFileSync(w.M, "utf8"))?.startsWith("main @ "), true, "fixture: 目標分支 records main");

  const dflt = cli(w.primary, ["check", w.M, "a"]);
  assert.equal(dflt.status, 0, dflt.stdout + dflt.stderr);
  assert.ok(dflt.stdout.includes("git diff --no-renames --name-only dev...feat/a"), dflt.stdout);
  assert.ok(!dflt.stdout.includes("main...feat/a"), dflt.stdout);

  const flagged = cli(w.primary, ["check", w.M, "a", "--base", "main"]);
  assert.equal(flagged.status, 0, flagged.stdout + flagged.stderr);
  assert.ok(flagged.stdout.includes("git diff --no-renames --name-only main...feat/a"), flagged.stdout);
  assert.ok(!flagged.stdout.includes("dev...feat/a"), flagged.stdout);

  const gone = makeRepo(laneManifest({ target: "dev" }), { lane: true, dev: false });
  withSection(gone, "main");
  const r = cli(gone.primary, ["check", gone.M, "a"]);
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(r.stderr, refNotFound(COPY_CHECK_TARGET("dev", repoOf(gone))) + "\n");
});

test("E487 S5: handoff --closing without --target prints 目標分支 dev @ <short sha>, --check compares against dev; without a target: line both behave as today", () => {

  const w = makeRepo(handoffManifest({ target: "dev" }));
  const closing = cli(w.primary, ["handoff", w.M, "--closing"]);
  assert.equal(closing.status, 0, closing.stderr);
  assert.equal(targetFact(closing.stdout), `dev @ ${sha7(w, "dev")}`, closing.stdout);
  const gen = cli(w.primary, ["handoff", w.M]);
  assert.equal(gen.status, 0, gen.stderr);
  assert.equal(targetFact(gen.stdout), `dev @ ${sha7(w, "dev")}`, gen.stdout);

  const explicit = cli(w.primary, ["handoff", w.M, "--closing", "--target", "main"]);
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.equal(targetFact(explicit.stdout), `main @ ${sha7(w, "main")}`, explicit.stdout);

  withSection(w, "main");
  const check = cli(w.primary, ["handoff", "--check", w.M]);
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.ok(check.stdout.includes(`dev @ ${sha7(w, "dev")}`), check.stdout);
  assert.ok(!check.stderr.includes("REF_NOT_FOUND"), check.stderr);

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
