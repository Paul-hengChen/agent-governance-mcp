import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, dump, addDecisions, writeTicketFile, writeLaunchRecords, recordRun, readState, messages, sent, claudeArgs,
  openIntegratorThenConductor, FakeDriver, LIST, OUT, AGENT, CONDUCTOR_SLASH,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const NOW = "2026-12-29T10:05:00.000Z";
const AT = "2026-12-29T10:05:00Z";
const MODE_ON = { unattendedAfterMinutes: 30, prAutoMerge: true, conductorEvents: true, conductorAnswers: true };
const TEXT = "Retry 3 times, or 5?\nA — 3 (recommended) | B — 5：after a pause";
const PICKED = `裁決 T1：問題「${TEXT.replace("\n", "<br>")}」：選 B`;
const ACCEPTED = "驗收 T2：驗收通過";
const ratified = (n) => `追認 代理第 ${n} 項`;
const OTHER_MANIFEST = "specs/fanout-other.md";
const CONDUCTOR_LINES = ["conductor-told", "conductor-opened", "conductor-not-opened"];

const repliesLine = (manifest) => `接手調節 ${manifest}，有回覆待處理`;
const told = (env, id) => `told conductor — window ${id}, replies of ${env.manifestKey}`;
const opened = (env, id) => `opened conductor — window ${id}, for the replies of ${env.manifestKey}`;
const notOpened = (why) => `conductor not opened — ${why}; open a conductor session by hand`;
const BEING_OPENED = "conductor being opened — it takes this reply too";

const notePath = (env) => path.join(env.gitCommonDir, "agc-conductor-replies.json");
const eventsFile = (env) => path.join(env.gitCommonDir, "agc-conductor-events.jsonl");
const storeFile = (env, manifest) => path.join(env.mailbox, `replies-${encodeURIComponent(manifest)}.jsonl`);
const textOf = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined);
const readLines = (file) => (textOf(file) ?? "").split("\n").filter((l) => l !== "").map((l) => JSON.parse(l));
const conductorLines = (env) => readLines(eventsFile(env)).filter((e) => CONDUCTOR_LINES.includes(e.type));
const minutesAfter = (iso, minutes, seconds = 0) => new Date(Date.parse(iso) + (minutes * 60 + seconds) * 1000).toISOString();

const typed = (driver) => Object.fromEntries([...driver.windows.values()].filter((w) => w.writes.length > 0).map((w) => [w.id, w.writes]));
const startedWith = (env) => sent(CONDUCTOR_SLASH, repliesLine(env.manifestKey));
const alive = (driver) => [...driver.windows.values()].filter((w) => w.exists).map((w) => w.id);

function workspace(config = MODE_ON) {
  const env = makeEnv({ config });
  addDecisions(env, ...[1, 2, 3, 4].map((n) => ["2026-12-20", AGENT, `裁決 PR #${n}：維持 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫；檢查：無`]));
  writeTicketFile(env.primary, { id: "T2", status: "stopped — awaiting manual verification", scenarios: [["S4", "Look at S4", "device-or-person: 看 S4"]] });
  const question = {
    v: 1, seq: 1, at: "2026-12-29T10:00:00Z", type: "question", kind: "timed-question", text: TEXT, mail: 63, window: "100",
    asked: "2026-12-29T10:00:00Z", deadline: "2026-12-29T10:30:00Z", manifest: env.manifestKey, ticket: "T1",
  };
  fs.writeFileSync(eventsFile(env), `${JSON.stringify(question)}\n`);
  return env;
}

const recorded = (env, fields = {}) => recordRun({ ...env, runRecordKey: env.recordKey, branch: "main" }, { startedBy: "U9", reportFloor: 4, ...fields });

function ended(fields, config) {
  const env = workspace(config);
  recorded(env, fields);
  return { env, driver: new FakeDriver([]) };
}

async function endedWithConductor() {
  const { env, driver } = ended();
  const [integrator, earlier, conductor] = [await driver.open("integrator"), await driver.open("conductor"), await driver.open("conductor")];
  recorded(env, { windowId: integrator, previousConductorWindowId: earlier, conductorWindowId: conductor });
  return { env, driver, conductor };
}

async function run(C, env, argv, { driver, now = NOW } = {}) {
  const h = makeDeps({ driver });
  h.deps.now = () => new Date(now);
  const code = await C.runConductorCli(argv, h.deps, env.primary);
  return { ...h, code };
}

async function reply(C, env, args, options) {
  const h = await run(C, env, ["reply", ...args], options);
  for (const line of [...h.out, ...h.err]) assert.ok(!line.includes(env.dir), `a line holds a path of the machine: ${line}`);
  return h;
}

function assertReply(env, h, { number, row, out = [], err = [], manifest = env.manifestKey }, why) {
  assert.deepEqual([h.code, h.out, h.err], [0, [LIST.recorded(number, row), ...out], err], `${why}\n${dump(h)}`);
  assert.equal(readLines(storeFile(env, manifest)).filter((l) => l.number === number && l.outside === true).length, 1, `${why}: the reply is in the store once`);
}

function assertEvents(env, before, expected, why) {
  const lines = readLines(eventsFile(env));
  assert.deepEqual(lines.slice(0, before.length), before, `${why}: the earlier lines stay`);
  const [first, ...rest] = lines.slice(before.length);
  assert.equal(first?.type, "reply", `${why}: the reply has the first line`);
  assert.deepEqual(rest, expected.map((e, i) => ({ v: 1, seq: first.seq + 1 + i, at: AT, ...e })), why);
}

function hold(driver) {
  const id = String(driver.nextId);
  const contents = driver.contents;
  const held = { id };
  const reached = new Promise((resolve) => { held.reach = resolve; });
  const released = new Promise((resolve) => { held.release = resolve; });
  driver.contents = async (asked) => {
    if (asked === id) {
      held.reach();
      await released;
    }
    return contents.call(driver, asked);
  };
  held.whenReached = (running) => Promise.race([
    reached,
    running.then((h) => assert.fail(`reply ended before a session of window ${id} was started\n${dump(h)}`)),
  ]);
  return held;
}

function once(driver, method, act) {
  const original = driver[method];
  const did = { times: 0 };
  driver[method] = async (...args) => {
    driver[method] = original;
    did.times++;
    try {
      await act();
    } catch (e) {
      did.error = e;
    }
    return original.apply(driver, args);
  };
  return () => {
    if (did.error !== undefined) throw did.error;
    assert.equal(did.times, 1, `the window driver is asked for ${method}`);
  };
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

test("S1: after the last wave a stored reply types one fixed line into the run's conductor window, with nothing of the reply in it", async () => {
  const C = await loadConductor();
  const manifestAs = (env) => env.manifestKey.replace("/", "//");
  const cases = [
    [() => ["--mail", "63", "--pick", "B", "--by", "U123"], PICKED],
    [(env) => ["--ratify", "2", "--manifest", manifestAs(env)], ratified(2)],
  ];
  for (const [argsOf, row] of cases) {
    const { env, driver, conductor } = await endedWithConductor();
    const args = argsOf(env);
    const why = `reply ${args.join(" ")}`;
    const before = readLines(eventsFile(env));
    const state = textOf(env.statePath);
    const windows = alive(driver);
    const h = await reply(C, env, args, { driver });
    assertReply(env, h, { number: 1, row, out: [told(env, conductor)] }, why);
    assert.deepEqual(typed(driver), { [conductor]: sent(repliesLine(env.manifestKey)) }, `${why}: the line and Enter, in the conductor's window only`);
    assert.deepEqual([driver.opens.length, alive(driver)], [3, windows], `${why}: no window is opened or closed`);
    assertEvents(env, before, [{ type: "conductor-told", kind: "progress", text: told(env, conductor), window: conductor, manifest: env.manifestKey }], why);
    assert.equal(textOf(env.statePath), state, `${why}: the state file is as it was`);
    assert.ok(!fs.existsSync(notePath(env)), `${why}: nothing is being opened`);
  }
});

test("S2: with no conductor window that exists, a stored reply starts one conductor with the fixed line and records its window", async () => {
  const C = await loadConductor();
  const LAUNCH = { ...MODE_ON, launchOptions: { conductor: { model: "opus", effort: "high" } } };
  const gone = async (driver) => {
    const id = await driver.open("conductor");
    driver.win(id).exists = false;
    return id;
  };
  for (const [why, config, windowOf] of [
    ["no window named", MODE_ON, async () => null],
    ["the named window is gone", MODE_ON, gone],
    ["launchOptions.conductor", LAUNCH, async () => null],
  ]) {
    const { env, driver } = ended({}, config);
    recorded(env, { conductorWindowId: await windowOf(driver), conductorReminderDue: true });
    const state = readState(env);
    const before = readLines(eventsFile(env));
    const opens = driver.opens.length;
    const h = await reply(C, env, ["--ratify", "2"], { driver });
    const id = driver.opens.at(-1)?.id;
    assertReply(env, h, { number: 1, row: ratified(2), out: [opened(env, id)] }, why);
    assert.equal(driver.opens.length, opens + 1, `${why}: one window is opened`);
    assert.deepEqual(typed(driver), { [id]: startedWith(env) }, `${why}: the prompt line, then the fixed line, and nothing else`);
    assert.deepEqual(alive(driver), [id], why);
    const args = claudeArgs(driver.opens.at(-1).command, env.primary);
    assert.deepEqual(args, (await openIntegratorThenConductor(config)).conductor.args, `${why}: the command line of the hand-over`);
    const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
    assert.deepEqual([option("--model"), option("--effort")], config === LAUNCH ? ["opus", "high"] : [undefined, undefined], why);
    assert.deepEqual(readState(env), { ...state, conductorWindowId: id, updatedAt: NOW }, `${why}: only the window and updatedAt change`);
    assertEvents(env, before, [{ type: "conductor-opened", kind: "progress", text: opened(env, id), window: id }], why);
    assert.ok(!fs.existsSync(notePath(env)), `${why}: the note of the open is gone`);

    const second = await reply(C, env, ["--ratify", "3"], { driver });
    assertReply(env, second, { number: 2, row: ratified(3), out: [told(env, id)] }, `${why}: a second reply`);
    assert.equal(driver.opens.length, opens + 1, `${why}: a second reply opens no window`);
    assert.deepEqual(typed(driver), { [id]: [...startedWith(env), ...sent(repliesLine(env.manifestKey))] }, `${why}: a second reply types the fixed line`);
  }

  const whileItStarts = async (change) => {
    const { env, driver } = ended();
    const session = hold(driver);
    const running = reply(C, env, ["--ratify", "2"], { driver });
    await session.whenReached(running);
    change(env);
    const left = textOf(env.statePath);
    session.release();
    const why = `while the session started: ${change}`;
    assertReply(env, await running, { number: 1, row: ratified(2), out: [opened(env, session.id)] }, why);
    assert.deepEqual([driver.opens.length, alive(driver)], [1, [session.id]], `${why}: the window stays open`);
    assert.deepEqual(conductorLines(env).map((e) => [e.type, e.window]), [["conductor-opened", session.id]], why);
    assert.ok(!fs.existsSync(notePath(env)), `${why}: the note is gone`);
    return { env, left, id: session.id, why };
  };
  for (const change of [
    (env) => recorded(env, { record: "docs/discussions/other.md" }),
    (env) => recorded(env, { manifest: OTHER_MANIFEST }),
    (env) => recorded(env, { target: "develop" }),
    (env) => recorded(env, { step: "opening", manifest: null, wave: 1 }),
    (env) => recorded(env, { step: "integrator-open", windowId: "7" }),
    (env) => fs.rmSync(env.statePath),
  ]) {
    const { env, left, why } = await whileItStarts(change);
    assert.equal(textOf(env.statePath), left, `${why}: the state file stays as it was left`);
  }
  const same = await whileItStarts((env) => recorded(env, { wave: 3, reportFloor: 9 }));
  assert.deepEqual(readState(same.env), { ...JSON.parse(same.left), conductorWindowId: same.id, updatedAt: NOW }, "the same run, done again, gets the window and keeps its new fields");
});

test("S3: reply tells a conductor only for the recorded run's manifest at step done, and answer never does", async () => {
  const C = await loadConductor();
  const place = async (step, { integrator, ...fields } = {}) => {
    const { env, driver } = ended();
    const conductor = await driver.open("conductor");
    const windowId = integrator === undefined ? null : await driver.open("integrator");
    if (integrator === "gone") driver.win(windowId).exists = false;
    recorded(env, { step, windowId, conductorWindowId: conductor, ...fields });
    return { env, driver, conductor };
  };
  const untouched = ({ env, driver }, opens, why) => {
    assert.equal(driver.opens.length, opens, `${why}: no window is opened`);
    assert.deepEqual(typed(driver), {}, `${why}: nothing is typed into any window`);
    assert.deepEqual(conductorLines(env), [], `${why}: no line about a conductor`);
    assert.ok(!fs.existsSync(notePath(env)), `${why}: no note of an open`);
  };

  for (const step of ["integrator-open", "opening"]) {
    const at = await place(step, { integrator: "open", wave: 1 });
    const why = `step ${step} with the integrator's window open`;
    assertReply(at.env, await reply(C, at.env, ["--ratify", "2"], { driver: at.driver }), { number: 1, row: ratified(2) }, why);
    assert.deepEqual(messages(at.env.toIntegrator).map((m) => [m.headers.re, m.body.trim()]), [
      ["take-answers", `reply #1 is stored — run conductor.mjs take-answers --manifest ${at.env.manifestKey}`],
    ], `${why}: the integrator is mailed once`);
    untouched(at, 2, why);
  }

  const openCommand = (wave) => (manifest) => LIST.openCommand(manifest, wave);
  const noRun = await place("done");
  fs.rmSync(noRun.env.statePath);
  writeLaunchRecords(noRun.env, { t1: 1, t2: 2 });
  const other = await place("done");
  fs.copyFileSync(other.env.manifest, path.join(other.env.primary, OTHER_MANIFEST));
  writeLaunchRecords(other.env, { t1: 1, t2: 2 }, { manifestKey: OTHER_MANIFEST });
  for (const [why, at, line, named] of [
    ["step opening with the integrator's window gone", await place("opening", { integrator: "gone", wave: 1 }), openCommand(1)],
    ["step integrator-open with the integrator's window gone", await place("integrator-open", { integrator: "gone", wave: 1 }), openCommand(1)],
    ["step wave-closed", await place("wave-closed", { wave: 1 }), () => LIST.waveClosed(1)],
    ["step integrator-gone", await place("integrator-gone", { integrator: "gone", wave: 2 }), openCommand(2)],
    ["no run recorded", noRun, openCommand(2), noRun.env.manifestKey],
    ["a run of another manifest at step done", other, openCommand(2), OTHER_MANIFEST],
  ]) {
    const { env, driver } = at;
    const opens = driver.opens.length;
    const manifest = named ?? env.manifestKey;
    const on = named === undefined ? [] : ["--manifest", named];
    const h = await reply(C, env, ["--ratify", "2", ...on], { driver });
    assertReply(env, h, { number: 1, row: ratified(2), out: [line(manifest)], manifest }, why);
    const answered = await run(C, env, ["answer", "--ticket", "T1", "--text", "改成 5 次", ...on], { driver });
    assert.deepEqual([answered.code, answered.out.slice(1)], [0, h.out.slice(1)], `${why}: the line of answer\n${dump(answered)}`);
    assert.deepEqual(messages(env.toIntegrator), [], `${why}: nobody is mailed`);
    untouched(at, opens, why);
  }

  for (const conductorWindowId of [undefined, null]) {
    const at = await place("done", conductorWindowId === undefined ? {} : { conductorWindowId });
    const { env, driver } = at;
    assert.equal((await run(C, env, ["list"], { driver })).code, 0);
    const answered = await run(C, env, ["answer", "--ratify"], { driver });
    assert.deepEqual([answered.code, answered.out], [0, [LIST.recorded(1, "追認 代理第 1、2、3、4 項"), LIST.openCommand(env.manifestKey, 2)]], dump(answered));
    untouched(at, 1, "answer at step done");
    const before = textOf(eventsFile(env));
    const refused = await reply(C, env, ["--ratify", "9"], { driver });
    assert.deepEqual([refused.code, refused.out, refused.err], [1, [], [OUT.refused(`${env.manifestKey} has no agent ruling 9`)]]);
    assert.equal(textOf(eventsFile(env)), before, "a refused reply writes no event line");
    untouched(at, 1, "a refused reply at step done");
  }

  const done = await place("done");
  assertReply(done.env, await reply(C, done.env, ["--ratify", "2"], { driver: done.driver }), { number: 1, row: ratified(2), out: [told(done.env, done.conductor)] }, "the recorded run's manifest at step done");
});

test("S4: when no conductor can be told the reply stays stored, reply exits 0, and one problem line says that a person has to open a conductor", async () => {
  const C = await loadConductor();
  const SAID = "no answer from <primary>/run/a.sock or ~/run/b.sock";
  const fails = (method, code) => (driver, env) => {
    driver[method] = async () => {
      throw Object.assign(new Error(`no answer from ${env.primary}/run/a.sock or ${env.dir}/run/b.sock\na second line`), { code });
    };
  };
  const inWindow = (why) => (id) => `conductor window ${id}: ${why}`;
  const cases = [
    { what: "the driver cannot say whether the window exists", named: true, patch: fails("exists"), why: inWindow(SAID) },
    { what: "the question whether the window exists times out", named: true, patch: fails("exists", "ETIMEDOUT"), why: inWindow(SAID) },
    { what: "the line cannot be typed into the window that exists", named: true, patch: fails("writeText"), why: inWindow(SAID) },
    { what: "the driver fails to open a window", patch: fails("open"), why: () => SAID },
    { what: "the driver opens no window", patch: (driver) => { driver.open = async () => ""; }, why: () => "the window driver returned no window" },
    { what: "the session is never ready", patch: (driver) => { driver.windowDefaults = { ready: false }; }, why: inWindow("not ready after 120 s"), opens: 1 },
    { what: "nothing can be typed into the opened window", patch: fails("writeText"), why: inWindow(SAID), opens: 1 },
  ];
  for (const { what, named = false, patch, why, opens = 0 } of cases) {
    const { env, driver } = ended();
    const conductor = named ? await driver.open("conductor") : null;
    recorded(env, { conductorWindowId: conductor });
    const state = textOf(env.statePath);
    const before = readLines(eventsFile(env));
    const windows = driver.opens.length;
    patch(driver, env);
    await atHome(env, async () => {
      const h = await reply(C, env, ["--ratify", "2"], { driver });
      const line = notOpened(why(conductor ?? driver.opens.at(-1)?.id));
      assertReply(env, h, { number: 1, row: ratified(2), err: [line] }, what);
      assertEvents(env, before, [{ type: "conductor-not-opened", kind: "problem", text: line }], what);
    });
    assert.equal(driver.opens.length, windows + opens, `${what}: windows opened`);
    assert.deepEqual(alive(driver), named ? [conductor] : [], `${what}: a window that reply opened is closed, the run's own window stays`);
    assert.equal(textOf(env.statePath), state, `${what}: the state file is as it was`);
    assert.ok(!fs.existsSync(notePath(env)), `${what}: no note stays`);
  }
});

test("S5: while one reply starts a conductor a second reply starts none, and a start that was stopped half-way stops counting after five minutes", async () => {
  const C = await loadConductor();
  const second = async (env, driver, why) => {
    const note = textOf(notePath(env));
    assert.deepEqual(JSON.parse(note ?? "null"), { startedAt: NOW }, `${why}: the first reply has left its note`);
    const [opens, writes] = [driver.opens.length, typed(driver)];
    const h = await reply(C, env, ["--accept", "T2"], { driver, now: minutesAfter(NOW, 1) });
    assertReply(env, h, { number: 2, row: ACCEPTED, out: [BEING_OPENED] }, why);
    assert.deepEqual([driver.opens.length, typed(driver)], [opens, writes], `${why}: it opens no window and types nothing`);
    assert.deepEqual(conductorLines(env), [], `${why}: no line about a conductor`);
    assert.equal(textOf(notePath(env)), note, `${why}: the note of the first reply is still there`);
  };
  const finish = async (env, driver, running, why) => {
    const id = driver.opens[0].id;
    assertReply(env, await running, { number: 1, row: ratified(2), out: [opened(env, id)] }, `${why}: the first reply`);
    assert.ok(!fs.existsSync(notePath(env)), `${why}: the note is gone once the session is up`);
    assertReply(env, await reply(C, env, ["--ratify", "3"], { driver }), { number: 3, row: ratified(3), out: [told(env, id)] }, `${why}: a third reply`);
    assert.equal(driver.opens.length, 1, why);
    assert.deepEqual(typed(driver), { [id]: [...startedWith(env), ...sent(repliesLine(env.manifestKey))] }, why);
  };

  const waiting = ended();
  const session = hold(waiting.driver);
  const first = reply(C, waiting.env, ["--ratify", "2"], waiting);
  await session.whenReached(first);
  await second(waiting.env, waiting.driver, "the window is open, its session is not up");
  session.release();
  await finish(waiting.env, waiting.driver, first, "after the session is up");

  const claimed = ended();
  const secondRan = once(claimed.driver, "open", () => second(claimed.env, claimed.driver, "the note is written, no window is open"));
  const claiming = await reply(C, claimed.env, ["--ratify", "2"], claimed);
  secondRan();
  await finish(claimed.env, claimed.driver, claiming, "after the window is open");

  const goneWindow = async () => {
    const { env, driver } = ended();
    const id = await driver.open("conductor");
    driver.win(id).exists = false;
    recorded(env, { conductorWindowId: id });
    return { env, driver };
  };
  const overtaken = await goneWindow();
  const wholeRan = once(overtaken.driver, "exists", async () => {
    const h = await reply(C, overtaken.env, ["--accept", "T2"], overtaken);
    assertReply(overtaken.env, h, { number: 2, row: ACCEPTED, out: [opened(overtaken.env, "101")] }, "the reply that runs between");
  });
  const late = await reply(C, overtaken.env, ["--ratify", "2"], overtaken);
  wholeRan();
  assertReply(overtaken.env, late, { number: 1, row: ratified(2), out: [told(overtaken.env, "101")] }, "a conductor was started after this reply had looked");
  assert.equal(overtaken.driver.opens.length, 2, "the two replies open one window");
  assert.equal(readState(overtaken.env).conductorWindowId, "101");

  const crossed = await goneWindow();
  const starting = hold(crossed.driver);
  let between;
  const startRan = once(crossed.driver, "exists", async () => {
    between = reply(C, crossed.env, ["--accept", "T2"], crossed);
    await starting.whenReached(between);
  });
  const behind = await reply(C, crossed.env, ["--ratify", "2"], crossed);
  starting.release();
  startRan();
  assertReply(crossed.env, behind, { number: 1, row: ratified(2), out: [BEING_OPENED] }, "a start began after this reply had looked");
  assertReply(crossed.env, await between, { number: 2, row: ACCEPTED, out: [opened(crossed.env, starting.id)] }, "the start that began");
  assert.equal(crossed.driver.opens.length, 2, "the two replies open one window");

  const failing = ended();
  failing.driver.windowDefaults = { ready: false };
  const failed = await reply(C, failing.env, ["--ratify", "2"], failing);
  assertReply(failing.env, failed, { number: 1, row: ratified(2), err: [notOpened("conductor window 100: not ready after 120 s")] }, "the first open fails");
  assert.ok(!fs.existsSync(notePath(failing.env)), "the note of a failed open is gone");
  failing.driver.windowDefaults = {};
  assertReply(failing.env, await reply(C, failing.env, ["--ratify", "3"], failing), { number: 2, row: ratified(3), out: [opened(failing.env, "101")] }, "the next reply tries again");

  const noteOf = (minutes, seconds) => `${JSON.stringify({ startedAt: minutesAfter(NOW, minutes, seconds) }, null, 2)}\n`;
  for (const [note, counts] of [
    [noteOf(-4, -59), true], [noteOf(0), true], [noteOf(-5, -1), false], [noteOf(-600), false], [noteOf(5, 1), false],
    ["not json\n", false], ["{}\n", false], ['{ "startedAt": "soon" }\n', false],
  ]) {
    const { env, driver } = ended();
    fs.writeFileSync(notePath(env), note);
    const h = await reply(C, env, ["--ratify", "2"], { driver });
    assertReply(env, h, { number: 1, row: ratified(2), out: [counts ? BEING_OPENED : opened(env, "100")] }, `a note that a stopped reply left: ${note}`);
    assert.equal(driver.opens.length, counts ? 0 : 1, note);
    assert.equal(textOf(notePath(env)), counts ? note : undefined, `a note that counts stays, another one is replaced and removed: ${note}`);
  }
});

test("S9: when the note or the state file cannot be written the reply stays stored with exit 0, and one line without a path of the machine says why", async () => {
  const C = await loadConductor();
  const unwritable = (file) => fs.mkdirSync(`${file}.${process.pid}.tmp`);
  const start = () => {
    const at = ended();
    return { ...at, state: textOf(at.env.statePath), before: readLines(eventsFile(at.env)) };
  };

  const noNote = start();
  unwritable(notePath(noNote.env));
  await atHome(noNote.env, async () => {
    const { env, driver } = noNote;
    const h = await reply(C, env, ["--ratify", "2"], { driver });
    assert.equal(h.err.length, 1, dump(h));
    assert.match(h.err[0], /^conductor not opened — \S.*; open a conductor session by hand$/);
    assert.ok(!h.err[0].includes("conductor window"), `no window is named: ${h.err[0]}`);
    assertReply(env, h, { number: 1, row: ratified(2), err: h.err }, "the note cannot be written");
    assertEvents(env, noNote.before, [{ type: "conductor-not-opened", kind: "problem", text: h.err[0] }], "the note cannot be written");
    assert.deepEqual([driver.opens, typed(driver)], [[], {}], "nothing is opened or typed");
    assert.equal(textOf(env.statePath), noNote.state, "the state file is as it was");
  });

  const noState = start();
  unwritable(noState.env.statePath);
  await atHome(noState.env, async () => {
    const { env, driver } = noState;
    const h = await reply(C, env, ["--ratify", "2"], { driver });
    assert.equal(h.err.length, 1, dump(h));
    assert.match(h.err[0], /^conductor: state not written — \S[^\n]*$/);
    assertReply(env, h, { number: 1, row: ratified(2), out: [opened(env, "100")], err: h.err }, "the state file cannot be written");
    assertEvents(env, noState.before, [{ type: "conductor-opened", kind: "progress", text: opened(env, "100"), window: "100" }], "the state file cannot be written");
    assert.deepEqual([driver.opens.length, alive(driver), typed(driver)], [1, ["100"], { 100: startedWith(env) }], "one conductor is started and its window stays open");
    assert.equal(textOf(env.statePath), noState.state, "the state file is as it was");
    assert.ok(!fs.existsSync(notePath(env)), "no note stays");
  });
});

test("S10: a reply whose start outlived its note removes only its own note, never that of the reply that took over", async () => {
  const C = await loadConductor();
  for (const comesUp of [true, false]) {
    const why = comesUp ? "the first session comes up" : "the first session never comes up";
    const { env, driver } = ended();
    driver.windowDefaults = { ready: comesUp };
    const session1 = hold(driver);
    const first = reply(C, env, ["--ratify", "2"], { driver });
    await session1.whenReached(first);
    driver.windowDefaults = {};

    const later = minutesAfter(NOW, 5, 1);
    const session2 = hold(driver);
    const second = reply(C, env, ["--accept", "T2"], { driver, now: later });
    await session2.whenReached(second);
    const note = textOf(notePath(env));
    assert.deepEqual(JSON.parse(note), { startedAt: later }, `${why}: the note is that of the second reply`);

    session1.release();
    const lines = comesUp ? { out: [opened(env, session1.id)] } : { err: [notOpened(`conductor window ${session1.id}: not ready after 120 s`)] };
    assertReply(env, await first, { number: 1, row: ratified(2), ...lines }, why);
    assert.equal(textOf(notePath(env)), note, `${why}: the note of the second reply is as it was`);

    const third = await reply(C, env, ["--ratify", "3"], { driver, now: minutesAfter(NOW, 6) });
    assertReply(env, third, { number: 3, row: ratified(3), out: [BEING_OPENED] }, `${why}: a third reply`);
    assert.equal(driver.opens.length, 2, `${why}: a third reply opens no window`);

    session2.release();
    assertReply(env, await second, { number: 2, row: ACCEPTED, out: [opened(env, session2.id)] }, `${why}: the second reply`);
    assert.ok(!fs.existsSync(notePath(env)), `${why}: the note of the second reply is gone`);
    assert.equal(readState(env).conductorWindowId, session2.id, `${why}: the state file names the second window`);
  }
});
