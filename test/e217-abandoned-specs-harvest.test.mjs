// Coded by @qa-engineer
// E217 (T-E217-03) re-pinned by E565 (docs/tickets/E565.md, rulings R9, R13, R18): `agc feature finish
// <ticket> --abandoned` no longer copies a lane's git-ignored `specs/` files into the primary checkout's
// specs/abandoned/<ticket>/ — they go with the worktree — and a tracked spec the lane added is deleted
// on the kept branch. So none of the old copy, refusal or escape paths fire any more. Spec:
// specs/e217-lane-lifecycle-gaps.md (AC-E217-1..9, 12; AC-E217-10/11 are the e213 / e180 suites). Every fixture repository is built in
// os.tmpdir() at runtime; nothing here reads the real repo's specs/ or diffs against a fixed sha.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");
const IS_ROOT = typeof process.getuid === "function" && process.getuid() === 0;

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
const gitStatus = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf-8" }).status;
const feature = (cwd, args) =>
  spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
const branchExists = (repo, branch) =>
  gitStatus(repo, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]) === 0;
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const exists = (p) => {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
};

// Primary repo. `gitignore` defaults to ignoring specs/ and the evidence dirs (the "all-ignored" shape).
function makePrimary({ gitignore = "/specs/\nqa_reports/\nreview_reports/\n", backlog = false } = {}) {
  const r = mkTmp("e217-primary-");
  git(r, ["init", "-q", "-b", "main"]);
  git(r, ["config", "user.email", "qa@example.com"]);
  git(r, ["config", "user.name", "QA Sentinel"]);
  git(r, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(r, ".gitignore"), gitignore);
  writeFile(path.join(r, "README.md"), "# scratch fixture\n");
  if (backlog) {
    writeFile(
      path.join(r, "docs", "backlog.md"),
      "# Backlog\n\n| id | desc | priority | depends_on | est. files | design-link |\n" +
        "|----|------|----------|------------|------------|-------------|\n| E1 | seed ticket | P2 | none | — | — |\n",
    );
  }
  git(r, ["add", "-A"]);
  git(r, ["commit", "-qm", "init"]);
  return r;
}

// Starts lane `<ticket>-x`; returns the lane path and branch.
function startLane(repo, ticket) {
  const lane = path.join(mkTmp(`e217-lane-${ticket}-`), "lane");
  const res = feature(repo, ["start", `${ticket}-x`, "--path", lane]);
  assert.equal(res.status, 0, res.stderr);
  return { lane, branch: `feat/${ticket}-x` };
}

const harvestLines = (s) =>
  s.split("\n").filter((l) => l.startsWith("agc feature finish — harvested git-ignored evidence specs/"));

function snapshot(repo, lane, branch) {
  const hist = path.join(repo, ".current", "history");
  const backlog = path.join(repo, "docs", "backlog.md");
  return {
    head: git(repo, ["rev-parse", `refs/heads/${branch}`]).trim(),
    backlog: exists(backlog) ? fs.readFileSync(backlog, "utf-8") : null,
    history: exists(hist) ? fs.readdirSync(hist) : null,
    laneExists: exists(lane),
  };
}

// ============================================================================
// AC-E217-1 — git-ignored specs, at any depth and with any name, are not copied (E565)
// ============================================================================
test("AC-E217-1: git-ignored specs at any depth are not copied to primary specs/abandoned/ — they go with the worktree (E565)", () => {
  const t = "e217a";
  const repo = makePrimary();
  const { lane, branch } = startLane(repo, t);
  const files = {
    [`specs/${t}-feature.md`]: "feature spec\n",
    "specs/plan-without-id.md": "no ticket id in the name\n",
    [`specs/${t}-feature/notes/deep.md`]: "nested\n",
  };
  for (const [rel, body] of Object.entries(files)) writeFile(path.join(lane, rel), body);

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!exists(path.join(repo, "specs")), "the primary checkout gains no specs/ at all");
  assert.equal(harvestLines(r.stdout).length, 0, "no specs harvest line");
  assert.ok(!exists(lane), "worktree removed");
  assert.ok(branchExists(repo, branch), "branch kept");
});

// ============================================================================
// AC-E217-2 — a tracked spec the lane added is deleted on the kept branch (E565, was: stays put)
// ============================================================================
test("AC-E217-2: a spec the lane added and committed is deleted in a new commit on the kept branch and gets no primary copy (E565)", () => {
  const t = "e217b";
  const repo = makePrimary();
  const { lane, branch } = startLane(repo, t);
  const rel = `specs/${t}-tracked.md`;
  writeFile(path.join(lane, rel), "tracked bytes\n");
  git(lane, ["add", "-f", "--", rel]);
  git(lane, ["commit", "-qm", "track spec"]);
  const head = git(repo, ["rev-parse", `refs/heads/${branch}`]).trim();

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.notEqual(gitStatus(repo, ["cat-file", "-e", `refs/heads/${branch}:${rel}`]), 0, "the spec is gone from the branch tip");
  assert.equal(git(repo, ["show", `${head}:${rel}`]), "tracked bytes\n", "its history is kept on the branch");
  assert.equal(git(repo, ["rev-parse", `refs/heads/${branch}^`]).trim(), head, "exactly one new commit on the branch");
  assert.ok(!exists(path.join(repo, "specs")), "no primary copy");
  assert.equal(harvestLines(r.stdout).length, 0);
  assert.ok(branchExists(repo, branch), "branch kept");
});

// ============================================================================
// AC-E217-3 — specs linked outside the worktree: no copy
// ============================================================================
test("AC-E217-3: a specs symlink resolving outside the worktree is never copied", () => {
  const t = "e217c";
  const repo = makePrimary({ gitignore: "/specs\nqa_reports/\n" }); // no trailing slash: ignores a symlink too
  const { lane } = startLane(repo, t);
  const outside = mkTmp("e217-outside-specs-");
  writeFile(path.join(outside, `${t}-shared.md`), "shared outside\n");
  fs.symlinkSync(outside, path.join(lane, "specs"));

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!exists(path.join(repo, "specs", "abandoned")), "no specs/abandoned/ copy");
  assert.equal(harvestLines(r.stdout).length, 0);
  assert.ok(!/harvested git-ignored evidence specs\//.test(r.stdout), "no specs harvest output");
  assert.ok(exists(path.join(outside, `${t}-shared.md`)), "the linked target is untouched");
});

// ============================================================================
// AC-E217-4 / AC-E217-6 — specs/ is no longer walked, so neither case refuses any more (E565)
// ============================================================================
test("AC-E217-4: a differing primary specs/abandoned/<ticket>/ file an earlier finish made no longer refuses — finish completes and leaves it untouched (E565)", () => {
  const t = "e217d";
  const repo = makePrimary();
  const { lane, branch } = startLane(repo, t);
  writeFile(path.join(lane, "specs", "x.md"), "lane bytes\n");
  const dst = path.join(repo, "specs", "abandoned", t, "x.md");
  writeFile(dst, "DIFFERENT primary bytes\n");

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, `nothing is copied, so nothing can conflict: ${r.stderr}`);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/);
  assert.equal(fs.readFileSync(dst, "utf-8"), "DIFFERENT primary bytes\n", "primary file untouched");
  assert.equal(harvestLines(r.stdout).length, 0);
  assert.ok(!exists(lane), "worktree removed");
  assert.ok(branchExists(repo, branch));
});

test("AC-E217-6: a dangling symlink under git-ignored specs/ no longer refuses — nothing is harvested, finish completes (E565)", () => {
  const t = "e217f";
  const repo = makePrimary();
  const { lane, branch } = startLane(repo, t);
  fs.mkdirSync(path.join(lane, "specs"), { recursive: true });
  fs.symlinkSync("does-not-exist.md", path.join(lane, "specs", "broken.md"));

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, `specs/ is not walked any more, so a dangling link cannot refuse: ${r.stderr}`);
  assert.doesNotMatch(r.stderr, /found unresolvable symlink/);
  assert.ok(!exists(path.join(repo, "specs")), "nothing under specs/ reaches the primary checkout");
  assert.ok(!exists(lane), "worktree removed");
  assert.ok(branchExists(repo, branch));
});

// ============================================================================
// AC-E217-5 — identical destination is idempotent; failed run + fixed re-run converges
// ============================================================================
test("AC-E217-5: an identical primary copy neither refuses nor copies again", () => {
  const t = "e217e";
  const repo = makePrimary();
  const { lane } = startLane(repo, t);
  writeFile(path.join(lane, "specs", "same.md"), "same bytes\n");
  writeFile(path.join(repo, "specs", "abandoned", t, "same.md"), "same bytes\n");

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/);
  assert.equal(harvestLines(r.stdout).length, 0, "no copy, no harvest line");
  assert.equal(fs.readFileSync(path.join(repo, "specs", "abandoned", t, "same.md"), "utf-8"), "same bytes\n");
  assert.ok(!exists(lane));
});

test(
  "AC-E217-5: a run failing at a later step, then a fixed re-run, never copies a spec to the primary checkout (E565)",
  { skip: IS_ROOT && "chmod 000 does not block root" },
  () => {
    const t = "e217g";
    const repo = makePrimary({ gitignore: "/specs/\n.current/\n" });
    const { lane } = startLane(repo, t);
    writeFile(path.join(lane, "specs", "one.md"), "one\n");
    writeFile(path.join(lane, "specs", "sub", "two.md"), "two\n");
    // The .current/<ticket>/ harvest fails on an unreadable file.
    const unreadable = path.join(lane, ".current", t, "unreadable.jsonl");
    writeFile(unreadable, "cannot read\n");
    fs.chmodSync(unreadable, 0o000);
    try {
      const first = feature(repo, ["finish", t, "--abandoned"]);
      assert.notEqual(first.status, 0, "the later .current harvest must fail");
      assert.equal(harvestLines(first.stdout).length, 0, "no spec was copied before the failure");
      assert.ok(!exists(path.join(repo, "specs")), "the primary checkout gains no specs/");
      assert.ok(exists(lane), "worktree left in place");

      fs.chmodSync(unreadable, 0o644);
      const second = feature(repo, ["finish", t, "--abandoned"]);
      assert.equal(second.status, 0, second.stderr);
      assert.equal(harvestLines(second.stdout).length, 0, "nor on the re-run");
      assert.ok(!exists(path.join(repo, "specs")), "still no specs/ in primary");
      assert.ok(!exists(lane));
    } finally {
      try {
        fs.chmodSync(unreadable, 0o644);
      } catch {
        // worktree already removed
      }
    }
  },
);

// ============================================================================
// AC-E217-7 — resolvable symlinks under specs/ are not copied either (E565)
// ============================================================================
test("AC-E217-7: resolvable symlinks in git-ignored specs/ are not copied — the primary checkout gains no file and no link (E565)", () => {
  const t = "e217h";
  const repo = makePrimary();
  const { lane } = startLane(repo, t);
  writeFile(path.join(lane, "specs", "real", "target.md"), "file target\n");
  writeFile(path.join(lane, "specs", "realdir", "a.md"), "dir target a\n");
  fs.symlinkSync(path.join("real", "target.md"), path.join(lane, "specs", "link-file.md"));
  fs.symlinkSync("realdir", path.join(lane, "specs", "link-dir"));

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!exists(path.join(repo, "specs")), "no specs/ in the primary checkout — never a link back into the removed worktree");
  assert.equal(harvestLines(r.stdout).length, 0);
  assert.ok(!exists(lane));
});

// ============================================================================
// AC-E217-8 — untracked, NOT ignored: the existing precondition refusal is unchanged
// ============================================================================
test("AC-E217-8: an untracked spec that is not git-ignored hits the existing refusal, nothing moved", () => {
  const t = "e217i";
  const repo = makePrimary({ gitignore: "qa_reports/\n" }); // specs/ NOT ignored
  const { lane, branch } = startLane(repo, t);
  writeFile(path.join(lane, "specs", "visible.md"), "untracked and visible\n");
  const before = snapshot(repo, lane, branch);

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /specs\/visible\.md/, "the path is listed as an uncommitted change");
  assert.doesNotMatch(r.stderr + r.stdout, /harvested git-ignored evidence/);
  assert.deepEqual(snapshot(repo, lane, branch), before);
  assert.ok(!exists(path.join(repo, "specs")), "nothing copied into primary");
  assert.ok(exists(path.join(lane, "specs", "visible.md")));
});

// ============================================================================
// AC-E217-9 — control characters: since E565 specs/ is neither walked nor copied, so a control-character
// name never reaches the output raw and never makes finish refuse
// ============================================================================
const CTL_NAME = "ctl\nname\x1bx.md";
const noRawCtl = (s) =>
  assert.ok(!/[\x00-\x09\x0b-\x1f\x7f]/.test(s), "no raw control byte (other than the line feed ending a line)");

test("AC-E217-9: a control-character spec name is not copied and no output carries a raw control byte (E565)", () => {
  const t = "e217j";
  const repo = makePrimary();
  const { lane } = startLane(repo, t);
  writeFile(path.join(lane, "specs", CTL_NAME), "ctl bytes\n");

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(harvestLines(r.stdout).length, 0, r.stdout);
  noRawCtl(r.stdout);
  noRawCtl(r.stderr);
  assert.ok(!exists(path.join(repo, "specs")), "no copy in primary");
  assert.ok(!exists(lane));
});

test("AC-E217-9: a differing primary specs/abandoned/ file with a control-character name no longer refuses (E565)", () => {
  const t = "e217k";
  const repo = makePrimary();
  const { lane } = startLane(repo, t);
  writeFile(path.join(lane, "specs", CTL_NAME), "lane\n");
  const dst = path.join(repo, "specs", "abandoned", t, CTL_NAME);
  writeFile(dst, "different\n");

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/);
  noRawCtl(r.stderr);
  assert.equal(fs.readFileSync(dst, "utf-8"), "different\n", "primary file untouched");
  assert.ok(!exists(lane));
});

test("AC-E217-9: a dangling control-character symlink under specs/ no longer refuses (E565)", () => {
  const t = "e217l";
  const repo = makePrimary();
  const { lane } = startLane(repo, t);
  fs.mkdirSync(path.join(lane, "specs"), { recursive: true });
  fs.symlinkSync("nowhere", path.join(lane, "specs", CTL_NAME));

  const r = feature(repo, ["finish", t, "--abandoned"]);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stderr, /found unresolvable symlink/);
  noRawCtl(r.stderr);
  assert.ok(!exists(lane));
});

test(
  "AC-E217-9: an unreadable control-character spec no longer fails a copy — finish completes (E565)",
  { skip: IS_ROOT && "chmod 000 does not block root" },
  () => {
    const t = "e217m";
    const repo = makePrimary();
    const { lane } = startLane(repo, t);
    const f = path.join(lane, "specs", CTL_NAME);
    writeFile(f, "cannot read\n");
    fs.chmodSync(f, 0o000);
    try {
      const r = feature(repo, ["finish", t, "--abandoned"]);
      assert.equal(r.status, 0, r.stderr);
      assert.ok(!r.stderr.includes("into the primary checkout failed"), r.stderr);
      noRawCtl(r.stderr);
      assert.ok(!exists(path.join(repo, "specs")));
      assert.ok(!exists(lane));
    } finally {
      try {
        fs.chmodSync(f, 0o644);
      } catch {
        // worktree already removed
      }
    }
  },
);

test(
  "AC-E217-9: an unreadable directory under specs/ is not walked — no could-not-read refusal; git's own worktree removal is what fails (E565)",
  { skip: IS_ROOT && "chmod 000 does not block root" },
  () => {
    const t = "e217n";
    const repo = makePrimary();
    const { lane, branch } = startLane(repo, t);
    writeFile(path.join(lane, "specs", "ok.md"), "fine\n");
    const dir = path.join(lane, "specs", "d\x1bir");
    writeFile(path.join(dir, "inner.md"), "x\n");
    fs.chmodSync(dir, 0o000);
    try {
      const r = feature(repo, ["finish", t, "--abandoned"]);
      // git cannot delete an unreadable directory, so `git worktree remove` refuses; that is git's
      // error, not finish's specs walk.
      assert.ok(!r.stderr.includes("could not read "), r.stderr);
      noRawCtl(r.stderr);
      assert.ok(!exists(path.join(repo, "specs")), "nothing under specs/ reaches the primary checkout");
      assert.ok(branchExists(repo, branch), "branch kept");
    } finally {
      fs.chmodSync(dir, 0o755);
      spawnSync("git", ["worktree", "remove", "--force", lane], { cwd: repo });
    }
  },
);

// ============================================================================
// AC-E217-12 — usage text: the old e217.usage-abandoned lines are gone (E565; the new wording is
// sr-engineer's and is checked by test/e565-abandon-no-copies.test.mjs S6)
// ============================================================================
test("AC-E217-12: feature usage no longer carries the e217.usage-abandoned move/copy lines (E565)", () => {
  const r = feature(PROJECT_ROOT, []);
  const usage = r.stdout + r.stderr;
  const oldBlock =
    "          moves the lane's qa_reports/ + review_reports/ evidence into\n" +
    "          abandoned/<ticket-id>/, commits it, copies git-ignored specs/\n" +
    "          files into primary's specs/abandoned/<ticket-id>/, removes the\n";
  assert.ok(usage.includes("feature finish <ticket-id>"), "the finish block is printed");
  assert.ok(!usage.includes(oldBlock), "the old move/copy lines are gone");
  assert.ok(!usage.includes("specs/abandoned/<ticket-id>/"), "no specs/abandoned/ destination in the usage text");
  // The e291.usage-start lines stay (pinned in full by test/e291-start-link-locations.test.mjs).
  assert.ok(usage.includes("symlinked to primary's (root, or the directories listed in\n"));
  assert.ok(usage.includes(".current/.config.json nodeModulesLinks), .env byte-copied.\n"));
});
