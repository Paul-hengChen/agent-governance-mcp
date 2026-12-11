// Coded by @qa-engineer
// Tests for E565 (docs/tickets/E565.md S1, S2, S2a, S5, S7; specs/e564-e565-abandon.md):
// `agc feature finish <ticket> --abandoned` deletes, in one commit on the kept branch, the lane's
// tracked ticket-named reports directly under qa_reports/ and review_reports/ and the specs the lane
// itself added (first level of specs/, added by a non-merge commit on the branch's first-parent chain
// after the recorded fork point .current/<lane>/base-sha, never specs/fanout-*.md). Nothing is moved
// into an abandoned/ folder; the branch itself is kept (its code may be reused).
// Why (rulings R9, R11, R13, R18): a re-picked ticket is re-planned from the current state, so the old
// reports and specs are stale documents that only look authoritative; but finish must never delete a
// document the lane did not write (a changed spec, a fan-out manifest, a spec merged in from the target
// branch), and with no fork point it cannot tell, so it deletes no spec. An untracked report git does
// not ignore is neither deleted nor moved: git's own worktree-removal refusal protects it (S7).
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
function gitTry(cwd, args) {
  try {
    return { status: 0, stdout: git(cwd, args) };
  } catch (err) {
    return { status: typeof err.status === "number" ? err.status : 1, stdout: String(err.stdout ?? "") };
  }
}
function branchExists(repo, branch) {
  return gitTry(repo, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).status === 0;
}
function onBranch(repo, branch, rel) {
  return gitTry(repo, ["cat-file", "-e", `refs/heads/${branch}:${rel}`]).status === 0;
}
function branchFiles(repo, branch) {
  return git(repo, ["ls-tree", "-r", "--name-only", `refs/heads/${branch}`]).split("\n").filter(Boolean);
}
function writeFile(abs, content) {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}
function runAgc(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
}

// A primary repo on `main` (nothing git-ignored). `files` go into the first commit.
function makePrimaryRepo(files = {}) {
  const repo = mkTmp("e565-primary-");
  git(repo, ["init", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  fs.writeFileSync(path.join(repo, "README.md"), "# scratch fixture\n");
  for (const [rel, content] of Object.entries(files)) writeFile(path.join(repo, rel), content);
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-m", "init"]);
  return repo;
}

// `agc feature start <slug>`: branch feat/<slug>, worktree in a scratch dir, fork point recorded.
function startLane(repo, slug) {
  const lane = path.join(mkTmp("e565-lane-"), "lane");
  const r = runAgc(repo, ["start", slug, "--path", lane]);
  assert.equal(r.status, 0, `start ${slug}: ${r.stderr}`);
  return lane;
}
function commitInLane(lane, files, msg) {
  for (const [rel, content] of Object.entries(files)) writeFile(path.join(lane, rel), content);
  git(lane, ["add", "-f", "--", ...Object.keys(files)]);
  git(lane, ["commit", "-m", msg]);
}

// The branch tip commit: { subject, changes: [[status, path], ...] }.
function tipCommit(repo, branch) {
  const subject = git(repo, ["log", "-1", "--format=%s", `refs/heads/${branch}`]).trim();
  const changes = git(repo, ["show", "--name-status", "--no-renames", "--format=", `refs/heads/${branch}`])
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => l.split("\t"));
  return { subject, changes };
}
// Commits on the branch in (from, tip], with their changes.
function commitsSince(repo, from, branch) {
  const out = git(repo, ["log", "--format=@@%H%x09%s", "--name-status", "--no-renames", `${from}..refs/heads/${branch}`]);
  const commits = [];
  for (const line of out.split("\n")) {
    if (line.startsWith("@@")) {
      const [sha, subject] = line.slice(2).split("\t");
      commits.push({ sha, subject, changes: [] });
    } else if (line.trim() && commits.length > 0) {
      commits[commits.length - 1].changes.push(line.split("\t"));
    }
  }
  return commits;
}
const deletesUnder = (commits, prefix) =>
  commits.some((c) => c.changes.some(([s, p]) => s === "D" && p.startsWith(prefix)));

// Copy / Strings (specs/e564-e565-abandon.md).
const SUBJECT = (t) => `chore(lane): abandon ${t} — reports and specs removed`;
const COMMITTED = (branch) => `agc feature finish — committed the report and spec removal on ${branch}`;
const UNKNOWN = (t) =>
  `agc feature finish — no spec removed: the fork point of lane ${t} is unknown (no .current/${t}/base-sha record)`;
const HINT = (rels) =>
  `untracked report(s) git does not ignore stay in the worktree: ${rels.join(", ")} — ` +
  "git add + commit them in the lane and re-run, or remove the worktree by hand";
// e565.removed-reports-line / e565.removed-specs-line: one line, paths in any order; null when absent.
function listedLine(stdout, prefix) {
  const line = stdout.split("\n").find((l) => l.startsWith(prefix));
  return line === undefined ? null : line.slice(prefix.length).split(", ").sort();
}
const reportsPrefix = (n, t, branch) => `agc feature finish — removed ${n} tracked report(s) of ${t} on ${branch}: `;
const specsPrefix = (n, t, branch) => `agc feature finish — removed ${n} spec(s) lane ${t} added on ${branch}: `;
const ABANDONED_PATH = /(^|\/)abandoned\//;

// ---------------------------------------------------------------------------
// S1 — tracked reports and the spec the lane added are deleted on the kept branch.
// ---------------------------------------------------------------------------

test("S1: the kept branch's last commit deletes the lane's tracked reports and the spec it added; no abandoned/ path; branch kept", () => {
  const repo = makePrimaryRepo({ "specs/keep-me.md": "a spec no lane added\n" });
  const branch = "feat/e12-login";
  const lane = startLane(repo, "e12-login");
  commitInLane(
    lane,
    {
      "qa_reports/review_T-E12-01.md": "qa report\n",
      "review_reports/review_T-E12-01.md": "review report\n",
      "specs/e12-login.md": "# e12 login spec\n",
    },
    "E12 reports and spec",
  );

  const r = runAgc(repo, ["finish", "e12", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  const tip = tipCommit(repo, branch);
  assert.equal(tip.subject, SUBJECT("e12"), "e565.abandon-commit-subject");
  assert.deepEqual(
    tip.changes.map(([s, p]) => `${s} ${p}`).sort(),
    ["D qa_reports/review_T-E12-01.md", "D review_reports/review_T-E12-01.md", "D specs/e12-login.md"],
    `the last commit deletes exactly the three files and adds nothing (no move): ${JSON.stringify(tip.changes)}`,
  );
  const files = branchFiles(repo, branch);
  assert.deepEqual(files.filter((p) => ABANDONED_PATH.test(p)), [], "no abandoned/ path exists on the branch");
  assert.ok(files.includes("specs/keep-me.md"), "a spec the lane did not add stays");

  assert.deepEqual(
    listedLine(r.stdout, reportsPrefix(2, "e12", branch)),
    ["qa_reports/review_T-E12-01.md", "review_reports/review_T-E12-01.md"],
    `e565.removed-reports-line: ${r.stdout}`,
  );
  assert.deepEqual(listedLine(r.stdout, specsPrefix(1, "e12", branch)), ["specs/e12-login.md"], `e565.removed-specs-line: ${r.stdout}`);
  assert.ok(r.stdout.split("\n").includes(COMMITTED(branch)), `e565.committed-line: ${r.stdout}`);
  assert.doesNotMatch(r.stdout, /moved .* -> .*abandoned\//, "no moved line");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")) && !fs.existsSync(path.join(repo, "review_reports")), "nothing reaches the primary checkout");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(branchExists(repo, branch), "the branch is still present (R11)");
});

// ---------------------------------------------------------------------------
// S2 — specs the lane did not add stay on the branch.
// ---------------------------------------------------------------------------

test("S2: a spec the lane only changed and a specs/fanout-*.md it added both stay on the kept branch", () => {
  const repo = makePrimaryRepo({ "specs/auth-overview.md": "# auth overview\n" });
  const branch = "feat/e12-login";
  const lane = startLane(repo, "e12-login");
  commitInLane(lane, { "specs/auth-overview.md": "# auth overview\n\nchanged by lane e12\n" }, "E12 change shared spec");
  commitInLane(lane, { "specs/fanout-e12.md": "# Fan-out: e12\n" }, "E12 fan-out manifest");
  // A tracked report, so finish makes its removal commit: that commit must not sweep these specs in.
  commitInLane(lane, { "qa_reports/review_T-E12-01.md": "qa report\n" }, "E12 report");
  const before = git(repo, ["rev-parse", `refs/heads/${branch}`]).trim();

  const r = runAgc(repo, ["finish", "e12", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.equal(
    git(repo, ["show", `refs/heads/${branch}:specs/auth-overview.md`]),
    "# auth overview\n\nchanged by lane e12\n",
    "the changed (not added) spec stays, with the lane's change",
  );
  assert.ok(onBranch(repo, branch, "specs/fanout-e12.md"), "a fan-out manifest stays even when the lane added it");
  assert.ok(!deletesUnder(commitsSince(repo, before, branch), "specs/"), "no commit of this run deletes anything under specs/");
  assert.doesNotMatch(r.stdout, /spec\(s\) lane e12 added/, "no spec is listed as removed");
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, branch));
});

// ---------------------------------------------------------------------------
// S2a — a spec merged in from the target branch stays.
// ---------------------------------------------------------------------------

test("S2a: a spec brought in by a merge --no-ff of main into the lane stays on the kept branch; only the lane's own spec is deleted", () => {
  const repo = makePrimaryRepo();
  const branch = "feat/e12-login";
  const lane = startLane(repo, "e12-login");
  commitInLane(lane, { "specs/e12-login.md": "# e12 login spec\n" }, "E12 spec");

  // main moves on with a spec of its own; the lane takes it by a mid-wave base fix merge.
  writeFile(path.join(repo, "specs", "release-cd-v9.9.9.md"), "# release spec on main\n");
  git(repo, ["add", "--", "specs/release-cd-v9.9.9.md"]);
  git(repo, ["commit", "-m", "release spec on main"]);
  git(lane, ["merge", "--no-ff", "-m", "merge main into lane", "main"]);
  assert.ok(onBranch(repo, branch, "specs/release-cd-v9.9.9.md"), "fixture: the lane branch now holds the release spec");
  const before = git(repo, ["rev-parse", `refs/heads/${branch}`]).trim();

  const r = runAgc(repo, ["finish", "e12", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.ok(onBranch(repo, branch, "specs/release-cd-v9.9.9.md"), "the spec merged in from main is not the lane's and stays");
  assert.ok(!onBranch(repo, branch, "specs/e12-login.md"), "the spec the lane added in its own commit is deleted");
  const specDeletes = commitsSince(repo, before, branch).flatMap((c) =>
    c.changes.filter(([s, p]) => s === "D" && p.startsWith("specs/")).map(([, p]) => p),
  );
  assert.deepEqual(specDeletes, ["specs/e12-login.md"], "only the lane's own spec is deleted");
  assert.deepEqual(listedLine(r.stdout, specsPrefix(1, "e12", branch)), ["specs/e12-login.md"], `e565.removed-specs-line: ${r.stdout}`);
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, branch));
});

// ---------------------------------------------------------------------------
// S5 — unknown fork point deletes no spec; the reports are still deleted.
// ---------------------------------------------------------------------------

test("S5: with the base-sha record missing, the lane's spec stays on the kept branch, its reports are deleted, and one line says the fork point is unknown", () => {
  const repo = makePrimaryRepo();
  const branch = "feat/e12-login";
  const lane = startLane(repo, "e12-login");
  const baseShaPath = path.join(lane, ".current", "e12", "base-sha");
  assert.ok(fs.existsSync(baseShaPath), "fixture: start recorded the fork point");
  commitInLane(
    lane,
    { "specs/e12-login.md": "# e12 login spec\n", "qa_reports/review_T-E12-01.md": "qa report\n" },
    "E12 spec and report",
  );
  fs.rmSync(baseShaPath);

  const r = runAgc(repo, ["finish", "e12", "--abandoned"]);
  assert.equal(r.status, 0, `finish completes: stderr=${r.stderr}`);

  assert.ok(onBranch(repo, branch, "specs/e12-login.md"), "without a fork point the lane's spec cannot be told apart, so it stays");
  assert.ok(!onBranch(repo, branch, "qa_reports/review_T-E12-01.md"), "the tracked report is still deleted");
  assert.deepEqual(branchFiles(repo, branch).filter((p) => ABANDONED_PATH.test(p)), [], "and not moved to abandoned/");
  const all = `${r.stdout}\n${r.stderr}`.split("\n");
  assert.equal(all.filter((l) => l === UNKNOWN("e12")).length, 1, `exactly one e564.fork-point-unknown-line: ${r.stdout}${r.stderr}`);
  assert.doesNotMatch(r.stdout, /spec\(s\) lane e12 added/, "no spec is listed as removed");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(branchExists(repo, branch), "the branch is kept");
});

// ---------------------------------------------------------------------------
// S7 — an untracked report git does not ignore stays in the worktree.
// ---------------------------------------------------------------------------

test("S7: an untracked, not git-ignored report is neither moved nor copied, stays in the worktree, git's worktree removal refuses, and one hint line names it", () => {
  const repo = makePrimaryRepo();
  const branch = "feat/e12-login";
  const lane = startLane(repo, "e12-login");
  const rel = "review_reports/review_T-E12-02.md";
  writeFile(path.join(lane, rel), "untracked report\n");
  assert.notEqual(gitTry(lane, ["check-ignore", "-q", "--", rel]).status, 0, "fixture: the report is not git-ignored");
  const before = git(repo, ["rev-parse", `refs/heads/${branch}`]).trim();

  const r = runAgc(repo, ["finish", "e12", "--abandoned"]);
  try {
    assert.notEqual(r.status, 0, "git worktree remove refuses over the untracked file (never --force)");
    assert.match(r.stderr, /modified or untracked/i, `git's own error is surfaced: ${r.stderr}`);
    assert.equal(fs.readFileSync(path.join(lane, rel), "utf-8"), "untracked report\n", "the file is still where it was, unchanged");
    assert.ok(!fs.existsSync(path.join(lane, "review_reports", "abandoned")), "not moved into an abandoned/ folder in the lane");
    assert.ok(!fs.existsSync(path.join(repo, "review_reports")), "not copied into the primary checkout");
    const lines = `${r.stdout}\n${r.stderr}`.split("\n");
    assert.equal(lines.filter((l) => l === HINT([rel])).length, 1, `exactly one e565.untracked-report-hint line: ${r.stdout}${r.stderr}`);
    assert.doesNotMatch(r.stdout, /moved .* -> .*abandoned\//, "no moved line");
    assert.equal(git(repo, ["rev-parse", `refs/heads/${branch}`]).trim(), before, "nothing tracked to remove, so no commit on the branch");
    assert.ok(branchExists(repo, branch));
  } finally {
    gitTry(repo, ["worktree", "remove", "--force", lane]); // cleanup (agc-feature-lifecycle AC22 precedent)
  }
});

// ---------------------------------------------------------------------------
// S8 — a tracked report with an uncommitted edit is never discarded.
// Why: the dirty-tree precondition lets a tracked ticket-named report with an uncommitted
// modification through (it is one of the lane's own reports). finish must not lose that edit:
// before E565 the move carried it and git's worktree removal refused, so it survived. Whatever
// finish does now (refuse up front, or fail the removal), the edit must still be in the
// worktree byte for byte, the kept branch must gain no commit, and the worktree must stay.
// ---------------------------------------------------------------------------

test("S8: a tracked report with an uncommitted edit survives --abandoned byte for byte; no new commit on the kept branch; the worktree stays", () => {
  const repo = makePrimaryRepo();
  const branch = "feat/e12-login";
  const lane = startLane(repo, "e12-login");
  const rel = "review_reports/review_T-E12-01.md";
  commitInLane(lane, { [rel]: "v1\n" }, "E12 report v1");
  fs.appendFileSync(path.join(lane, rel), "UNCOMMITTED EDIT\n");
  const edited = "v1\nUNCOMMITTED EDIT\n";
  assert.match(git(lane, ["status", "--porcelain", "--", rel]), /^ M /, "fixture: the report is tracked and modified, not staged");
  const before = git(repo, ["rev-parse", `refs/heads/${branch}`]).trim();

  const r = runAgc(repo, ["finish", "e12", "--abandoned"]);
  try {
    assert.notEqual(r.status, 0, `finish does not complete over an uncommitted edit: stdout=${r.stdout} stderr=${r.stderr}`);
    assert.ok(fs.existsSync(lane), "the worktree is left in place");
    assert.equal(fs.readFileSync(path.join(lane, rel), "utf-8"), edited, "the uncommitted edit survives byte for byte");
    assert.equal(git(repo, ["rev-parse", `refs/heads/${branch}`]).trim(), before, "no new commit lands on the kept branch");
    assert.ok(branchExists(repo, branch), "the branch is kept");
    assert.ok(`${r.stdout}\n${r.stderr}`.includes(rel), `the output names the report: ${r.stdout}${r.stderr}`);
    assert.ok(!fs.existsSync(path.join(lane, "review_reports", "abandoned")), "not moved into an abandoned/ folder");
    assert.ok(!fs.existsSync(path.join(repo, "review_reports")), "not copied into the primary checkout");
  } finally {
    gitTry(repo, ["worktree", "remove", "--force", lane]); // cleanup only
  }
});
