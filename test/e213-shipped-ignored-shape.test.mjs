// Coded by @qa-engineer
// Tests for `agc feature finish <ticket> --shipped` where root tasks.md and .current/ are
// both git-ignored (specs/e213-shipped-ignored-shape.md AC1-AC17; E213, E214, E216):
// the command must not fail on the ignored tasks.md nor delete ignored evidence with the
// worktree. AC14/AC15 (once the E216 --abandoned `moved` line fix) now pin E565: --abandoned
// neither copies nor moves a report; a tracked one is deleted on the kept branch. Each file owns its helpers (match e180's); test names carry the AC number.
// Rationale: specs/e260f-comment-rationale.md (test/e213-shipped-ignored-shape.test.mjs).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

// ---------------------------------------------------------------------------
// Cleanup registry (test/agc-feature-lifecycle.test.mjs precedent).
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// git / agc helpers, same shape as test/e180-abandoned-harvest.test.mjs's.
// ---------------------------------------------------------------------------
function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf-8" });
}
function gitTry(cwd, args) {
  try {
    return { status: 0, stdout: git(cwd, args), stderr: "" };
  } catch (err) {
    return {
      status: typeof err.status === "number" ? err.status : 1,
      stdout: String(err.stdout ?? ""),
      stderr: String(err.stderr ?? ""),
    };
  }
}
function branchExists(repoRoot, branch) {
  return gitTry(repoRoot, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).status === 0;
}

function makePrimaryRepo(opts = {}) {
  const repo = mkTmp("e213-shipped-ignored-primary-");
  git(repo, ["init", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  if (opts.gitignore !== undefined) {
    fs.writeFileSync(path.join(repo, ".gitignore"), opts.gitignore);
  }
  if (opts.extraFiles) {
    for (const [rel, content] of Object.entries(opts.extraFiles)) {
      const abs = path.join(repo, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content);
    }
  }
  fs.writeFileSync(path.join(repo, "README.md"), "# scratch fixture\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-m", "init"]);
  return repo;
}

function runAgc(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
}

function mergeLane(repo, branch) {
  git(repo, ["merge", "--no-ff", "-m", `merge ${branch}`, branch]);
}

// `.current/history/<bucket>/` bucket format (lanePaths.resolveHistoryBucket
// precedent, mirrored in test/e180-abandoned-harvest.test.mjs).
function historyBucket(now = new Date()) {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Literal-substring-safe regex builder for exact Copy/Strings assertions.
function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function writeFile(abs, content) {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

// Commits `.current/<ticket>/` on the lane's own branch. AC1 uses this shape
// to test the git-ignored tasks.md line on its own, apart from the separate
// untracked-.current/ copy message that AC2 tests: `tracked` then reads true
// from the primary's own perspective after the merge, and the close step
// takes the `git mv` branch instead of the plain file-copy branch.
function commitLaneCurrentDir(lanePath, ticketId) {
  git(lanePath, ["add", "-f", "--", `.current/${ticketId}`]);
  git(lanePath, ["commit", "-m", `track .current/${ticketId}/`]);
}

// A pre-commit hook that unconditionally fails every commit made against
// this repo from this point on — used once, right before the call under
// test, in a repo whose earlier fixture-setup commits have already landed.
function installFailingPreCommitHook(repo) {
  const hookPath = path.join(repo, ".git", "hooks", "pre-commit");
  fs.mkdirSync(path.dirname(hookPath), { recursive: true });
  fs.writeFileSync(hookPath, "#!/bin/sh\nexit 1\n");
  fs.chmodSync(hookPath, 0o755);
}
function removePreCommitHook(repo) {
  fs.rmSync(path.join(repo, ".git", "hooks", "pre-commit"), { force: true });
}

function readTasksMd(repo) {
  return fs.readFileSync(path.join(repo, "tasks.md"), "utf-8");
}

// ============================================================================
// Root tasks.md is git-ignored: the lane-close pointer is written to the
// file directly, with no `git add`. (AC1-AC5, E213)
// ============================================================================

test("AC1: tasks.md git-ignored — fs-only pointer write, no git add, fsonly-line once", () => {
  const repo = makePrimaryRepo({ gitignore: "tasks.md\n" });
  const lane = path.join(mkTmp("e213t1-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t1-tasks-fsonly", "--path", lane]).status, 0);
  // Committed .current/<ticket>/ isolates this test from the separate,
  // always-fires untracked-.current/ advisory (that's AC2's own point).
  commitLaneCurrentDir(lane, "e213t1");
  mergeLane(repo, "feat/e213t1-tasks-fsonly");

  const r = runAgc(repo, ["finish", "e213t1", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  // The spec's exact message for a git-ignored tasks.md, printed exactly
  // once. (Copy / Strings e213.tasks-fsonly-line)
  const fsonly =
    /agc feature finish — tasks\.md is git-ignored here: wrote the lane-close pointer to it directly \(fs write, not committed\)/g;
  const matches = r.stdout.match(fsonly) ?? [];
  assert.equal(matches.length, 1, `expected the fsonly-line exactly once, got: ${r.stdout}`);

  // `git add -- tasks.md` was never attempted: tasks.md stays untracked.
  assert.equal(
    gitTry(repo, ["ls-files", "--error-unmatch", "--", "tasks.md"]).status,
    1,
    "tasks.md must remain untracked — git add was never attempted for an ignored path",
  );
  const text = readTasksMd(repo);
  assert.match(text, /## Closed Lanes/);
  assert.match(text, /lane_closed: ticket=e213t1/, "the pointer must still be written by a plain fs write");

  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t1-tasks-fsonly"));
});

test("AC2: tasks.md git-ignored + untracked .current/ harvest — both advisories fire in mutation order", () => {
  const repo = makePrimaryRepo({ gitignore: "tasks.md\n" });
  const lane = path.join(mkTmp("e213t2-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t2-both-advisories", "--path", lane]).status, 0);
  // Default `.current/<ticket>/` (base-sha only) is untracked, never committed
  // on the branch — the fs-copy harvest branch fires independently of tasks.md.
  mergeLane(repo, "feat/e213t2-both-advisories");

  const r = runAgc(repo, ["finish", "e213t2", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  const fsonlyIdx = r.stdout.indexOf(
    "agc feature finish — tasks.md is git-ignored here: wrote the lane-close pointer to it directly (fs write, not committed)",
  );
  const harvestIdx = r.stdout.indexOf("agc feature finish — harvested untracked .current/e213t2/ into .current/history/");
  assert.ok(fsonlyIdx >= 0, `fsonly-line missing: ${r.stdout}`);
  assert.ok(harvestIdx >= 0, `harvest line missing: ${r.stdout}`);
  assert.ok(fsonlyIdx < harvestIdx, "the tasks.md fs-write must be mutated (and so printed) before the .current/ harvest");

  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t2-both-advisories"));
});

test("AC3: tasks.md git-ignored + zero-write .current/ — nocommit-line replaces the recorded-lane line, no harvest line", () => {
  const repo = makePrimaryRepo({ gitignore: "tasks.md\n" });
  const lane = path.join(mkTmp("e213t3-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t3-zero-write", "--path", lane]).status, 0);
  // Remove .current/<ticket>/ entirely (the AC9-ZEROWRITE shape this spec's
  // AC3 explicitly reuses) so no fs harvest applies at all.
  fs.rmSync(path.join(lane, ".current", "e213t3"), { recursive: true, force: true });
  mergeLane(repo, "feat/e213t3-zero-write");

  const r = runAgc(repo, ["finish", "e213t3", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, /harvested untracked \.current/, "nothing exists to harvest — no harvest line");
  assert.doesNotMatch(r.stdout, /recorded lane e213t3 under/, "the plain recorded-lane line must be replaced, not just supplemented");
  // The spec's exact message when nothing was committed, verbatim.
  // (Copy / Strings e213.tasks-nocommit-line)
  assert.match(
    r.stdout,
    /agc feature finish — lane e213t3 closed with no primary commit \(nothing here is git-tracked: tasks\.md and \.current\/e213t3\/ are both git-ignored\) — the fs-only writes above are this lane's only durable record/,
  );

  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t3-zero-write"));
});

test("AC4: tasks.md NOT git-ignored — neither new E213 line ever prints (byte-for-byte unchanged shape)", () => {
  const repo = makePrimaryRepo(); // no .gitignore — tasks.md is the ordinary tracked/untracked-but-not-ignored default
  const lane = path.join(mkTmp("e213t4-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t4-tasks-tracked", "--path", lane]).status, 0);
  mergeLane(repo, "feat/e213t4-tasks-tracked");

  const r = runAgc(repo, ["finish", "e213t4", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, /is git-ignored here: wrote the lane-close pointer/);
  assert.doesNotMatch(r.stdout, /closed with no primary commit/);
  assert.match(r.stdout, /recorded lane e213t4 under tasks\.md ## Closed Lanes/);
  // The existing add+commit path still runs: tasks.md IS tracked afterward.
  assert.equal(gitTry(repo, ["ls-files", "--error-unmatch", "--", "tasks.md"]).status, 0);

  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t4-tasks-tracked"));
});

test("AC5: a later step failing after a successful untracked harvest leaves no stale harvest line in stdout; re-run is safe", () => {
  const repo = makePrimaryRepo(); // tasks.md untracked-but-NOT-ignored — it gets `git add`ed, then committed
  const lane = path.join(mkTmp("e213t5-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t5-later-fail", "--path", lane]).status, 0);
  // Default untracked .current/<ticket>/ (base-sha only) — the fs-copy
  // harvest branch fires and succeeds BEFORE the commit step below fails.
  mergeLane(repo, "feat/e213t5-later-fail");

  installFailingPreCommitHook(repo);
  try {
    const first = runAgc(repo, ["finish", "e213t5", "--shipped"]);
    assert.notEqual(first.status, 0, "the forced pre-commit hook failure must fail the run");
    assert.equal(first.stdout, "", "every buffered advisory line — including the harvest line for the mutation that already succeeded — must be withheld, not just the commit-dependent one, until the whole step durably succeeds");
    assert.match(first.stderr, /git commit on main failed/);
    assert.match(first.stderr, /lane close not applied, worktree and branch left in place \(re-running finish is safe\)/);

    // Rollback must actually hold: no leftover history dir, tasks.md pointer
    // absent, worktree and branch both still present.
    const bucket = historyBucket();
    assert.ok(
      !fs.existsSync(path.join(repo, ".current", "history", bucket, "e213t5")),
      "a rolled-back harvest must leave no .current/history/ directory behind",
    );
    assert.doesNotMatch(fs.existsSync(path.join(repo, "tasks.md")) ? readTasksMd(repo) : "", /lane_closed: ticket=e213t5/);
    assert.ok(fs.existsSync(lane), "the worktree must be left in place after the rolled-back close");
    assert.ok(branchExists(repo, "feat/e213t5-later-fail"));
  } finally {
    removePreCommitHook(repo);
  }

  // "re-running finish is safe" — the retry must actually complete cleanly,
  // now printing the harvest line it withheld on the failing run.
  const second = runAgc(repo, ["finish", "e213t5", "--shipped"]);
  assert.equal(second.status, 0, `stderr=${second.stderr}`);
  assert.match(second.stdout, /harvested untracked \.current\/e213t5\//);
  assert.match(second.stdout, /recorded lane e213t5 under tasks\.md ## Closed Lanes/);
  assert.ok(!fs.existsSync(lane));
});

// ============================================================================
// `--shipped` used to copy git-ignored evidence to the primary checkout before
// the worktree is removed (E214, AC16, AC17). Since E547 it no longer copies
// qa_reports/ or review_reports/, and since E564 (docs/tickets/E564.md S5) it no
// longer copies specs/ either: nothing reads a merged lane's reports or specs, so
// they go with the worktree. AC6-AC12, AC16 and AC17 are re-pinned to that.
// ============================================================================

// No harvest line may name a report directory (E547 S1) or specs/ (E564 S5).
const REPORT_HARVEST_LINE = /harvested git-ignored evidence (qa_reports|review_reports)\//;
const SPECS_HARVEST_LINE = /harvested git-ignored evidence specs\//;

test("AC6: git-ignored qa_reports/, review_reports/ (E547) and specs/ (E564) are not copied at any depth", () => {
  const repo = makePrimaryRepo({ gitignore: "/qa_reports/\n/review_reports/\n/specs/\n" });
  const lane = path.join(mkTmp("e213t6-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t6-recursive-harvest", "--path", lane]).status, 0);

  writeFile(path.join(lane, "qa_reports", "top.md"), "qa top\n");
  writeFile(path.join(lane, "qa_reports", "sub", "deep", "nested.md"), "qa nested\n");
  writeFile(path.join(lane, "review_reports", "unrelated-name.md"), "review evidence\n");
  writeFile(path.join(lane, "specs", "sub", "e213t6-spec.md"), "spec evidence\n");
  mergeLane(repo, "feat/e213t6-recursive-harvest");

  const r = runAgc(repo, ["finish", "e213t6", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE, "no report file is harvested any more — reports go with the worktree");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "the primary checkout gains no qa_reports/ (no archive/<lane>/ copy)");
  assert.ok(!fs.existsSync(path.join(repo, "review_reports")), "the primary checkout gains no review_reports/");
  // E564 S5: specs/ goes with the worktree too, nested files included.
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE, "no spec file is harvested any more");
  assert.ok(!fs.existsSync(path.join(repo, "specs")), "the primary checkout gains no specs/ (no archive/<lane>/ copy)");

  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t6-recursive-harvest"));
});

test("AC7: an evidence dir symlinked outside the worktree gets no primary copy", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e213t7-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t7-symlinked-outside", "--path", lane]).status, 0);

  // The symlink is committed on the lane branch so it is tracked; otherwise
  // `git worktree remove` (never --force) refuses over it as untracked content.
  const outside = mkTmp("e213t7-outside-evidence-");
  fs.symlinkSync(outside, path.join(lane, "qa_reports"));
  git(lane, ["add", "-A"]);
  git(lane, ["commit", "-m", "bootstrap: symlink qa_reports outside the worktree"]);
  fs.writeFileSync(path.join(lane, "qa_reports", "linked.md"), "linked evidence\n");
  mergeLane(repo, "feat/e213t7-symlinked-outside");

  const r = runAgc(repo, ["finish", "e213t7", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, /harvested git-ignored evidence/, "nothing under a linked report dir is copied");
  assert.ok(fs.lstatSync(path.join(repo, "qa_reports")).isSymbolicLink(), "the merged-in symlink is the primary's own qa_reports/ (nothing was copied over it)");
  assert.ok(fs.existsSync(path.join(outside, "linked.md")), "the file's true (outside) location still holds it");
  assert.ok(!fs.existsSync(lane));
});

test("AC8: a differing primary qa_reports/archive/<lane>/ file no longer refuses — finish completes and leaves it untouched (E547)", () => {
  const repo = makePrimaryRepo({ gitignore: "/qa_reports/\n/review_reports/\n" });
  const lane = path.join(mkTmp("e213t8-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t8-conflict-differs", "--path", lane]).status, 0);
  writeFile(path.join(lane, "qa_reports", "conflict.md"), "lane content\n");
  writeFile(path.join(lane, "review_reports", "safe.md"), "safe review content\n");
  // An archive folder an earlier finish made: out of scope, never touched.
  writeFile(path.join(repo, "qa_reports", "archive", "e213t8", "conflict.md"), "DIFFERENT primary content\n");
  mergeLane(repo, "feat/e213t8-conflict-differs");

  const r = runAgc(repo, ["finish", "e213t8", "--shipped"]);
  assert.equal(r.status, 0, `report files are not harvested, so they cannot collide: stderr=${r.stderr}`);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/);
  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE);
  assert.equal(
    fs.readFileSync(path.join(repo, "qa_reports", "archive", "e213t8", "conflict.md"), "utf-8"),
    "DIFFERENT primary content\n",
    "the older archive file must be left as it was",
  );
  assert.ok(!fs.existsSync(path.join(repo, "review_reports")), "review_reports/ is not copied either");
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t8-conflict-differs"));
});

test("AC9: a differing specs/archive/<lane>/ file no longer refuses — finish completes and leaves it untouched (E564)", () => {
  const repo = makePrimaryRepo({ gitignore: "/specs/\n" });
  const lane = path.join(mkTmp("e213t9-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t9-conflict-specs", "--path", lane]).status, 0);
  writeFile(path.join(lane, "specs", "conflict.md"), "lane content\n");
  // An archive folder an earlier finish made: out of scope, never touched.
  writeFile(path.join(repo, "specs", "archive", "e213t9", "conflict.md"), "DIFFERENT primary content\n");
  mergeLane(repo, "feat/e213t9-conflict-specs");

  const r = runAgc(repo, ["finish", "e213t9", "--shipped"]);
  assert.equal(r.status, 0, `specs are not harvested, so they cannot collide: stderr=${r.stderr}`);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/);
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE);
  assert.equal(
    fs.readFileSync(path.join(repo, "specs", "archive", "e213t9", "conflict.md"), "utf-8"),
    "DIFFERENT primary content\n",
    "the older archive file must be left as it was",
  );
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t9-conflict-specs"));
});

test("AC10: an untracked-but-not-ignored file is left to git's own refusal; an ignored report sibling is not copied (E547)", () => {
  const repo = makePrimaryRepo({ gitignore: "qa_reports/ignored-*.md\n" }); // pattern-scoped — qa_reports/ itself is NOT ignored
  const lane = path.join(mkTmp("e213t10-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t10-plain-untracked", "--path", lane]).status, 0);
  writeFile(path.join(lane, "qa_reports", "ignored-evidence.md"), "at risk\n");
  writeFile(path.join(lane, "qa_reports", "plain-not-ignored.md"), "plain untracked\n");
  assert.equal(
    gitTry(lane, ["check-ignore", "-q", "--", "qa_reports/plain-not-ignored.md"]).status,
    1,
    "sanity: the plain sibling file must genuinely not be ignored",
  );
  mergeLane(repo, "feat/e213t10-plain-untracked");

  const r = runAgc(repo, ["finish", "e213t10", "--shipped"]);
  assert.notEqual(r.status, 0, "git worktree remove must still refuse over the non-ignored leftover");
  assert.match(r.stderr, /modified or untracked/i);
  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE, "the ignored report is not copied to the primary checkout");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports", "archive")), "no qa_reports/archive/ in the primary checkout");
  assert.ok(fs.existsSync(lane), "the worktree must be left in place — git itself refused the removal");
  assert.ok(fs.existsSync(path.join(lane, "qa_reports", "plain-not-ignored.md")));

  gitTry(repo, ["worktree", "remove", "--force", lane]); // cleanup: git refused the removal above (e180 AC5)
});

test("AC11: no files under any evidence dir — no harvest attempted, nothing errors", () => {
  const repo = makePrimaryRepo({ gitignore: "/qa_reports/\n/review_reports/\n/specs/\n" });
  const lane = path.join(mkTmp("e213t11-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t11-no-evidence", "--path", lane]).status, 0);
  // qa_reports/ and specs/ absent entirely; review_reports/ present but empty.
  fs.mkdirSync(path.join(lane, "review_reports"), { recursive: true });
  mergeLane(repo, "feat/e213t11-no-evidence");

  const r = runAgc(repo, ["finish", "e213t11", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stdout, /harvested git-ignored evidence/);
  assert.doesNotMatch(r.stdout, /tracked report\(s\)/, "nothing is tracked, so nothing is removed and no removal line prints");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")));
  assert.ok(!fs.existsSync(path.join(repo, "review_reports")));
  assert.ok(!fs.existsSync(path.join(repo, "specs")));
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e213t11-no-evidence"));
});

// ============================================================================
// AC12 — the adopter-shaped workspace, end-to-end
// (specs/e73-adopter-acceptance-2026-09-27.md Run A/A').
// ============================================================================

test("AC12: the adopter-shaped workspace — .current/ harvested, reports (E547) and specs (E564) left with the worktree", () => {
  const repo = makePrimaryRepo({
    gitignore: ".current/\ntasks.md\n/qa_reports/\n/review_reports/\n/specs/\n",
  });
  const lane = path.join(mkTmp("e213t12-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t12-adopter-shape", "--path", lane]).status, 0);

  writeFile(path.join(lane, "qa_reports", "review_T01.md"), "qa evidence\n");
  writeFile(path.join(lane, "review_reports", "review_T01.md"), "review evidence\n");
  // AC17's recursion requirement — a nested specs/<subdir>/<file>.
  writeFile(path.join(lane, "specs", "sub", "e213t12-shipped-ignored-shape.md"), "spec evidence\n");
  mergeLane(repo, "feat/e213t12-adopter-shape");

  const r = runAgc(repo, ["finish", "e213t12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.match(r.stdout, /tasks\.md is git-ignored here: wrote the lane-close pointer to it directly/);
  assert.match(r.stdout, /harvested untracked \.current\/e213t12\/ into \.current\/history\//);
  assert.match(r.stdout, /lane e213t12 closed with no primary commit/);
  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE, "reports are not harvested (E547)");
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE, "specs are not harvested (E564)");

  const bucket = historyBucket();
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "no qa_reports/archive/e213t12/ in the primary checkout");
  assert.ok(!fs.existsSync(path.join(repo, "review_reports")), "no review_reports/archive/e213t12/ in the primary checkout");
  assert.ok(!fs.existsSync(path.join(repo, "specs")), "no specs/archive/e213t12/ in the primary checkout");
  assert.ok(fs.existsSync(path.join(repo, ".current", "history", bucket, "e213t12", "base-sha")));
  const text = readTasksMd(repo);
  assert.match(text, /lane_closed: ticket=e213t12/);

  assert.ok(!fs.existsSync(lane), "the worktree must be removed");
  assert.ok(!branchExists(repo, "feat/e213t12-adopter-shape"), "the branch must be deleted (--shipped, unlike --abandoned, which keeps it)");
});

// ============================================================================
// `--abandoned` (AC14, AC15; E216 re-pinned by E565): no report is copied to the primary
// checkout or moved inside the lane, so no `moved` line of either shape prints.
// ============================================================================

test("AC14: --abandoned neither copies nor moves a git-ignored report — no harvest line, no moved line (E565)", () => {
  const repo = makePrimaryRepo({ gitignore: "qa_reports/\n" });
  const lane = path.join(mkTmp("e213t14-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t14-qualified-move", "--path", lane]).status, 0);
  // A ticket-named report, the kind planAbandonEvidence picks up.
  writeFile(path.join(lane, "qa_reports", "review_e213t14-01.md"), "ignored content\n");

  const r = runAgc(repo, ["finish", "e213t14", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE, "no harvest line (E565)");
  // Neither the qualified (e216.moved-qualified-line) nor the plain moved line prints.
  assert.doesNotMatch(r.stdout, /moved qa_reports\/review_e213t14-01\.md/);
  assert.doesNotMatch(r.stdout, /inside the lane worktree only/);
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "the primary checkout gains no qa_reports/");

  assert.ok(!fs.existsSync(lane), "the ignored report goes with the worktree");
  assert.ok(branchExists(repo, "feat/e213t14-qualified-move"));
});

test("AC15: --abandoned deletes a tracked report on the kept branch and prints no moved line (E565)", () => {
  const repo = makePrimaryRepo(); // no .gitignore — the file below is tracked
  const lane = path.join(mkTmp("e213t15-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t15-plain-move", "--path", lane]).status, 0);
  writeFile(path.join(lane, "qa_reports", "review_e213t15-01.md"), "tracked content\n");
  git(lane, ["add", "-f", "qa_reports/review_e213t15-01.md"]);
  git(lane, ["commit", "-m", "track evidence"]);

  const r = runAgc(repo, ["finish", "e213t15", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE, "a tracked file is never harvested");
  assert.doesNotMatch(r.stdout, /moved qa_reports\/review_e213t15-01\.md/, "no moved line (E565)");
  // git cat-file -e exits 128 with "path ... does not exist in ..." for a path absent from an
  // existing ref; the message tells a deleted file apart from an unresolvable ref.
  const reportProbe = gitTry(repo, ["cat-file", "-e", "refs/heads/feat/e213t15-plain-move:qa_reports/review_e213t15-01.md"]);
  assert.equal(reportProbe.status, 128, "the tracked report is deleted on the kept branch");
  assert.match(reportProbe.stderr, /does not exist in/, `the path is absent, not the ref: ${reportProbe.stderr}`);
  assert.ok(
    !git(repo, ["ls-tree", "-r", "--name-only", "refs/heads/feat/e213t15-plain-move"]).includes("abandoned/"),
    "no abandoned/ path on the branch",
  );

  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e213t15-plain-move"));
});

// ============================================================================
// AC16 — an identical specs/archive/<lane>/ file an earlier finish made is left alone (E564).
// ============================================================================

test("AC16: an identical specs/archive/<lane>/ file from an earlier finish is left as it was and nothing is harvested (E564)", () => {
  const repo = makePrimaryRepo({ gitignore: "/specs/\n" });
  const lane = path.join(mkTmp("e213t16-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t16-specs-harvest", "--path", lane]).status, 0);
  writeFile(path.join(lane, "specs", "e213t16-shipped-ignored-shape.md"), "spec content\n");
  // An archive file an earlier finish made (out of scope for E564): left untouched.
  writeFile(path.join(repo, "specs", "archive", "e213t16", "e213t16-shipped-ignored-shape.md"), "spec content\n");
  mergeLane(repo, "feat/e213t16-specs-harvest");

  const r = runAgc(repo, ["finish", "e213t16", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/, "an earlier archive file never makes finish refuse");
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE, "specs are not harvested (E564)");
  assert.equal(
    fs.readFileSync(path.join(repo, "specs", "archive", "e213t16", "e213t16-shipped-ignored-shape.md"), "utf-8"),
    "spec content\n",
  );
  assert.ok(!fs.existsSync(lane));
});

// ============================================================================
// AC17 — symlinks under git-ignored specs/ and qa_reports/: since E564 nothing is harvested,
// so a resolving link is not copied and a dangling one no longer refuses.
// ============================================================================

test("AC17a: a resolving symlink under specs/ or qa_reports/ is not copied — the primary checkout gains no file and no link (E547, E564)", () => {
  const repo = makePrimaryRepo({ gitignore: "/qa_reports/\n/specs/\n" });
  const lane = path.join(mkTmp("e213t17a-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t17a-symlink-deref", "--path", lane]).status, 0);
  writeFile(path.join(lane, "specs", "real.md"), "real content\n");
  // A symlink INSIDE the walked tree whose target exists. (E207)
  fs.symlinkSync(path.join(lane, "specs", "real.md"), path.join(lane, "specs", "link-to-real.md"));
  writeFile(path.join(lane, "qa_reports", "real.md"), "qa content\n");
  fs.symlinkSync(path.join(lane, "qa_reports", "real.md"), path.join(lane, "qa_reports", "link-to-real.md"));
  mergeLane(repo, "feat/e213t17a-symlink-deref");

  const r = runAgc(repo, ["finish", "e213t17a", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE, "a spec symlink is not harvested (E564)");
  assert.doesNotMatch(r.stdout, REPORT_HARVEST_LINE, "a report symlink is not harvested either");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "the primary checkout gains no qa_reports/");
  assert.ok(!fs.existsSync(path.join(repo, "specs")), "the primary checkout gains no specs/ — so never a link back into the removed worktree (E207)");
  assert.ok(!fs.existsSync(lane));
});

test("AC17b: a dangling symlink under git-ignored specs/ no longer refuses — nothing is harvested, finish completes (E564)", () => {
  const repo = makePrimaryRepo({ gitignore: "/specs/\n" });
  const lane = path.join(mkTmp("e213t17b-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e213t17b-symlink-dangling", "--path", lane]).status, 0);
  writeFile(path.join(lane, "specs", "safe.md"), "safe content\n");
  fs.symlinkSync("/nonexistent/path/e213t17b-does-not-exist", path.join(lane, "specs", "dangling.md"));
  mergeLane(repo, "feat/e213t17b-symlink-dangling");

  const r = runAgc(repo, ["finish", "e213t17b", "--shipped"]);
  assert.equal(r.status, 0, `specs/ is not walked any more, so a dangling link cannot refuse: stderr=${r.stderr}`);
  assert.doesNotMatch(r.stderr, /found unresolvable symlink/);
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE);
  assert.ok(!fs.existsSync(path.join(repo, "specs")), "nothing under specs/ reaches the primary checkout");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(!branchExists(repo, "feat/e213t17b-symlink-dangling"));
});
