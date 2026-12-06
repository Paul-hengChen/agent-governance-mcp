// Coded by @qa-engineer
// Tests (T-E518-01) for docs/tickets/E518.md S1, S2, S3, S4, S8 (specs/e518-close-stopped-lane.md, design
// decisions 2–5 and 7). S5 and S6 live in test/e518-unreadable-local.test.mjs; S7 is a `command` scenario the
// judge runs.
// WHY: after a person verifies a device-or-person scenario, the integrator marks the ticket `done` on the
// integration branch only, so the lane worktree keeps reading `stopped — …` and `--close-finished` used to skip
// the lane silently, leaving its window for the human to close by hand. The contract pinned here: for a finished
// lane with a stopped worktree ticket, the close pass reads the same tickets on the manifest's integration branch
// (local branch first; `origin/<name>` only when the local branch does not exist; no fetch) and closes the window
// only when every ticket reads exactly `done` there; any other reading keeps the window, leaves the record alone and
// prints `kept <lane> — ticket stopped`.
// Over the E443b stand-ins (scripted window driver, fake clock) with a real temp git primary; see
// test/fixtures/e518/flow.mjs. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  loadLaunch,
  makeEnv,
  cleanup,
  laneRecord,
  laneStatus,
  EXIT_LINE,
  INTEG,
  WAITING_MANUAL,
  NOT_STARTED,
  KEPT,
  CLOSED,
  laneOf,
  runToStoppedFinish,
  makeIntegBranch,
  makeOriginOnly,
  closeFinished,
  submitted,
} from "./fixtures/e518/flow.mjs";

after(cleanup);

/** The window was closed through the existing path: /exit, recorded closed, the closed line, no kept line. */
function assertClosed(env, laneId, win, before, run) {
  assert.equal(run.r.code, 0, run.said);
  assert.deepEqual(submitted(win.writes.slice(before)), [EXIT_LINE], `/exit went into ${laneId}'s window: ${run.said}`);
  assert.equal(laneRecord(env, laneId).windowClosed, true, "the launch record says the window is closed");
  assert.ok(run.out.includes(CLOSED(laneId, win.id)), run.said);
  assert.ok(!run.out.includes(KEPT(laneId)), `no kept line for a closed lane: ${run.said}`);
  assert.equal(laneStatus(env, laneId), "finished");
}

/** The window was kept: no input, record unchanged, exactly the kept line, exit 0. */
function assertKept(env, laneId, win, before, recBefore, run) {
  assert.equal(run.r.code, 0, `the run still exits 0: ${run.said}`);
  assert.deepEqual(win.writes.slice(before), [], `${laneId}'s window gets nothing`);
  assert.deepEqual(laneRecord(env, laneId), recBefore, "the launch record is not changed");
  assert.notEqual(laneRecord(env, laneId).windowClosed, true);
  assert.equal(run.out.filter((l) => l === KEPT(laneId)).length, 1, `one kept line on stdout: ${run.said}`);
  assert.ok(!run.out.some((l) => l.startsWith(`closed ${laneId} `) || l.startsWith(`not closed ${laneId} `)), run.said);
}

/** Run 1 to a stopped finish; returns the window and the state to compare run 2 against. */
async function stoppedLane(L, env, laneId, ids) {
  const h1 = await runToStoppedFinish(L, env, laneId, ids);
  const win = h1.driver.of(laneId)[0];
  assert.ok(win, "run 1 opened the lane's window");
  return { driver: h1.driver, win, before: win.writes.length, recBefore: structuredClone(laneRecord(env, laneId)) };
}

// ---------------------------------------------------------------------------------------------------------------

test("S1: done on the local integration branch closes the stopped lane's window, records it closed, prints closed, no kept line", async () => {
  // WHY: the integrator's `done` on the integration branch is the verification record; once every ticket reads
  // `done` there, the window is clutter and goes through the same close path as any finished lane.
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: "done" } });

  const run = await closeFinished(L, env, s.driver);
  assertClosed(env, "t1", s.win, s.before, run);
});

test("S2: with no local integration branch, done on origin/<integration branch> closes the window as in S1, without a fetch", async () => {
  // WHY: the integration branch may live only on the remote in this checkout (ruling R5); the remote-tracking ref
  // already on disk is read as-is — the close pass never fetches.
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: "done" }, origin: true, local: false });

  const run = await closeFinished(L, env, s.driver);
  assertClosed(env, "t1", s.win, s.before, run);
  assert.ok(!run.gitCalls.some((a) => a.includes("fetch") || a.includes("pull")), `no git fetch/pull: ${JSON.stringify(run.gitCalls)}`);
});

test("S3: a ticket still stopped on the integration branch keeps the window, leaves the record, prints the kept line", async () => {
  // WHY: verification has not been recorded yet; closing would end a session a person may still need.
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: WAITING_MANUAL } });

  const run = await closeFinished(L, env, s.driver);
  assertKept(env, "t1", s.win, s.before, s.recBefore, run);
});

test("S4: two stopped tickets, one done and one still stopped on the integration branch, keep the window with the kept line", async () => {
  // WHY: the close condition is every ticket `done` (R9), not any; one unverified ticket keeps the lane open.
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1", "T1B"])] });
  const s = await stoppedLane(L, env, "t1", ["T1", "T1B"]);
  makeIntegBranch(env, { statuses: { T1: "done", T1B: WAITING_MANUAL } });

  const run = await closeFinished(L, env, s.driver);
  assertKept(env, "t1", s.win, s.before, s.recBefore, run);
});

test("S8: a ticket that reads not started on the existing local integration branch keeps the window, with no fall-through to origin", async () => {
  // WHY: the integration branch name is reused across waves, so before the lane is merged its copy reads
  // `not started`; that is not verification. A local branch that exists is the answer — `origin/<name>` (here
  // reading `done`) is consulted only when the local branch does not exist (decision 4).
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: NOT_STARTED } });
  makeOriginOnly(env, { branch: INTEG, statuses: { T1: "done" } });

  const run = await closeFinished(L, env, s.driver);
  assertKept(env, "t1", s.win, s.before, s.recBefore, run);
});
