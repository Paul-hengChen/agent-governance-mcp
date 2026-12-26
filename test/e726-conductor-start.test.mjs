import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import {
  loadConductor, makeDeps, cleanup, dump, git, gitOk, readState, sendWaveDone, handOver, sent, conductorFields, conductorCommand, claudeArgs,
  openIntegratorThenConductor, writeTicketFile, writeWorktreeTicket, laneWorktree, makeStartEnv, startRecordText, writeIn, commitAll,
  fromAnotherClone, setManifestStatus, recordRun, command, start, whileItWaits,
  CONDUCTOR_SLASH, READY_LINE, HANDOVER, OUT, USAGE, NOT_READY, START, CLOSED, NOT_CLOSED,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const GONE_MANIFEST = "specs/fanout-gone.md";
const NO_CONDUCTOR = { conductorWindowId: null, previousConductorWindowId: null, conductorReminderDue: false };
const READY = (record) => `ready — start the conductor prompt, then send ${record} as the next message`;
const FETCH_FAILED = (branch, why) => `git fetch origin ${branch} failed: ${why}`;

const headOf = (dir, ref = "HEAD") => gitOk(["rev-parse", ref], dir);
const changesOf = (env) => gitOk(["status", "--porcelain"], env.primary);
const bytesOf = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined);
const readNote = (env) => JSON.parse(fs.readFileSync(env.notePath, "utf8"));
const forgetStart = (env) => fs.rmSync(env.notePath, { force: true });
const notReadyDriver = () => Object.assign(makeDeps().driver, { windowDefaults: { ready: false } });
const conductorFiles = (env) => fs.readdirSync(env.gitCommonDir).filter((n) => n.startsWith("agc-")).sort();
const addFile = (name) => (clone) => { writeIn(clone, `src/${name}.ts`, "export {};\n"); };

function openWindow(driver, id) {
  driver.windows.set(id, { id, command: "", text: `${READY_LINE}\n`, exists: true, writes: [], pending: "", onExit: "vanish", stuck: false });
}

function watchGit(calls, answer) {
  return (deps) => {
    const run = deps.git;
    deps.git = (args, cwd) => {
      calls.push(args);
      return answer?.(args) ?? run(args, cwd);
    };
  };
}

const atGitCall = (n, act) => {
  let calls = 0;
  return watchGit([], () => { if (calls++ === n) act(); });
};

async function lastGitCallBeforeNote(C) {
  const env = makeStartEnv();
  const noteThere = [];
  assertStarted(await start(C, env, { patch: watchGit([], () => { noteThere.push(fs.existsSync(env.notePath)); }) }), env.recordKey, "a rehearsal");
  const last = noteThere.lastIndexOf(false);
  assert.ok(last >= 0, "a start calls git before it writes its note");
  return last;
}

function assertStarted(h, record, what) {
  assert.equal(h.code, 0, `${what}: exit 0\n${dump(h)}`);
  assert.deepEqual(h.err, [], `${what}: nothing on stderr\n${dump(h)}`);
  const { id } = h.driver.opens.at(-1);
  assert.equal(h.out.at(-1), START.started(id, record), `${what}: the started line on stdout\n${dump(h)}`);
  assert.equal(h.driver.win(id).exists, true, `${what}: the window stays open`);
  return id;
}

function assertNotReady(h, expected, what, { windows = 0 } = {}) {
  assert.equal(h.code, 1, `${what}: exit 1\n${dump(h)}`);
  assert.deepEqual([...h.reasons].sort(), [...expected].sort(), `${what}: one line for each reason\n${dump(h)}`);
  assertNothingStarted(h, what, windows);
}

function assertNothingStarted(h, what, windows = 0) {
  assert.deepEqual(h.err.filter((l) => !l.startsWith(NOT_READY)), [], `${what}: only reasons on stderr\n${dump(h)}`);
  assert.deepEqual([...h.out, ...h.err].filter((l) => /[\r\n]/.test(l)), [], `${what}: no printed line has a line break in it`);
  assert.deepEqual(h.out.filter((l) => l.includes("started conductor")), [], `${what}: no started line\n${dump(h)}`);
  assert.equal(h.driver.opens.length, windows, `${what}: no window is opened\n${dump(h)}`);
}

async function openRun(C, env, driver, record = env.record) {
  const h = await command(C, env, ["open", "--record", record], { driver });
  assert.equal(h.code, 0, `open --record\n${dump(h)}`);
  return driver.opens.at(-1).id;
}

async function firstHandOver(C, env, driver) {
  sendWaveDone(env, { wave: 1, pr: 42 });
  const { s } = await handOver(C, env, makeDeps({ driver }), { wave: 1 });
  return s;
}

async function noteOfAStartThatWaits(C, env, options) {
  const driver = notReadyDriver();
  const waited = whileItWaits(driver, () => fs.readFileSync(env.notePath, "utf8"));
  const h = await start(C, env, { driver, ...options });
  assert.equal(waited.times, 1, `the start waits for its session\n${dump(h)}`);
  assert.equal(waited.error, undefined, "a note is there while a start waits for its session");
  return waited.result;
}

function assertHandStart(env, what) {
  const run = readState(env);
  assert.deepEqual(conductorFields(run), NO_CONDUCTOR, `${what}: no conductor window, no earlier one and no reminder owed`);
  assert.ok(!("startedBy" in run), `${what}: nobody is named as the one who started it`);
  assert.ok(!fs.existsSync(env.notePath), `${what}: no note is left`);
}

test("S1: start opens one conductor window as the hand-over does, gives it the record's path as its first message and reports the window once the session is up", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const [targetLine] = (await command(C, env, ["precheck", "--record", env.recordKey])).out;
  assert.equal(targetLine, "target main (origin default branch)", "precheck's target line");

  const h = await start(C, env, { by: "U123" });
  const id = assertStarted(h, env.recordKey, "a start that passes");
  assert.deepEqual(h.out, [targetLine, START.started(id, env.recordKey)], dump(h));
  assert.deepEqual(h.driver.opens, [{ id, command: conductorCommand(env.primary) }], "one window, with the setting and the deny rules of every conductor's window");
  assert.deepEqual(h.driver.win(id).writes, sent(CONDUCTOR_SLASH, env.recordKey), "the conductor prompt, then the record's path, and nothing else");
  const lastTyped = h.timeline.findLastIndex((e) => e.kind === "write");
  assert.ok(h.timeline.findIndex((e) => e.kind === "out" && e.line === START.started(id, env.recordKey)) > lastTyped, "the start is reported after the path was typed");
  assert.ok(!fs.existsSync(env.statePath), "the run is the conductor's to open, so no state is written");
  const { record, target, by, windowId } = readNote(env);
  assert.deepEqual({ record, target, by, windowId }, { record: env.recordKey, target: "main", by: "U123", windowId: id }, "the note of the start");

  const launchOptions = { conductor: { model: "opus", effort: "high" }, integrator: { model: "haiku" } };
  const { conductor } = await openIntegratorThenConductor({ launchOptions });
  const configured = makeStartEnv({ config: { launchOptions } });
  const below = await start(C, configured, { record: path.basename(configured.record), cwd: path.dirname(configured.record) });
  const belowId = assertStarted(below, configured.recordKey, "a relative path from a folder below the root");
  assert.deepEqual(claudeArgs(below.driver.opens[0].command, configured.primary), conductor.args, "the launch options of a window that the hand-over opens");
  assert.deepEqual(below.driver.win(belowId).writes, sent(CONDUCTOR_SLASH, configured.recordKey), "the path is typed from the repository root");
  assert.ok(!("by" in readNote(configured)), "without --by the note names nobody");
});

test("S2: open --record of the started record takes the start's window and label, removes the note, and the first hand-over closes that window by script", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const started = await start(C, env, { by: "U123" });
  const { driver } = started;
  const conductor = assertStarted(started, env.recordKey, "the start");

  const integrator = await openRun(C, env, driver);
  const run = readState(env);
  assert.deepEqual(conductorFields(run), { ...NO_CONDUCTOR, conductorWindowId: conductor }, "the run has the start's window as its conductor window");
  assert.equal(run.startedBy, "U123", "the run keeps who started it");
  assert.ok(!fs.existsSync(env.notePath), "the note is gone");
  const shown = await command(C, env, ["state"], { driver });
  assert.deepEqual([shown.code, shown.out, shown.err], [
    0, [OUT.stateLine({ manifest: "—", record: env.recordKey, wave: 1, window: integrator, step: "integrator-open", mailbox: env.mailbox })], [],
  ], "state prints what it prints for a run that a person started");

  const successor = await firstHandOver(C, env, driver);
  assert.ok(successor.out.includes(HANDOVER.prevClosed(conductor)), `the script closes the start's window\n${dump(successor)}`);
  assert.ok(!successor.out.includes(HANDOVER.reminder), `nobody has a window to close by hand\n${dump(successor)}`);
  assert.equal(driver.win(conductor).exists, false, "the start's window is closed");
  const second = readState(env);
  assert.deepEqual([second.wave, second.step, second.startedBy], [2, "integrator-open", "U123"], "the next wave of the run keeps who started it");
});

test("S3: a run that a person starts takes over no conductor window of the run before it and none of a start whose window is gone, so its first hand-over reminds the person to close their own window", async () => {
  const C = await loadConductor();
  const cases = {
    "no note of a start": () => [],
    "a note for the same record whose window is gone": async (env, driver) => {
      const id = assertStarted(await start(C, env, { driver, by: "U123" }), env.recordKey, "the start before");
      driver.win(id).exists = false;
      return [];
    },
    "a note that names no window yet": async (env) => {
      fs.writeFileSync(env.notePath, await noteOfAStartThatWaits(C, env, { by: "U123" }));
      return [];
    },
    "a note for another record whose window is open": async (env, driver) =>
      [assertStarted(await start(C, env, { driver, record: env.otherKey, by: "U123" }), env.otherKey, "the start of another record")],
  };
  for (const [what, prepare] of Object.entries(cases)) {
    const env = makeStartEnv();
    const { driver } = makeDeps();
    openWindow(driver, "77");
    recordRun(env, { manifest: GONE_MANIFEST, conductorWindowId: "77", startedBy: "U999" });
    const strangers = ["77", ...(await prepare(env, driver))];
    const typed = strangers.map((id) => driver.win(id).writes.length);

    await openRun(C, env, driver);
    assertHandStart(env, what);

    const successor = await firstHandOver(C, env, driver);
    assert.ok(successor.out.includes(HANDOVER.reminder), `${what}: the person is reminded of their own window\n${dump(successor)}`);
    assert.deepEqual(successor.out.filter((l) => l.startsWith("closed conductor")), [], `${what}: no conductor's window is reported closed\n${dump(successor)}`);
    assert.deepEqual(strangers.map((id) => driver.win(id).writes.length), typed, `${what}: nothing is typed into a window that is not of this run`);
    assert.ok(strangers.every((id) => driver.win(id).exists), `${what}: no window that is not of this run is closed`);
  }
});

test("S19: an open --record of the recorded run's own record, while that run has not ended, continues it and keeps its conductor window and label", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const started = await start(C, env, { by: "U123" });
  const { driver } = started;
  const conductor = assertStarted(started, env.recordKey, "the start");
  const assertKept = (what) => {
    const run = readState(env);
    assert.deepEqual([conductorFields(run), run.startedBy], [{ ...NO_CONDUCTOR, conductorWindowId: conductor }, "U123"], what);
  };

  driver.windowDefaults = { ready: false };
  const failed = await command(C, env, ["open", "--record", env.record], { driver });
  assert.deepEqual([failed.code, readState(env).step], [1, "opening"], `the integrator's session does not start\n${dump(failed)}`);
  assertKept("the first open took the start over");
  driver.windowDefaults = {};
  assert.equal((await command(C, env, ["close"], { driver })).code, 0, "the integrator's window is closed");
  const integrator = await openRun(C, env, driver);
  assertKept("the second open, after an integrator that did not start");

  driver.win(integrator).exists = false;
  await command(C, env, ["check"], { driver });
  assert.equal(readState(env).step, "integrator-gone");
  await openRun(C, env, driver);
  assertKept("the second open, after an integrator that is gone in the first wave");

  const successor = await firstHandOver(C, env, driver);
  assert.ok(successor.out.includes(HANDOVER.prevClosed(conductor)), `the script closes the start's window\n${dump(successor)}`);
  assert.ok(!successor.out.includes(HANDOVER.reminder), dump(successor));
  assert.equal(driver.win(conductor).exists, false, "the start's window is closed");

  const other = makeStartEnv();
  const first = await start(C, other, { by: "U123" });
  first.driver.win(await openRun(C, other, first.driver)).exists = false;
  await openRun(C, other, first.driver, path.join(other.primary, other.otherKey));
  assertHandStart(other, "an open of another record");

  const ended = makeStartEnv({ waves: 1 });
  const only = await start(C, ended, { by: "U123" });
  await openRun(C, ended, only.driver);
  sendWaveDone(ended, { wave: 1, pr: 42 });
  const last = await command(C, ended, ["wave-done"], { driver: only.driver });
  assert.deepEqual([last.code, readState(ended).step], [0, "done"], dump(last));
  await openRun(C, ended, only.driver);
  assertHandStart(ended, "an open of the same record once its run is done");
});

test("S4: start is refused at every step of a run that has not ended, and then touches neither a window nor the checkout", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  fromAnotherClone(env, addFile("moved"));
  const head = headOf(env.primary);
  for (const step of ["opening", "integrator-open", "wave-closed", "integrator-gone"]) {
    recordRun(env, { record: env.otherKey, step, windowId: "55" });
    const recorded = bytesOf(env.statePath);
    for (const record of [env.recordKey, env.otherKey]) {
      const { driver } = makeDeps();
      openWindow(driver, "55");
      const what = `step ${step}, ${record === env.otherKey ? "the run's own record" : "another record"}`;
      assertNotReady(await start(C, env, { record, driver }), [START.underWay(env.otherKey, 2, step)], what);
      assert.deepEqual(driver.win("55").writes, [], `${what}: nothing is typed`);
      assert.ok(!fs.existsSync(env.notePath), `${what}: no note`);
      assert.deepEqual([headOf(env.primary), changesOf(env)], [head, ""], `${what}: the checkout is where it was`);
      assert.equal(bytesOf(env.statePath), recorded, `${what}: the run stays as it was`);
    }
  }
});

const OTHER_PROCESS = `
const { harness, primary, record } = JSON.parse(process.argv[1]);
const H = await import(harness);
const h = H.makeDeps();
h.driver.nextId = 200;
const code = await (await H.loadConductor()).runConductorCli(["start", "--record", record], h.deps, primary);
process.stdout.write(JSON.stringify({ code, out: h.out, err: h.err }));
`;

function startInAnotherProcess(env) {
  const given = JSON.stringify({ harness: new URL("./fixtures/e466/harness.mjs", import.meta.url).href, primary: env.primary, record: env.recordKey });
  const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", OTHER_PROCESS, given], { cwd: env.primary, encoding: "utf8", env: clean });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test("S5: a second start is refused while the first one's conductor window exists and no run has opened, and two starts at the same moment open one window", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const first = await start(C, env, { by: "U123" });
  const { driver } = first;
  const id = assertStarted(first, env.recordKey, "the first start");
  const note = bytesOf(env.notePath);
  for (const record of [env.recordKey, env.otherKey]) {
    assertNotReady(await start(C, env, { record, driver }), [START.earlierStart(id, env.recordKey)], `a second start for ${record}`, { windows: 1 });
    assert.equal(bytesOf(env.notePath), note, "the first start's note stays");
  }
  driver.win(id).exists = false;
  const next = assertStarted(await start(C, env, { record: env.otherKey, driver }), env.otherKey, "the first start's window is gone");
  assert.deepEqual([readNote(env).record, readNote(env).windowId], [env.otherKey, next], "the note is that of the new start");

  const during = makeStartEnv();
  const busy = makeDeps().driver;
  const waited = whileItWaits(busy, () => start(C, during, { record: during.otherKey, driver: busy }));
  const winner = await start(C, during, { driver: busy });
  assert.equal(waited.error, undefined);
  assertStarted(winner, during.recordKey, "the start that was first");
  assertNotReady(waited.result, [START.earlierStart(undefined, during.recordKey)], "a start while another one waits for its session", { windows: 1 });

  const lastBefore = await lastGitCallBeforeNote(C);
  const race = makeStartEnv();
  const late = makeDeps().driver;
  openWindow(late, "200");
  let overtaking;
  const loser = await start(C, race, { driver: late, patch: atGitCall(lastBefore, () => { overtaking = startInAnotherProcess(race); }) });
  assert.deepEqual([overtaking?.code, overtaking?.out.at(-1)], [0, START.started("200", race.recordKey)], `the other process starts the run\n${JSON.stringify(overtaking)}`);
  assertNotReady(loser, [START.earlierStart("200", race.recordKey)], "a start that finds another one's note only when it writes its own");
  assert.equal(readNote(race).windowId, "200", "the note is that of the start that opened its window");
});

test("S27: a run that is recorded after the checks and before the start writes its note refuses the start, which then opens no window", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  let recorded;
  const record = () => {
    recordRun(env, { record: env.otherKey, manifest: null, wave: 1, step: "opening" });
    recorded = bytesOf(env.statePath);
  };
  const h = await start(C, env, { patch: atGitCall(await lastGitCallBeforeNote(C), record) });
  assert.notEqual(recorded, undefined, "a run is recorded while the start is under way");
  assertNotReady(h, [START.underWay(env.otherKey, 1, "opening")], "a run that the checks did not see yet");
  assert.ok(!fs.existsSync(env.notePath), "no note is left");
  assert.equal(bytesOf(env.statePath), recorded, "the run stays as it was");
});

test("S28: a second start is refused while nobody can tell whether the first one's conductor window still exists", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const first = await start(C, env, { by: "U123" });
  const { driver } = first;
  const id = assertStarted(first, env.recordKey, "the first start");
  const note = bytesOf(env.notePath);
  const why = "iTerm2 did not answer in time";
  driver.exists = async () => { throw new Error(why); };
  for (const record of [env.recordKey, env.otherKey]) {
    assertNotReady(await start(C, env, { record, driver }), [START.window(id, why)], `a second start for ${record}`, { windows: 1 });
    assert.equal(bytesOf(env.notePath), note, "the first start's note stays");
  }
  assert.equal(driver.win(id).exists, true, "the first start's window stays open");
});

test("S10: a start whose session does not come up, or that a run overtook while it waited, closes its window and reports not ready, and leaves no note behind", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const driver = notReadyDriver();
  const opened = driver.nextId;
  let clock;
  const failed = await start(C, env, { driver, patch: (deps) => { clock = deps.clock; } });
  assertNotReady(failed, [START.window(opened, "not ready after 120 s")], "a session that does not come up", { windows: 1 });
  assert.ok(clock.t - Date.parse("2026-11-28T09:00:00.000Z") >= 120_000, "it waits as long as a session start may take");
  assert.equal(driver.win(String(opened)).exists, false, "its window is closed");
  assert.deepEqual([fs.existsSync(env.notePath), fs.existsSync(env.statePath)], [false, false], "no note and no run is left");
  driver.windowDefaults = {};
  assertStarted(await start(C, env, { driver }), env.recordKey, "a start right after it");

  const overtaken = makeStartEnv();
  const both = makeDeps().driver;
  const waited = whileItWaits(both, async () => {
    const { record, windowId } = readNote(overtaken);
    const run = await command(C, overtaken, ["open", "--record", overtaken.record], { driver: both });
    return { record, windowId, run, state: bytesOf(overtaken.statePath) };
  });
  const h = await start(C, overtaken, { driver: both, by: "U123" });
  assert.equal(waited.error, undefined);
  const { record, windowId, run, state } = waited.result;
  assert.deepEqual([record, windowId ?? null], [overtaken.recordKey, null], "while a start waits for its session its note names no window");
  assert.equal(run.code, 0, `a person opens the run in that time\n${dump(run)}`);
  assertNotReady(h, [START.underWay(overtaken.recordKey, 1, "integrator-open")], "a run overtook the start", { windows: 2 });
  const [mine, integrator] = both.opens.map((o) => o.id);
  assert.deepEqual([both.win(mine).exists, both.win(integrator).exists], [false, true], "the start closes its own window and leaves the run's alone");
  assertHandStart(overtaken, "the run that overtook it");
  assert.equal(bytesOf(overtaken.statePath), state, "the start changes nothing of the run");
});

test("S20: a start whose window cannot be opened reports not ready and leaves no note behind", async () => {
  const C = await loadConductor();
  const env = makeStartEnv({ config: { conductorEvents: true } });
  const events = path.join(env.gitCommonDir, "agc-conductor-events.jsonl");
  fs.writeFileSync(events, "{}\n");
  const files = conductorFiles(env);
  const drivers = {
    "a driver that throws": [() => { throw new Error("iTerm2 is not running"); }, /iTerm2 is not running/],
    "a driver whose error has several lines, as that of osascript has": [
      () => { throw new Error("Command failed: osascript -e tell application \"iTerm2\"\n36:41: execution error: Not authorized to send Apple events. (-1743)\n"); },
      /Not authorized to send Apple events/,
    ],
    "a driver that returns nothing": [async () => undefined, /window/],
    "a driver that returns an empty id": [async () => "", /window/],
  };
  for (const [what, [open, why]] of Object.entries(drivers)) {
    const { driver } = makeDeps();
    driver.open = open;
    const h = await start(C, env, { driver });
    assert.equal(h.code, 1, `${what}: exit 1\n${dump(h)}`);
    assert.equal(h.reasons.length, 1, `${what}: one line\n${dump(h)}`);
    assert.match(h.reasons[0], why, `${what}: the line says why`);
    assertNothingStarted(h, what);
    assert.deepEqual([conductorFiles(env), bytesOf(events)], [files, "{}\n"], `${what}: no note, no run and no event`);
  }
  assertStarted(await start(C, env), env.recordKey, "a start right after them");
});

test("S23: a start that was stopped half-way keeps the next one refused for five minutes and no longer", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const begun = Date.parse("2026-12-27T14:00:00.000Z");
  const at = (ms) => (deps) => {
    deps.now = () => new Date(begun + ms);
    deps.clock.t = begun + ms;
  };
  const note = await noteOfAStartThatWaits(C, env, { patch: at(0) });
  fs.writeFileSync(env.notePath, note);
  for (const record of [env.recordKey, env.otherKey]) {
    assertNotReady(await start(C, env, { record, patch: at(299_000) }), [START.earlierStart(undefined, env.recordKey)], "one second before five minutes are over");
    assert.equal(bytesOf(env.notePath), note, "the note stays");
  }
  const id = assertStarted(await start(C, env, { patch: at(301_000) }), env.recordKey, "one second after five minutes");
  assert.equal(readNote(env).windowId, id, "the note is that of the new start");
});

test("S6: start fetches, then refuses while the manifest of the run before is not closed on that run's target branch, and passes once it is closed there, is gone, or its branch is gone from origin", async () => {
  const C = await loadConductor();
  const close = (clone) => setManifestStatus(clone, "specs/fanout-e466-fixture.md", CLOSED);

  const env = makeStartEnv();
  recordRun(env);
  assertNotReady(await start(C, env), [START.notClosed(env.manifestKey)], "the manifest is not closed");
  assert.ok(!fs.existsSync(env.notePath), "no note");
  fromAnotherClone(env, close);
  assertStarted(await start(C, env), env.recordKey, "another clone closed the manifest since the last fetch");

  const gone = makeStartEnv();
  recordRun(gone);
  fromAnotherClone(gone, (clone) => fs.rmSync(path.join(clone, gone.manifestKey)));
  assertStarted(await start(C, gone), gone.recordKey, "the manifest is no longer on the target branch");

  const side = "release/1";
  const elsewhere = makeStartEnv({ status: CLOSED });
  recordRun(elsewhere, { target: side });
  fromAnotherClone(elsewhere, (clone) => setManifestStatus(clone, elsewhere.manifestKey, NOT_CLOSED), { to: side });
  assertNotReady(await start(C, elsewhere), [START.notClosed(elsewhere.manifestKey)], "the manifest is not closed on the other branch, which this checkout never fetched");
  const why = "fatal: the connection was reset";
  const broken = watchGit([], (args) => (args[0] === "fetch" && args.some((a) => a.includes(side)) ? { status: 128, stdout: "", stderr: `${why}\nmore\n` } : undefined));
  assertNotReady(await start(C, elsewhere, { patch: broken }), [FETCH_FAILED(side, why)], "the other branch is on origin and cannot be fetched");
  const lost = watchGit([], (args) => (["fetch", "ls-remote"].includes(args[0]) && args.some((a) => a.includes(side)) ? { status: 128, stdout: "", stderr: `${why}\n` } : undefined));
  assertNotReady(await start(C, elsewhere, { patch: lost }), [FETCH_FAILED(side, why)], "origin is lost before the other branch is fetched, so nobody can tell whether it still has that branch");
  assert.ok(!fs.existsSync(elsewhere.notePath), "no note");
  fromAnotherClone(elsewhere, close, { from: side });
  assertStarted(await start(C, elsewhere), elsewhere.recordKey, "the manifest is closed on the other branch");

  const deleted = makeStartEnv({ status: CLOSED });
  recordRun(deleted, { target: side });
  fromAnotherClone(deleted, (clone) => setManifestStatus(clone, deleted.manifestKey, NOT_CLOSED), { to: side });
  assertNotReady(await start(C, deleted), [START.notClosed(deleted.manifestKey)], "the other branch before it is deleted");
  gitOk(["--git-dir", deleted.origin, "update-ref", "-d", `refs/heads/${side}`], deleted.dir);
  writeWorktreeTicket(deleted, "t1", "T1", "stopped — awaiting manual verification");
  assertStarted(await start(C, deleted), deleted.recordKey, "origin no longer has the other branch, whose last copy in this clone is not closed");

  const cut = makeStartEnv();
  recordRun(cut);
  gitOk(["remote", "set-url", "origin", path.join(cut.dir, "nowhere.git")], cut.primary);
  const { reasons } = await command(C, cut, ["precheck", "--record", cut.recordKey]);
  assert.ok(reasons.length === 1 && reasons[0].startsWith(FETCH_FAILED("main", "")), `precheck names the fetch\n${reasons.join("\n")}`);
  assertNotReady(await start(C, cut), reasons, "origin cannot be reached, so the old copy of the manifest is not judged");
});

test("S17: a closed manifest does not let a start pass while a lane of that run keeps its worktree with a stopped ticket, whether unattended mode is on or not", async () => {
  const C = await loadConductor();
  const lanes = [{ lane: "t1", tickets: ["T1", "T3"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] }];
  const byHand = "stopped — awaiting manual verification";
  const asked = "stopped — which port should the server use?";
  for (const config of [{}, { unattendedAfterMinutes: 30 }]) {
    const mode = config.unattendedAfterMinutes === undefined ? "without unattended mode" : "in unattended mode";
    const env = makeStartEnv({ config, lanes, status: CLOSED });
    recordRun(env);
    writeWorktreeTicket(env, "t1", "T1", byHand);
    writeWorktreeTicket(env, "t2", "T2", "done");
    assertNotReady(await start(C, env), [START.laneWaits(env.manifestKey, "t1", `T1 ${byHand}`)], `${mode}: a ticket waits for a check by hand`);
    assert.ok(!fs.existsSync(env.notePath), "no note");

    writeWorktreeTicket(env, "t1", "T3", asked);
    writeWorktreeTicket(env, "t2", "T2", asked);
    const both = [START.laneWaits(env.manifestKey, "t1", `T1 ${byHand}`, `T3 ${asked}`), START.laneWaits(env.manifestKey, "t2", `T2 ${asked}`)];
    assertNotReady(await start(C, env), both, `${mode}: one line for each lane, with each of its tickets`);

    fromAnotherClone(env, (clone) => setManifestStatus(clone, env.manifestKey, NOT_CLOSED));
    assertNotReady(await start(C, env), [START.notClosed(env.manifestKey), ...both], `${mode}: a manifest that is not closed is told beside its lanes`);
    fromAnotherClone(env, (clone) => setManifestStatus(clone, env.manifestKey, CLOSED));

    for (const lane of ["t1", "t2"]) fs.rmSync(laneWorktree(env, lane), { recursive: true });
    assertStarted(await start(C, env), env.recordKey, `${mode}: the worktrees are gone`);
  }
});

test("S18: start refuses the record of the recorded run that has ended, which the conductor it opens would not open again", async () => {
  const C = await loadConductor();
  const env = makeStartEnv({ status: CLOSED });
  writeTicketFile(env.primary, { id: "T1", status: "stopped — abandoned by the human on 2026-12-16, will not be resumed" });
  commitAll(env.primary, "a ticket is given up", env.branch);
  recordRun(env, { record: env.recordKey });
  assertNotReady(await start(C, env), [START.sameRecord(env.recordKey)], "the record of the run that ended last");
  assert.ok(!fs.existsSync(env.notePath), "no note");
  assertStarted(await start(C, env, { record: env.otherKey }), env.otherKey, "another record");
});

test("S21: with local knowledge files start reads the manifest, the record and the tickets in the primary checkout and does not fetch the branch of the run before", async () => {
  const C = await loadConductor();
  const side = "release/1";
  const env = makeStartEnv({ config: { knowledge: "local" } });
  fromAnotherClone(env, addFile("side"), { to: side });
  const manifest = "specs/fanout-local.md";
  const record = "docs/discussions/2026-12-27-local.md";
  writeIn(env.primary, manifest, fs.readFileSync(env.manifest, "utf8"));
  writeIn(env.primary, record, startRecordText({ rows: [["1", "L1", "—"]] }));
  writeTicketFile(env.primary, { id: "L1", status: "not started" });
  recordRun(env, { manifest, target: side });

  const calls = [];
  assertNotReady(await start(C, env, { record, patch: watchGit(calls) }), [START.notClosed(manifest)], "the manifest in the primary checkout is not closed");
  setManifestStatus(env.primary, manifest, CLOSED);
  assertStarted(await start(C, env, { record, patch: watchGit(calls) }), record, "the manifest in the primary checkout is closed");
  assert.deepEqual(calls.filter((args) => args[0] === "fetch" && args.some((a) => a.includes(side))), [], "the branch of the run before is not fetched");
  assert.notEqual(git(["rev-parse", "--verify", "-q", `refs/remotes/origin/${side}`], env.primary).status, 0, "no copy of that branch comes into the clone");
});

test("S7: start is refused for a record without a wave table, without a row decided by human, with every ticket done or with a ticket that has no file, and precheck reads none of this", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  for (const id of ["D1", "D2"]) writeTicketFile(env.primary, { id, status: "done" });
  writeTicketFile(env.primary, { id: "P1", status: "stopped — waiting" });
  const badTable = startRecordText({ rows: [["x", "T1", "—"], ["2", "D1", "T7"]] });
  const lineOf = (row) => badTable.split("\n").indexOf(row) + 1;
  const refused = {
    "no-waves": [startRecordText({ rows: null }), (key) => [`no | wave | ticket | depends on | table found in ${key}`]],
    "decided-by-others": [startRecordText({ approvals: ["agent", "spec-workshop"] }), (key) => [START.noApproval(key)]],
    "no-approval": [startRecordText({ approvals: null }), (key) => [START.noApproval(key)]],
    "all-done": [startRecordText({ rows: [["1", "D1", "—"], ["2", "D2", "D1"]] }), (key) => [START.allDone(key)]],
    "no-file": [startRecordText({ rows: [["1", "T1", "—"], ["1", "T8", "—"], ["2", "T9", "T1"]] }), () => [START.noTicketFile("T8"), START.noTicketFile("T9")]],
    "bad-table": [badTable, (key) => [
      `${key} line ${lineOf("| x | T1 | — |")}: wave cell is "x" — must be a positive integer`,
      `${key} line ${lineOf("| 2 | D1 | T7 |")}: depends on names "T7", which is not a ticket of this table`,
    ]],
  };
  const keyOf = (name) => `docs/discussions/2026-12-27-${name}.md`;
  for (const [name, [text]] of Object.entries(refused)) writeIn(env.primary, keyOf(name), text);
  writeIn(env.primary, keyOf("one-stopped"), startRecordText({ rows: [["1", "D1", "—"], ["2", "P1", "D1"]] }));
  commitAll(env.primary, "records of every kind", env.branch);

  for (const [name, [, reasons]] of Object.entries(refused)) {
    const key = keyOf(name);
    assertNotReady(await start(C, env, { record: key }), reasons(key), name);
    assert.ok(!fs.existsSync(env.notePath), `${name}: no note`);
    const checked = await command(C, env, ["precheck", "--record", key]);
    assert.deepEqual([checked.code, checked.out.at(-1), checked.err], [0, READY(key), []], `${name}: precheck reads none of this`);
  }
  assertStarted(await start(C, env, { record: keyOf("one-stopped") }), keyOf("one-stopped"), "one ticket is done and one is stopped");

  forgetStart(env);
  writeTicketFile(env.primary, { id: "T1", status: "done" });
  assertStarted(await start(C, env), env.recordKey, "the target branch says that the ticket is not started, whatever a change in the checkout says");

  const moved = makeStartEnv({ config: { ticketDir: "work/tickets" } });
  assertNotReady(await start(C, moved), [START.noTicketFile("T1", "work/tickets")], "the configured ticket directory holds no file of the ticket");
  fs.mkdirSync(path.join(moved.primary, "work"));
  fs.renameSync(path.join(moved.primary, "docs/tickets"), path.join(moved.primary, "work/tickets"));
  commitAll(moved.primary, "the tickets are where the config says", moved.branch);
  assertStarted(await start(C, moved), moved.recordKey, "the ticket is in the configured directory");
});

const NEW_RECORD = "docs/discussions/2026-12-27-merged-elsewhere.md";
const addNewRecord = (clone) => { writeIn(clone, NEW_RECORD, startRecordText()); };

function assertUntouched(env, h, before, what) {
  assertNothingStarted(h, what);
  assert.deepEqual([headOf(env.primary), changesOf(env)], before, `${what}: the branch and the working tree are as they were`);
  assert.ok(!fs.existsSync(env.notePath), `${what}: no note`);
}

function assertNotForwarded(env, h, before, what) {
  assert.equal(h.code, 1, `${what}: exit 1\n${dump(h)}`);
  const told = h.reasons.filter((r) => r.startsWith(START.noFastForward("trunk")));
  assert.equal(told.length, 1, `${what}: the reason is that git refuses\n${dump(h)}`);
  assert.ok(told[0].length > START.noFastForward("trunk").length && !told[0].includes("\n"), `${what}: with git's first line\n${told[0]}`);
  assertUntouched(env, h, before, what);
}

function checkoutWithAnEdit() {
  const env = makeStartEnv({ branch: "trunk" });
  fs.appendFileSync(path.join(env.primary, "src/keep.ts"), "export const mine = 1;\n");
  fromAnotherClone(env, (clone) => {
    addNewRecord(clone);
    fs.appendFileSync(path.join(clone, "src/keep.ts"), "export const theirs = 1;\n");
  });
  return env;
}

test("S8: on the target branch start fast-forwards the checkout before it looks for the record, refuses when git cannot fast-forward, and moves nothing on another branch", async () => {
  const C = await loadConductor();

  const env = makeStartEnv({ branch: "trunk" });
  assert.notEqual(git(["rev-parse", "--verify", "-q", "@{upstream}"], env.primary).status, 0, "the fixture's branch tracks nothing");
  const tip = fromAnotherClone(env, addNewRecord);
  const h = await start(C, env, { record: NEW_RECORD });
  assertStarted(h, NEW_RECORD, "the checkout is one commit behind, the commit that adds the record");
  assert.equal(h.out[0], "target trunk (origin default branch)", dump(h));
  assert.deepEqual([headOf(env.primary), gitOk(["rev-parse", "--abbrev-ref", "HEAD"], env.primary), changesOf(env)], [tip, "trunk", ""], "the branch is where origin's is");

  const ahead = makeStartEnv({ branch: "trunk" });
  addFile("own")(ahead.primary);
  commitAll(ahead.primary, "a commit of this checkout only");
  fromAnotherClone(ahead, addNewRecord);
  const own = [headOf(ahead.primary), ""];
  assertNotForwarded(ahead, await start(C, ahead, { record: NEW_RECORD }), own, "a commit that the target branch does not have");

  const edited = checkoutWithAnEdit();
  const mine = [headOf(edited.primary), changesOf(edited)];
  assertNotForwarded(edited, await start(C, edited, { record: NEW_RECORD }), mine, "a file with an edit that is not committed");
  assert.match(fs.readFileSync(path.join(edited.primary, "src/keep.ts"), "utf8"), /mine/, "the edit is not discarded");

  const beside = makeStartEnv({ branch: "trunk" });
  gitOk(["switch", "-q", "-c", "other"], beside.primary);
  fromAnotherClone(beside, addNewRecord);
  const there = [headOf(beside.primary), ""];
  const trunk = headOf(beside.primary, "refs/heads/trunk");
  const refused = await start(C, beside, { record: NEW_RECORD });
  assertNotReady(refused, [START.notInCheckout(NEW_RECORD, "trunk")], "the checkout is on another branch");
  assertUntouched(beside, refused, there, "the checkout is on another branch");
  assertStarted(await start(C, beside), beside.recordKey, "a record that the other branch holds as well");
  assert.deepEqual([headOf(beside.primary), headOf(beside.primary, "refs/heads/trunk")], [there[0], trunk], "neither the other branch nor the target branch moves");
});

test("S25: with git's merge.autoStash on, a start that git refuses to fast-forward changes nothing in the checkout and leaves no stash behind", async () => {
  const C = await loadConductor();
  const env = checkoutWithAnEdit();
  gitOk(["config", "merge.autoStash", "true"], env.primary);
  const file = path.join(env.primary, "src/keep.ts");
  const mine = bytesOf(file);
  const before = [headOf(env.primary), changesOf(env)];
  assertNotForwarded(env, await start(C, env, { record: NEW_RECORD }), before, "an edit that git could set aside");
  assert.equal(bytesOf(file), mine, "the edit is as it was, with no conflict in it");
  assert.equal(gitOk(["stash", "list"], env.primary), "", "no stash is left behind");
});

test("S9: start takes only a path of letters, digits, dot, underscore, hyphen and slash and a label of that kind, and answers anything else with one line and exit 2 before it does anything", async () => {
  const C = await loadConductor();
  assert.equal(C.CONDUCTOR_USAGE, USAGE, "the usage line");
  assert.ok(USAGE.includes(" | precheck --record <record> [--target <branch>] | start --record <record> [--by <label>] | close | "), "start stands between precheck and close");

  const env = makeStartEnv();
  const record = "文件/討論-01.md";
  const spaced = path.join(env.primary, "a folder");
  writeIn(env.primary, record, startRecordText());
  writeIn(env.primary, "a folder/record.md", startRecordText());
  commitAll(env.primary, "records with other names", env.branch);
  const config = path.join(env.primary, ".current", ".config.json");
  const current = bytesOf(config);
  fs.writeFileSync(config, '{ "schema_version": 1 }\n');
  fromAnotherClone(env, addFile("moved"));
  const seen = () => [conductorFiles(env), bytesOf(config), changesOf(env), headOf(env.primary), headOf(env.primary, "refs/remotes/origin/main")];
  const before = seen();

  async function assertAnswered(line, args, options) {
    const calls = [];
    const h = await start(C, env, { args, patch: watchGit(calls), ...options });
    const what = `start ${JSON.stringify(args)}`;
    assert.deepEqual([h.code, h.out, h.err], [2, [], [line]], what);
    assert.deepEqual(calls.filter(([name]) => name === "fetch" || name === "ls-remote"), [], `${what}: nothing is fetched`);
    assert.equal(h.driver.opens.length, 0, `${what}: nothing is opened`);
    assert.deepEqual(seen(), before, `${what}: nothing is written`);
  }

  const key = env.recordKey;
  for (const args of [
    [], ["--by", "U123"], ["--record", key, "--target", "main"], ["--record", key, "--manifest", env.manifestKey], ["--record", key, "--force"],
    ["--record", key, "--record", key], ["--record", key, "--by", "U123", "--by", "U124"], ["--record"], ["--record", key, "--by"], [key],
  ]) await assertAnswered(USAGE, args);

  const paths = [
    "", env.record, "/etc/hosts", "../primary/README.md", "docs/../README.md", "docs/discussions/..", "./README.md", "docs/./README.md", "-record.md",
    `docs/${"a".repeat(233)}.md`, "docs/a b.md", "docs/a;b.md", "docs/$HOME.md", "docs/a'b.md", 'docs/a"b.md', "docs/a`b`.md", "docs/a\nb.md", "docs/a\r.md",
    "docs/a\tb.md", "docs/a\\b.md", "docs/a*b.md", "docs/a|b.md", "docs/a:b.md", "docs/a@b.md", "~/a.md", "docs/\u202eab.md", "docs/a\u200bb.md", "docs/a\u2028b.md", "docs/\u{1f600}.md",
  ];
  for (const bad of paths) await assertAnswered(START.badPath, ["--record", bad, "--by", "U123"]);
  await assertAnswered(START.badPath, ["--record", "record.md"], { cwd: spaced });
  for (const bad of ["", "a".repeat(65), "U 123", "U123;ls", "U123\n", "$U"]) await assertAnswered(START.badLabel, ["--record", key, "--by", bad]);

  fs.writeFileSync(config, current);
  const longest = `docs/${"a".repeat(232)}.md`;
  assert.equal(longest.length, 240);
  for (const absent of [longest, "दस्तावेज़/x_1.md"]) {
    assertNotReady(await start(C, env, { record: absent }), [START.notInCheckout(absent, "main")], `${absent} has the right form and names no file`);
  }
  const label = "slack:使用者-1_a.b@".padEnd(64, "é");
  assert.equal(label.length, 64);
  const h = await start(C, env, { record, by: label });
  const id = assertStarted(h, record, "a name in another script");
  assert.deepEqual(h.driver.win(id).writes, sent(CONDUCTOR_SLASH, record), "the path is typed as it is, and the label never");
  assert.equal(readNote(env).by, label);
});

test("S22: start is refused, with precheck's sentence, for a record that is not on the target branch, differs from it or lies in another worktree", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const absent = "docs/discussions/2026-12-27-not-merged.md";
  writeIn(env.primary, absent, startRecordText());
  fs.appendFileSync(path.join(env.primary, env.otherKey), "\nA ruling that was added later.\n");
  gitOk(["worktree", "add", "-q", "-b", "other", path.join(env.primary, ".claude/worktrees/second")], env.primary);
  const copy = `.claude/worktrees/second/${env.recordKey}`;
  const expected = {
    [absent]: `${absent} is not on origin/main; fix: merge the record into main`,
    [env.otherKey]: `origin/main has another version of ${env.otherKey}; fix: bring the checkout up to date with origin/main, or merge the change into main`,
    [copy]: `${copy} is not in the primary checkout; fix: name the copy of the record in the primary checkout`,
  };
  for (const [record, reason] of Object.entries(expected)) {
    assert.deepEqual((await command(C, env, ["precheck", "--record", record])).reasons, [reason], `precheck's sentence for ${record}`);
    assertNotReady(await start(C, env, { record }), [reason], record);
    assert.ok(!fs.existsSync(env.notePath), `${record}: no note`);
  }
});

test("S24: start is refused with precheck's sentence for each condition of a hand start that is not met, all of them at once, and reads the pull-request host only after its fetch", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  recordRun(env);
  fromAnotherClone(env, addFile("moved"));
  const before = [headOf(env.primary), changesOf(env)];
  const patch = (deps) => {
    deps.launcherChecks = () => ["the first reason", "the second reason"];
    deps.prHost = () => ({ host: "none", source: "config" });
  };
  const { reasons } = await command(C, env, ["precheck", "--record", env.recordKey], { patch });
  assert.equal(reasons.length, 3, `precheck's sentences\n${reasons.join("\n")}`);
  const h = await start(C, env, { patch });
  assertNotReady(h, [...reasons, START.notClosed(env.manifestKey)], "no pull-request host, two conditions of the launcher and a run before that is not closed");
  assertUntouched(env, h, before, "a condition that is not met");

  const changed = makeStartEnv({ config: { prHost: "none" } });
  const realHost = (deps) => { deps.prHost = (primary, run) => C.resolveConductorPrHost(primary, deps.git, run); };
  const none = await start(C, changed, { patch: realHost });
  assert.deepEqual([none.code, none.reasons.length], [1, 1], `the target branch names no host\n${dump(none)}`);
  fromAnotherClone(changed, (clone) => { writeIn(clone, ".current/.config.json", '{ "schema_version": 2, "prHost": "github" }\n'); });
  assertStarted(await start(C, changed, { patch: realHost }), changed.recordKey, "the target branch names a host since the last fetch");
});

async function startWithHome(C, env, options) {
  const saved = process.env.HOME;
  process.env.HOME = env.dir;
  try {
    const h = await start(C, env, options);
    for (const line of [...h.out, ...h.err]) assert.ok(!line.includes(env.dir), `a line holds a path of the machine: ${line}`);
    return h;
  } finally {
    if (saved === undefined) delete process.env.HOME;
    else process.env.HOME = saved;
  }
}

test("S26: an error that start does not expect is one not-ready line with its paths marked and exit 1, and no exception leaves the command", async () => {
  const C = await loadConductor();
  const env = makeStartEnv();
  const fail = () => { throw new Error(`EACCES: permission denied, open '${env.primary}/.current/x', see ${env.dir}/log`); };
  const failing = {
    "the launcher's checks": (deps) => { deps.launcherChecks = fail; },
    "the look for a pull-request host": (deps) => { deps.prHost = fail; },
    "git": watchGit([], (args) => (args[0] === "fetch" ? fail() : undefined)),
  };
  for (const [what, patch] of Object.entries(failing)) {
    const h = await startWithHome(C, env, { patch });
    assert.deepEqual([h.code, h.reasons.length], [1, 1], `${what}: one line and exit 1\n${dump(h)}`);
    assert.ok(h.reasons[0].includes("EACCES: permission denied, open '<primary>/.current/x', see ~/log"), `${what}: the line says why\n${dump(h)}`);
    assertNothingStarted(h, what);
    assert.ok(!fs.existsSync(env.notePath), `${what}: no note`);
  }
  assertStarted(await start(C, env), env.recordKey, "a start right after them");
});

test("S12: every line start prints has the primary checkout's path as <primary> and the home directory as ~", async () => {
  const C = await loadConductor();
  const startAtHome = (env, options) => startWithHome(C, env, options);

  const broken = makeStartEnv();
  fs.writeFileSync(broken.statePath, "not json\n");
  assertNotReady(await startAtHome(broken), ["the conductor state <primary>/.git/agc-conductor.json does not parse; move it aside"], "a state file that does not parse");

  const env = makeStartEnv();
  assertStarted(await startAtHome(env, { record: env.recordKey, by: "U123" }), env.recordKey, "a start that passes");
  forgetStart(env);
  recordRun(env, { step: "opening" });
  assertNotReady(await startAtHome(env), [START.underWay(env.runRecordKey, 2, "opening")], "a run under way");
  recordRun(env);
  assertNotReady(await startAtHome(env), [START.notClosed(env.manifestKey)], "a manifest that is not closed");
  assertNotReady(await startAtHome(env, { record: "docs/none.md" }), [START.notClosed(env.manifestKey)], "the record is looked for last");
  fs.rmSync(env.statePath);
  assertNotReady(await startAtHome(env, { record: "docs/none.md" }), [START.notInCheckout("docs/none.md", "main")], "a record that is not in the checkout");
  for (const [place, shown] of [[path.join(env.dir, "nowhere.git"), "~/nowhere.git"], [path.join(env.primary, "nowhere.git"), "<primary>/nowhere.git"]]) {
    gitOk(["remote", "set-url", "origin", place], env.primary);
    const why = git(["fetch", "-q", "--", "origin", "main"], env.primary).stderr.split("\n")[0];
    assert.ok(why.includes(place), `git names the address it cannot reach\n${why}`);
    assertNotReady(await startAtHome(env), [FETCH_FAILED("main", why.replace(place, shown))], `an origin at ${shown}`);
  }

  const waiting = makeStartEnv({ status: CLOSED });
  recordRun(waiting);
  writeWorktreeTicket(waiting, "t1", "T1", "stopped — awaiting manual verification");
  assertNotReady(await startAtHome(waiting), [START.laneWaits(waiting.manifestKey, "t1", "T1 stopped — awaiting manual verification")], "a lane that still waits");

  const ahead = makeStartEnv();
  addFile("own")(ahead.primary);
  commitAll(ahead.primary, "a commit of this checkout only");
  fromAnotherClone(ahead, addNewRecord);
  const diverged = await startAtHome(ahead, { record: NEW_RECORD });
  assert.ok(diverged.reasons.some((r) => r.startsWith(START.noFastForward("main"))), dump(diverged));

  const failing = makeStartEnv();
  const { driver } = makeDeps();
  driver.open = () => { throw new Error(`spawn ${failing.primary}/bin/osascript ENOENT, see ${failing.dir}/log`); };
  const unexpected = await startAtHome(failing, { driver });
  assert.equal(unexpected.reasons.length, 1, dump(unexpected));
  assert.ok(unexpected.reasons[0].includes("spawn <primary>/bin/osascript ENOENT, see ~/log"), dump(unexpected));

  const outside = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e726-outside-"));
  try {
    const h = await start(C, env, { cwd: outside });
    assertNotReady(h, [START.notRepo], "a directory that is not inside a git repository");
    assert.deepEqual(h.out, [], "nothing else is checked");
  } finally {
    fs.rmSync(outside, { recursive: true, force: true });
  }
});
