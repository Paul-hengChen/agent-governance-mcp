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
    }
  }
});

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
  const repo = mkTmp("e180-abandoned-harvest-primary-");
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

function historyBucket(now = new Date()) {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const EVIDENCE_HARVEST_LINE = /harvested git-ignored evidence/;
const MOVED_LINE = /moved [^\n]* -> [^\n]*abandoned\//;

test("AC1: an untracked, git-ignored report is neither copied to primary nor moved — it goes with the worktree (E565)", () => {
  const repo = makePrimaryRepo({ gitignore: "qa_reports/\nreview_reports/\n" });
  const lane = path.join(mkTmp("e180d1-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d1-evidence-harvest", "--path", lane]).status, 0);

  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.mkdirSync(path.join(lane, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D1-01.md"), "qa evidence\n");
  fs.writeFileSync(path.join(lane, "review_reports", "review_T-E180D1-02.md"), "review evidence\n");

  const r = runAgc(repo, ["finish", "e180d1", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, EVIDENCE_HARVEST_LINE, "no harvest line");
  assert.doesNotMatch(r.stdout, MOVED_LINE, "no moved line");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "the primary checkout gains no qa_reports/");
  assert.ok(!fs.existsSync(path.join(repo, "review_reports")), "the primary checkout gains no review_reports/");
  assert.ok(!fs.existsSync(lane), "the worktree is removed — the git-ignored reports go with it");
  assert.ok(branchExists(repo, "feat/e180d1-evidence-harvest"), "abandoned lanes keep their branch");
});

test("AC2: an evidence dir symlinked outside the worktree gets no primary copy and its file is not moved (E565)", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d2-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d2-symlinked-outside", "--path", lane]).status, 0);

  const outside = mkTmp("e180d2-outside-evidence-");
  fs.symlinkSync(outside, path.join(lane, "qa_reports"));
  git(lane, ["add", "-A"]);
  git(lane, ["commit", "-m", "bootstrap: symlink qa_reports outside the worktree"]);

  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D2-01.md"), "linked evidence\n");

  const r = runAgc(repo, ["finish", "e180d2", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, EVIDENCE_HARVEST_LINE);
  assert.doesNotMatch(r.stdout, MOVED_LINE, "an untracked report is never moved (E565)");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "no primary copy must be made");
  assert.equal(
    fs.readFileSync(path.join(outside, "review_T-E180D2-01.md"), "utf-8"),
    "linked evidence\n",
    "the file stays where it was in the outside directory",
  );
  assert.ok(!fs.existsSync(path.join(outside, "abandoned")), "no abandoned/ folder is made in the outside directory");
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d2-symlinked-outside"));
});

test("AC3: a differing primary qa_reports/abandoned/<ticket>/ file an earlier finish made no longer refuses — finish completes and leaves it untouched (E565)", () => {
  const repo = makePrimaryRepo({ gitignore: "qa_reports/\n" });
  const lane = path.join(mkTmp("e180d3-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d3-conflict-differs", "--path", lane]).status, 0);
  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D3-01.md"), "lane content\n");

  fs.mkdirSync(path.join(repo, "qa_reports", "abandoned", "e180d3"), { recursive: true });
  fs.writeFileSync(path.join(repo, "qa_reports", "abandoned", "e180d3", "review_T-E180D3-01.md"), "DIFFERENT primary content\n");

  const r = runAgc(repo, ["finish", "e180d3", "--abandoned"]);
  assert.equal(r.status, 0, `nothing is copied, so nothing can conflict: stderr=${r.stderr}`);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/);
  assert.equal(
    fs.readFileSync(path.join(repo, "qa_reports", "abandoned", "e180d3", "review_T-E180D3-01.md"), "utf-8"),
    "DIFFERENT primary content\n",
    "the earlier primary file is left untouched",
  );
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(branchExists(repo, "feat/e180d3-conflict-differs"));
});

test("AC4: an identical primary qa_reports/abandoned/<ticket>/ file is left as it was and nothing is moved (E565)", () => {
  const repo = makePrimaryRepo({ gitignore: "qa_reports/\n" });
  const lane = path.join(mkTmp("e180d4-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d4-conflict-identical", "--path", lane]).status, 0);
  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D4-01.md"), "same bytes\n");

  fs.mkdirSync(path.join(repo, "qa_reports", "abandoned", "e180d4"), { recursive: true });
  fs.writeFileSync(path.join(repo, "qa_reports", "abandoned", "e180d4", "review_T-E180D4-01.md"), "same bytes\n");

  const r = runAgc(repo, ["finish", "e180d4", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stdout, MOVED_LINE, "no moved line");
  assert.doesNotMatch(r.stdout, EVIDENCE_HARVEST_LINE);
  assert.equal(
    fs.readFileSync(path.join(repo, "qa_reports", "abandoned", "e180d4", "review_T-E180D4-01.md"), "utf-8"),
    "same bytes\n",
  );
  assert.ok(!fs.existsSync(lane), "finishes normally — worktree removed");
  assert.ok(branchExists(repo, "feat/e180d4-conflict-identical"));
});

test("AC5: a plain untracked (non-ignored) report stays where it is and git's worktree removal refuses over it (E565)", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d5-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d5-plain-untracked", "--path", lane]).status, 0);
  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D5-01.md"), "plain untracked\n");

  const r = runAgc(repo, ["finish", "e180d5", "--abandoned"]);
  assert.notEqual(r.status, 0, "git worktree remove must still refuse over the non-ignored leftover");
  assert.match(r.stderr, /modified or untracked/i);
  assert.doesNotMatch(r.stdout, EVIDENCE_HARVEST_LINE);
  assert.doesNotMatch(r.stdout, MOVED_LINE, "the untracked report is not moved");
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "no primary copy must ever be made for this shape");
  assert.equal(fs.readFileSync(path.join(lane, "qa_reports", "review_T-E180D5-01.md"), "utf-8"), "plain untracked\n", "the file stays where it was");
  assert.ok(!fs.existsSync(path.join(lane, "qa_reports", "abandoned")));

  gitTry(repo, ["worktree", "remove", "--force", lane]);
});

test("AC6: a later-step failure and re-run never copy the git-ignored report; the .current harvest converges", () => {
  const repo = makePrimaryRepo({ gitignore: ".current/\nqa_reports/\n" });
  const lane = path.join(mkTmp("e180d6-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d6-idempotent-reharvest", "--path", lane]).status, 0);

  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D6-01.md"), "never copied\n");

  const laneCurrentDir = path.join(lane, ".current", "e180d6");
  const unreadable = path.join(laneCurrentDir, "unreadable.jsonl");
  fs.writeFileSync(unreadable, "cannot read this\n");
  fs.chmodSync(unreadable, 0o000);

  try {
    const first = runAgc(repo, ["finish", "e180d6", "--abandoned"]);
    assert.notEqual(first.status, 0, "the .current harvest must fail on the unreadable file");
    assert.match(first.stderr, /harvest of \.current\/e180d6\/.*failed|EACCES|permission denied/i);
    assert.match(first.stderr, /worktree and branch left in place/i);
    assert.doesNotMatch(first.stdout, EVIDENCE_HARVEST_LINE, "the report is not copied (E565)");
    assert.doesNotMatch(first.stdout, MOVED_LINE, "nor moved");
    assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "the primary checkout gains no qa_reports/");
    assert.ok(fs.existsSync(lane), "the worktree must be left in place after the later failure");
    assert.ok(branchExists(repo, "feat/e180d6-idempotent-reharvest"));

    fs.chmodSync(unreadable, 0o644);
    const second = runAgc(repo, ["finish", "e180d6", "--abandoned"]);
    assert.equal(second.status, 0, `stderr=${second.stderr}`);
    assert.doesNotMatch(second.stdout, EVIDENCE_HARVEST_LINE);
    assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "still no qa_reports/ in primary after the re-run");

    assert.match(second.stdout, /harvested untracked \.current\/e180d6\/ into \.current\/history\//);
    const bucket = historyBucket();
    assert.ok(fs.existsSync(path.join(repo, ".current", "history", bucket, "e180d6", "unreadable.jsonl")), "the fixed file must be re-harvested on the successful re-run");
    assert.ok(!fs.existsSync(lane), "the worktree removal must proceed once the earlier cause is resolved");
    assert.ok(branchExists(repo, "feat/e180d6-idempotent-reharvest"));
  } finally {
    try {
      fs.chmodSync(unreadable, 0o644);
    } catch {
    }
  }
});

test("AC7: an all-untracked .current/<ticket>/ is harvested in full, no exclusions", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d7-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d7-current-harvest", "--path", lane]).status, 0);
  const baseShaBytes = fs.readFileSync(path.join(lane, ".current", "e180d7", "base-sha"));

  const r = runAgc(repo, ["finish", "e180d7", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.match(
    r.stdout,
    /agc feature finish — harvested untracked \.current\/e180d7\/ into \.current\/history\/\d{4}-\d{2}\/e180d7\/ \(fs copy, not committed — this lane never committed \.current\/e180d7\/ on feat\/e180d7-current-harvest, so there was nothing durable to keep;/,
  );

  const bucket = historyBucket();
  const histFile = path.join(repo, ".current", "history", bucket, "e180d7", "base-sha");
  assert.ok(fs.existsSync(histFile), "base-sha must be harvested too — unlike --shipped, --abandoned excludes nothing");
  assert.ok(fs.readFileSync(histFile).equals(baseShaBytes));
  assert.equal(
    gitTry(repo, ["ls-files", "--error-unmatch", "--", `.current/history/${bucket}/e180d7/base-sha`]).status,
    1,
    "the harvested copy must not be committed",
  );
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d7-current-harvest"));
});

test("AC8: a tracked .current/<ticket>/ gets no harvest copy", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d8-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d8-tracked-current", "--path", lane]).status, 0);

  fs.writeFileSync(path.join(lane, ".current", "e180d8", "handoff.md"), "tracked handoff\n");
  git(lane, ["add", "-f", ".current/e180d8/handoff.md"]);
  git(lane, ["commit", "-m", "track lane state"]);

  const r = runAgc(repo, ["finish", "e180d8", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stdout, /harvested untracked \.current/, "tracked content is already durable via the kept branch");

  const bucket = historyBucket();
  assert.ok(!fs.existsSync(path.join(repo, ".current", "history", bucket, "e180d8")), "no history copy must be made");
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d8-tracked-current"));
});

test("AC9: a non-directory blocking the history path refuses before any mutation", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d9-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d9-history-blocked", "--path", lane]).status, 0);

  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D9-01.md"), "should not move\n");

  const bucket = historyBucket();
  fs.mkdirSync(path.join(repo, ".current", "history", bucket), { recursive: true });
  fs.writeFileSync(path.join(repo, ".current", "history", bucket, "e180d9"), "a stray FILE, not a directory\n");

  const r = runAgc(repo, ["finish", "e180d9", "--abandoned"]);
  assert.notEqual(r.status, 0, "must refuse — nothing moved");
  assert.match(
    r.stderr,
    new RegExp(
      escRe(
        `agc feature finish --abandoned: .current/history/${bucket}/e180d9/ already exists in the primary checkout and is not a directory — move it aside first (nothing moved, worktree left in place)`,
      ),
    ),
  );

  assert.equal(
    fs.readFileSync(path.join(repo, ".current", "history", bucket, "e180d9"), "utf-8"),
    "a stray FILE, not a directory\n",
    "the stray file must be untouched",
  );
  assert.ok(fs.existsSync(path.join(lane, "qa_reports", "review_T-E180D9-01.md")), "the unrelated evidence file must not have moved — the refusal precedes it");
  assert.ok(fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d9-history-blocked"));
});

test("AC10: a pre-existing history directory is refreshed by copy-over, never delete", () => {
  const repo = makePrimaryRepo({ gitignore: ".current/\n" });
  const lane = path.join(mkTmp("e180d10-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d10-refresh-copy-over", "--path", lane]).status, 0);

  const bucket = historyBucket();
  const histDir = path.join(repo, ".current", "history", bucket, "e180d10");
  fs.mkdirSync(histDir, { recursive: true });
  fs.writeFileSync(path.join(histDir, "only-history.md"), "history-only survivor\n");
  fs.writeFileSync(path.join(histDir, "handoff.md"), "stale history content\n");

  fs.writeFileSync(path.join(lane, ".current", "e180d10", "handoff.md"), "fresh lane content\n");

  const r = runAgc(repo, ["finish", "e180d10", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stdout, /harvested untracked \.current\/e180d10\/ into \.current\/history\//);

  assert.equal(
    fs.readFileSync(path.join(histDir, "only-history.md"), "utf-8"),
    "history-only survivor\n",
    "a pre-seeded history-only file must survive the re-harvest byte-identical",
  );
  assert.equal(
    fs.readFileSync(path.join(histDir, "handoff.md"), "utf-8"),
    "fresh lane content\n",
    "a same-named file must be refreshed from the lane's current content",
  );
  assert.ok(fs.existsSync(path.join(histDir, "base-sha")), "base-sha (new to the history dir) must also be copied over");
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d10-refresh-copy-over"));
});

test("AC11: a lane with no .current/<ticket>/ at all harvests nothing and errors on nothing", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d11-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d11-no-current-dir", "--path", lane]).status, 0);
  fs.rmSync(path.join(lane, ".current", "e180d11"), { recursive: true, force: true });

  const r = runAgc(repo, ["finish", "e180d11", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stdout, /harvested untracked \.current/);
  const bucket = historyBucket();
  assert.ok(!fs.existsSync(path.join(repo, ".current", "history", bucket, "e180d11")));
  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d11-no-current-dir"));
});

test("AC12: the adopter-shaped workspace — .current/ harvested, the git-ignored report left with the worktree (E565)", () => {
  const repo = makePrimaryRepo({
    gitignore: ".current/\ntasks.md\n/qa_reports/\n/review_reports/\n/specs/\n",
    extraFiles: {
      ".current/handoff.md": "flat legacy handoff\n",
      ".current/tasks.md": "flat legacy tasks\n",
      ".current/archive/x": "flat legacy archive\n",
    },
  });
  const before = {
    handoff: fs.readFileSync(path.join(repo, ".current", "handoff.md"), "utf-8"),
    tasks: fs.readFileSync(path.join(repo, ".current", "tasks.md"), "utf-8"),
    archive: fs.readFileSync(path.join(repo, ".current", "archive", "x"), "utf-8"),
  };

  const lane = path.join(mkTmp("e180d12-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d12-adopter-shape", "--path", lane]).status, 0);

  fs.mkdirSync(path.join(lane, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(lane, "qa_reports", "review_T-E180D12-01.md"), "adopter-shape evidence\n");
  fs.writeFileSync(path.join(lane, ".current", "e180d12", "handoff.md"), "adopter-shape lane handoff\n");

  const r = runAgc(repo, ["finish", "e180d12", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.doesNotMatch(r.stdout, EVIDENCE_HARVEST_LINE);
  assert.match(r.stdout, /harvested untracked \.current\/e180d12\/ into \.current\/history\//);
  assert.match(r.stdout, /the source path is git-ignored in this workspace/, "with a project .gitignore covering .current/ directory-wide, the ignored reason clause applies");

  const bucket = historyBucket();
  assert.ok(!fs.existsSync(path.join(repo, "qa_reports")), "the git-ignored report goes with the worktree, no primary copy");
  assert.equal(
    fs.readFileSync(path.join(repo, ".current", "history", bucket, "e180d12", "handoff.md"), "utf-8"),
    "adopter-shape lane handoff\n",
  );
  assert.ok(fs.existsSync(path.join(repo, ".current", "history", bucket, "e180d12", "base-sha")));

  assert.ok(!fs.existsSync(lane));
  assert.ok(branchExists(repo, "feat/e180d12-adopter-shape"));

  assert.equal(fs.readFileSync(path.join(repo, ".current", "handoff.md"), "utf-8"), before.handoff);
  assert.equal(fs.readFileSync(path.join(repo, ".current", "tasks.md"), "utf-8"), before.tasks);
  assert.equal(fs.readFileSync(path.join(repo, ".current", "archive", "x"), "utf-8"), before.archive);
});

test("AC13: closedLanePointerLine's fallback clause reads case-insensitive git log -i --grep", () => {
  const repo = makePrimaryRepo();
  const lane = path.join(mkTmp("e180d13-lane-"), "lane");
  assert.equal(runAgc(repo, ["start", "e180d13-pointer-fallback", "--path", lane]).status, 0);
  mergeLane(repo, "feat/e180d13-pointer-fallback");

  const r = runAgc(repo, ["finish", "e180d13", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  const tasksText = fs.readFileSync(path.join(repo, "tasks.md"), "utf-8");
  assert.match(tasksText, /git log -i --grep e180d13 is the universal fallback/);
});
