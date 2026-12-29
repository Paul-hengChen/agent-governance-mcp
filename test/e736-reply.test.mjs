import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import {
  loadConductor, makeEnv, cleanup, dump, conduct, addDecisions, insertRows, readManifest, writeTicketFile, writeLaunchRecords, launchStatePath,
  recordRun, messages, listSection, gitOk, FakeDriver, LIST, OUT, USAGE, HUMAN, AGENT, SCRIPT,
} from "./fixtures/e466/harness.mjs";

process.env.TZ = "Asia/Taipei";

const outsideDirs = [];
after(() => {
  cleanup();
  for (const dir of outsideDirs) fs.rmSync(dir, { recursive: true, force: true });
});

const NOW = "2026-12-29T10:05:00.000Z";
const ASKED = "2026-12-29T10:00:00Z";
const DEADLINE = "2026-12-29T10:30:00Z";
const DAY = "2026-12-29";
const MODE_ON = { unattendedAfterMinutes: 30, prAutoMerge: true, conductorEvents: true, conductorAnswers: true };
const TEXT = "Retry 3 times, or 5?\nA — 3 (recommended) | B — 5：after a pause";
const SHOWN = TEXT.replace("\n", "<br>");
const TOPIC = "merge order of wave 2";
const OTHER_MANIFEST = "specs/fanout-other.md";
const NO_TABLE = "docs/plain.md";
const LABEL = "U123";

const picked = (subject, token, text = TEXT) => `裁決 ${subject}：問題「${text}」：選 ${token}`;
const recommended = (subject, text = TEXT) => `裁決 ${subject}：問題「${text}」：照整合者的建議`;
const ruling = (subject) => `裁決 ${subject}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：無`;
const undone = (n, decision = "維持 3 次") => `不採用代理第 ${n} 項的決定「${decision}」，照它的改回做：改成 5 次`;
const agent = (content) => ["2026-12-20", AGENT, content];
const human = (content, date = "2026-12-20", source = "window") => [date, HUMAN, content, source];

const switchedOff = 'reply is switched off — "conductorAnswers" is not true in .current/.config.json';
const noEventFile = 'reply needs the event file — "conductorEvents" is not true in .current/.config.json';
const noMode = (what) => `reply needs unattended mode — ${what}`;
const hasReply = (mail, n) => `mail ${mail} has reply #${n} already`;
const outOfDate = (mail, subject) => `mail ${mail} is out of date — ${subject} has a later reply`;
const timeOver = (mail, deadline) => `the time to answer mail ${mail} ended at ${deadline}; ratify or overturn the agent's ruling by its number`;
const answeredRuling = (n) => `agent ruling ${n} has an answer already`;
const noPart = (n) => `agent ruling ${n} has no 改回 part; overturn it at the machine`;
const noCheck = (id) => `${id} has no check that waits for a person`;
const notACheck = (scenario, id) => `${scenario} is no check of ${id} that waits for a person`;
const noRuling = (env, n) => `${env.manifestKey} has no agent ruling ${n}`;
const NO_PARSE = {
  store: (env) => `the reply store <primary>/.git/agc-conductor/${path.basename(storeOf(env))} does not parse; repair the line or move the file aside`,
  state: "the conductor state <primary>/.git/agc-conductor.json does not parse; move it aside",
  launch: "the launch state <primary>/.git/agc-lane-launch.json does not parse; move it aside",
};

const storeOf = (env, manifest = env.manifestKey) => path.join(env.mailbox, `replies-${encodeURIComponent(manifest)}.jsonl`);
const eventsFile = (env) => path.join(env.gitCommonDir, "agc-conductor-events.jsonl");
const readLines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter((l) => l !== "").map((l) => JSON.parse(l)) : []);
const storeLines = (env, manifest) => readLines(storeOf(env, manifest));
const replyEvents = (env) => readLines(eventsFile(env)).filter((e) => e.type === "reply");
const setConfig = (checkout, config) => fs.writeFileSync(path.join(checkout, ".current", ".config.json"), `${JSON.stringify({ schema_version: 2, ...config }, null, 2)}\n`);
const without = (config, ...keys) => Object.fromEntries(Object.entries(config).filter(([key]) => !keys.includes(key)));

function writeQuestions(env, ...questions) {
  const lines = questions.map((q, i) => JSON.stringify({
    v: 1, seq: i + 1, at: ASKED, type: "question", kind: "human-only", text: TEXT, window: "100", asked: ASKED, manifest: env.manifestKey, ...q,
  }));
  fs.writeFileSync(eventsFile(env), `${lines.join("\n")}\n`);
}

const recorded = (env, fields = {}) =>
  recordRun({ ...env, runRecordKey: env.recordKey, branch: "main" }, { step: "integrator-gone", windowId: "7", ...fields });

async function openIntegrator(env) {
  const driver = new FakeDriver([]);
  const windowId = await driver.open("integrator");
  recorded(env, { step: "integrator-open", wave: 1, windowId });
  return driver;
}

const awaiting = (env, id, ...scenarios) => writeTicketFile(env.primary, {
  id,
  status: "stopped — awaiting manual verification",
  scenarios: [["S1", "It works", "automated test"], ...scenarios.map((s) => [s, `Look at ${s}`, `device-or-person: 看 ${s}`])],
});

const TIMED_63 = { mail: 63, kind: "timed-question", deadline: DEADLINE, ticket: "T1" };
const ON_TOPIC_64 = { mail: 64, topic: TOPIC };

function fullEnv(config = MODE_ON) {
  const env = makeEnv({ config });
  addDecisions(env, ...[1, 2, 3, 4].map((n) => agent(ruling(`PR #${n}`))));
  awaiting(env, "T2", "S4", "S5");
  writeQuestions(env, TIMED_63, ON_TOPIC_64);
  return env;
}

const choices = (env) => {
  const on = ["--manifest", env.manifestKey];
  return [["--mail", "63", "--pick", "B"], ["--mail", "64", "--recommended"], ["--ratify", "2", ...on], ["--overturn", "3", ...on], ["--accept", "T2", ...on]];
};

async function reply(C, env, args, { now = NOW, ...options } = {}) {
  const h = await conduct(C, env, ["reply", ...args], { now, ...options });
  for (const line of [...h.out, ...h.err]) assert.ok(!line.includes(env.dir), `a line holds a path of the machine: ${line}`);
  return h;
}

async function runs(C, env, argv, { now = NOW, ...options } = {}) {
  const h = await conduct(C, env, [...argv, "--manifest", env.manifestKey], { now, ...options });
  assert.equal(h.code, 0, `${argv.join(" ")}\n${dump(h)}`);
  return h;
}
const answers = (C, env, on, options) => runs(C, env, ["answer", ...on, "--text", "改成 5 次"], options);

function everythingOf(env) {
  const files = {};
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files[path.relative(env.gitCommonDir, full)] = fs.readFileSync(full, "utf8");
    }
  };
  for (const name of fs.readdirSync(env.gitCommonDir).filter((n) => n.startsWith("agc-"))) {
    const full = path.join(env.gitCommonDir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else files[name] = fs.readFileSync(full, "utf8");
  }
  return { files, manifest: readManifest(env), status: gitOk(["status", "--porcelain"], env.primary) };
}

async function stops(C, env, args, code, errLines, options) {
  const before = everythingOf(env);
  const h = await reply(C, env, args, options);
  const what = `reply ${args.join(" ")}`;
  assert.deepEqual([h.code, h.out, h.err], [code, [], errLines], what);
  assert.deepEqual(everythingOf(env), before, `${what} stores nothing, mails nobody and writes no event line`);
}
const refused = (C, env, args, reasons, options) => stops(C, env, args, 1, [reasons].flat().map(OUT.refused), options);

async function stored(C, env, args, rows, { fields = {}, manifest = env.manifestKey, after: following, now = NOW, ...options } = {}) {
  const before = storeLines(env, manifest);
  const events = replyEvents(env).length;
  const h = await reply(C, env, args, { now, ...options });
  const what = `reply ${args.join(" ")}\n${dump(h)}`;
  assert.deepEqual([h.code, h.err], [0, []], what);
  const number = before.length + 1;
  const line = { number, at: now, rows, outside: true, ...fields };
  assert.deepEqual(storeLines(env, manifest), [...before, line], what);
  assert.equal(h.out[0], LIST.recorded(number, rows[0].replaceAll("\n", "<br>")), what);
  if (following !== undefined) assert.deepEqual(h.out.slice(1), following, what);
  assert.equal(replyEvents(env).length, events + 1, `${what}: one event line`);
  return h;
}

async function atHome(env, act) {
  const saved = process.env.HOME;
  process.env.HOME = env.dir;
  try {
    return await act();
  } finally {
    if (saved === undefined) delete process.env.HOME;
    else process.env.HOME = saved;
  }
}

test("S1: reply stores the option picked for a mailed question as the human's ruling on its ticket, with the question in front, and tells the open integrator", async () => {
  const C = await loadConductor();
  for (const token of ["B", "Z"]) {
    const env = makeEnv({ config: MODE_ON });
    const driver = await openIntegrator(env);
    writeQuestions(env, TIMED_63);
    const h = await stored(C, env, ["--mail", "63", "--pick", token, "--by", LABEL], [picked("T1", token)], { driver, fields: { mail: 63, by: LABEL }, after: [] });
    assert.deepEqual(h.out, [`recorded as reply #1: 裁決 T1：問題「${SHOWN}」：選 ${token}`], "one line, and nothing about an integrator");
    const mail = messages(env.toIntegrator);
    assert.deepEqual(mail.map((m) => [m.headers.type, m.headers.re, m.body.trim()]), [
      ["reply", "take-answers", `reply #1 is stored — run conductor.mjs take-answers --manifest ${env.manifestKey}`],
    ]);
    assert.ok(!fs.readFileSync(env.toIntegrator, "utf8").includes(LABEL), "the label is in no mail");
  }
});

test("S2: reply stores the recommended option of a question about a topic, in the manifest of the recorded run when the question names none", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: MODE_ON });
  recorded(env);
  writeQuestions(env, { ...ON_TOPIC_64, manifest: undefined });
  await stored(C, env, ["--mail", "64", "--recommended"], [recommended(TOPIC)], { fields: { mail: 64 } });
});

test("S3: take-answers marks a reply from outside in the cell 出處, moves it once, and writes the label nowhere", async () => {
  const C = await loadConductor();
  const env = fullEnv();
  const outside = (n) => `reply #${n}，外部程式`;
  const by = ["--by", LABEL];
  const [pick, , ratify, overturn, accept] = choices(env);
  await stored(C, env, [...pick, ...by], [picked("T1", "B")], { fields: { mail: 63, by: LABEL } });
  await answers(C, env, ["--ticket", "T1"]);
  await stored(C, env, [...ratify, ...by], ["追認 代理第 2 項"], { fields: { by: LABEL } });
  await stored(C, env, [...overturn, ...by], [`推翻 代理第 3 項：${undone(3)}`, `裁決 PR #3：${undone(3)}`], { fields: { by: LABEL } });
  await stored(C, env, [...accept, ...by], ["驗收 T2：驗收通過"], { fields: { by: LABEL } });
  assert.deepEqual(Object.keys(storeLines(env)[1]).sort(), ["at", "number", "rows"], "answer writes its line as before");

  const historyLine = `${outside(1)}（${DAY}）：${picked("T1", "B", SHOWN)}`;
  const shown = async (...args) => {
    const h = await runs(C, env, ["list", ...args]);
    assert.ok(!dump(h).includes(LABEL), `list ${args.join(" ")} holds the label\n${dump(h)}`);
    return h.lines;
  };
  assert.ok((await shown("--ticket", "T1")).includes(`${historyLine} — 還沒搬進清單`), "the reply is shown before it is moved");

  const before = readManifest(env);
  const taken = await runs(C, env, ["take-answers"]);
  assert.equal(taken.lines.length, 6, dump(taken));
  const expected = insertRows(before, [
    [DAY, HUMAN, picked("T1", "B", SHOWN).replaceAll("|", "\\|"), outside(1)],
    [DAY, HUMAN, "裁決 T1：改成 5 次", "reply #2"],
    [DAY, HUMAN, "追認 代理第 2 項", outside(3)],
    [DAY, HUMAN, `推翻 代理第 3 項：${undone(3)}`, outside(4)],
    [DAY, HUMAN, `裁決 PR #3：${undone(3)}`, outside(4)],
    [DAY, HUMAN, "驗收 T2：驗收通過", outside(5)],
  ]);
  assert.equal(readManifest(env), expected);
  assert.deepEqual((await runs(C, env, ["take-answers"])).out, [], "the second run moves nothing");
  assert.equal(readManifest(env), expected, "the second run adds nothing");
  assert.ok(!expected.includes(LABEL), "no row holds the label");

  const history = await shown("--ticket", "T1");
  assert.deepEqual(history.slice(1), [historyLine, `reply #2（${DAY}）：裁決 T1：改成 5 次`]);
  const all = await shown();
  assert.equal(listSection(all, "stored"), undefined, "no reply waits any more");
  assert.equal(listSection(all, "rulings").count, 2, "rulings 2 and 3 have their answers from the table");
  const other = await answers(C, env, ["--ticket", "T1"]);
  assert.equal(other.out[0], LIST.recorded(6, "裁決 T1：改成 5 次"), "the numbers go on after the moved replies");
});

test("S5: reply ratifies exactly the rulings it names, whatever the last list showed, and stores nothing when one of them cannot be ratified", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: MODE_ON });
  addDecisions(env, ...[1, 2, 3, 4].map((n) => agent(ruling(`PR #${n}`))), human("追認 代理第 1 項"));
  const waiting = async () => {
    await runs(C, env, ["list"]);
    return readLines(eventsFile(env)).filter((e) => e.type === "list").at(-1).rulings;
  };
  const on = ["--manifest", env.manifestKey];
  assert.deepEqual(await waiting(), [2, 3, 4]);

  await stored(C, env, ["--ratify", "2,4", ...on], ["追認 代理第 2、4 項"]);
  assert.deepEqual(await waiting(), [3]);
  assert.equal((await runs(C, env, ["cap"])).lines[0], LIST.cap(0));

  await refused(C, env, ["--ratify", "3,9", ...on], noRuling(env, 9));
  assert.deepEqual(await waiting(), [3], "ruling 3 is still without an answer");
  await refused(C, env, ["--ratify", "1", ...on], answeredRuling(1));
  await refused(C, env, ["--ratify", "2", ...on], answeredRuling(2));
  await refused(C, env, ["--ratify", "3,2", ...on], answeredRuling(2));
  await refused(C, env, ["--ratify", "1,9", ...on], noRuling(env, 9));

  addDecisions(env, agent(ruling("PR #5")));
  await stored(C, env, ["--ratify", "5", ...on], ["追認 代理第 5 項"]);
});

test("S6: reply overturns one ruling with its decision and its 改回 part as the text, and refuses a ruling that has no such part or has an answer", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: MODE_ON });
  addDecisions(
    env,
    agent("裁決 T1：重試 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫上限；檢查：無"),
    agent("模擬驗收 T1 S1：通過；依據：在模擬器裡跑過；輸出：run.log"),
    agent("裁決 T1：重試 3 次；依據：src/a.ts:10；起因：票沒寫上限；檢查：無"),
    agent(ruling("PR #4")),
    agent("這一列兩種都不是；改回：改成 5 次"),
    human("推翻 代理第 4 項：改成 5 次"),
  );
  const overturn = (n) => ["--overturn", String(n), "--manifest", env.manifestKey];
  for (const n of [2, 3, 5]) await refused(C, env, overturn(n), noPart(n));
  await refused(C, env, overturn(4), answeredRuling(4));
  await refused(C, env, overturn(9), noRuling(env, 9));

  const text = "不採用代理第 1 項的決定「重試 3 次」，照它的改回做：改成 5 次";
  const h = await stored(C, env, overturn(1), [`推翻 代理第 1 項：${text}`, `裁決 T1：${text}`]);
  assert.equal(h.out[0], `recorded as reply #1: 推翻 代理第 1 項：${text}`);
  await refused(C, env, overturn(1), answeredRuling(1));
});

test("S7: reply stores that a person's check of a ticket or of named scenarios passed, only for checks that the list still shows as waiting", async () => {
  const C = await loadConductor();
  const start = () => {
    const env = makeEnv({ config: MODE_ON });
    awaiting(env, "T2", "S4", "S5");
    writeTicketFile(env.primary, { id: "T1", status: "in progress", scenarios: [["S1", "It shows", "device-or-person: 看 S1"]] });
    addDecisions(env, agent(ruling("T5")));
    const accept = (id, ...more) => ["--accept", id, ...more, "--manifest", env.manifestKey];
    return { env, accept };
  };

  const { env, accept } = start();
  await refused(C, env, accept("T1"), noCheck("T1"));
  await refused(C, env, accept("T9"), LIST.noTicket(env.manifestKey, "T9"));
  await refused(C, env, accept("T5"), noCheck("T5"));
  await refused(C, env, accept("T2", "--scenarios", "S1"), notACheck("S1", "T2"));
  await refused(C, env, accept("T2", "--scenarios", "S4,S9"), notACheck("S9", "T2"));
  await stored(C, env, accept("T2", "--scenarios", "S4"), ["部分驗收 T2 S4：驗收通過"]);
  await refused(C, env, accept("T2", "--scenarios", "S4"), notACheck("S4", "T2"));
  await refused(C, env, accept("T2", "--scenarios", "S5,S4"), notACheck("S4", "T2"));
  await stored(C, env, accept("T2"), ["驗收 T2：驗收通過"]);
  await refused(C, env, accept("T2"), noCheck("T2"));
  await refused(C, env, accept("T2", "--scenarios", "S5"), notACheck("S5", "T2"));

  for (const ids of ["S4,S5", "S4、S5", "S4 S5"]) {
    const both = start();
    await stored(C, both.env, both.accept("T2", "--scenarios", ids), ["部分驗收 T2 S4、S5：驗收通過"]);
    await refused(C, both.env, both.accept("T2"), noCheck("T2"));
  }
});

test("S8: reply works only where unattended mode, conductorAnswers and conductorEvents are on, and says which of them is missing", async () => {
  const C = await loadConductor();
  const cases = [
    [without(MODE_ON, "conductorAnswers"), switchedOff],
    ...[false, "true", 1].map((conductorAnswers) => [{ ...MODE_ON, conductorAnswers }, switchedOff]),
    [without(MODE_ON, "unattendedAfterMinutes"), noMode("unattendedAfterMinutes is not set")],
    [{ ...MODE_ON, prAutoMerge: false }, noMode("prAutoMerge is not true")],
    [{ ...MODE_ON, waveDoneAt: "pr-open" }, noMode("waveDoneAt is pr-open")],
    [{ ...MODE_ON, prAutoMerge: false, waveDoneAt: "pr-open" }, noMode("prAutoMerge is not true and waveDoneAt is pr-open")],
    [without(MODE_ON, "conductorEvents"), noEventFile],
    [without(MODE_ON, "unattendedAfterMinutes", "conductorAnswers"), [noMode("unattendedAfterMinutes is not set"), switchedOff]],
    [without(MODE_ON, "prAutoMerge"), noMode("prAutoMerge is not true")],
    [{ ...without(MODE_ON, "unattendedAfterMinutes"), prAutoMerge: false }, noMode("unattendedAfterMinutes is not set")],
  ];
  for (const [config, reasons] of cases) {
    const env = fullEnv(config);
    for (const args of choices(env)) await refused(C, env, args, reasons);
    if (config.conductorAnswers === undefined) {
      await refused(C, env, ["--mail", "99", "--pick", "B"], reasons);
      fs.writeFileSync(env.statePath, "not json\n");
      await refused(C, env, ["--mail", "63", "--pick", "B"], reasons);
      fs.rmSync(env.statePath);
    }
    const h = await answers(C, env, ["--ticket", "T1"]);
    assert.equal(h.out[0], LIST.recorded(1, "裁決 T1：改成 5 次"), `answer with ${JSON.stringify(config)}`);
  }
  const merged = fullEnv({ ...MODE_ON, waveDoneAt: "merged" });
  await stored(C, merged, ["--mail", "63", "--pick", "B"], [picked("T1", "B")], { fields: { mail: 63 } });

  const inWorktree = (config, copy) => {
    const env = fullEnv(config);
    const cwd = path.join(env.dir, "lane");
    gitOk(["worktree", "add", "-q", "-b", "lane", cwd], env.primary);
    setConfig(cwd, copy);
    return { env, cwd };
  };
  const own = inWorktree(MODE_ON, {});
  await stored(C, own.env, ["--mail", "63", "--pick", "B"], [picked("T1", "B")], { fields: { mail: 63 }, cwd: own.cwd });
  const copied = inWorktree({}, MODE_ON);
  await refused(C, copied.env, ["--mail", "63", "--pick", "B"], [noMode("unattendedAfterMinutes is not set"), switchedOff, noEventFile], { cwd: copied.cwd });
});

test("S9: reply refuses a mail that is no question of this run or whose line lacks what a reply needs, with one reason and exit 1", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: MODE_ON });
  addDecisions(env, agent(ruling("T5")));
  fs.writeFileSync(path.join(env.primary, NO_TABLE), "# No table here\n");
  const on = { ticket: "T1" };
  writeQuestions(
    env,
    { ...on, mail: 70, asked: undefined },
    { mail: 71 },
    { mail: 72, ticket: "T9" },
    { ...on, mail: 73, manifest: "specs/none.md" },
    { ...on, mail: 75, text: "" },
    { ...on, mail: 76, manifest: NO_TABLE },
    { mail: 77, asked: undefined },
    { mail: 78, ticket: "T5" },
    { mail: 99, type: "reply", kind: "progress", ticket: "T1" },
  );
  const pick = (mail) => ["--mail", String(mail), "--pick", "A"];
  const unknown = "mail 99 is no question of this run";
  const reasons = [
    [70, "mail 70 has no readable time; answer it at the machine"],
    [71, "mail 71 names no ticket and no topic; answer it at the machine"],
    [72, LIST.noTicket(env.manifestKey, "T9")],
    [73, LIST.unreadable("specs/none.md")],
    [75, "mail 75 has no text; answer it at the machine"],
    [76, LIST.noTable(NO_TABLE)],
    [77, "mail 77 has no readable time; answer it at the machine"],
    [99, unknown],
  ];
  for (const [mail, reason] of reasons) await refused(C, env, pick(mail), reason);
  await stored(C, env, pick(78), [picked("T5", "A")], { fields: { mail: 78 } });

  const none = "mail 74 names no manifest and none is recorded; answer it at the machine";
  for (const run of [undefined, { manifest: null, step: "opening", wave: 1, windowId: null }]) {
    const unnamed = makeEnv({ config: MODE_ON });
    if (run !== undefined) recorded(unnamed, run);
    writeQuestions(unnamed, { ...on, mail: 74, manifest: undefined });
    await refused(C, unnamed, pick(74), none);
  }

  const noFile = makeEnv({ config: MODE_ON });
  writeQuestions(noFile, { ...on, mail: 99 });
  fs.renameSync(eventsFile(noFile), path.join(noFile.gitCommonDir, "agc-conductor-events.prev.jsonl"));
  await refused(C, noFile, pick(99), unknown);
});

function replyInItsOwnProcess(env, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT, "reply", ...args], { cwd: env.primary, stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    const h = { out: "", err: "" };
    child.stdout.setEncoding("utf8").on("data", (d) => { h.out += d; });
    child.stderr.setEncoding("utf8").on("data", (d) => { h.err += d; });
    child.on("error", reject);
    child.on("close", (code) => resolve({ ...h, code }));
  });
}

test("S10: a mail takes one reply from outside, also when two arrive at the same moment", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: MODE_ON });
  writeQuestions(env, TIMED_63);
  const pickB = ["--mail", "63", "--pick", "B"];
  const again = [["--mail", "63", "--pick", "A"], ["--mail", "63", "--recommended"]];
  await stored(C, env, pickB, [picked("T1", "B")], { fields: { mail: 63 } });
  for (const args of again) await refused(C, env, args, hasReply(63, 1));
  for (const args of again) await refused(C, env, args, hasReply(63, 1), { now: "2026-12-29T11:00:00.000Z" });
  await runs(C, env, ["take-answers"]);
  await refused(C, env, pickB, hasReply(63, 1));

  const assertOne = (two, workspace, why) => {
    const [first, second] = [...two].sort((a, b) => a.code - b.code);
    assert.deepEqual([first.code, second.code], [0, 1], `${why}: one stores and one is refused\n${JSON.stringify(two)}`);
    assert.ok(first.out.startsWith(`${LIST.recorded(1, picked("T1", "B", SHOWN))}\n`), `${why}\n${first.out}`);
    assert.deepEqual([first.err, second.out, second.err], ["", "", `${OUT.refused(hasReply(63, 1))}\n`], why);
    assert.deepEqual(storeLines(workspace).map((l) => [l.number, l.mail]), [[1, 63]], `${why}: one reply is stored`);
    assert.equal(replyEvents(workspace).length, 1, `${why}: one event line`);
  };

  const held = makeEnv({ config: MODE_ON });
  writeQuestions(held, TIMED_63);
  fs.mkdirSync(held.mailbox, { recursive: true });
  const lock = `${storeOf(held)}.lock`;
  fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, acquiredAt: Date.now() }));
  const waiting = [reply(C, held, pickB), reply(C, held, pickB)];
  await new Promise((resolve) => setImmediate(resolve));
  fs.rmSync(lock);
  const text = (lines) => lines.map((l) => `${l}\n`).join("");
  assertOne((await Promise.all(waiting)).map((h) => ({ code: h.code, out: text(h.out), err: text(h.err) })), held, "both waited for the store");

  const processes = makeEnv({ config: MODE_ON });
  writeQuestions(processes, { mail: 63, ticket: "T1" });
  assertOne(await Promise.all([replyInItsOwnProcess(processes, pickB), replyInItsOwnProcess(processes, pickB)]), processes, "two processes");
});

test("S11: reply refuses a timed question after its deadline and takes a question without a deadline however old it is", async () => {
  const C = await loadConductor();
  const late = { now: "2026-12-29T10:31:00.000Z" };
  const env = makeEnv({ config: MODE_ON });
  writeQuestions(env, TIMED_63, { mail: 64, ticket: "T2", asked: "2026-12-26T10:00:00Z" });
  await refused(C, env, ["--mail", "63", "--pick", "B"], timeOver(63, DEADLINE), late);
  await stored(C, env, ["--mail", "64", "--pick", "B"], [picked("T2", "B")], { ...late, fields: { mail: 64 } });
  await answers(C, env, ["--ticket", "T1"], late);
  await refused(C, env, ["--mail", "63", "--pick", "B"], timeOver(63, DEADLINE), late);
});

test("S12: reply refuses a choice for a question whose ticket or topic got a reply after the mail, as far as the store and the dates of the table can tell", async () => {
  const C = await loadConductor();
  const later = { now: "2026-12-31T04:00:00.000Z" };
  const pick = (mail) => ["--mail", String(mail), "--pick", "B"];
  const on63 = { mail: 63, ticket: "T1" };
  const start = (...rows) => {
    const env = makeEnv({ config: MODE_ON });
    if (rows.length > 0) addDecisions(env, ...rows);
    writeQuestions(env, on63);
    return env;
  };
  const isStored = (env, options = later) => stored(C, env, pick(63), [picked("T1", "B")], { ...options, fields: { mail: 63 } });
  const isOutOfDate = (env, options = later) => refused(C, env, pick(63), outOfDate(63, "T1"), options);

  const two = start();
  writeQuestions(two, on63, { mail: 65, ticket: "T1", asked: "2026-12-29T11:00:00Z" });
  await answers(C, two, ["--ticket", "T1"], { now: "2026-12-29T10:05:00.000Z" });
  const noon = { now: "2026-12-29T12:00:00.000Z" };
  await isOutOfDate(two, noon);
  await stored(C, two, pick(65), [picked("T1", "B")], { ...noon, fields: { mail: 65 } });
  assert.deepEqual(storeLines(two).map((l) => l.number), [1, 2]);

  await isOutOfDate(start(human("裁決 T1：改成 5 次", "2026-12-30")));
  await isStored(start(human("裁決 T1：改成 5 次", DAY)));
  await isStored(start(human("裁決 T2：改成 5 次", "2026-12-30")));
  await isStored(start(["2026-12-30", AGENT, ruling("T1")]));

  const elsewhere = start();
  await answers(C, elsewhere, ["--ticket", "T2"]);
  await isStored(elsewhere);

  const overturned = start(agent(ruling("T1")));
  await stored(C, overturned, ["--overturn", "1", "--manifest", overturned.manifestKey], [`推翻 代理第 1 項：${undone(1)}`, `裁決 T1：${undone(1)}`]);
  await isOutOfDate(overturned);

  const earlier = { now: "2026-12-29T09:00:00.000Z" };
  const moved = [
    ["reply #1", (env) => answers(C, env, ["--ticket", "T1"], earlier)],
    ["reply #1，外部程式", (env) => reply(C, env, ["--overturn", "1", "--manifest", env.manifestKey], earlier)],
  ];
  for (const [source, store] of moved) {
    const env = start(agent(ruling("T1")));
    await store(env);
    await runs(C, env, ["take-answers"], { now: "2026-12-30T09:00:00.000Z" });
    const text = readManifest(env);
    const row = text.split("\n").find((l) => l.startsWith(`| ${DAY} | ${HUMAN} | 裁決 T1：`) && l.endsWith(`| ${source} |`));
    assert.ok(row !== undefined, `the reply is in the table with ${source}\n${text}`);
    fs.writeFileSync(env.manifest, text.replace(row, row.replace(DAY, "2026-12-30")));
    await isStored(env);
  }

  const topic = start();
  writeQuestions(topic, ON_TOPIC_64);
  await answers(C, topic, ["--topic", TOPIC]);
  await refused(C, topic, pick(64), outOfDate(64, TOPIC), later);

  const evening = (date) => {
    const env = start(human("裁決 T1：改成 5 次", date));
    writeQuestions(env, { ...on63, asked: "2026-12-29T17:00:00Z" });
    return env;
  };
  await isStored(evening("2026-12-30"));
  await isOutOfDate(evening("2026-12-31"));
});

test("S13: reply answers a wrong command line with the usage line or one sentence and exit 2, before it reads anything", async () => {
  const C = await loadConductor();
  const env = fullEnv();
  const outside = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e736-outside-"));
  outsideDirs.push(outside);
  const M = env.manifestKey;
  const long = "1234567890123456";
  const wrong = [
    [], ["--mail", "63"], ["--mail", "63", "--pick", "B", "--recommended"], ["--pick", "B"], ["--recommended"], ["--ratify", "2", "--pick", "B"],
    ["--accept", "T2", "--recommended"], ["--mail", "63", "--pick", "B", "--manifest", M], ["--ratify", "2", "--overturn", "3"],
    ["--ratify", "2", "--scenarios", "S4"],
    ["--mail", "63", "--mail", "63", "--pick", "B"], ["--mail", "63", "--pick", "B", "--pick", "B"], ["--mail", "63", "--recommended", "--recommended"],
    ["--ratify", "2", "--ratify", "2"], ["--overturn", "3", "--overturn", "3"], ["--accept", "T2", "--accept", "T2"],
    ["--accept", "T2", "--scenarios", "S4", "--scenarios", "S4"], ["--ratify", "2", "--manifest", M, "--manifest", M],
    ["--mail", "63", "--pick", "B", "--by", LABEL, "--by", LABEL],
    ["--mail"], ["--mail", "63", "--pick"], ["--ratify"], ["--overturn"], ["--accept"], ["--accept", "T2", "--scenarios"],
    ["--ratify", "2", "--manifest"], ["--mail", "63", "--pick", "B", "--by"],
    ["--mail", "63", "--pick", "B", "--text", "words"], ["--mail", "63", "--pick", "B", "extra"], ["--mail", "63", "--recommended", "yes"],
    ["--mail", "0", "--pick", "B"], ["--mail", "063", "--pick", "B"],
    ["--mail", long, "--pick", "B"], ["--overturn", long], ["--ratify", `2,${long}`],
    ["--ratify", "2,2"], ["--ratify", "2,x"], ["--overturn", "1.5"],
  ];
  const badToken = "conductor: reply takes a token of 1 to 8 letters or digits";
  const badId = 'conductor: reply takes a ticket id and scenario ids of 1 to 64 letters, digits, ".", "_" and "-"';
  const badManifest = 'conductor: reply takes a manifest path of letters, digits, ".", "_", "-" and "/", relative to the repository root';
  const badLabel = 'conductor: reply takes a label of 1 to 64 letters, digits, ".", "_", "-", "@" and ":"';
  const sentences = [
    [["--mail", "63", "--pick", "ABCDEFGHI"], badToken], [["--mail", "63", "--pick", "A-1"], badToken],
    [["--accept", "T 2"], badId], [["--accept", "T".repeat(65)], badId], [["--accept", "T2", "--scenarios", "S4,S;5"], badId],
    [["--accept", "T2", "--scenarios", `S4,${"S".repeat(65)}`], badId],
    [["--ratify", "2", "--manifest", env.manifest], badManifest], [["--ratify", "2", "--manifest", `specs/../${M}`], badManifest],
    [["--ratify", "2", "--manifest", "specs/a b.md"], badManifest],
    [["--ratify", "2", "--by", "U".repeat(65)], badLabel], [["--ratify", "2", "--by", "U 1"], badLabel],
  ];
  for (const [args, line] of [...wrong.map((args) => [args, USAGE]), ...sentences]) {
    for (const cwd of [env.primary, outside]) await stops(C, env, args, 2, [line], { cwd });
  }
  assert.deepEqual(fs.readdirSync(outside), [], "nothing is written in a directory that is no repository");

  const tokens = ["2", "A1", "甲", "２", "ABCDEFGH", "甲乙丙丁戊己庚辛"];
  writeQuestions(env, ...tokens.map((_, i) => ({ mail: i + 1, topic: `topic ${i + 1}` })));
  for (const [i, token] of tokens.entries()) {
    await stored(C, env, ["--mail", String(i + 1), "--pick", token], [picked(`topic ${i + 1}`, token)], { fields: { mail: i + 1 } });
  }
  const label = `U.1_a-b@c:d${"9".repeat(53)}`;
  assert.equal(label.length, 64);
  await stored(C, env, ["--ratify", "2", "--manifest", M, "--by", label], ["追認 代理第 2 項"], { fields: { by: label } });
  await refused(C, env, ["--mail", "9".repeat(15), "--pick", "B"], `mail ${"9".repeat(15)} is no question of this run`);
  const id = `T.1_a-b${"9".repeat(57)}`;
  assert.equal(id.length, 64);
  await refused(C, env, ["--accept", id, "--manifest", M], LIST.noTicket(M, id));
});

test("S14: no line that reply prints holds the path of the primary checkout or of the home directory", async () => {
  const C = await loadConductor();
  const ratifies = ["追認 代理第 2 項"];
  const broken = async (file, reasonOf, args = (env) => choices(env), prepare = () => {}) => {
    const env = fullEnv();
    prepare(env);
    fs.mkdirSync(env.mailbox, { recursive: true });
    fs.writeFileSync(file(env), "not json\n");
    await atHome(env, async () => {
      for (const choice of args(env)) await refused(C, env, choice, reasonOf(env));
    });
    return env;
  };
  await broken((env) => storeOf(env), NO_PARSE.store);
  await broken((env) => env.statePath, () => NO_PARSE.state);
  await broken(launchStatePath, () => NO_PARSE.launch);
  await broken(launchStatePath, () => NO_PARSE.launch, undefined, (env) => recorded(env, { manifest: OTHER_MANIFEST }));
  const accept = (env) => [choices(env)[4], ["--accept", "T2", "--scenarios", "S4", "--manifest", env.manifestKey]];
  const known = await broken(launchStatePath, () => NO_PARSE.launch, accept, (env) => recorded(env));
  const following = { after: [LIST.openCommand(known.manifestKey, 2)] };
  await atHome(known, async () => {
    const [pick, recommend, ratify, overturn] = choices(known);
    await stored(C, known, ratify, ratifies, following);
    await stored(C, known, pick, [picked("T1", "B")], { ...following, fields: { mail: 63 } });
    await stored(C, known, recommend, [recommended(TOPIC)], { ...following, fields: { mail: 64 } });
    await stored(C, known, overturn, [`推翻 代理第 3 項：${undone(3)}`, `裁決 PR #3：${undone(3)}`], following);
  });

  const open = fullEnv();
  const driver = await openIntegrator(open);
  await atHome(open, async () => {
    await stored(C, open, choices(open)[0], [picked("T1", "B")], { driver, fields: { mail: 63 }, after: [] });
    await stored(C, open, ["--ratify", "2,4", "--manifest", open.manifestKey], ["追認 代理第 2、4 項"], { driver, after: [] });
    await refused(C, open, ["--ratify", "3,9", "--manifest", open.manifestKey], noRuling(open, 9), { driver });
    await refused(C, open, ["--ratify", "2", "--manifest", open.manifestKey], answeredRuling(2), { driver });
    fs.writeFileSync(launchStatePath(open), "not json\n");
    for (const args of accept(open)) await refused(C, open, args, NO_PARSE.launch, { driver });
  });

  const outside = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e736-outside-"));
  outsideDirs.push(outside);
  for (const args of choices(open)) {
    const h = await reply(C, open, args, { cwd: outside });
    assert.deepEqual([h.code, h.out, h.err], [1, [], [OUT.refused("this directory is not inside a git repository")]], args.join(" "));
  }
  assert.deepEqual(fs.readdirSync(outside), []);
});

test("S20: reply takes the manifest from the question's line or from --manifest, else from the recorded run, and refuses with exit 1 when there is none or it cannot be read", async () => {
  const C = await loadConductor();
  const others = [["--ratify", "2"], ["--overturn", "3"], ["--accept", "T2"]];
  const ratified = ["追認 代理第 2 項"];
  const run = fullEnv();
  recorded(run);
  await stored(C, run, ["--ratify", "2"], ratified);

  for (const fields of [undefined, { manifest: null, step: "opening", wave: 1, windowId: null }]) {
    const env = fullEnv();
    if (fields !== undefined) recorded(env, fields);
    for (const args of others) await refused(C, env, args, LIST.noManifest);
  }

  const env = fullEnv();
  fs.writeFileSync(path.join(env.primary, NO_TABLE), "# No table here\n");
  for (const args of others) {
    await refused(C, env, [...args, "--manifest", "specs/none.md"], LIST.unreadable("specs/none.md"));
    await refused(C, env, [...args, "--manifest", NO_TABLE], LIST.noTable(NO_TABLE));
  }

  const two = fullEnv();
  recorded(two);
  fs.copyFileSync(two.manifest, path.join(two.primary, OTHER_MANIFEST));
  await stored(C, two, ["--ratify", "2", "--manifest", OTHER_MANIFEST], ratified, { manifest: OTHER_MANIFEST });
  assert.deepEqual(storeLines(two), [], "nothing is stored for the manifest of the run");
  writeQuestions(two, { ...TIMED_63, manifest: OTHER_MANIFEST });
  await stored(C, two, ["--mail", "63", "--pick", "B"], [picked("T1", "B")], { manifest: OTHER_MANIFEST, fields: { mail: 63 } });
  assert.deepEqual(storeLines(two), []);
  assert.deepEqual(replyEvents(two).map((e) => e.manifest), [OTHER_MANIFEST]);
});

test("S21: with no integrator open, reply stores the reply and prints the line that answer prints there", async () => {
  const C = await loadConductor();
  const cases = [
    [(env) => recorded(env, { step: "integrator-gone", wave: 2 }), (env) => LIST.openCommand(env.manifestKey, 2)],
    [(env) => recorded(env, { step: "wave-closed", wave: 1, windowId: null }), () => LIST.waveClosed(1)],
    [(env) => writeLaunchRecords(env, { t1: 1, t2: 2 }), (env) => LIST.openCommand(env.manifestKey, 2), true],
  ];
  for (const [prepare, line, named] of cases) {
    const env = fullEnv();
    prepare(env);
    const args = ["--ratify", "2", ...(named === true ? ["--manifest", env.manifestKey] : [])];
    await stored(C, env, args, ["追認 代理第 2 項"], { after: [line(env)] });
    assert.ok(!fs.existsSync(env.toIntegrator), "nobody is mailed");
  }
});

test("S22: a reply stays stored with exit 0 when the mail to the open integrator cannot be written, and one line without a path of the machine says why", async () => {
  const C = await loadConductor();
  const env = fullEnv();
  const driver = await openIntegrator(env);
  fs.mkdirSync(env.toIntegrator, { recursive: true });
  await atHome(env, async () => {
    const h = await reply(C, env, ["--mail", "63", "--pick", "B"], { driver });
    assert.deepEqual([h.code, h.out], [0, [LIST.recorded(1, picked("T1", "B", SHOWN))]], dump(h));
    assert.equal(h.errLines.length, 1, dump(h));
    assert.match(h.errLines[0], /^conductor: integrator not mailed — \S/);
    assert.deepEqual(storeLines(env), [{ number: 1, at: NOW, rows: [picked("T1", "B")], outside: true, mail: 63 }]);
    assert.equal(replyEvents(env).length, 1, "the reply has its event line");
    await refused(C, env, ["--mail", "63", "--pick", "B"], hasReply(63, 1), { driver });
  });
  assert.deepEqual((await runs(C, env, ["cap"])).lines, [LIST.cap(0), LIST.stored(picked("T1", "B", SHOWN))], "cap shows the reply to the integrator");
});
