import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  loadLaunch, makeEnv, cleanup, laneRecord, laneStatus, setTicketStatus, postMessage, gitOk, branchOf, historyRecord,
} from "./fixtures/e443b/harness.mjs";
import { lane, commitInWorktree, mergeIntoMain, finishShipped, makeDeps, runCore, laneReport } from "./fixtures/e465/flow.mjs";

after(cleanup);

const QUESTION = "stopped — which port should the server use?";
const AWAITING_VERIFICATION = "stopped — awaiting manual verification";
const T1_STOPS = { t1: { T1: QUESTION } };
const human = (l) => ({ ...l, approval: "human" });
const waitingNotAncestor = (l, dep) => `waiting ${l} — depends on ${dep}: branch feat/${dep}-fx is not an ancestor of main`;
const waitingNoBranch = (l, dep) => `waiting ${l} — depends on ${dep}: branch feat/${dep}-fx is gone and ${dep} has no finish record`;
const notStartedHuman = (l) => `not started ${l} — approval is human`;
const laterWave = (n, m) => `wave ${n} waits until every lane of wave ${m} that can start is finished`;
const exitLine = (n) => `lane-launch: no lane of wave ${n} is running — exiting`;

const text = (h) => `out:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`;
const started = (h) => h.driver.opens.map((o) => o.lane);
const linesAbout = (h, l) => h.out.filter((line) => line.startsWith(`waiting ${l} `) || line.startsWith(`not started ${l} `));
const laterWaveLines = (h) => h.out.filter((line) => /^wave \d+ waits until /.test(line));

function finishLane(env, laneId, statuses) {
  for (const [ticket, status] of Object.entries(statuses)) setTicketStatus(env, laneId, ticket, status);
  const tip = commitInWorktree(env, laneId);
  if (Object.values(statuses).some((s) => s.startsWith("stopped"))) {
    postMessage(env, laneId, { re: "batch stop", body: "batch stop: the lane waits for an answer" });
  } else {
    laneReport(env, laneId);
  }
  return tip;
}

function openByHand(env, laneId) {
  gitOk(["worktree", "add", "-q", "-b", branchOf(laneId), env.worktree(laneId), "main"], env.primary);
}

async function run(L, env, statuses = {}, { windowGone = [] } = {}) {
  const tips = {};
  let h;
  h = makeDeps(env, {
    onPoll: () => {
      for (const { lane: l, id } of h.driver.opens) {
        if (windowGone.includes(l)) h.driver.windows.get(id).exists = false;
        else tips[l] ??= finishLane(env, l, statuses[l] ?? {});
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.stopped, false, `the launcher run ends by itself\n${text(h)}`);
  assert.equal(r.code, 0, `the launcher run exits 0\n${text(h)}`);
  assert.deepEqual(h.err, [], text(h));
  for (const l of Object.keys(tips)) assert.equal(laneStatus(env, l), "finished", `${l} finished\n${text(h)}`);
  return { h, tips };
}

async function firstWave(L, envOpts, statuses, lanes) {
  const env = makeEnv(envOpts);
  const { h, tips } = await run(L, env, statuses);
  assert.deepEqual(started(h), lanes, `precondition: the first run starts the lanes of wave 1 that can start\n${text(h)}`);
  return { env, tips };
}

test("S1: with t1 of wave 1 stopped on a question and not merged, the launcher starts t5 of wave 3, which depends on nothing, does not start t3, which depends on t1, and prints once that t3 waits on t1", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3)];
  const { env } = await firstWave(L, { lanes }, T1_STOPS, ["t1"]);

  const { h } = await run(L, env);
  assert.deepEqual(started(h), ["t5"], `the unrelated later lane starts, the dependent lane does not\n${text(h)}`);
  assert.equal(laneRecord(env, "t3"), undefined, "t3 was never started");
  assert.deepEqual(linesAbout(h, "t3"), [waitingNotAncestor("t3", "t1")], text(h));
});

test("S2: with a human-approval lane of wave 1 never opened and the rest of wave 1 finished and merged, the launcher starts the wave-2 lane that does not depend on it, and prints one not-started line for the human lane and one waiting line for its dependent", async () => {
  const L = await loadLaunch();
  const lanes = [human(lane("t1", "T1", 1)), lane("t2", "T2", 1), lane("t3", "T3", 2, ["t1"]), lane("t4", "T4", 2)];
  const { env, tips } = await firstWave(L, { lanes, approval: true }, {}, ["t2"]);
  mergeIntoMain(env, tips.t2, "t2");

  const { h } = await run(L, env);
  assert.deepEqual(started(h), ["t4"], `only the independent wave-2 lane starts\n${text(h)}`);
  assert.equal(laneRecord(env, "t1"), undefined, "the human lane was not opened");
  assert.equal(laneRecord(env, "t3"), undefined, "its dependent was not opened");
  assert.deepEqual(linesAbout(h, "t1"), [notStartedHuman("t1")], text(h));
  assert.deepEqual(linesAbout(h, "t3"), [waitingNoBranch("t3", "t1")], text(h));
});

test("S3: with t1 of wave 1 done but not merged, the launcher starts neither its wave-2 dependent t3 nor t5 of wave 3, and prints that wave 3 waits until every lane of wave 2 that can start is finished", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3)];
  const { env } = await firstWave(L, { lanes }, { t1: { T1: "done" } }, ["t1"]);

  const { h } = await run(L, env);
  assert.deepEqual(started(h), [], `no lane starts while t1 only waits for its merge\n${text(h)}`);
  assert.deepEqual(linesAbout(h, "t3"), [waitingNotAncestor("t3", "t1")], text(h));
  assert.deepEqual(laterWaveLines(h), [laterWave(3, 2)], text(h));
});

test("S4: once t5 of wave 3 has merged and t1's ticket is resolved and t1 merged, the launcher starts the released wave-2 lane t3 and not t7 of wave 4", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3), lane("t7", "T4", 4)];
  const { env } = await firstWave(L, { lanes }, T1_STOPS, ["t1"]);
  const second = await run(L, env);
  assert.deepEqual(started(second.h), ["t5"], `while t1 is stopped, t5 of wave 3 runs\n${text(second.h)}`);
  mergeIntoMain(env, second.tips.t5, "t5");
  setTicketStatus(env, "t1", "T1", "done");
  mergeIntoMain(env, commitInWorktree(env, "t1"), "t1");

  const { h } = await run(L, env);
  assert.deepEqual(started(h), ["t3"], `the released lane runs before wave 4\n${text(h)}`);
  assert.equal(laneRecord(env, "t7"), undefined, "t7 was not started");
  assert.deepEqual(laterWaveLines(h), [laterWave(3, 2), laterWave(4, 2)], text(h));
});

test("S5: with every lane finished except held ones, the launcher prints exactly one line for each held lane, naming the dependency that holds it, starts nothing and exits 0", async () => {
  const L = await loadLaunch();
  const lanes = [
    lane("t1", "T1", 1),
    lane("t2", "T2", 1),
    lane("t3", "T3", 2, ["t2", "t1"]),
    human(lane("t4", "T4", 2, ["t2"])),
    lane("t5", "T5", 3, ["t3"]),
    human(lane("t6", "T1B", 4)),
  ];
  const { env } = await firstWave(L, { lanes, approval: true }, { ...T1_STOPS, t2: { T2: "done" } }, ["t1", "t2"]);

  const { h } = await run(L, env);
  assert.deepEqual(started(h), [], `nothing starts\n${text(h)}`);
  assert.equal(h.calls.featureStart.length, 0, "no worktree is made");
  assert.deepEqual(h.out, [
    waitingNotAncestor("t3", "t1"),
    waitingNotAncestor("t4", "t2"),
    waitingNoBranch("t5", "t3"),
    notStartedHuman("t6"),
    exitLine(4),
  ], "one line for each held lane, wave by wave, then the exit line");
});

test("S15: a human-approval lane of wave 1 that a person opened by hand, with every ticket done, its lane report sent, no launch record and not merged, counts as finished: it does not hold its wave-2 dependent t3, so the launcher keeps t5 of wave 3 waiting for wave 2", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ approval: true, lanes: [human(lane("t1", "T1", 1)), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3)] });
  openByHand(env, "t1");
  finishLane(env, "t1", { T1: "done" });

  const { h } = await run(L, env);
  assert.equal(laneRecord(env, "t1"), undefined, "precondition: the launcher has no record of t1");
  assert.deepEqual(started(h), [], `t3 only waits for t1's merge, so wave 3 does not pass it\n${text(h)}`);
  assert.deepEqual(linesAbout(h, "t1"), [], `a finished lane is not listed as waiting for the human\n${text(h)}`);
  assert.deepEqual(linesAbout(h, "t3"), [waitingNotAncestor("t3", "t1")], text(h));
  assert.deepEqual(laterWaveLines(h), [laterWave(3, 2)], text(h));
});

test("S16: a lane of wave 1 that a person opened by hand, with its lane report sent, its ticket stopped on a question and no launch record, counts as stopped: it holds its wave-2 dependent t3, and the launcher starts t5 of wave 3", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3)] });
  openByHand(env, "t1");
  setTicketStatus(env, "t1", "T1", QUESTION);
  commitInWorktree(env, "t1");
  laneReport(env, "t1");

  const { h } = await run(L, env);
  assert.equal(laneRecord(env, "t1"), undefined, "the launcher does not open t1 a second time");
  assert.deepEqual(started(h), ["t5"], `the unrelated later lane starts\n${text(h)}`);
  assert.deepEqual(linesAbout(h, "t3"), [waitingNotAncestor("t3", "t1")], text(h));
});

test("S18: with t1 of wave 1 merged while its ticket still reads stopped — awaiting manual verification, the launcher starts its wave-2 dependent t3 and not t5 of wave 3", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3)];
  const { env, tips } = await firstWave(L, { lanes }, { t1: { T1: AWAITING_VERIFICATION } }, ["t1"]);
  mergeIntoMain(env, tips.t1, "t1");

  const { h } = await run(L, env);
  assert.deepEqual(started(h), ["t3"], `a merged lane holds nothing, stopped or not\n${text(h)}`);
  assert.deepEqual(linesAbout(h, "t3"), [], text(h));
  assert.deepEqual(laterWaveLines(h), [laterWave(3, 2)], text(h));
});

test("S19: a wave-2 lane that the launcher opened and whose window is gone is resumed though its dependency has stopped again and is not merged, and t5 of wave 3 does not start", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3)];
  const { env, tips } = await firstWave(L, { lanes }, {}, ["t1"]);
  mergeIntoMain(env, tips.t1, "t1");
  const second = await run(L, env, {}, { windowGone: ["t3"] });
  assert.deepEqual(started(second.h), ["t3"], `precondition: t3 was opened\n${text(second.h)}`);
  assert.equal(laneStatus(env, "t3"), "window-gone", `precondition: t3's window is gone\n${text(second.h)}`);
  setTicketStatus(env, "t1", "T1", QUESTION);
  commitInWorktree(env, "t1");

  const { h } = await run(L, env);
  assert.deepEqual(started(h), ["t3"], `the opened lane goes on, the later wave waits\n${text(h)}`);
  assert.ok(h.out.includes(`resumed t3 — window ${h.driver.opens[0].id} (its window was gone)`), text(h));
  assert.deepEqual(linesAbout(h, "t3"), [], text(h));
  assert.deepEqual(laterWaveLines(h), [laterWave(3, 2)], text(h));
});

test("S23: with one ticket of t1 done and the other at stopped — awaiting manual verification, t1 not merged, the launcher runs wave 3 and prints the line of wave 4, then the line of the held wave-2 lane t3, and nothing yet for t7 of wave 4, which t3 holds", async () => {
  const L = await loadLaunch();
  const lanes = [
    { ...lane("t1", "T1", 1), tickets: ["T1", "T1B"] }, lane("t3", "T3", 2, ["t1"]), lane("t5", "T5", 3), lane("t7", "T4", 4, ["t3"]),
  ];
  const { env } = await firstWave(L, { lanes }, { t1: { T1: "done", T1B: AWAITING_VERIFICATION } }, ["t1"]);

  const { h } = await run(L, env);
  assert.deepEqual(started(h), ["t5"], text(h));
  assert.deepEqual(h.out.slice(0, 2), [laterWave(4, 3), waitingNotAncestor("t3", "t1")], text(h));
  assert.deepEqual(linesAbout(h, "t7"), [], `a held lane above the wave that runs has no line of its own\n${text(h)}`);
});

test("S24: of two wave-1 lanes that a person opened by hand and that sent no lane report, the human-approval one with a finish record and the one with a batch stop both count as finished: neither is opened, the dependent of the first keeps wave 3 waiting", async () => {
  const L = await loadLaunch();
  const env = makeEnv({
    approval: true,
    lanes: [human(lane("t1", "T1", 1)), lane("t2", "T2", 1), lane("t3", "T3", 2, ["t1"]), lane("t4", "T4", 2, ["t2"]), lane("t5", "T5", 3)],
  });
  openByHand(env, "t1");
  commitInWorktree(env, "t1");
  historyRecord(env, "t1");
  openByHand(env, "t2");
  finishLane(env, "t2", { T2: QUESTION });

  const { h } = await run(L, env);
  assert.deepEqual(started(h), [], text(h));
  assert.deepEqual([...linesAbout(h, "t1"), ...linesAbout(h, "t2")], [], text(h));
  assert.deepEqual(linesAbout(h, "t3"), [waitingNotAncestor("t3", "t1")], text(h));
  assert.deepEqual(linesAbout(h, "t4"), [waitingNotAncestor("t4", "t2")], text(h));
  assert.deepEqual(laterWaveLines(h), [laterWave(3, 2)], text(h));
});

test("S35: a wave-2 lane whose two dependencies are done and only wait for their merge is not held and keeps one waiting line for each of them", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t2", "T2", 1), lane("t3", "T3", 2, ["t1", "t2"]), lane("t5", "T5", 3)];
  const { env } = await firstWave(L, { lanes }, {}, ["t1", "t2"]);

  const { h } = await run(L, env);
  assert.deepEqual(started(h), [], text(h));
  assert.deepEqual(linesAbout(h, "t3"), [waitingNotAncestor("t3", "t1"), waitingNotAncestor("t3", "t2")], text(h));
});

test("S36: under pr-open, when t1 got another commit after it finished, only the first one merged and its branch is gone, t1 is not merged: its dependent t3 does not start and waits on it", async () => {
  const L = await loadLaunch();
  const lanes = [lane("t1", "T1", 1), lane("t3", "T3", 2, ["t1"])];
  const { env, tips } = await firstWave(L, { lanes, config: { waveDoneAt: "pr-open" } }, {}, ["t1"]);
  setTicketStatus(env, "t1", "T1", "done");
  commitInWorktree(env, "t1");
  const second = await run(L, env);
  assert.deepEqual(started(second.h), [], `precondition: a run while t1's branch still exists\n${text(second.h)}`);
  mergeIntoMain(env, tips.t1, "t1");
  finishShipped(env, "t1");

  const { h } = await run(L, env);
  assert.deepEqual(started(h), [], text(h));
  assert.deepEqual(linesAbout(h, "t3"), ["waiting t3 — depends on t1: t1's work has not merged into main"], text(h));
});
