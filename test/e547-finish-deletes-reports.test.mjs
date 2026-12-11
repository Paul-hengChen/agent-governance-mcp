// Coded by @qa-engineer
// Tests for E547 (docs/tickets/E547.md S1-S4; specs/e547-finish-deletes-reports.md):
// `agc feature finish <ticket> --shipped` stops keeping a merged lane's QA and review
// reports. Git-ignored reports go with the worktree (since E564 specs/ is not copied
// either); tracked reports whose name holds the ticket id as a token are `git rm`-ed on
// --base, in the lane-close commit or in a commit of their own. Why: once a lane is merged
// nothing reads its reports, so keeping them only piles up files on main and in the
// primary checkout. Each test builds a scratch git repo in os.tmpdir() and drives the
// real CLI (public interface only).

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
function isTracked(repo, rel, rev = "main") {
  return gitTry(repo, ["cat-file", "-e", `${rev}:${rel}`]).status === 0;
}
function writeFile(abs, content) {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}
function runAgc(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
}
function head(repo) {
  return git(repo, ["rev-parse", "refs/heads/main"]).trim();
}

// A primary repo on `main`. `files` are committed in the first commit.
function makePrimaryRepo({ gitignore, files = {} } = {}) {
  const repo = mkTmp("e547-primary-");
  git(repo, ["init", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  if (gitignore !== undefined) fs.writeFileSync(path.join(repo, ".gitignore"), gitignore);
  fs.writeFileSync(path.join(repo, "README.md"), "# scratch fixture\n");
  for (const [rel, content] of Object.entries(files)) writeFile(path.join(repo, rel), content);
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-m", "init"]);
  return repo;
}

// Opens lane e12 (branch feat/e12-login), commits `laneFiles` on the lane branch and
// merges it into main with --no-ff.
function openAndMergeLane(repo, laneFiles = {}) {
  const lane = path.join(mkTmp("e547-lane-"), "lane");
  const start = runAgc(repo, ["start", "e12-login", "--path", lane]);
  assert.equal(start.status, 0, `start: ${start.stderr}`);
  if (Object.keys(laneFiles).length > 0) {
    for (const [rel, content] of Object.entries(laneFiles)) writeFile(path.join(lane, rel), content);
    git(lane, ["add", "-f", "--", ...Object.keys(laneFiles)]);
    git(lane, ["commit", "-m", "lane reports"]);
  }
  git(repo, ["merge", "--no-ff", "-m", "merge feat/e12-login", "feat/e12-login"]);
  return lane;
}

// Commits in (from, main], newest first: { sha, subject, changes: [[status, path], ...] }.
function commitsSince(repo, from) {
  const out = git(repo, ["log", "--format=@@%H%x09%s", "--name-status", "--no-renames", `${from}..refs/heads/main`]);
  const commits = [];
  for (const line of out.split("\n")) {
    if (line.startsWith("@@")) {
      const [sha, subject] = line.slice(2).split("\t");
      commits.push({ sha, subject, changes: [] });
    } else if (line.trim() && commits.length > 0) {
      const [status, p] = line.split("\t");
      commits[commits.length - 1].changes.push([status, p]);
    }
  }
  return commits;
}
function deletes(commit, rel) {
  return commit.changes.some(([s, p]) => s === "D" && p === rel);
}

// Copy / Strings e547.removed-line: one stdout line, paths in any order.
function removedLine(stdout, n, ticket, base) {
  const prefix = `agc feature finish — removed ${n} tracked report(s) of ${ticket} on ${base}: `;
  const line = stdout.split("\n").find((l) => l.startsWith(prefix));
  return line === undefined ? null : line.slice(prefix.length).split(", ").sort();
}

const OWN_COMMIT_MSG = "chore(lanes): remove reports of lane e12 (shipped)"; // e547.own-commit-msg

const E12_REPORTS = [
  "qa_reports/review_T-E12-01.md",
  "qa_reports/expected-red_e12-login.txt",
  "review_reports/review_T-E12-01.md",
];
// Tracked on main, never removed: E120 is a different ticket id (no token match) and the
// integrator's merge review holds no ticket id at all (R11).
const SURVIVORS = {
  "qa_reports/review_T-E120-01.md": "e120 review\n",
  "review_reports/review_merge-abc1234.md": "merge review\n",
};

// ---------------------------------------------------------------------------
// S1 — git-ignored reports are not copied to the primary checkout.
// ---------------------------------------------------------------------------

// E564 S5: specs/ is no longer copied either (re-pinned from "specs/ still is").
test("S1: git-ignored reports are not copied to the primary checkout; since E564 neither is specs/", () => {
  const repo = makePrimaryRepo({ gitignore: "/qa_reports/\n/review_reports/\n/specs/\n" });
  const lane = openAndMergeLane(repo);
  writeFile(path.join(lane, "qa_reports", "review_T-E12-01.md"), "qa\n");
  writeFile(path.join(lane, "review_reports", "review_T-E12-01.md"), "review\n");
  writeFile(path.join(lane, "specs", "e12-login.md"), "spec\n");

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.ok(!fs.existsSync(path.join(repo, "qa_reports", "archive", "e12")), "no qa_reports/archive/e12/ in the primary checkout");
  assert.ok(!fs.existsSync(path.join(repo, "review_reports", "archive", "e12")), "no review_reports/archive/e12/ in the primary checkout");
  assert.ok(!fs.existsSync(path.join(repo, "specs", "archive", "e12")), "no specs/archive/e12/ in the primary checkout (E564)");
  assert.doesNotMatch(r.stdout, /harvested git-ignored evidence (qa_reports|review_reports)\//, "the output names no harvested report");
  assert.doesNotMatch(r.stdout, /tracked report\(s\)/, "nothing is tracked, so nothing is removed");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(!branchExists(repo, "feat/e12-login"));
});

// ---------------------------------------------------------------------------
// S2 — tracked reports of the lane are removed on the base branch.
// ---------------------------------------------------------------------------

test("S2: tracked reports named with the ticket id are removed in the lane-close commit on main; E120 and review_merge reports stay", () => {
  const repo = makePrimaryRepo({ files: SURVIVORS });
  const lane = openAndMergeLane(repo, Object.fromEntries(E12_REPORTS.map((p) => [p, `${p}\n`])));
  for (const p of E12_REPORTS) assert.ok(isTracked(repo, p), `fixture: ${p} tracked on main`);
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  for (const p of E12_REPORTS) {
    assert.ok(!isTracked(repo, p), `${p} must no longer be tracked on main`);
    assert.ok(!fs.existsSync(path.join(repo, p)), `${p} must be gone from the primary working tree`);
  }
  for (const p of Object.keys(SURVIVORS)) assert.ok(isTracked(repo, p), `${p} must still be tracked (no ticket-id token)`);

  const commits = commitsSince(repo, before);
  const removing = commits.filter((c) => E12_REPORTS.some((p) => deletes(c, p)));
  assert.equal(removing.length, 1, `one commit of this run removes the reports: ${JSON.stringify(commits)}`);
  for (const p of E12_REPORTS) assert.ok(deletes(removing[0], p), `the removing commit deletes ${p}`);
  // The lane close already commits tasks.md here, so the removal joins that commit.
  assert.ok(
    removing[0].changes.some(([, p]) => p === "tasks.md"),
    `the removal goes into the lane-close commit (which records tasks.md): ${JSON.stringify(removing[0])}`,
  );
  assert.notEqual(removing[0].subject, OWN_COMMIT_MSG, "no commit of its own when the lane close commits");

  assert.deepEqual(removedLine(r.stdout, 3, "e12", "main"), [...E12_REPORTS].sort(), `e547.removed-line: ${r.stdout}`);
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e12-login"));
  assert.equal(git(repo, ["status", "--porcelain"]).trim(), "", "the primary checkout is left clean");
});

test("S2 (untracked ledger): with tasks.md and .current/ git-ignored, the removal is a commit of its own on main", () => {
  const repo = makePrimaryRepo({ gitignore: ".current/\ntasks.md\n", files: SURVIVORS });
  const lane = openAndMergeLane(repo, Object.fromEntries(E12_REPORTS.map((p) => [p, `${p}\n`])));
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  for (const p of E12_REPORTS) assert.ok(!isTracked(repo, p), `${p} must no longer be tracked on main`);
  for (const p of Object.keys(SURVIVORS)) assert.ok(isTracked(repo, p), `${p} must still be tracked`);

  const commits = commitsSince(repo, before);
  assert.equal(commits.length, 1, `exactly one commit — the removal (no lane-close commit is possible): ${JSON.stringify(commits)}`);
  assert.equal(commits[0].subject, OWN_COMMIT_MSG, "e547.own-commit-msg");
  assert.deepEqual(
    commits[0].changes.map(([s, p]) => `${s} ${p}`).sort(),
    E12_REPORTS.map((p) => `D ${p}`).sort(),
    "the own commit holds exactly the three removals",
  );
  assert.deepEqual(removedLine(r.stdout, 3, "e12", "main"), [...E12_REPORTS].sort(), `e547.removed-line: ${r.stdout}`);
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e12-login"));
});

// ---------------------------------------------------------------------------
// S3 — nothing to remove is not a failure.
// ---------------------------------------------------------------------------

test("S3: no report named with the ticket id — exit 0, worktree removed, nothing removed", () => {
  const repo = makePrimaryRepo({ files: SURVIVORS });
  const lane = openAndMergeLane(repo);
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.ok(!fs.existsSync(lane), "the worktree is removed as before");
  assert.ok(!branchExists(repo, "feat/e12-login"), "the branch is deleted as before");
  assert.doesNotMatch(r.stdout, /tracked report\(s\)/, "an empty removal set prints nothing");
  for (const p of Object.keys(SURVIVORS)) assert.ok(isTracked(repo, p), `${p} must still be tracked`);
  assert.ok(
    commitsSince(repo, before).every((c) => c.subject !== OWN_COMMIT_MSG && !c.changes.some(([s]) => s === "D")),
    "no removal commit and no deletion",
  );
});

// ---------------------------------------------------------------------------
// S3a — a re-run of an already closed lane still removes the reports.
// ---------------------------------------------------------------------------

test("S3a: a re-run after an earlier run committed the lane close removes a still-tracked report in a commit of its own", () => {
  const repo = makePrimaryRepo({ files: SURVIVORS });
  const lane = openAndMergeLane(repo, { "qa_reports/review_T-E12-01.md": "first\n" });

  // First run: the lane close is committed, then `git worktree remove` (never --force)
  // refuses over an untracked, not-ignored leftover, so the lane stays open.
  const stray = path.join(lane, "stray-untracked.txt");
  writeFile(stray, "leftover\n");
  const first = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.notEqual(first.status, 0, `fixture: the first run must stop at the worktree removal: ${first.stdout}`);
  assert.ok(fs.existsSync(lane), "fixture: worktree still present after the first run");
  assert.match(fs.readFileSync(path.join(repo, "tasks.md"), "utf-8"), /lane_closed: ticket=e12/, "fixture: the lane close was committed");
  fs.rmSync(stray);

  // The report is (again) tracked on main when the re-run starts.
  writeFile(path.join(repo, "qa_reports", "review_T-E12-01.md"), "edited on main after the close\n");
  git(repo, ["add", "--", "qa_reports/review_T-E12-01.md"]);
  git(repo, ["commit", "-m", "main still carries the report"]);
  assert.ok(isTracked(repo, "qa_reports/review_T-E12-01.md"));
  const before = head(repo);

  const second = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(second.status, 0, `stderr=${second.stderr}`);
  assert.match(second.stdout, /lane e12 already recorded under tasks\.md ## Closed Lanes, skipping the close writeback/, "fixture: this is the already-closed re-run");

  assert.ok(!isTracked(repo, "qa_reports/review_T-E12-01.md"), "the re-run removes the report on main");
  const commits = commitsSince(repo, before);
  const removing = commits.filter((c) => deletes(c, "qa_reports/review_T-E12-01.md"));
  assert.equal(removing.length, 1, `one commit removes it: ${JSON.stringify(commits)}`);
  assert.equal(removing[0].subject, OWN_COMMIT_MSG, "the re-run makes no lane-close commit, so the removal is a commit of its own");
  for (const p of Object.keys(SURVIVORS)) assert.ok(isTracked(repo, p), `${p} must still be tracked`);
  assert.deepEqual(removedLine(second.stdout, 1, "e12", "main"), ["qa_reports/review_T-E12-01.md"], `e547.removed-line: ${second.stdout}`);
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e12-login"));
});

// ---------------------------------------------------------------------------
// S4 — the instructions no longer say finish keeps the reports.
// ---------------------------------------------------------------------------

test("S4: coord-03 and both agc check symlink warnings no longer say finish copies the reports; the no-symlink rule stays", () => {
  const coord03 = fs.readFileSync(path.join(ROOT, "content", "coord-03-core-fallback.md"), "utf-8");
  const iOb = coord03.indexOf("**Worktree bootstrap obligation**");
  assert.ok(iOb >= 0, "the Worktree bootstrap obligation paragraph exists");
  const para = coord03.slice(iOb, coord03.indexOf("\n\n", iOb));

  // e547.coord03-17, byte for byte.
  assert.ok(
    para.includes(
      "An untracked (gitignored) one stays a real directory in the worktree (`mkdir -p` it there when absent); a lane worktree is torn down only by `agc feature finish`, never by a hand-run `git worktree remove`.",
    ),
    "coord-03 keeps: real directory in the worktree, and only agc feature finish removes a lane worktree",
  );
  assert.ok(para.includes("do NOT symlink `qa_reports/`, `review_reports/` or `specs/` back to primary"), "the no-symlink rule stays");
  assert.ok(!/harvest/i.test(para), "coord-03 must not say finish harvests or copies the evidence");
  assert.ok(!coord03.includes("harvests git-ignored evidence into primary"), "the old clause is gone from the whole file");

  // Both `agc check` warnings end with e547.check-warning-tail.
  const src = fs.readFileSync(AGC_INIT, "utf-8");
  const tail = "replace it with a real directory in the worktree: evidence must be written inside the worktree itself while the lane runs\\n`";
  const dangling = src.indexOf("is a symlink that does not resolve to anything (dangling) in a linked git worktree");
  const outside = src.indexOf("is a symlink that resolves outside this linked git worktree");
  assert.ok(dangling >= 0 && outside >= 0, "both warnings exist");
  for (const [name, at] of [["dangling", dangling], ["outside", outside]]) {
    const line = src.slice(at, src.indexOf("\n", at));
    assert.ok(line.endsWith(tail), `${name} warning ends with the new tail: ${line}`);
    assert.ok(!/harvest/.test(line), `${name} warning must not say finish harvests the evidence`);
  }
  assert.ok(!src.includes("`agc feature finish` harvests git-ignored evidence into the primary checkout"), "the old warning tail is gone");
});
