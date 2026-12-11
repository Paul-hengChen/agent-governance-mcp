// Coded by @qa-engineer
// Tests for E564 (docs/tickets/E564.md S1, S2, S3, S3a, S4; specs/e564-finish-deletes-specs.md):
// `agc feature finish <ticket> --shipped` deletes, on the base branch, the specs the lane itself
// added — files directly under specs/ that a non-merge commit on the lane branch's first-parent
// chain added after the recorded fork point (.current/<lane>/base-sha), never specs/fanout-*.md.
// Why: nothing reads a feature spec once its lane is merged, so keeping it only piles up files on
// main; but finish must never delete a document the lane did not write (a changed spec, a fan-out
// manifest, a spec merged in from the target branch, a spec whose name merely contains the ticket
// id), and with no fork point it cannot tell, so it deletes nothing. Each test builds a scratch git
// repo in os.tmpdir() and drives the real CLI (public interface only).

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

// A primary repo on `main` whose specs/ is tracked. `files` go into the first commit.
function makePrimaryRepo(files = {}) {
  const repo = mkTmp("e564-primary-");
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
  const lane = path.join(mkTmp("e564-lane-"), "lane");
  const r = runAgc(repo, ["start", slug, "--path", lane]);
  assert.equal(r.status, 0, `start ${slug}: ${r.stderr}`);
  return lane;
}
function commitInLane(lane, files, msg) {
  for (const [rel, content] of Object.entries(files)) writeFile(path.join(lane, rel), content);
  git(lane, ["add", "-f", "--", ...Object.keys(files)]);
  git(lane, ["commit", "-m", msg]);
}
function mergeLane(repo, branch) {
  git(repo, ["merge", "--no-ff", "-m", `merge ${branch}`, branch]);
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

// Copy / Strings e564.removed-specs-line: one stdout line, paths in any order.
function removedSpecsLine(stdout, n, ticket, base) {
  const prefix = `agc feature finish — removed ${n} spec(s) lane ${ticket} added on ${base}: `;
  const line = stdout.split("\n").find((l) => l.startsWith(prefix));
  return line === undefined ? null : line.slice(prefix.length).split(", ").sort();
}
// Any e564 spec line at all (removed or fork-point-unknown), on either stream.
const ANY_SPEC_LINE = /^agc feature finish — (removed \d+ spec\(s\) lane |no spec removed)/m;
// Copy / Strings e564.fork-point-unknown-line.
const unknownLine = (ticket) =>
  `agc feature finish — no spec removed: the fork point of lane ${ticket} is unknown (no .current/${ticket}/base-sha record)`;

// ---------------------------------------------------------------------------
// S1 — a tracked spec the lane added is removed on the base branch.
// ---------------------------------------------------------------------------

test("S1: a tracked spec the lane added after its fork point is removed on main, in finish's lane-close commit, and listed", () => {
  const repo = makePrimaryRepo({ "specs/keep-me.md": "a spec no lane added\n" });
  const lane = startLane(repo, "e12-login");
  commitInLane(lane, { "specs/e12-login.md": "# e12 login spec\n" }, "E12 spec");
  mergeLane(repo, "feat/e12-login");
  assert.ok(isTracked(repo, "specs/e12-login.md"), "fixture: the lane spec is tracked on main after the merge");
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.ok(!isTracked(repo, "specs/e12-login.md"), "the spec the lane added is no longer on main");
  assert.ok(!fs.existsSync(path.join(repo, "specs", "e12-login.md")), "and gone from the primary working tree");
  assert.ok(isTracked(repo, "specs/keep-me.md"), "a spec the lane did not add stays");
  assert.ok(!fs.existsSync(path.join(repo, "specs", "archive")), "no specs/archive/ copy is made");

  const commits = commitsSince(repo, before);
  const removing = commits.filter((c) => deletes(c, "specs/e12-login.md"));
  assert.equal(removing.length, 1, `one commit of this run removes the spec: ${JSON.stringify(commits)}`);
  assert.ok(
    removing[0].changes.some(([, p]) => p === "tasks.md"),
    `the removal is in finish's lane-close commit (which records tasks.md): ${JSON.stringify(removing[0])}`,
  );

  assert.deepEqual(removedSpecsLine(r.stdout, 1, "e12", "main"), ["specs/e12-login.md"], `e564.removed-specs-line: ${r.stdout}`);
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(!branchExists(repo, "feat/e12-login"), "the branch is deleted");
  assert.equal(git(repo, ["status", "--porcelain"]).trim(), "", "the primary checkout is left clean");
});

// ---------------------------------------------------------------------------
// S2 — specs the lane did not add are kept.
// ---------------------------------------------------------------------------

test("S2: a spec the lane only changed and a specs/fanout-*.md it added both stay on main", () => {
  const repo = makePrimaryRepo({ "specs/e421-e108-notes.md": "# shared notes\n" });
  const lane = startLane(repo, "e108-notes");
  commitInLane(lane, { "specs/e421-e108-notes.md": "# shared notes\n\nchanged by lane e108\n" }, "E108 change shared spec");
  commitInLane(lane, { "specs/fanout-e108.md": "# Fan-out: e108\n" }, "E108 fan-out manifest");
  mergeLane(repo, "feat/e108-notes");
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e108", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.ok(isTracked(repo, "specs/e421-e108-notes.md"), "a changed (not added) spec stays on main");
  assert.ok(isTracked(repo, "specs/fanout-e108.md"), "a fan-out manifest stays on main even when the lane added it");
  assert.equal(
    fs.readFileSync(path.join(repo, "specs", "e421-e108-notes.md"), "utf-8"),
    "# shared notes\n\nchanged by lane e108\n",
    "the lane's change to the shared spec is kept",
  );
  assert.ok(
    commitsSince(repo, before).every((c) => !c.changes.some(([s, p]) => s === "D" && p.startsWith("specs/"))),
    "no commit of this run deletes anything under specs/",
  );
  assert.doesNotMatch(r.stdout, /spec\(s\) lane e108 added/, "no spec is listed as removed");
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e108-notes"));
});

// ---------------------------------------------------------------------------
// S3 — no file-name match.
// ---------------------------------------------------------------------------

test("S3: a spec whose name merely contains the ticket id stays on main and no spec line is printed", () => {
  const repo = makePrimaryRepo({ "specs/e260g-test-e3-l-comment-trim.md": "# someone else's spec\n" });
  const lane = startLane(repo, "e3-tidy");
  commitInLane(lane, { "src/e3.txt": "lane work outside specs/\n" }, "E3 work");
  mergeLane(repo, "feat/e3-tidy");

  const r = runAgc(repo, ["finish", "e3", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.ok(isTracked(repo, "specs/e260g-test-e3-l-comment-trim.md"), "no ticket-id file-name match: the spec stays");
  assert.doesNotMatch(r.stdout + r.stderr, ANY_SPEC_LINE, `no spec line: ${r.stdout}${r.stderr}`);
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e3-tidy"));
});

// ---------------------------------------------------------------------------
// S3a — a spec merged in from the target branch is kept.
// ---------------------------------------------------------------------------

test("S3a: the lane's own spec is removed; a spec brought in by a merge --no-ff of main into the lane stays", () => {
  const repo = makePrimaryRepo();
  const lane = startLane(repo, "e12-login");
  commitInLane(lane, { "specs/e12-login.md": "# e12 login spec\n" }, "E12 spec");

  // main moves on with a spec of its own; the lane takes it by a mid-wave base fix merge.
  writeFile(path.join(repo, "specs", "release-cd-v9.9.9.md"), "# release spec on main\n");
  git(repo, ["add", "--", "specs/release-cd-v9.9.9.md"]);
  git(repo, ["commit", "-m", "release spec on main"]);
  git(lane, ["merge", "--no-ff", "-m", "merge main into lane", "main"]);
  assert.ok(isTracked(lane, "specs/release-cd-v9.9.9.md", "HEAD"), "fixture: the lane branch now holds the release spec");

  mergeLane(repo, "feat/e12-login");
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);

  assert.ok(!isTracked(repo, "specs/e12-login.md"), "the spec the lane added in its own commit is removed");
  assert.ok(isTracked(repo, "specs/release-cd-v9.9.9.md"), "the spec merged in from main is not the lane's and stays");
  const removing = commitsSince(repo, before).filter((c) => c.changes.some(([s, p]) => s === "D" && p.startsWith("specs/")));
  assert.equal(removing.length, 1, "one commit removes specs");
  assert.deepEqual(
    removing[0].changes.filter(([s, p]) => s === "D" && p.startsWith("specs/")).map(([, p]) => p),
    ["specs/e12-login.md"],
    "it removes only the lane's own spec",
  );
  assert.deepEqual(removedSpecsLine(r.stdout, 1, "e12", "main"), ["specs/e12-login.md"], `e564.removed-specs-line: ${r.stdout}`);
  assert.ok(!fs.existsSync(lane));
  assert.ok(!branchExists(repo, "feat/e12-login"));
});

// ---------------------------------------------------------------------------
// S4 — unknown fork point deletes no spec.
// ---------------------------------------------------------------------------

test("S4: with the base-sha record missing, no spec is removed, finish completes and one line says the fork point is unknown", () => {
  const repo = makePrimaryRepo();
  const lane = startLane(repo, "e12-login");
  const baseShaPath = path.join(lane, ".current", "e12", "base-sha");
  assert.ok(fs.existsSync(baseShaPath), "fixture: start recorded the fork point");
  commitInLane(lane, { "specs/e12-login.md": "# e12 login spec\n" }, "E12 spec");
  mergeLane(repo, "feat/e12-login");
  fs.rmSync(baseShaPath);
  const before = head(repo);

  const r = runAgc(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `finish completes: stderr=${r.stderr}`);

  assert.ok(isTracked(repo, "specs/e12-login.md"), "without a fork point the lane's spec cannot be told apart, so it stays");
  assert.ok(
    commitsSince(repo, before).every((c) => !c.changes.some(([s, p]) => s === "D" && p.startsWith("specs/"))),
    "no commit of this run deletes anything under specs/",
  );
  const all = `${r.stdout}\n${r.stderr}`.split("\n");
  assert.equal(all.filter((l) => l === unknownLine("e12")).length, 1, `exactly one e564.fork-point-unknown-line: ${r.stdout}${r.stderr}`);
  assert.doesNotMatch(r.stdout, /spec\(s\) lane e12 added/, "no spec is listed as removed");
  assert.ok(!fs.existsSync(lane), "the worktree is removed");
  assert.ok(!branchExists(repo, "feat/e12-login"), "the branch is deleted");
});
