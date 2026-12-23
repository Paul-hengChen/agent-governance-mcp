import { test, after } from "node:test";
import assert from "node:assert/strict";
import { cleanup, gitOk, laneRecord, laneReport, laneStatus, loadLaunch, progressReport, setTicketStatus } from "./fixtures/e443b/harness.mjs";
import {
  AWAITING, FINISHED, INTEG, NO_REPLY, QUESTION, UNATTENDED, assertRefused, commitOn, editFile, finishedLanes,
  humanRow, launch, lastWindow, oneLane, promptOf, relaunchArgs, rendered, reply, rowLine, ticketPath,
} from "./e698-helpers.test.mjs";

after(cleanup);

const KEPT = (lane) => `kept ${lane} — ticket stopped`;
const CLOSED = (lane, id) => `closed ${lane} — window ${id}`;
const STOPPED_REFUSAL =
  "t1 has a stopped ticket; --relaunch restarts only a lane whose tickets are all done, or whose every stopped ticket is awaiting manual verification and accepted by a 人類 Decisions row whose 內容 begins 驗收 <id>";
const ACCEPT = (id) => humanRow(`驗收 ${id}：通過，外接螢幕上看過。`);
const ACCEPTANCE = "驗收：人類已驗收";
const SEND_BACK = (f, seq, report) =>
  `退回：整合者在 ${f.env.mailbox}/t1/to-lane.md 第 ${seq} 則（type: reply，re: to-integrator#${report}）退回了這條 lane 的收工回報。`;

const setStatus = (root, id, status) => editFile(ticketPath(root, id), (text) => text.replace(/^status: .*$/m, `status: ${status}`));

function integrate(env, statuses) {
  gitOk(["branch", INTEG, "main"], env.primary);
  commitOn(env, INTEG, "merge the wave", () => {
    for (const [id, status] of Object.entries(statuses)) setStatus(env.primary, id, status);
  });
}

const closeFinished = (L, f) => launch(L, f, ["--close-finished"], { maxPolls: 1 });

function assertKept(f, run, lane) {
  assert.equal(run.code, 0, run.said);
  assert.equal(run.out.filter((l) => l === KEPT(lane)).length, 1, `one kept line\n${run.said}`);
  assert.equal(lastWindow(f, lane).exists, true, `${lane}'s window stays open`);
  assert.deepEqual(lastWindow(f, lane).writes, [], `nothing is typed into ${lane}'s window`);
}

test("E698 S4: --close-finished closes the window of a merged lane that awaits a person when unattendedAfterMinutes is set, and keeps it without the setting", async (t) => {
  const L = await loadLaunch();
  const LOCAL = { artifacts: "local", knowledge: "local" };
  const cases = [
    ["the ticket awaits a person on the integration branch", {}, { T1: AWAITING }],
    ["one ticket awaits a person there and the other is done", {}, { T1: AWAITING, T1B: "done" }],
    ["with knowledge local the primary checkout's copy awaits a person", LOCAL, { T1: AWAITING }],
  ];
  for (const [name, config, statuses] of cases) {
    const merged = async (extra) => {
      const f = await finishedLanes(L, { lanes: oneLane(Object.keys(statuses)), statuses: { t1: statuses }, config: { ...config, ...extra } });
      if (config === LOCAL) for (const [id, status] of Object.entries(statuses)) setStatus(f.env.primary, id, status);
      else integrate(f.env, statuses);
      return f;
    };

    await t.test(`${name}: the window closes`, async () => {
      const f = await merged(UNATTENDED);
      const run = await closeFinished(L, f);
      assert.equal(run.code, 0, run.said);
      assert.deepEqual(run.out, [CLOSED("t1", f.oldId.t1)], run.said);
      assert.equal(lastWindow(f).exists, false);
      assert.equal(laneRecord(f.env, "t1").windowClosed, true);
    });

    await t.test(`${name}, without the setting: the window stays`, async () => {
      const f = await merged({});
      assertKept(f, await closeFinished(L, f), "t1");
    });
  }
});

test("E698 S5: --close-finished keeps the window of a lane that also stopped on a question and of a lane that is not merged yet", async () => {
  const L = await loadLaunch();
  const f = await finishedLanes(L, {
    lanes: [...oneLane(["T1", "T1B"]), { lane: "t2", tickets: ["T2"], wave: 1 }],
    statuses: { t1: { T1: AWAITING, T1B: QUESTION }, t2: { T2: AWAITING } },
    config: UNATTENDED,
  });
  integrate(f.env, { T1: AWAITING, T1B: QUESTION });
  const run = await closeFinished(L, f);
  assertKept(f, run, "t1");
  assertKept(f, run, "t2");
});

const relaunch = (L, f, options = { maxPolls: 1 }) => launch(L, f, relaunchArgs, options);

test("E698 S6: a simulated or a partial acceptance starts no session that sets the ticket to done", async (t) => {
  const L = await loadLaunch();
  const rows = {
    "a 代理 row 模擬驗收": ["代理", "模擬驗收 T1 S1：通過；依據：在模擬環境裡跑；輸出：s1.log", "simulated run"],
    "a 人類 row 部分驗收": humanRow("部分驗收 T1 S1：通過，其餘還沒看。"),
  };
  for (const [name, row] of Object.entries(rows)) {
    const awaiting = (options) => finishedLanes(L, { statuses: { t1: { T1: AWAITING } }, rows: [row], config: UNATTENDED, ...options });

    await t.test(`${name}: refused as a lane that nobody sent back`, async () => {
      const f = await awaiting();
      assertRefused(f, await relaunch(L, f), 1, NO_REPLY("t1", 1));

      reply(f.env, "t1", { type: "close", report: 1 });
      assertRefused(f, await relaunch(L, f), 1, "the integrator closed t1's last report (to-integrator#1); a close does not restart the lane");

      const silent = await awaiting({ report: false });
      assertRefused(silent, await relaunch(L, silent), 1, "t1 has sent no type: report to to-integrator.md");
    });

    await t.test(`${name}: a reply starts the send-back, not the acceptance`, async () => {
      const f = await awaiting();
      reply(f.env, "t1", { report: 1 });
      const run = await relaunch(L, f);
      assert.deepEqual(run.err, [], run.said);
      assert.ok(promptOf(f).includes(SEND_BACK(f, 1, 1)), promptOf(f).slice(-600));
      assert.ok(!promptOf(f).includes(ACCEPTANCE), "the session is not told to set the ticket to done");
    });
  }
});

const RELAUNCHED = (id, seq) => `relaunched t1 — window ${id} (send-back to-lane#${seq})`;

test("E698 S16: --relaunch sends back a lane that awaits a person when unattendedAfterMinutes is set", async (t) => {
  const L = await loadLaunch();
  const sentBack = async (statuses, { rows, config = UNATTENDED } = {}) => {
    const f = await finishedLanes(L, { lanes: oneLane(Object.keys(statuses)), statuses: { t1: statuses }, rows, config });
    reply(f.env, "t1", { report: 1 });
    return f;
  };

  for (const [name, rows] of [["no 驗收 row", []], ["a 人類 row that accepts the awaiting ticket", [ACCEPT("T1")]]]) {
    await t.test(`beside a done ticket, with ${name}: a send-back that ends with the lane report`, async () => {
      const f = await sentBack({ T1: AWAITING, T2: "done" }, { rows });
      const run = await relaunch(L, f, { onPoll: (n) => { if (n === 2) laneReport(f.env, "t1"); } });
      assert.deepEqual(run.err, [], run.said);
      assert.ok(run.out.includes(RELAUNCHED(lastWindow(f).id, 1)), run.said);
      assert.equal(f.driver.of("t1").length, 2, "one new window");
      assert.equal(f.driver.of("t1")[0].exists, false, "the old window is closed");
      assert.ok(promptOf(f).startsWith(await rendered(f.env, "t1", f.baseSha)), "every ticket of the lane is listed");
      assert.ok(promptOf(f).includes(SEND_BACK(f, 1, 1)), promptOf(f).slice(-600));
      assert.ok(!promptOf(f).includes(ACCEPTANCE), promptOf(f).slice(-600));
      assert.equal(run.code, 0, run.said);
      assert.ok(run.out.includes(FINISHED("t1", "lane report")), run.said);
      assert.equal(laneStatus(f.env, "t1"), "finished");
    });

    await t.test(`beside a ticket that is not started, with ${name}: the prompt lists only that one`, async () => {
      const f = await sentBack({ T1: AWAITING, T3: "not started" }, { rows });
      const run = await relaunch(L, f, {
        onPoll: (n) => {
          if (n !== 2) return;
          setTicketStatus(f.env, "t1", "T3", "done");
          laneReport(f.env, "t1");
        },
      });
      assert.deepEqual(run.err, [], run.said);
      assert.ok(run.out.includes(RELAUNCHED(lastWindow(f).id, 1)), run.said);
      assert.ok(promptOf(f).startsWith(await rendered(f.env, "t1", f.baseSha, ["T1"])), "only T3 is listed");
      assert.ok(promptOf(f).includes(SEND_BACK(f, 1, 1)), promptOf(f).slice(-600));
      assert.equal(run.code, 0, run.said);
      assert.equal(f.driver.of("t1").length, 2, `the awaiting ticket gets no session of its own\n${run.said}`);
      assert.ok(run.out.includes(FINISHED("t1", "lane report")), run.said);
    });
  }

  for (const [name, statuses] of [
    ["another ticket is stopped on a question", { T1: AWAITING, T1B: QUESTION }],
    ["another ticket waits on one that is", { T1: AWAITING, T1B: QUESTION, T2: "stopped — waiting on T1B" }],
    ["another ticket waits on a ticket of another lane", { T1: AWAITING, T2: "stopped — waiting on T4" }],
  ]) {
    await t.test(`refused as today when ${name}`, async () => {
      const f = await sentBack(statuses, { rows: [ACCEPT("T1")] });
      assertRefused(f, await relaunch(L, f), 1, STOPPED_REFUSAL);
    });
  }

  await t.test("refused as today without the setting", async () => {
    const f = await sentBack({ T1: AWAITING, T2: "done" }, { config: {} });
    assertRefused(f, await relaunch(L, f), 1, STOPPED_REFUSAL);
  });

  await t.test("without a reply the 驗收 rows still start the acceptance session", async () => {
    const f = await finishedLanes(L, {
      lanes: oneLane(["T1", "T2"]), statuses: { t1: { T1: AWAITING, T2: "done" } }, rows: [ACCEPT("T1")], config: UNATTENDED,
    });
    const run = await relaunch(L, f);
    assert.ok(run.out.includes(`relaunched t1 — window ${lastWindow(f).id} (accepted T1)`), run.said);
    assert.ok(promptOf(f).includes(ACCEPTANCE) && promptOf(f).includes(rowLine(ACCEPT("T1"))), promptOf(f).slice(-600));
  });
});

test("E698 S17: a progress report does not end a send-back, the lane report does", async (t) => {
  const L = await loadLaunch();
  const LANES = { "one ticket awaits a person": { T1: AWAITING }, "one awaits a person and one is done": { T1: AWAITING, T2: "done" } };
  for (const [name, statuses] of Object.entries(LANES)) {
    const start = async () => {
      const f = await finishedLanes(L, { lanes: oneLane(Object.keys(statuses)), statuses: { t1: statuses }, config: UNATTENDED });
      reply(f.env, "t1", { report: 1 });
      return f;
    };

    await t.test(`${name}: running after the progress reports, finished after the lane report`, async () => {
      const f = await start();
      const seen = [];
      const run = await relaunch(L, f, {
        onPoll: (n) => {
          seen.push(laneStatus(f.env, "t1"));
          if (n === 1 || n === 3) progressReport(f.env, "t1");
          if (n === 5) laneReport(f.env, "t1");
        },
      });
      assert.deepEqual(seen, ["running", "running", "running", "running", "running"], run.said);
      assert.equal(run.code, 0, run.said);
      assert.equal(f.driver.of("t1").length, 2, `one session\n${run.said}`);
      assert.deepEqual(run.out.filter((l) => l.startsWith("finished ")), [FINISHED("t1", "lane report")]);
    });

    await t.test(`${name}: a ticket that stops on a question ends it with the report of the stop`, async () => {
      const f = await start();
      const run = await relaunch(L, f, {
        onPoll: (n) => {
          if (n !== 2) return;
          setTicketStatus(f.env, "t1", Object.keys(statuses).at(-1), QUESTION);
          progressReport(f.env, "t1");
        },
      });
      assert.equal(run.code, 0, run.said);
      assert.ok(run.out.includes(FINISHED("t1", "batch stop")), run.said);
    });
  }
});
