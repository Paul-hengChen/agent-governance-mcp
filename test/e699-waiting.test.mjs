import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  loadConductor, makeLanesEnv, cleanup, dump, conduct, addDecisions, writeTicketFile, laneWorktree, writeLaunchRecords,
  writeFinishRecord, launchStatePath, listSection, LIST, OUT, HUMAN, AGENT, INTEGRATOR,
} from "./fixtures/e466/harness.mjs";

process.env.TZ = "Asia/Taipei";
const LATE_IN_UTC = "2026-11-28T17:30:00.000Z";
const LOCAL_DAY = "2026-11-29";

after(cleanup);

const AWAITING = "stopped — awaiting manual verification";
const DAY = "2026-12-20";
const lane = (id, rest = {}) => ({ lane: id, tickets: [id.toUpperCase()], wave: 1, ...rest });
const simulated = (ticket, ids) => `模擬驗收 ${ticket} ${ids}：通過；依據：在模擬器裡跑過；輸出：run.log`;
const ruling = (topic) => `裁決 ${topic}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：無`;
const agent = (content) => [DAY, AGENT, content];
const human = (content) => [DAY, HUMAN, content];
const integrator = (content) => [DAY, INTEGRATOR, content];

function waitingReader(C, env) {
  return async (expected, why) => {
    const h = await conduct(C, env, ["list", "--manifest", env.manifestKey]);
    assert.equal(h.code, 0, `${why}\n${dump(h)}`);
    const section = listSection(h.lines, "waiting");
    assert.deepEqual(section?.lines ?? [], expected, why);
    if (expected.length > 0) assert.equal(section.count, expected.length, `${why}: the count is the number of lines`);
  };
}

async function answer(C, env, ...args) {
  const h = await conduct(C, env, ["answer", ...args, "--manifest", env.manifestKey]);
  assert.equal(h.code, 0, `answer ${args.join(" ")}\n${dump(h)}`);
}

test("E699-S4: the second section shows open questions, lanes that wait for their cut approval, the device-or-person scenarios nobody covered, and the questions an integrator left to the human", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv(
    [
      lane("t1"),
      lane("t2", { approval: "human" }),
      lane("t3"),
      lane("t4"),
      lane("t5"),
      lane("t6"),
      lane("t8", { approval: "human" }),
      lane("t9", { approval: "human" }),
    ],
    { approval: true },
  );
  const inLane = (id, ticket) => writeTicketFile(laneWorktree(env, id), { id: id.toUpperCase(), ...ticket });
  writeTicketFile(env.primary, { id: "T1", status: "not started" });
  inLane("t1", { status: "stopped — the retry limit is unclear", question: "重試上限是 3 次還是 5 次？\n票沒有寫。" });
  writeTicketFile(env.primary, {
    id: "T3",
    status: AWAITING,
    scenarios: [
      ["S1", "The lamp is green", "device-or-person: 看燈號是不是綠的"],
      ["S2", "The screen is lit", "device-or-person: 看螢幕有沒有亮"],
      ["S3", "The log is written", "automated test"],
    ],
  });
  inLane("t4", {
    status: AWAITING,
    scenarios: [
      ["S1", "The fan turns", "device-or-person: 聽風扇有沒有轉"],
      ["S2", "The door opens", "device-or-person"],
    ],
  });
  inLane("t5", { status: "stopped — waiting on T1", question: "不該出現" });
  inLane("t6", { status: "stopped — abandoned by the human", question: "不該出現" });
  writeLaunchRecords(env, { t1: 1, t3: 1, t4: 1, t5: 1, t6: 1, t8: 1 });
  writeFinishRecord(env.primary, "t9");
  addDecisions(env, agent(simulated("T3", "S1")), agent(simulated("T4", "S1")));

  const T1 = "T1（t1）：stopped — the retry limit is unclear — 重試上限是 3 次還是 5 次？ 票沒有寫。";
  const CUT = "t2：等你看 cut（approval 是 human）";
  const T3_S1 = "T3 S1：看燈號是不是綠的";
  const T3_S2 = "T3 S2：看螢幕有沒有亮";
  const T4_S1 = "T4 S1：聽風扇有沒有轉";
  const T4_S2 = "T4 S2：The door opens";
  const waits = waitingReader(C, env);

  await waits([T1, CUT, T3_S2, T4_S2], "a simulated acceptance covers the scenario it names, on a merged ticket and on one that is only in its lane");

  addDecisions(env, human("追認 代理第 1、2 項"));
  await waits([T1, CUT, T3_S2, T4_S2], "a ratified simulated acceptance still covers");
  addDecisions(env, human("推翻 代理第 1 項：燈是紅的"));
  await waits([T1, CUT, T3_S1, T3_S2, T4_S2], "a human row overturned a ratified simulated acceptance");
  await answer(C, env, "--overturn", "2", "--text", "風扇沒轉");
  await waits([T1, CUT, T3_S1, T3_S2, T4_S1, T4_S2], "a stored reply overturned a ratified simulated acceptance");

  addDecisions(env, human("部分驗收 T30 S1、S2：別張票"));
  await waits([T1, CUT, T3_S1, T3_S2, T4_S1, T4_S2], "a partial acceptance of another ticket covers nothing here");
  addDecisions(env, human("部分驗收 T3 S1：看過了"));
  await waits([T1, CUT, T3_S2, T4_S1, T4_S2], "a human row accepted one scenario");
  await answer(C, env, "--accept", "T4", "--scenarios", "S1", "--text", "聽到了");
  await waits([T1, CUT, T3_S2, T4_S2], "a stored reply accepted one scenario");

  addDecisions(env, human("驗收 T30：別張票"));
  await waits([T1, CUT, T3_S2, T4_S2], "an acceptance of another ticket covers nothing here");
  addDecisions(env, human("驗收 T3：都好"));
  await waits([T1, CUT, T4_S2], "a human row accepted the whole ticket");
  await answer(C, env, "--accept", "T4", "--text", "都好");
  await waits([T1, CUT], "a stored reply accepted the whole ticket");

  addDecisions(env, human("裁決 T3：燈換成藍的"));
  await waits([T1, CUT, T3_S1, T3_S2], "a later human ruling on the ticket opens every check again");
  await answer(C, env, "--ticket", "T4", "--text", "風扇換大的");
  await waits([T1, CUT, T3_S1, T3_S2, T4_S1, T4_S2], "a later stored ruling on the ticket opens every check again");
  addDecisions(env, human("驗收 T3：都好"));
  await waits([T1, CUT, T4_S1, T4_S2], "accepted once more");
  addDecisions(env, agent(ruling("T3")));
  await waits([T1, CUT, T3_S1, T3_S2, T4_S1, T4_S2], "an agent's later ruling opens every check again too");

  const checks = [T3_S1, T3_S2, T4_S1, T4_S2];
  addDecisions(
    env,
    integrator("留給人類 PR #12：要不要重跑 CI？；原因：紅了兩次"),
    integrator("留給人類 T1：上限是幾次？；原因：票沒寫"),
    integrator("留給人類 T3：要不要換機器？；原因：手邊沒有"),
    integrator("留給人類 T1：要不要提示？；原因：規格也沒寫"),
  );
  const PR = "PR #12：要不要重跑 CI？ — 原因：紅了兩次";
  const T3_LEFT = "T3：要不要換機器？ — 原因：手邊沒有";
  const T1_LEFT = `${T1} — 原因：票沒寫；規格也沒寫`;
  await waits([T1_LEFT, CUT, PR, T3_LEFT, ...checks], "a question left to the human joins its ticket's line or gets its own");
  addDecisions(env, human("裁決 PR #1：關掉"));
  await answer(C, env, "--topic", "PR #12", "--text", "重跑一次");
  await waits([T1_LEFT, CUT, PR, T3_LEFT, ...checks], "neither another topic's ruling nor a reply that is only stored closes it");
  addDecisions(env, human("裁決 PR #12：重跑一次"), human("裁決 T1：3 次"));
  await waits([T1, CUT, T3_LEFT, ...checks], "a later human ruling closes it; a stopped ticket's line stays as long as its status");
  addDecisions(env, human("驗收 T3：都好"));
  await waits([T1, CUT, T4_S1, T4_S2], "a later acceptance closes it");

  addDecisions(env, integrator("留給人類 reply #1：是指哪一個上限？；原因：看不懂"));
  const REPLY = "reply #1：是指哪一個上限？ — 原因：看不懂";
  await waits([T1, CUT, REPLY, T4_S1, T4_S2], "a question on what a reply means");
  addDecisions(env, human("裁決 T7：照 reply #12 做"));
  await waits([T1, CUT, REPLY, T4_S1, T4_S2], "a row that names reply #12 does not answer reply #1");
  addDecisions(env, human("裁決 T7：reply #1 指的是重試上限"));
  await waits([T1, CUT, T4_S1, T4_S2], "a row on whatever ticket that names reply #1 answers it");

  fs.writeFileSync(launchStatePath(env), "not json\n");
  const unreadable = await conduct(C, env, ["list", "--manifest", env.manifestKey]);
  assert.equal(unreadable.code, 1, `an unreadable launch record is refused, not read as a lane that was never opened\n${dump(unreadable)}`);
  assert.ok(unreadable.err.some((l) => l.includes(launchStatePath(env))), dump(unreadable));
});

test("E699-S13: list --ticket prints the question, then every ruling, simulated acceptance and reply on the ticket in order with its number and whole content", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1"), lane("t2"), lane("t3")]);
  writeTicketFile(env.primary, { id: "T1", status: "not started" });
  writeTicketFile(laneWorktree(env, "t1"), { id: "T1", status: "stopped — the retry limit is unclear", question: "重試上限是幾次？" });
  writeTicketFile(env.primary, { id: "T2", status: "not started" });
  writeTicketFile(laneWorktree(env, "t2"), { id: "T1", status: "done" });
  const history = async (id) => {
    const h = await conduct(C, env, ["list", "--ticket", id, "--manifest", env.manifestKey]);
    assert.equal(h.code, 0, `${id}\n${dump(h)}`);
    return h.lines;
  };

  addDecisions(
    env,
    ["2026-12-20", AGENT, ruling("T1")],
    ["2026-12-20", AGENT, ruling("PR #12")],
    ["2026-12-21", HUMAN, "推翻 代理第 1 項：改成 5 次 \\| 先試", "reply #1"],
    ["2026-12-21", HUMAN, "裁決 T1：改成 5 次 \\| 先試", "reply #1"],
    ["2026-12-22", AGENT, ruling("T1")],
    ["2026-12-23", AGENT, simulated("T1", "S1")],
    ["2026-12-24", HUMAN, "追認 代理第 4 項", "reply #2"],
    ["2026-12-25", HUMAN, "裁決 T2：先不做", "調節器視窗"],
  );
  const stored = await conduct(C, env, ["answer", "--ticket", "T1", "--text", "再加一句提示", "--manifest", env.manifestKey], { now: LATE_IN_UTC });
  assert.equal(stored.code, 0, dump(stored));

  assert.deepEqual(await history("T1"), [
    "T1（t1）：stopped — the retry limit is unclear — 重試上限是幾次？",
    `代理第 1 項（2026-12-20）：${ruling("T1")} — reply #1 推翻`,
    "reply #1（2026-12-21）：裁決 T1：改成 5 次 | 先試",
    `代理第 3 項（2026-12-22）：${ruling("T1")}`,
    `代理第 4 項（2026-12-23）：${simulated("T1", "S1")} — reply #2 追認`,
    `reply #3（${LOCAL_DAY}）：裁決 T1：再加一句提示 — 還沒搬進清單`,
  ]);
  assert.deepEqual(
    await history("T2"),
    ["T2（t2）：not started", "調節器視窗（2026-12-25）：裁決 T2：先不做"],
    "a ticket that its lane's worktree does not hold is read in the primary checkout; a row that take-answers did not write shows its source",
  );
  assert.deepEqual(await history("T3"), ["T3（t3）：—", "沒有裁決，也沒有回覆"]);
  assert.deepEqual(await history("PR #12"), ["PR #12（—）：—", `代理第 2 項（2026-12-20）：${ruling("PR #12")}`], "a topic that only a ruling row names");

  for (const id of ["T", "T10", "PR #1"]) {
    const h = await conduct(C, env, ["list", "--ticket", id, "--manifest", env.manifestKey]);
    assert.equal(h.code, 1, `${id}\n${dump(h)}`);
    assert.deepEqual(h.out, [], id);
    assert.deepEqual(h.err, [OUT.refused(LIST.noTicket(env.manifestKey, id))], id);
  }
});

test("E699-S15: an overturn after an acceptance opens the check again, and a later simulated acceptance that stands keeps it covered", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1"), lane("t2")]);
  for (const id of ["T1", "T2"]) {
    writeTicketFile(env.primary, { id, status: AWAITING, scenarios: [["S1", "The lamp is green", "device-or-person: 看燈號"]] });
  }
  addDecisions(
    env,
    agent(simulated("T1", "S1")),
    human("驗收 T1：都好"),
    human("推翻 代理第 1 項：看錯了"),
    agent(simulated("T2", "S1")),
    agent(simulated("T2", "S1")),
    human("推翻 代理第 2 項：那次跑錯版本"),
  );
  await waitingReader(C, env)(["T1 S1：看燈號"], "only the first ticket's check waits");
});
