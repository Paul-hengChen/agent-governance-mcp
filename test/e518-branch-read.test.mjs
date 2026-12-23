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

function assertClosed(env, laneId, win, before, run) {
  assert.equal(run.r.code, 0, run.said);
  assert.deepEqual(submitted(win.writes.slice(before)), [EXIT_LINE], `/exit went into ${laneId}'s window: ${run.said}`);
  assert.equal(laneRecord(env, laneId).windowClosed, true, "the launch record says the window is closed");
  assert.ok(run.out.includes(CLOSED(laneId, win.id)), run.said);
  assert.ok(!run.out.includes(KEPT(laneId)), `no kept line for a closed lane: ${run.said}`);
  assert.equal(laneStatus(env, laneId), "finished");
}

function assertKept(env, laneId, win, before, recBefore, run) {
  assert.equal(run.r.code, 0, `the run still exits 0: ${run.said}`);
  assert.deepEqual(win.writes.slice(before), [], `${laneId}'s window gets nothing`);
  assert.deepEqual(laneRecord(env, laneId), recBefore, "the launch record is not changed");
  assert.notEqual(laneRecord(env, laneId).windowClosed, true);
  assert.equal(run.out.filter((l) => l === KEPT(laneId)).length, 1, `one kept line on stdout: ${run.said}`);
  assert.ok(!run.out.some((l) => l.startsWith(`closed ${laneId} `) || l.startsWith(`not closed ${laneId} `)), run.said);
}

async function stoppedLane(L, env, laneId, ids) {
  const h1 = await runToStoppedFinish(L, env, laneId, ids);
  const win = h1.driver.of(laneId)[0];
  assert.ok(win, "run 1 opened the lane's window");
  return { driver: h1.driver, win, before: win.writes.length, recBefore: structuredClone(laneRecord(env, laneId)) };
}

test("S1: done on the local integration branch closes the stopped lane's window, records it closed, prints closed, no kept line", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: "done" } });

  const run = await closeFinished(L, env, s.driver);
  assertClosed(env, "t1", s.win, s.before, run);
});

test("S2: with no local integration branch, done on origin/<integration branch> closes the window as in S1, without a fetch", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: "done" }, origin: true, local: false });

  const run = await closeFinished(L, env, s.driver);
  assertClosed(env, "t1", s.win, s.before, run);
  assert.ok(!run.gitCalls.some((a) => a.includes("fetch") || a.includes("pull")), `no git fetch/pull: ${JSON.stringify(run.gitCalls)}`);
});

test("S3: a ticket still stopped on the integration branch keeps the window, leaves the record, prints the kept line", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: WAITING_MANUAL } });

  const run = await closeFinished(L, env, s.driver);
  assertKept(env, "t1", s.win, s.before, s.recBefore, run);
});

test("S4: two stopped tickets, one done and one still stopped on the integration branch, keep the window with the kept line", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1", "T1B"])] });
  const s = await stoppedLane(L, env, "t1", ["T1", "T1B"]);
  makeIntegBranch(env, { statuses: { T1: "done", T1B: WAITING_MANUAL } });

  const run = await closeFinished(L, env, s.driver);
  assertKept(env, "t1", s.win, s.before, s.recBefore, run);
});

test("S8: a ticket that reads not started on the existing local integration branch keeps the window, with no fall-through to origin", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
  const s = await stoppedLane(L, env, "t1", ["T1"]);
  makeIntegBranch(env, { statuses: { T1: NOT_STARTED } });
  makeOriginOnly(env, { branch: INTEG, statuses: { T1: "done" } });

  const run = await closeFinished(L, env, s.driver);
  assertKept(env, "t1", s.win, s.before, s.recBefore, run);
});
