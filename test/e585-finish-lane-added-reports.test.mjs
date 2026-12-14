// Coded by @qa-engineer
// Tests for E585 (docs/tickets/E585.md S1-S4; specs/e585-finish-lane-added-reports.md):
// `agc feature finish --shipped` and `--abandoned` remove, besides the first-level qa_reports/ and
// review_reports/ files named with the lane's ticket id, the first-level report files the lane's own
// non-merge commits added after the recorded fork point (.current/<lane>/base-sha), still tracked on
// --base (--shipped) or at the kept branch's head (--abandoned). With no fork point record only the
// name match applies.
// Why: a lane that builds more than one ticket (e574 built E574 + E577) otherwise leaves its other
// tickets' reports tracked on the base after it closes. A report the lane did not add (on the base
// before the fork, or merged in from the target branch) is never the lane's to remove.
// Each test builds a scratch git repo in os.tmpdir() and drives the real CLI (public interface only).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const gitCode = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf-8" }).status;
const feature = (cwd, args) => spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const trackedAt = (repo, ref, rel) => gitCode(repo, ["cat-file", "-e", `${ref}:${rel}`]) === 0;
const branchKept = (repo, branch) => gitCode(repo, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]) === 0;

const LANE = "e9";
const BRANCH = "feat/e9-multi";
// Named with the lane: removed by the name match alone (today's rule).
const E9_REPORT = "qa_reports/review_T-E9-01.md";
// The lane's other ticket: no e9 token, added by the lane's own commit after the fork point.
const E10_REPORTS = ["qa_reports/review_T-E10-01.md", "review_reports/review_T-E10-01.md"];
// Below the first level: never removed, lane-added or not (the rule covers first-level files only).
const E10_NESTED = "qa_reports/sub/review_T-E10-02.md";
// On main before the fork point: not the lane's.
const E11_PRE_FORK = "qa_reports/review_T-E11-01.md";
// Added on main after the fork and merged INTO the lane: not the lane's own commit.
const E11_MERGED_IN = "qa_reports/review_T-E11-02.md";

// A primary repo on main with E11_PRE_FORK committed before any lane starts.
function makePrimaryRepo(prefix) {
  const repo = mkTmp(prefix);
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(repo, "README.md"), "# scratch fixture\n");
  writeFile(path.join(repo, E11_PRE_FORK), "e11 review, on main before the fork\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  return repo;
}

// Starts lane e9 (fork point recorded by `start`), then commits on the lane branch the e9 report,
// the E10 reports and the nested one. Returns the lane path.
function startLaneWithReports(repo, prefix) {
  const lane = path.join(mkTmp(prefix), "lane");
  const s = feature(repo, ["start", "e9-multi", "--path", lane]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.ok(fs.existsSync(path.join(lane, ".current", LANE, "base-sha")), "fixture: start recorded the fork point");
  const rels = [E9_REPORT, ...E10_REPORTS, E10_NESTED];
  for (const rel of rels) writeFile(path.join(lane, rel), `${rel}\n`);
  git(lane, ["add", "-f", "--", ...rels]);
  git(lane, ["commit", "-qm", "lane reports for E9 and E10"]);
  return lane;
}

// Commits in (from, main], newest first: [{ subject, changes: [[status, path], ...] }].
function commitsSince(repo, from) {
  const out = git(repo, ["log", "--format=@@%s", "--name-status", "--no-renames", `${from}..refs/heads/main`]);
  const commits = [];
  for (const line of out.split("\n")) {
    if (line.startsWith("@@")) commits.push({ subject: line.slice(2), changes: [] });
    else if (line.trim() && commits.length > 0) commits[commits.length - 1].changes.push(line.split("\t"));
  }
  return commits;
}
const deletes = (commit, rel) => commit.changes.some(([s, p]) => s === "D" && p === rel);

// ---------------------------------------------------------------------------
// S1 — shipped: the reports the lane added for its other ticket are removed.
// ---------------------------------------------------------------------------

test("S1: finish --shipped removes the first-level reports lane e9's own commits added after the fork point (E10) in the same commit as the name-matched e9 report", () => {
  const repo = makePrimaryRepo("e585-s1-primary-");
  const lane = startLaneWithReports(repo, "e585-s1-lane-");
  git(repo, ["merge", "-q", "--no-ff", "-m", "merge lane e9", BRANCH]);
  for (const rel of [E9_REPORT, ...E10_REPORTS]) assert.ok(trackedAt(repo, "refs/heads/main", rel), `fixture: ${rel} tracked on main`);
  const before = git(repo, ["rev-parse", "refs/heads/main"]).trim();

  const r = feature(repo, ["finish", LANE, "--shipped"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  for (const rel of [E9_REPORT, ...E10_REPORTS]) {
    assert.ok(!trackedAt(repo, "refs/heads/main", rel), `${rel} must no longer be tracked on main`);
    assert.ok(!fs.existsSync(path.join(repo, rel)), `${rel} must be gone from the primary working tree`);
  }
  const removing = commitsSince(repo, before).filter((c) => [E9_REPORT, ...E10_REPORTS].some((rel) => deletes(c, rel)));
  assert.equal(removing.length, 1, `one commit removes the name-matched and the lane-added reports: ${JSON.stringify(removing)}`);
  for (const rel of [E9_REPORT, ...E10_REPORTS]) assert.ok(deletes(removing[0], rel), `the removing commit git-rm's ${rel}`);

  assert.ok(trackedAt(repo, "refs/heads/main", E10_NESTED), "a report below the first level stays tracked even though the lane added it");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(!branchKept(repo, BRANCH), "the shipped branch is deleted");
  assert.equal(git(repo, ["status", "--porcelain"]).trim(), "", "the primary checkout is left clean");
});

// ---------------------------------------------------------------------------
// S2 — shipped: a report the lane did not add stays.
// ---------------------------------------------------------------------------

test("S2: finish --shipped keeps a report tracked on --base before the fork point (E11) and one merged into the lane from main, while removing the lane's own", () => {
  const repo = makePrimaryRepo("e585-s2-primary-");
  const lane = startLaneWithReports(repo, "e585-s2-lane-");
  // main moves on after the fork; the lane merges main in (a merge commit, not the lane's own).
  writeFile(path.join(repo, E11_MERGED_IN), "e11 review, added on main after the fork\n");
  git(repo, ["add", "--", E11_MERGED_IN]);
  git(repo, ["commit", "-qm", "e11 report on main"]);
  git(lane, ["merge", "-q", "--no-ff", "-m", "merge main into lane e9", "main"]);
  assert.ok(trackedAt(lane, "HEAD", E11_MERGED_IN), "fixture: the merged-in report is on the lane branch");
  git(repo, ["merge", "-q", "--no-ff", "-m", "merge lane e9", BRANCH]);

  const r = feature(repo, ["finish", LANE, "--shipped"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  assert.ok(trackedAt(repo, "refs/heads/main", E11_PRE_FORK), `${E11_PRE_FORK} (on --base before the fork point) must stay tracked`);
  assert.ok(fs.existsSync(path.join(repo, E11_PRE_FORK)), `${E11_PRE_FORK} stays in the working tree`);
  assert.ok(trackedAt(repo, "refs/heads/main", E11_MERGED_IN), `${E11_MERGED_IN} (merged in from main, not the lane's own commit) must stay tracked`);
  for (const rel of E10_REPORTS) assert.ok(!trackedAt(repo, "refs/heads/main", rel), `${rel} (lane-added) is removed in the same run`);
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
});

// ---------------------------------------------------------------------------
// S3 — no fork point record: name match only.
// ---------------------------------------------------------------------------

test("S3: with no .current/e9/base-sha fork point record, finish --shipped removes only the report named with e9 and the E10 reports stay tracked", () => {
  const repo = makePrimaryRepo("e585-s3-primary-");
  const lane = startLaneWithReports(repo, "e585-s3-lane-");
  fs.rmSync(path.join(lane, ".current", LANE, "base-sha"));
  git(repo, ["merge", "-q", "--no-ff", "-m", "merge lane e9", BRANCH]);

  const r = feature(repo, ["finish", LANE, "--shipped"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  assert.ok(!trackedAt(repo, "refs/heads/main", E9_REPORT), `${E9_REPORT} (named with the lane) is removed`);
  for (const rel of E10_REPORTS) {
    assert.ok(trackedAt(repo, "refs/heads/main", rel), `${rel} must stay tracked: without a fork point only the name match applies`);
    assert.ok(fs.existsSync(path.join(repo, rel)), `${rel} stays in the working tree`);
  }
  assert.ok(trackedAt(repo, "refs/heads/main", E11_PRE_FORK), `${E11_PRE_FORK} stays tracked`);
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
});

// ---------------------------------------------------------------------------
// S4 — abandoned: a report the lane added is removed on the kept branch.
// ---------------------------------------------------------------------------

test("S4: finish --abandoned removes the E10 reports lane e9 added after the fork point in the kept branch's new commit, with the name-matched e9 report, and keeps the branch", () => {
  const repo = makePrimaryRepo("e585-s4-primary-");
  const lane = startLaneWithReports(repo, "e585-s4-lane-");
  const ref = `refs/heads/${BRANCH}`;
  const tipBefore = git(repo, ["rev-parse", ref]).trim();

  const r = feature(repo, ["finish", LANE, "--abandoned"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  assert.ok(branchKept(repo, BRANCH), "--abandoned keeps the branch");
  const tip = git(repo, ["rev-parse", ref]).trim();
  assert.notEqual(tip, tipBefore, "the kept branch has a new commit");
  assert.equal(git(repo, ["rev-parse", `${ref}^`]).trim(), tipBefore, "exactly one new commit on the kept branch");
  const changes = git(repo, ["show", "--name-status", "--no-renames", "--format=", ref]);
  for (const rel of [E9_REPORT, ...E10_REPORTS]) {
    assert.match(changes, new RegExp(`^D\\t${rel.replace(/[.]/g, "\\.")}$`, "m"), `the new commit git-rm's ${rel}:\n${changes}`);
    assert.ok(!trackedAt(repo, ref, rel), `${rel} is no longer tracked at the kept branch's head`);
  }
  assert.ok(trackedAt(repo, ref, E10_NESTED), "a report below the first level stays on the kept branch");
  assert.ok(trackedAt(repo, ref, E11_PRE_FORK), `${E11_PRE_FORK} (before the fork point) stays on the kept branch`);
  assert.ok(trackedAt(repo, "refs/heads/main", E11_PRE_FORK), "main is untouched");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
});
