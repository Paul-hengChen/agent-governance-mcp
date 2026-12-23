import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeThreeWaveEnv, makeLanesEnv, makeDeps, cleanup, cli, dump, conduct, addDecisions, writeTicketFile,
  laneWorktree, writeLaunchRecords, pushFinishRecords, sendWaveDone, handOver, readState, messages, listSection, LIST, OUT, USAGE,
  HUMAN, AGENT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const DAY = "2026-12-20";
const ruling = (topic) => `裁決 ${topic}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：無`;
const simulated = (ticket, ids) => `模擬驗收 ${ticket} ${ids}：通過；依據：在模擬器裡跑過；輸出：run.log`;
const agent = (content) => [DAY, AGENT, content];
const human = (content) => [DAY, HUMAN, content];
const isIntegratorLine = (l) => l.startsWith("no integrator is open") || / is closed — conductor\.mjs wave-done /.test(l);

function session(C, env, driver) {
  const run = async (code, ...args) => {
    const h = await conduct(C, env, [...args, "--manifest", env.manifestKey], { driver });
    assert.equal(h.code, code, `${args.join(" ")}\n${dump(h)}`);
    return h;
  };
  const stored = async () => listSection((await run(0, "list")).lines, "stored");
  return { run, stored };
}

async function openWave(C, env, wave) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  return h.driver;
}

test("E699-S7: --ratify covers only the rulings that the last list without --ticket printed and that nobody answered since", async () => {
  const C = await loadConductor();
  const start = () => {
    const env = makeLanesEnv([{ lane: "t1", tickets: ["T1"], wave: 1 }]);
    addDecisions(env, agent(ruling("T1")), agent(ruling("T1")));
    return { env, ...session(C, env) };
  };
  const ratified = (h, n, row) => assert.ok(h.lines.includes(LIST.recorded(n, row)), dump(h));
  const nothingLeft = async (s, count) => {
    const h = await s.run(0, "answer", "--ratify");
    assert.deepEqual(h.lines, [LIST.nothing], dump(h));
    assert.equal((await s.stored())?.count ?? 0, count, "nothing more is stored");
  };

  const plain = start();
  await nothingLeft({ ...plain, stored: async () => undefined }, 0);
  await plain.run(0, "list");
  addDecisions(plain.env, agent(ruling("T1")));
  await plain.run(0, "list", "--ticket", "T1");
  ratified(await plain.run(0, "answer", "--ratify"), 1, "追認 代理第 1、2 項");
  const again = await plain.run(0, "answer", "--ratify");
  assert.deepEqual(again.lines, [LIST.nothing], dump(again));
  assert.deepEqual((await plain.stored()).lines.filter((l) => !isIntegratorLine(l)), ["追認 代理第 1、2 項"], "the second one stored nothing");
  ratified(await plain.run(0, "answer", "--ratify"), 2, "追認 代理第 3 項");
  await nothingLeft(plain, 2);

  const byReply = start();
  await byReply.run(0, "list");
  await byReply.run(0, "answer", "--overturn", "2", "--text", "改成 5 次");
  ratified(await byReply.run(0, "answer", "--ratify"), 2, "追認 代理第 1 項");

  const byRow = start();
  await byRow.run(0, "list");
  addDecisions(byRow.env, human("推翻 代理第 2 項：改成 5 次"));
  ratified(await byRow.run(0, "answer", "--ratify"), 1, "追認 代理第 1 項");
});

test("E699-S8: answer stores each kind of reply word for word, tells the open integrator without carrying the reply, and refuses what it cannot record", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 1 }]);
  writeTicketFile(laneWorktree(env, "t1"), {
    id: "T1",
    status: "stopped — awaiting manual verification",
    scenarios: [
      ["S1", "The log is written", "automated test"],
      ["S2", "The lamp is green", "device-or-person: 看燈號"],
      ["S3", "The fan turns", "device-or-person: 聽風扇"],
    ],
  });
  addDecisions(env, agent(ruling("T1")), agent(simulated("T1", "S2")), agent(ruling("PR #7")));
  const driver = await openWave(C, env, 1);
  const { run, stored } = session(C, env, driver);

  const odd = "  不要：改成 5 次；依據：「我說的」 | $HOME `x`\n第二行 \\ 完 ";
  const cases = [
    [["--overturn", "1"], odd, [`推翻 代理第 1 項：${odd}`, `裁決 T1：${odd}`]],
    [["--overturn", "2"], "燈是紅的", ["推翻 代理第 2 項：燈是紅的"]],
    [["--ticket", "T1"], "-1 也可以", ["裁決 T1：-1 也可以"]],
    [["--ticket", "PR #7"], "--ratify", ["裁決 PR #7：--ratify"]],
    [["--accept", "T1"], "都看過了", ["驗收 T1：都看過了"]],
    [["--accept", "T1", "--scenarios", "S2, S3"], "兩個都好", ["部分驗收 T1 S2、S3：兩個都好"]],
    [["--topic", "PR #12"], "重跑一次", ["裁決 PR #12：重跑一次"]],
  ];
  const shown = (rows) => rows[0].replaceAll("\n", "<br>");
  for (const [i, [args, text, rows]] of cases.entries()) {
    const n = i + 1;
    const h = await run(0, "answer", ...args, "--text", text);
    assert.deepEqual(h.lines, [LIST.recorded(n, shown(rows))], `an open integrator needs no open command\n${dump(h)}`);
    const mail = messages(env.toIntegrator);
    assert.equal(mail.length, n, "one message for each reply");
    assert.deepEqual([mail.at(-1).headers.type, mail.at(-1).headers.re], ["reply", "take-answers"]);
    assert.equal(mail.at(-1).body.trim(), `reply #${n} is stored — run conductor.mjs take-answers --manifest ${env.manifestKey}`);
    const waiting = await stored();
    assert.deepEqual(waiting, { count: n, lines: cases.slice(0, n).map((c) => shown(c[2])) }, "list shows every reply nobody moved");
  }
  const storeFile = path.join(env.mailbox, `replies-${encodeURIComponent(env.manifestKey)}.jsonl`);
  const storeText = fs.readFileSync(storeFile, "utf8");
  const entries = storeText.trimEnd().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(entries.map((e) => [e.number, e.rows]), cases.map(([, , rows], i) => [i + 1, rows]), "the store holds the given text unchanged");

  const ok = ["--text", "好"];
  const refusals = [
    [["--overturn", "9", ...ok], `${env.manifestKey} has no agent ruling 9`],
    [["--ticket", "T1", "--text", ""], "the reply has no text"],
    [["--ticket", "T1", "--text", " \n\t "], "the reply has no text"],
    [["--ticket", "T99", ...ok], LIST.noTicket(env.manifestKey, "T99")],
    [["--accept", "T99", ...ok], LIST.noTicket(env.manifestKey, "T99")],
    [["--accept", "T1", "--scenarios", "S2,S1", ...ok], "S1 is not a device-or-person scenario of T1"],
    [["--accept", "T1", "--scenarios", "S9", ...ok], "S9 is not a device-or-person scenario of T1"],
    [["--accept", "T2", "--scenarios", "S1", ...ok], "S1 is not a device-or-person scenario of T2"],
    ...["", "PR：12", "PR\n12"].map((topic) => [["--topic", topic, ...ok], 'a topic is not empty and holds no "：" and no line break']),
  ];
  for (const [args, reason] of refusals) {
    const h = await run(1, "answer", ...args);
    assert.deepEqual([h.out, h.err], [[], [OUT.refused(reason)]], JSON.stringify(args));
  }
  const usageErrors = [
    [],
    ok,
    ["--ticket", "T1"],
    ["--ratify", ...ok],
    ["--ratify", "--ticket", "T1", ...ok],
    ["--ticket", "T1", "--topic", "x", ...ok],
    ["--ticket", "T1", "--scenarios", "S2", ...ok],
    ["--bogus", "x", ...ok],
  ];
  for (const args of usageErrors) {
    const h = await run(2, "answer", ...args);
    assert.deepEqual([h.out, h.err], [[], [USAGE]], JSON.stringify(args));
  }
  assert.equal(fs.readFileSync(storeFile, "utf8"), storeText, "a refused answer stores nothing");
  assert.equal(messages(env.toIntegrator).length, cases.length, "a refused answer sends nothing");

  await run(0, "take-answers");
  assert.equal(await stored(), undefined, "the replies leave the list once take-answers has moved them");

  fs.appendFileSync(storeFile, "not json\n");
  for (const [args, code] of [[["cap"], 2], [["list"], 1], [["answer", "--ticket", "T1", ...ok], 1], [["take-answers"], 1]]) {
    const h = await run(code, ...args);
    assert.ok(h.err.some((l) => l.includes(path.basename(storeFile)) && l.includes("does not parse")), `${args[0]} names the broken store\n${dump(h)}`);
  }
});

test("E699-S9: without an open integrator answer and list say how to open one, with the wave the run opened last, or name wave-done at step wave-closed", async () => {
  const C = await loadConductor();
  const reply = ["answer", "--ticket", "T1", "--text", "改成 5 次"];
  const assertTold = async (env, driver, line, why) => {
    const { run, stored } = session(C, env, driver);
    const mailBefore = messages(env.toIntegrator).length;
    const h = await run(0, ...reply);
    assert.deepEqual(h.lines, [LIST.recorded(1, "裁決 T1：改成 5 次"), line], `${why}\n${dump(h)}`);
    assert.equal(messages(env.toIntegrator).length, mailBefore, `${why}: no integrator reads a message`);
    assert.deepEqual(await stored(), { count: 1, lines: ["裁決 T1：改成 5 次", line] }, `${why}: list prints the line below the replies`);
    await run(0, "take-answers");
    const after = (await run(0, "list")).lines;
    assert.deepEqual(after, [LIST.empty(env.manifestKey)], `${why}: no line once the reply is moved`);
  };

  const done = makeThreeWaveEnv();
  writeLaunchRecords(done, { t1: 1, t2: 2, t3: 3 });
  pushFinishRecords(done, ["t1", "t2", "t3"]);
  const doneDriver = await openWave(C, done, 3);
  sendWaveDone(done, { wave: 3, pr: 42 });
  const last = makeDeps({ driver: doneDriver });
  assert.equal(await cli(C, done, ["wave-done"], last), 0, dump(last));
  assert.deepEqual([readState(done).step, readState(done).wave], ["done", 3]);
  await assertTold(done, doneDriver, LIST.openCommand(done.manifestKey, 3), "a run at step done, a ticket of wave 1");

  const gone = makeThreeWaveEnv();
  const goneDriver = await openWave(C, gone, 2);
  goneDriver.win(goneDriver.opens[0].id).exists = false;
  await assertTold(gone, goneDriver, LIST.openCommand(gone.manifestKey, 2), "wave 2 is open and its window is gone");

  const closed = makeEnv();
  const closedDriver = await openWave(C, closed, 1);
  writeLaunchRecords(closed, { t1: 1 });
  sendWaveDone(closed, { wave: 1, pr: 42 });
  const report = makeDeps({ driver: closedDriver });
  assert.equal(await cli(C, closed, ["wave-done"], report), 0, dump(report));
  assert.deepEqual([readState(closed).step, readState(closed).wave], ["wave-closed", 1]);
  await assertTold(closed, closedDriver, LIST.waveClosed(1), "step wave-closed");

  const noRun = makeThreeWaveEnv();
  await assertTold(noRun, undefined, LIST.openCommand(noRun.manifestKey, 1), "no run and no launch record");
  const launched = makeThreeWaveEnv();
  writeLaunchRecords(launched, { t1: 1, t2: 2 });
  await assertTold(launched, undefined, LIST.openCommand(launched.manifestKey, 2), "no run, wave 2 launched");

  const unsure = makeEnv();
  const unsureDriver = await openWave(C, unsure, 1);
  unsureDriver.exists = async () => {
    throw Object.assign(new Error("spawnSync osascript ETIMEDOUT"), { code: "ETIMEDOUT" });
  };
  const h = await session(C, unsure, unsureDriver).run(0, ...reply);
  assert.deepEqual(h.lines, [LIST.recorded(1, "裁決 T1：改成 5 次")], "a window check that fails counts as an open integrator");
  assert.equal(messages(unsure.toIntegrator).length, 1, "so the reply is announced in its mailbox");
});
