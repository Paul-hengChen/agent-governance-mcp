// Coded by @qa-engineer
// Tests (T-E473-01) for docs/tickets/E473.md S1–S4 (specs/e472-close-before-finish.md, Copy / Strings
// sop.s6-step1.close and e473.finish-window-warning).
// WHY: in the conductor's real run `agc feature finish` removed both lane worktrees while the lane sessions
// were still open in them, and both windows then showed no git repository. The order must be: close the lane
// windows with the launcher's close-only run, then finish (S1, the integrator SOP). As a safety net, finish
// warns — never refuses — when the launcher's record says a lane window has not been closed (S2), and stays
// silent when the record says it is closed or gone, has no entry, is absent, or cannot be read (S3, S4), so
// the warning means something when it appears and an unreadable record never becomes a new refusal.
// S1 is read from the COMPOSED integrator prompt (what an adopter's integrator receives). S2–S4 run the real
// `bin/agc-init.mjs feature finish` against a temp git repository with a linked lane worktree and a
// hand-written launcher record in the git common directory. Every fixture lives under the OS temp dir.
// Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// FROZEN Copy / Strings of specs/e472-close-before-finish.md, verbatim.
// ---------------------------------------------------------------------------

// sop.s6-step1.anchor — the base text the insert follows (kept).
const ANCHOR =
  "Before running finish for the lanes, stop the mailbox watch (TaskStop, or let it expire), since every lane report is already closed by then.";
// sop.s6-step1.close — the inserted sentence pair.
const CLOSE =
  "Also before finish, when the lane launcher started the wave's lanes, close their windows: run `node <agc install>/scripts/lane-launch.mjs <manifest> --close-finished` (its close-only run), which prints `closed <lane> — window <id>` or `not closed <lane> — window <id>` for each lane; finish a lane it reports `not closed` only after the human has closed that window. finish warns when the launcher's record does not say a lane's window is closed.";
// The text that follows the insert on the same line (kept).
const TAIL = " finish also removes the default-location mailbox";
// FROZEN: content/skill-integrator.md line count (the insert is in place on one line).
const SOP_LINES = 269;

// e473.finish-window-warning — one stderr line per open window.
const warning = (lane, windowId) =>
  `agc feature finish — warning: the lane launcher's record does not say lane ${lane}'s window ${windowId} is closed — close that window before the worktree is removed (lane-launch --close-finished, or by hand)\n`;
// A fragment every window warning carries, whatever the lane or window id — used to assert "no window warning".
const WARNING_FRAGMENT = "the lane launcher's record does not say lane";

// ---------------------------------------------------------------------------
// S1 — the composed integrator prompt
// ---------------------------------------------------------------------------

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
// Composition fills every `<agc install>` with the serving install root (prompts/install-root.ts), so the composed
// prompt is compared against the spec text after that same fill; the raw SOP keeps the placeholder verbatim.
const { INSTALL_ROOT, fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
const CLOSE_SERVED = fillInstallRoot(CLOSE);

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = mkTmp("e473-integrator-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

test("S1 — The integrator SOP closes windows before finishing: Stage 6 step 1 runs the launcher's close-only run before agc feature finish, and finishes a lane reported not closed only after the human closed it", () => {
  // WHY: finish deletes the lane worktree; a lane session still open in it is left in a directory with no git
  // repository. The SOP must close the windows first, and hold a lane whose window did not close for the human.
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf-8");
  assert.equal(raw.split("\n").length - 1, SOP_LINES, "the insert is in place on one line: the SOP keeps its line count");
  // The raw SOP carries sop.s6-step1.close verbatim, placeholder included, in place between anchor and tail.
  assert.equal(count(raw, ANCHOR + " " + CLOSE + TAIL), 1, "the raw SOP carries the close-before-finish sentence pair verbatim, in place");
  assert.ok(CLOSE_SERVED !== CLOSE && !CLOSE_SERVED.includes("<agc install>"), "the install-root fill applies to the sentence pair");

  const text = composedIntegrator();
  const lines = text.split("\n");
  const s6 = lines.findIndex((l) => l.startsWith("## Stage 6"));
  assert.ok(s6 >= 0, "the composed prompt has ## Stage 6");
  const s6End = lines.findIndex((l, i) => i > s6 && l.startsWith("## "));
  const stage6 = lines.slice(s6, s6End < 0 ? lines.length : s6End);
  const step1 = stage6.filter((l) => l.startsWith("1. Per lane, on primary, on `integ/<feature>`, one after another:"));
  assert.equal(step1.length, 1, "Stage 6 has exactly one step 1");
  const line = step1[0];

  // The insert sits between the mailbox-watch anchor and the mailbox-removal tail, one space each side.
  assert.equal(count(line, ANCHOR + " " + CLOSE_SERVED + TAIL), 1, "step 1 carries the close-before-finish sentence pair (install root filled) in place, after the anchor and before the mailbox tail");
  assert.equal(count(text, CLOSE_SERVED), 1, "the sentence pair is served exactly once");
  assert.ok(!line.includes("<agc install>"), "the served step 1 line holds no unfilled <agc install>");

  // Scenario mapping: the close-only run for the manifest, before finish, and the not-closed hold.
  assert.ok(CLOSE.startsWith("Also before finish,"), "the close step is ordered before finish");
  assert.ok(line.includes("`node " + INSTALL_ROOT + "/scripts/lane-launch.mjs <manifest> --close-finished` (its close-only run)"), "names the launcher's close-only run for the manifest, at this install's path");
  assert.ok(line.includes("finish a lane it reports `not closed` only after the human has closed that window"), "a lane reported not closed is finished only after the human closes it");
  // The close step is in step 1 ahead of the finish teardown text that removes the mailbox.
  assert.ok(line.indexOf(CLOSE_SERVED) < line.indexOf(TAIL), "close comes before the teardown description");

  // Served-text rules: the inserted text ships to every adopter.
  assert.ok(!BARE_TICKET_RE.test(CLOSE), "the inserted text carries no bare ticket id");
  assert.ok(!BARE_TICKET_RE.test(line.replace(/<!-- origin:start -->.*?<!-- origin:end -->/g, "")), "the served step 1 line carries no bare ticket id");
});

// ---------------------------------------------------------------------------
// S2–S4 — agc feature finish against a temp repo + lane worktree + launcher record
// ---------------------------------------------------------------------------

const LANE = "t1";
const SLUG = "t1-x";
const BRANCH = `feat/${SLUG}`;

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const feature = (cwd, args) =>
  spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

/** A primary checkout on `main` plus a linked lane worktree for lane `t1` made by `agc feature start`. */
function makeRepoWithLane() {
  const repo = mkTmp("e473-primary-");
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(repo, "README.md"), "x\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  // An empty node_modules keeps start's no-node_modules warning off stderr (e205/e291 precedent).
  fs.mkdirSync(path.join(repo, "node_modules"));
  const lane = path.join(mkTmp("e473-lane-"), "lane");
  const s = feature(repo, ["start", SLUG, "--path", lane]);
  assert.equal(s.status, 0, s.stderr);
  assert.ok(fs.existsSync(lane), "lane worktree created");
  return { repo, lane };
}

/** The launcher's record path: <git common dir>/agc-lane-launch.json, resolved from the primary checkout. */
function recordPath(repo) {
  const common = git(repo, ["rev-parse", "--git-common-dir"]).trim();
  return path.join(path.resolve(repo, common), "agc-lane-launch.json");
}

/** One lane entry in the launcher's own record shape (LaneLaunchRecord in tools/lane-launch.ts). */
function laneRecord(over) {
  return {
    status: "finished",
    wave: 1,
    windowId: "w-0",
    baseSha: "0".repeat(40),
    signals: { weekly: 0, continuing: 0, stopped: 0 },
    reportFloor: 0,
    updatedAt: "2026-11-30T00:00:00.000Z",
    ...over,
  };
}
function writeRecord(repo, manifests) {
  writeFile(recordPath(repo), JSON.stringify({ version: 1, manifests }, null, 2) + "\n");
}

const branchExists = (repo) =>
  spawnSync("git", ["show-ref", "--verify", "--quiet", `refs/heads/${BRANCH}`], { cwd: repo }).status === 0;

/** Strips the temp-dir paths a run prints, so two fixtures' outputs can be compared byte for byte. */
const normalize = (s, repo, lane) =>
  [fs.realpathSync(path.dirname(lane)), path.dirname(lane), fs.realpathSync(repo), repo]
    .reduce((t, p) => t.split(p).join("<TMP>"), s);

/** A baseline finish --abandoned run with no launcher record at all, for "finish otherwise runs as without a record". */
function baselineAbandoned() {
  const { repo, lane } = makeRepoWithLane();
  assert.ok(!fs.existsSync(recordPath(repo)), "baseline has no launcher record");
  const r = feature(repo, ["finish", LANE, "--abandoned"]);
  return { r, repo, lane, stderr: normalize(r.stderr, repo, lane), stdout: normalize(r.stdout, repo, lane) };
}

test("S2 — Finish warns about a window not recorded closed: the warning names lane and window id, once per window, before the worktree is removed", () => {
  // WHY: the record says the launcher opened a window for t1 and never saw it closed; removing the worktree
  // under it strands the session. The warning names the lane and the window so the human can close it first.

  // (a) --abandoned: a running lane with an open window → the exact warning line, then the teardown as usual.
  {
    const { repo, lane } = makeRepoWithLane();
    writeRecord(repo, {
      "specs/fanout-x.md": { lanes: { [LANE]: laneRecord({ status: "running", windowId: "1234" }) } },
    });
    const r = feature(repo, ["finish", LANE, "--abandoned"]);
    assert.equal(r.status, 0, `a warning never changes the exit code: ${r.stderr}`);
    assert.equal(count(r.stderr, warning(LANE, "1234")), 1, `exact e473.finish-window-warning once on stderr:\n${r.stderr}`);
    assert.equal(count(r.stdout, WARNING_FRAGMENT), 0, "the warning goes to stderr, not stdout");
    assert.ok(!fs.existsSync(lane), "the worktree is still removed (warning only, never a refusal)");
    assert.equal(branchExists(repo), true, "--abandoned keeps the branch as today");
  }

  // (b) Printed before the worktree is removed: on --shipped of an unmerged lane finish refuses before any
  // removal — the warning is still printed and the worktree is still there.
  {
    const { repo, lane } = makeRepoWithLane();
    writeFile(path.join(lane, "work.txt"), "w\n");
    git(lane, ["add", "-A"]);
    git(lane, ["commit", "-qm", "lane work"]);
    writeRecord(repo, {
      "specs/fanout-x.md": { lanes: { [LANE]: laneRecord({ status: "finished", windowId: "77" }) } },
    });
    const r = feature(repo, ["finish", LANE, "--shipped"]);
    assert.notEqual(r.status, 0, `an unmerged lane is refused by --shipped as today: ${r.stderr}`);
    assert.equal(count(r.stderr, warning(LANE, "77")), 1, `the warning is printed even when finish later refuses:\n${r.stderr}`);
    assert.ok(fs.existsSync(lane), "the refusal removed nothing: the warning came before any removal");
    // No primary new path exists in this fixture, so the window warning is finish's first stderr line, ahead
    // of its own refusal message.
    assert.ok(r.stderr.startsWith(warning(LANE, "77")), `the warning precedes finish's own refusal text:\n${r.stderr}`);
  }

  // (c) --shipped of a merged lane: warning, then removal; every manifest key is looked under, one line per
  // distinct window id (deduplicated), and entries that are closed/gone or for another lane add nothing.
  {
    const { repo, lane } = makeRepoWithLane();
    git(repo, ["merge", "-q", "--no-ff", "-m", "merge lane", BRANCH]);
    writeRecord(repo, {
      "specs/fanout-a.md": { lanes: {
        [LANE]: laneRecord({ status: "finished", windowId: "501" }),
        t2: laneRecord({ status: "running", windowId: "999" }),
      } },
      "specs/fanout-b.md": { lanes: { [LANE]: laneRecord({ status: "paused-weekly", windowId: "502" }) } },
      "specs/fanout-c.md": { lanes: { [LANE]: laneRecord({ status: "running", windowId: "501" }) } },
      "specs/fanout-d.md": { lanes: { [LANE]: laneRecord({ status: "finished", windowId: "503", windowClosed: true }) } },
      "specs/fanout-e.md": { lanes: { [LANE]: laneRecord({ status: "window-gone", windowId: "504" }) } },
    });
    const r = feature(repo, ["finish", LANE, "--shipped"]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(count(r.stderr, warning(LANE, "501")), 1, `window 501 warned once, deduplicated across manifests:\n${r.stderr}`);
    assert.equal(count(r.stderr, warning(LANE, "502")), 1, `window 502 under a second manifest key warned:\n${r.stderr}`);
    assert.equal(count(r.stderr, WARNING_FRAGMENT), 2, `exactly two window warnings (closed, gone and other-lane entries add none):\n${r.stderr}`);
    assert.ok(!r.stderr.includes("999"), "another lane's window is never named");
    assert.ok(!fs.existsSync(lane), "worktree removed as today");
    assert.equal(branchExists(repo), false, "--shipped deletes the merged branch as today");
  }
});

test("S3 — No warning when the window is recorded closed or never opened: windowClosed true, no entry for the lane, or no record file", () => {
  // WHY: a warning that fires on closed or never-launched lanes would be noise; it must mean an open window.
  const base = baselineAbandoned();
  assert.equal(base.r.status, 0, base.r.stderr);
  assert.equal(count(base.r.stderr, WARNING_FRAGMENT), 0, "no record file → no window warning");

  const cases = {
    "recorded closed": { "specs/fanout-x.md": { lanes: { [LANE]: laneRecord({ status: "finished", windowId: "1234", windowClosed: true }) } } },
    "no entry for the lane": { "specs/fanout-x.md": { lanes: { t2: laneRecord({ status: "running", windowId: "1234" }) } } },
    "no manifests at all": {},
  };
  for (const [name, manifests] of Object.entries(cases)) {
    const { repo, lane } = makeRepoWithLane();
    writeRecord(repo, manifests);
    const r = feature(repo, ["finish", LANE, "--abandoned"]);
    assert.equal(r.status, 0, `${name}: ${r.stderr}`);
    assert.equal(count(r.stderr, WARNING_FRAGMENT), 0, `${name}: no window warning:\n${r.stderr}`);
    assert.equal(normalize(r.stderr, repo, lane), base.stderr, `${name}: stderr equals a run without a record`);
    assert.ok(!fs.existsSync(lane), `${name}: worktree removed as today`);
  }
});

test("S4 — No warning when the launcher's record says the window is gone, or the record cannot be read: finish otherwise runs as it does without a record", () => {
  // WHY: the launcher records a window it saw disappear as window-gone (not windowClosed), so that status must
  // count as closed; and an unreadable record must not turn the safety net into a new refusal or new output.
  const base = baselineAbandoned();
  assert.equal(base.r.status, 0, base.r.stderr);

  const unreadable = {
    "window-gone": (repo) => writeRecord(repo, { "specs/fanout-x.md": { lanes: { [LANE]: laneRecord({ status: "window-gone", windowId: "1234" }) } } }),
    "not JSON": (repo) => writeFile(recordPath(repo), "{ this is not json\n"),
    "empty file": (repo) => writeFile(recordPath(repo), ""),
    "wrong version": (repo) => writeFile(recordPath(repo), JSON.stringify({ version: 2, manifests: { "specs/fanout-x.md": { lanes: { [LANE]: laneRecord({ status: "running", windowId: "1234" }) } } } })),
    "manifests not an object": (repo) => writeFile(recordPath(repo), JSON.stringify({ version: 1, manifests: [] })),
    "a JSON array": (repo) => writeFile(recordPath(repo), "[]"),
    "a directory, not a file": (repo) => fs.mkdirSync(recordPath(repo)),
  };
  for (const [name, setup] of Object.entries(unreadable)) {
    const { repo, lane } = makeRepoWithLane();
    setup(repo);
    const r = feature(repo, ["finish", LANE, "--abandoned"]);
    assert.equal(r.status, base.r.status, `${name}: exit code unchanged: ${r.stderr}`);
    assert.equal(count(r.stderr, WARNING_FRAGMENT), 0, `${name}: no window warning:\n${r.stderr}`);
    assert.equal(normalize(r.stderr, repo, lane), base.stderr, `${name}: no new stderr line versus a run without a record`);
    assert.equal(normalize(r.stdout, repo, lane), base.stdout, `${name}: stdout as without a record`);
    assert.ok(!fs.existsSync(lane), `${name}: worktree removed as today`);
    assert.equal(branchExists(repo), true, `${name}: --abandoned keeps the branch as today`);
  }
});
