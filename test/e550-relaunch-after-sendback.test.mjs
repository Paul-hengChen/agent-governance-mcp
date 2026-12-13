// Coded by @qa-engineer
// Tests (T-E550-01) for docs/tickets/E550.md S1 and S2 (specs/e550-relaunch-after-sendback.md, Mechanism and
// Copy / Strings): a send-back after a batch lane's final report gets the lane a session again.
// WHY: a batch lane's session ends as soon as it sends its final report, and the launcher records the lane
// `finished`. When the integrator's CI check on that report is red, its send-back (`type: reply`) lands in the
// lane's `to-lane.md` where nobody reads it. The integrator re-runs the launcher with `--relaunch <lane>`: the
// launcher checks that the integrator's latest answer to the lane's LAST report is a `type: reply`, closes the
// old window, and starts a new session in the same worktree with the RECORDED base whose prompt points at that
// reply. A `type: close` restarts nothing (two sessions never share a worktree, and a closed lane needs none).
// A relaunched one-ticket lane must not be finished again by its old final report.
// Seams: the shared stand-ins of test/fixtures/e443b/harness.mjs (scripted window driver, fake clock whose poll
// sleeps post mailbox messages, temp primary + lane worktree + mailbox, temp host paths). Every case pre-writes
// the launch state recording the lane `finished` (as a finished run leaves it), so each check is reached on its own.
// Driven through the public CLI entry `runLaneLaunchCli` (argv) and the exported `renderPrompt` / `launchCommand`.
//
// Interface details decided by qa-engineer (see qa_reports/tests_e550-relaunch-after-sendback.md): the
// integrator's answer names the report as `re: to-integrator#<n>`; the record field is `relaunch: { toLane, report }`.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  FakeDriver,
  loadLaunch,
  loadManifestTools,
  makeEnv,
  makeDeps,
  runCli,
  runCore,
  cleanup,
  gitOk,
  branchOf,
  writeJson,
  readState,
  laneRecord,
  laneStatus,
  sha256,
  postMessage,
  laneReport,
  progressReport,
  setTicketStatus,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const LANE = "t1";
const TICKET = "T1";

// Copy / Strings (spec, verbatim).
const USAGE = "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket>]";
const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const RELAUNCHED = (lane, id, seq) => `relaunched ${lane} — window ${id} (send-back to-lane#${seq})`;
const REF = {
  unknown: (lane) => `--relaunch names ${lane}, which is not a lane of the manifest`,
  notFinished: (lane, status) => `${lane} is not recorded finished (launch status: ${status})`,
  noMailbox: (lane) => `the manifest names no mailbox for ${lane}`,
  noWorktree: (lane, p) => `${lane}'s worktree ${p} does not exist`,
  // E575 re-baseline (spec Copy / Strings e575.ref-stopped): the refusal now names accepted tickets too.
  stopped: (lane) =>
    `${lane} has a stopped ticket; --relaunch restarts only a lane whose tickets are all done, or whose every stopped ticket is awaiting manual verification and accepted by a 人類 Decisions row whose 內容 begins 驗收 <id>`,
  noReport: (lane) => `${lane} has sent no type: report to to-integrator.md`,
  noReply: (lane, n) => `the integrator has not answered ${lane}'s last report (to-integrator#${n}) with type: reply`,
  closed: (lane, n) => `the integrator closed ${lane}'s last report (to-integrator#${n}); a close does not restart the lane`,
  notClosed: (lane, id) => `${lane}'s old window ${id} did not close; close it and re-run`,
};
const SENDBACK = (toLaneFile, seq, n) =>
  `退回：整合者在 ${toLaneFile} 第 ${seq} 則（type: reply，re: to-integrator#${n}）退回了這條 lane 的收工回報。這個 session 只處理這則退回：先 tw_get_state，讀那則訊息，照它修正並 commit，再照 lane protocol §6 送一份收工回報，然後結束 session，不等 close。`;
const FINISHED = (lane, how) => `finished ${lane} — ${how}`;
const RESUMED = (lane, id) => `resumed ${lane} — window ${id} (its window was gone)`;

const ZERO_SIGNALS = { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 };

/** One integrator message appended to `<mailbox>/<lane>/to-lane.md` (lane-protocol §5 format). */
function toLane(env, lane, { seq, type, re, body = "CI run is red: test/x.test.mjs fails; fix and report again." }) {
  const file = path.join(env.mailbox, lane, "to-lane.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(
    file,
    ["--- msg", `seq: ${seq}`, "from: integrator", `type: ${type}`, `re: ${re}`, "time: 2026-12-08T10:00:00Z", "---", body, ""].join("\n"),
  );
}

/**
 * A one-ticket batch lane `t1` whose last ticket is `done` in its worktree, whose final lane report is message 2 of
 * `to-integrator.md` (a progress report is message 1), and whose launch record says `finished`, with an old window
 * the stand-in driver still shows. The recorded base is the primary's HEAD (the manifest commit), deliberately NOT
 * the manifest's `base:`, so a prompt rendered with the recorded base is told apart from one rendered afresh.
 * Switches: `worktree`, `ticket` (status), `reports`, `record` (false = no launch record), `recordStatus`,
 * `mailbox` (false = the manifest has no `mailbox:` line).
 */
async function finishedLane(L, opts = {}) {
  const { worktree = true, ticket = "done", reports = true, record = true, recordStatus = "finished", mailbox = true } = opts;
  const env = makeEnv({ lanes: [{ lane: LANE, tickets: [TICKET], wave: 1 }] });
  if (!mailbox) {
    const text = fs.readFileSync(env.manifest, "utf8").split("\n").filter((l) => !l.startsWith("mailbox:")).join("\n");
    fs.writeFileSync(env.manifest, text);
    gitOk(["add", "-A"], env.primary);
    gitOk(["commit", "-q", "-m", "manifest without mailbox"], env.primary);
  }
  const recordedBase = gitOk(["rev-parse", "HEAD"], env.primary);
  assert.notEqual(recordedBase, env.baseSha, "fixture: recorded base differs from the manifest base");
  const wt = env.worktree(LANE);
  if (worktree) {
    gitOk(["worktree", "add", "-q", "-b", branchOf(LANE), wt, env.baseSha], env.primary);
    if (ticket !== undefined) setTicketStatus(env, LANE, TICKET, ticket);
  }
  if (reports) {
    progressReport(env, LANE, 5); // to-integrator#1
    laneReport(env, LANE); // to-integrator#2: the final report
  }
  const driver = new FakeDriver();
  const oldId = await driver.open(L.launchCommand(wt, LANE));
  if (record) {
    writeJson(env.statePath, {
      version: 1,
      manifests: {
        [env.manifestKey]: {
          lanes: {
            [LANE]: {
              status: recordStatus,
              wave: 1,
              windowId: oldId,
              baseSha: recordedBase,
              signals: { ...ZERO_SIGNALS },
              reportFloor: 0,
              updatedAt: "2026-12-08T09:00:00.000Z",
            },
          },
        },
      },
    });
  }
  return { env, driver, oldId, recordedBase, wt, toLaneFile: path.join(env.mailbox, LANE, "to-lane.md") };
}

/** The prompt a relaunch must send: the batch render with the recorded base, one blank line, the send-back paragraph. */
async function expectedPrompt(f, seq, n) {
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const m = parseManifest(fs.readFileSync(f.env.manifest, "utf8"));
  const r = renderPrompt(m, LANE, { batch: true, base: f.recordedBase, primary: f.env.primary });
  assert.ok(r.ok, `fixture render: ${JSON.stringify(r.errors ?? [])}`);
  return `${r.prompt}\n\n${SENDBACK(f.toLaneFile, seq, n)}`;
}

const relaunchArgv = (env, lane = LANE) => [env.manifest, "--relaunch", lane];
const statSha = (env) => (fs.existsSync(env.statePath) ? sha256(env.statePath) : "absent");

/** A refusal: exit 1, the refusal line, no window opened or force-closed, nothing typed, state not written. */
async function assertRefused(L, f, reason, { argv } = {}) {
  const before = statSha(f.env);
  const opensBefore = f.driver.opens.length;
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
  const r = await runCli(L, argv ?? relaunchArgv(f.env), h.deps);
  assert.equal(r.code, 1, `exit 1:\nout:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`);
  assert.ok(h.err.includes(REFUSED(reason)), `refusal line:\n${h.err.join("\n")}`);
  assert.equal(f.driver.opens.length, opensBefore, "no window opened");
  assert.deepEqual(f.driver.closes, [], "no window force-closed");
  assert.equal(statSha(f.env), before, "the launch state is not written");
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// S1 / S2
// ---------------------------------------------------------------------------------------------------------------

test("S1: a send-back after the final report starts a new session — old window closed first, new window in the lane worktree, prompt = batch render with the recorded base + the send-back paragraph, record running with relaunch, relaunched line, then polled until a new lane report finishes it", async () => {
  // WHY: the reply is only acted on if a session reads it; the new session must work in the same worktree from the
  // same base as the lane's own run (two sessions never share a worktree, so the old window closes first), and its
  // prompt must name the exact reply. The integrator's latest answer to the LAST report decides: a close of an
  // earlier report (to-lane#2) does not hide the reply to the final one (to-lane#1).
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  toLane(f.env, LANE, { seq: 2, type: "close", re: "to-integrator#1", body: "progress noted" });
  let midRecord;
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) {
        midRecord = structuredClone(laneRecord(f.env, LANE));
        laneReport(f.env, LANE); // to-integrator#3: the relaunched session reports again
      }
    },
  });
  const r = await runCli(L, relaunchArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], "no refusal");
  assert.equal(r.code, 0, `the run ends once the relaunched lane reports again:\n${h.out.join("\n")}`);

  const wins = f.driver.of(LANE);
  assert.equal(wins.length, 2, "exactly one new window");
  const [oldWin, newWin] = wins;
  assert.equal(oldWin.id, f.oldId);
  assert.equal(oldWin.exists, false, "the old window is closed");
  assert.equal(newWin.command, L.launchCommand(f.wt, LANE), "the new window opens in the lane's worktree for the lane");
  const exitAt = h.timeline.findIndex((e) => e.kind === "write" && e.id === f.oldId && e.text === "/exit");
  const openAt = h.timeline.findIndex((e) => e.kind === "open" && e.id === newWin.id);
  assert.ok(exitAt >= 0, "the shared close routine sent /exit to the old window");
  assert.ok(openAt > exitAt, "the old window was closed before the new one opened");

  const want = await expectedPrompt(f, 1, 2);
  const sends = f.driver.writes.filter((w) => w.id === newWin.id && w.text === want);
  assert.equal(sends.length, 1, `the prompt is byte-equal to the batch render + send-back paragraph; sent:\n${f.driver.writes
    .filter((w) => w.id === newWin.id)
    .map((w) => JSON.stringify(w.text).slice(0, 200))
    .join("\n")}`);

  assert.ok(h.out.includes(RELAUNCHED(LANE, newWin.id, 1)), h.out.join("\n"));
  assert.ok(midRecord, "the run polled the relaunched lane");
  assert.equal(midRecord.status, "running");
  assert.equal(midRecord.windowId, newWin.id, "the record names the new window");
  assert.equal(midRecord.baseSha, f.recordedBase, "the record keeps the recorded base");
  assert.deepEqual(midRecord.relaunch, { toLane: 1, report: 2 }, "the record names the reply and the report it answers");
  assert.ok(h.out.includes(FINISHED(LANE, "lane report")), `the new lane report finishes it:\n${h.out.join("\n")}`);
  assert.equal(laneStatus(f.env, LANE), "finished");
});

test("S2: a close does not restart the lane — exit 1 with the close refusal, no window opened or closed, the record still finished and the state file unchanged", async () => {
  // WHY: a closed final report means the lane is done; a new session would re-open work nobody asked for. The
  // latest answer to the last report decides, so a close after an earlier reply wins.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  toLane(f.env, LANE, { seq: 2, type: "close", re: "to-integrator#2", body: "CI green on re-run; closed" });
  const h = await assertRefused(L, f, REF.closed(LANE, 2));
  assert.equal(f.driver.of(LANE).length, 1, "no new session");
  assert.equal(f.driver.of(LANE)[0].writes.length, 0, "nothing typed into the old window");
  assert.ok(!h.out.some((l) => l.startsWith(`relaunched ${LANE}`)), h.out.join("\n"));
  assert.equal(laneStatus(f.env, LANE), "finished");
});

// ---------------------------------------------------------------------------------------------------------------
// The other refusals, one each, in check order (spec Mechanism, Checks 1-7 and the close step)
// ---------------------------------------------------------------------------------------------------------------

test("relaunch refusal 1: a lane that is not in the manifest", async () => {
  // WHY: --relaunch acts only on a dispatchable lane of this manifest; a typo must not start anything.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  await assertRefused(L, f, REF.unknown("zz"), { argv: relaunchArgv(f.env, "zz") });
});

test("relaunch refusal 2: a lane with no launch record, and a lane recorded running, are not recorded finished", async () => {
  // WHY: only a lane whose session has ended may get a new one; a running lane already has a session.
  const L = await loadLaunch();
  const none = await finishedLane(L, { record: false });
  toLane(none.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  await assertRefused(L, none, REF.notFinished(LANE, "none"));

  const running = await finishedLane(L, { recordStatus: "running", reports: false });
  const h = makeDeps(running.env, { driver: running.driver, maxPolls: 2 });
  const r = await runCli(L, relaunchArgv(running.env), h.deps);
  assert.equal(r.code, 1, h.out.join("\n"));
  assert.ok(h.err.includes(REFUSED(REF.notFinished(LANE, "running"))), h.err.join("\n"));
  assert.equal(running.driver.opens.length, 1, "no new window");
});

test("relaunch refusal 3: a manifest without a mailbox", async () => {
  // WHY: without a mailbox there is no reply to point the new session at.
  const L = await loadLaunch();
  const f = await finishedLane(L, { mailbox: false });
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  await assertRefused(L, f, REF.noMailbox(LANE));
});

test("relaunch refusal 4: a lane whose worktree does not exist", async () => {
  // WHY: the new session must run in the lane's own worktree; the launcher never re-creates one here.
  const L = await loadLaunch();
  const f = await finishedLane(L, { worktree: false });
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  await assertRefused(L, f, REF.noWorktree(LANE, f.wt));
});

test("relaunch refusal 5: a lane with a stopped ticket", async () => {
  // WHY: resuming a stopped ticket after a ruling is a different flow (out of scope); --relaunch restarts only a
  // lane whose tickets are all done.
  const L = await loadLaunch();
  const f = await finishedLane(L, { ticket: "stopped — the scenario needs a ruling" });
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  await assertRefused(L, f, REF.stopped(LANE));
});

test("relaunch refusal 6: a lane that has sent no type: report", async () => {
  // WHY: a send-back answers a final report; with no report there is nothing to answer.
  const L = await loadLaunch();
  const f = await finishedLane(L, { reports: false });
  postMessage(f.env, LANE, { type: "question", re: "scope", body: "may I touch src/x.ts?" });
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#1" });
  await assertRefused(L, f, REF.noReport(LANE));
});

test("relaunch refusal 7: no reply to the last report — a reply to an earlier report, to to-integrator#20, or a non-reply message do not count", async () => {
  // WHY: only an answer to the LAST report counts, so after a relaunched session reports again a new relaunch
  // needs a new reply; `to-integrator#2` followed by a digit names another report.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#1" });
  toLane(f.env, LANE, { seq: 2, type: "reply", re: "to-integrator#20" });
  toLane(f.env, LANE, { seq: 3, type: "question", re: "to-integrator#2" });
  await assertRefused(L, f, REF.noReply(LANE, 2));
});

test("relaunch refusal: an old window that does not close — no new window, state not written", async () => {
  // WHY: two sessions never share a worktree; if the old window survives /exit and the forced close, nothing opens.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  f.driver.stayAfterExit.add(LANE);
  f.driver.stayAfterClose.add(LANE);
  const before = statSha(f.env);
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
  const r = await runCli(L, relaunchArgv(f.env), h.deps);
  assert.equal(r.code, 1, h.out.join("\n"));
  assert.ok(h.err.includes(REFUSED(REF.notClosed(LANE, f.oldId))), h.err.join("\n"));
  assert.equal(f.driver.opens.length, 1, "no new window");
  assert.equal(statSha(f.env), before, "the launch state is not written");
});

// ---------------------------------------------------------------------------------------------------------------
// argv, finishing again, resume, launch-state compatibility
// ---------------------------------------------------------------------------------------------------------------

test("relaunch argv: --relaunch without a value, with a value starting with -, twice, or with --close-finished is a usage error (exit 2, the usage line, no seam); with --wake-weekly in either order it is accepted", async () => {
  // WHY: --relaunch takes exactly one lane id; it and --close-finished are alternatives (one closes finished
  // windows and starts nothing, the other starts a session), so together they are a usage error before any seam.
  const L = await loadLaunch();
  const f = await finishedLane(L, { record: false });
  const m = f.env.manifest;
  const bad = [
    [m, "--relaunch"],
    [m, "--relaunch", "--wake-weekly"],
    [m, "--relaunch", "-x"],
    [m, "--relaunch", LANE, "--relaunch", LANE],
    [m, "--relaunch", LANE, "--close-finished"],
    [m, "--close-finished", "--relaunch", LANE],
  ];
  for (const argv of bad) {
    const h = makeDeps(f.env, { driver: f.driver });
    const r = await runCli(L, argv, h.deps);
    const label = JSON.stringify(argv.map((a) => (a === m ? "<manifest>" : a)));
    assert.equal(r.code, 2, `${label}: exit 2`);
    assert.ok(h.err.includes(USAGE), `${label}: usage line\n${h.err.join("\n")}`);
    assert.equal(f.driver.opens.length, 1, `${label}: no window`);
    assert.equal(h.calls.iterm, 0, `${label}: no seam called`);
    assert.equal(h.calls.featureStart.length, 0, `${label}: no feature start`);
  }
  for (const argv of [[m, "--relaunch", LANE, "--wake-weekly"], [m, "--wake-weekly", "--relaunch", LANE]]) {
    const h = makeDeps(f.env, { driver: f.driver });
    const r = await runCli(L, argv, h.deps);
    const label = JSON.stringify(argv.map((a) => (a === m ? "<manifest>" : a)));
    assert.ok(!h.err.includes(USAGE), `${label}: not a usage error\n${h.err.join("\n")}`);
    assert.equal(r.code, 1, `${label}: parsed and run, refused only because the lane has no record`);
    assert.ok(h.err.includes(REFUSED(REF.notFinished(LANE, "none"))), `${label}\n${h.err.join("\n")}`);
  }
});

test("relaunch: a relaunched one-ticket lane is not finished by its old final report — it stays running and polled", async () => {
  // WHY: the old final report is still in to-integrator.md; counting it would mark the relaunched lane finished at
  // the next look and drop the send-back session's own report.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 3 });
  const r = await runCli(L, relaunchArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], h.err.join("\n"));
  assert.equal(r.stopped, true, `the run keeps polling the relaunched lane:\n${h.out.join("\n")}`);
  assert.ok(!h.out.some((l) => l.startsWith(`finished ${LANE}`)), h.out.join("\n"));
  assert.equal(laneStatus(f.env, LANE), "running");
});

test("relaunch: a relaunched lane whose window goes is resumed by a plain re-run with the same prompt and keeps relaunch", async () => {
  // WHY: a window-gone resume must still point the session at the reply; the paragraph is rebuilt from the
  // record, so the resumed prompt is byte-identical to the relaunch prompt.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#2" });
  const h1 = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 3,
    onPoll: (n) => {
      if (n === 1) f.driver.of(LANE).at(-1).exists = false;
    },
  });
  const r1 = await runCli(L, relaunchArgv(f.env), h1.deps);
  assert.equal(r1.code, 0, h1.out.join("\n"));
  assert.equal(laneStatus(f.env, LANE), "window-gone", h1.out.join("\n"));

  const h2 = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
  await runCore(L, f.env, h2.deps);
  const wins = f.driver.of(LANE);
  assert.equal(wins.length, 3, `the plain re-run resumed the lane:\n${h2.out.join("\n")}`);
  assert.ok(h2.out.includes(RESUMED(LANE, wins[2].id)), h2.out.join("\n"));
  const want = await expectedPrompt(f, 1, 2);
  assert.equal(f.driver.writes.filter((w) => w.id === wins[2].id && w.text === want).length, 1, "the resumed prompt is byte-identical");
  const rec = laneRecord(f.env, LANE);
  assert.deepEqual(rec.relaunch, { toLane: 1, report: 2 }, "the resumed record carries relaunch");
  assert.equal(rec.baseSha, f.recordedBase);
});

test("relaunch launch state: a record whose relaunch is not two integers makes the state refused as unparseable", async () => {
  // WHY: `relaunch` is optional, but when present it must be { toLane, report } integers; a malformed one must not
  // be acted on silently.
  const L = await loadLaunch();
  const f = await finishedLane(L);
  for (const bad of [{ toLane: 1.5, report: 2 }, { toLane: "1", report: 2 }, { toLane: 1 }, [1, 2]]) {
    const state = readState(f.env);
    state.manifests[f.env.manifestKey].lanes[LANE].relaunch = bad;
    fs.writeFileSync(f.env.statePath, JSON.stringify(state, null, 2) + "\n");
    const h = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
    const r = await runCore(L, f.env, h.deps);
    assert.equal(r.code, 1, `${JSON.stringify(bad)}: refused`);
    assert.ok(h.err.some((l) => l.startsWith("lane-launch: refused — the launch state ") && l.endsWith("does not parse; move it aside")), h.err.join("\n"));
  }
});

test("relaunch launch state: a state file written before this change (no relaunch) and one with a well-formed relaunch both load; the version stays 1", async () => {
  // WHY: launch states already on disk must keep loading (LAUNCH_STATE_VERSION unchanged).
  const L = await loadLaunch();
  assert.equal(L.LAUNCH_STATE_VERSION, 1);
  const f = await finishedLane(L);
  for (const extra of [{}, { relaunch: { toLane: 3, report: 4 } }]) {
    const state = readState(f.env);
    const rec = state.manifests[f.env.manifestKey].lanes[LANE];
    delete rec.relaunch;
    Object.assign(rec, extra);
    fs.writeFileSync(f.env.statePath, JSON.stringify(state, null, 2) + "\n");
    const h = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
    const r = await runCore(L, f.env, h.deps);
    assert.deepEqual(h.err, [], `${JSON.stringify(extra)}: accepted\n${h.err.join("\n")}`);
    assert.equal(r.code, 0, `${JSON.stringify(extra)}: every lane finished, the run exits`);
    assert.equal(laneStatus(f.env, LANE), "finished");
  }
});
