import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeLanesEnv, makeThreeWaveEnv, makeDeps, cleanup, cli, dump, readState, sendWaveDone,
  writeLaunchRecords, writeWorktreeTicket, pushFinishRecords, addDecisions, OUT, HANDOVER, LIST, AGENT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const EVENTS = "agc-conductor-events.jsonl";
const PREV = "agc-conductor-events.prev.jsonl";
const ON = { config: { conductorEvents: true } };
const NOW = "2026-11-28T10:30:00.750Z";
const AT = "2026-11-28T10:30:00Z";
const REFUSED = "conductor: refused — ";
const NOT_WRITTEN = "conductor: event not written — ";
const EARLIER_RUN = [
  { v: 1, seq: 1, at: "2026-11-20T08:00:00Z", type: "run-started", kind: "progress", text: "run started — record docs/a.md, target main", record: "docs/a.md", target: "main" },
  { v: 1, seq: 2, at: "2026-11-20T08:00:05Z", type: "alive", kind: "alive", text: "conductor alive — step done, wave 1", step: "done", wave: 1 },
].map((l) => `${JSON.stringify(l)}\n`).join("");

const runStarted = (record, target = "main") =>
  ({ type: "run-started", kind: "progress", text: `run started — record ${record}, target ${target}`, record, target });
const integratorOpened = (wave, window, manifest) =>
  ({ type: "integrator-opened", kind: "progress", text: OUT.opened(wave, window), wave, window, ...(manifest === undefined ? {} : { manifest }) });
const waveClosed = (wave, manifest, prs) =>
  ({ type: "wave-closed", kind: "progress", text: `wave ${wave} closed — ${manifest}, pull request ${prs.map((n) => `#${n}`).join(", ")}`, wave, manifest, prs });
const conductorOpened = (window) => ({ type: "conductor-opened", kind: "progress", text: HANDOVER.opened(window), window });
const closeByHand = { type: "close-window-by-hand", kind: "human-only", text: HANDOVER.reminder };
const alive = (step, wave) => ({ type: "alive", kind: "alive", text: `conductor alive — step ${step}, wave ${wave}`, step, wave });
const MAIL_TIME = "2026-11-28T10:20:00Z";
const question = (mail, window, text, { asked = MAIL_TIME, deadline } = {}) =>
  ({ type: "question", kind: deadline === undefined ? "human-only" : "timed-question", text, mail, window, asked, ...(deadline === undefined ? {} : { deadline }) });
const refused = (command, lines) => ({ type: "refused", kind: "problem", text: lines.join("\n"), command });
const integratorGone = (wave, what, window) => ({ type: "integrator-gone", kind: "problem", text: OUT.gone(wave, what, window), wave, window });
const waitingLine = (window, mail, text) => `integrator waiting for an answer — window ${window}, to-lane#${mail}: ${text}`;

const fileOf = (env, name = EVENTS) => path.join(env.gitCommonDir, name);
const read = (env, name) => fs.readFileSync(fileOf(env, name), "utf8");
const eventFiles = (env) => fs.readdirSync(env.gitCommonDir).filter((n) => n.startsWith("agc-conductor-events")).sort();
const refusalsOf = (h) => h.err.filter((l) => l.startsWith(REFUSED));

function readEvents(env, why) {
  assert.ok(fs.existsSync(fileOf(env)), `${why}: there is an event file`);
  const raw = read(env);
  assert.ok(raw.endsWith("\n"), `${why}: the last line is whole`);
  return raw.slice(0, -1).split("\n").map((line, i) => {
    const { v, seq, at, ...event } = JSON.parse(line);
    assert.deepEqual({ v, seq, at }, { v: 1, seq: i + 1, at: AT }, `${why}: line ${i + 1} has the version, its number and the UTC second`);
    return event;
  });
}

function assertEvents(env, expected, why) {
  assert.deepEqual(readEvents(env, why), expected, why);
}

function assertFiles(env, expected, why) {
  assert.deepEqual(eventFiles(env), expected, why);
}

async function run(C, env, argv, { driver, answers, launcherReasons } = {}) {
  const h = makeDeps({ driver, answers });
  h.deps.now = () => new Date(NOW);
  if (launcherReasons !== undefined) h.deps.launcherChecks = () => launcherReasons;
  const code = await cli(C, env, argv, h);
  return { ...h, code };
}

async function runs(C, env, argv, options) {
  const h = await run(C, env, argv, options);
  assert.equal(h.code, 0, `${argv.join(" ")} exits 0\n${dump(h)}`);
  return h;
}

async function fails(C, env, argv, options) {
  const h = await run(C, env, argv, options);
  assert.notEqual(h.code, 0, `${argv.join(" ")} does not exit 0\n${dump(h)}`);
  return h;
}

async function openRecord(C, env, options) {
  const h = await runs(C, env, ["open", "--record", env.record], options);
  return { h, driver: h.driver, window: h.driver.opens.at(-1).id };
}

async function openWave(C, env, wave, options) {
  const h = await runs(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], options);
  return { h, driver: h.driver, window: h.driver.opens.at(-1).id };
}

const lastWindow = (h) => h.driver.opens.at(-1).id;

function setStuck(driver, window, stuck) {
  Object.assign(driver.win(window), stuck ? { onExit: "stay", stuck: true } : { onExit: "vanish", stuck: false });
}

function sendMail(env, { seq, re = "question", time = MAIL_TIME, body }) {
  const headers = [...(seq === undefined ? [] : [`seq: ${seq}`]), "from: integrator", "type: question", `re: ${re}`, `time: ${time}`, "hop: —"];
  const before = fs.existsSync(env.toLane) ? fs.readFileSync(env.toLane, "utf8") : "";
  fs.mkdirSync(path.dirname(env.toLane), { recursive: true });
  fs.writeFileSync(env.toLane, `${before}${before === "" ? "" : "\n"}--- msg\n${headers.join("\n")}\n---\n${body}\n`);
}

const prItem = (env, wave, prs) => ({ wave, firstItem: `- 做了什麼：wave ${wave} of ${env.manifestKey}, pull request ${prs.map((n) => `#${n}`).join(", ")}` });

test("S1: without conductorEvents true no command writes, creates or renames an event file, and every command prints and exits as before", async () => {
  const C = await loadConductor();

  async function throughAWave(config, leftover) {
    const env = makeEnv({ config });
    for (const [name, text] of Object.entries(leftover ?? {})) fs.writeFileSync(fileOf(env, name), text);
    const trace = [];
    let driver;
    const step = async (...argv) => {
      const h = await run(C, env, argv, { driver });
      driver = h.driver;
      const plain = (lines) => lines.map((l) => l.replaceAll(env.dir, "<dir>"));
      trace.push({ argv: argv.map((a) => a.replaceAll(env.dir, "<dir>")), code: h.code, out: plain(h.out), err: plain(h.err) });
    };
    await step("open", "--record", env.record);
    await step("check");
    sendWaveDone(env, { wave: 1, pr: 42 });
    await step("wave-done");
    await step("check");
    await step("wave-done");
    await step("list");
    await step("wake");
    await step("close");
    await step("close");
    return { env, trace, names: fs.readdirSync(env.gitCommonDir).filter((n) => n.startsWith("agc-")).sort() };
  }

  const plain = await throughAWave({});
  assert.deepEqual(plain.trace.map((s) => s.code), [0, 0, 0, 0, 0, 0, 0, 0, 1], `the wave runs through, and the last close is refused\n${JSON.stringify(plain.trace, null, 1)}`);
  assert.deepEqual(plain.names, ["agc-conductor", "agc-conductor.json"], "without the key only the state file and the mailbox are there");

  for (const value of [false, "true", 1]) {
    const off = await throughAWave({ conductorEvents: value });
    assert.deepEqual(off.names, plain.names, `conductorEvents ${JSON.stringify(value)} creates no file`);
    assert.deepEqual(off.trace, plain.trace, `conductorEvents ${JSON.stringify(value)} changes no output and no exit code`);
  }

  const leftover = { [EVENTS]: EARLIER_RUN, [PREV]: "older\n" };
  const switchedOff = await throughAWave({ conductorEvents: false }, leftover);
  assert.deepEqual([read(switchedOff.env, EVENTS), read(switchedOff.env, PREV)], [EARLIER_RUN, "older\n"], "files that an earlier run left are neither renamed nor extended");
  assert.deepEqual(switchedOff.trace, plain.trace, "files that an earlier run left change no output");

  const on = await throughAWave({ conductorEvents: true });
  assert.deepEqual(on.names, ["agc-conductor", EVENTS, "agc-conductor.json"].sort(), "the same commands write the file once the key is true");
  assert.deepEqual(on.trace, plain.trace, "the file changes no output and no exit code either");
});

test("S2: a run that begins moves the earlier event file to the one kept name and starts a new file with run-started and integrator-opened", async () => {
  const C = await loadConductor();
  const env = makeEnv(ON);
  fs.writeFileSync(fileOf(env, EVENTS), EARLIER_RUN);
  fs.writeFileSync(fileOf(env, PREV), "the run before the earlier run\n");

  const { window } = await openRecord(C, env);

  assertFiles(env, [EVENTS, PREV], "never more than two files");
  assert.equal(read(env, PREV), EARLIER_RUN, "the earlier run is kept byte for byte, in place of the older one");
  assertEvents(env, [runStarted(env.recordKey), integratorOpened(1, window)], "the new file holds this run alone, numbered from 1");
});

test("S3: every check writes a sign of life, and a question's whole text is written once, however often check prints it", async () => {
  const C = await loadConductor();
  const env = makeEnv(ON);
  sendMail(env, { seq: 4, body: "A question of an earlier window?" });
  const { driver, window } = await openRecord(C, env);
  const lines = [runStarted(env.recordKey), integratorOpened(1, window)];

  const text = "  - Merge the pull request now,\n    or wait for the second lane?\n\n  - The second lane needs an hour.";
  const printed = waitingLine(window, 5, "- Merge the pull request now, or wait for the second lane? - The second lane needs an hour.");
  sendMail(env, { seq: 5, body: `\n   \n${text}\n\n   \n` });
  const first = await runs(C, env, ["check"], { driver });
  assert.deepEqual(first.out, [OUT.ok(1, window), printed], dump(first));
  lines.push(alive("integrator-open", 1), question(5, window, text));
  assertEvents(env, lines, "the first check: a sign of life, then the question with its line breaks and its indentation");

  const second = await runs(C, env, ["check"], { driver });
  assert.deepEqual(second.out, first.out, "check prints the open question again");
  lines.push(alive("integrator-open", 1));
  assertEvents(env, lines, "the second check: only a sign of life");

  sendMail(env, { body: "Which lane first?" });
  const third = await runs(C, env, ["check"], { driver });
  assert.deepEqual(third.out, [OUT.ok(1, window), printed, waitingLine(window, 3, "Which lane first?")], dump(third));
  lines.push(alive("integrator-open", 1), question(3, window, "Which lane first?"));
  assertEvents(env, lines, "a new question beside one that is written: only the new one, named by its place when the mail has no seq");

  driver.exists = async () => { throw Object.assign(new Error("spawnSync osascript ETIMEDOUT"), { code: "ETIMEDOUT" }); };
  await runs(C, env, ["check"], { driver });
  lines.push(alive("integrator-open", 1));
  assertEvents(env, lines, "a check that cannot see the window is a sign of life too");

  const idle = makeEnv(ON);
  await runs(C, idle, ["check"]);
  assertEvents(idle, [alive("none", 0)], "a repository with no run recorded");
});

test("S4: a mail whose subject holds timed is a question with a deadline of its time plus unattendedAfterMinutes, and every other question is the human's only", async () => {
  const C = await loadConductor();
  const time = "2026-12-27T14:00:00Z";

  async function questionsOf(config) {
    const env = makeEnv({ config });
    const { driver, window } = await openRecord(C, env);
    sendMail(env, { seq: 1, re: "question timed", time, body: "Which port?" });
    sendMail(env, { seq: 2, re: "question", time, body: "Approve the manifest?" });
    sendMail(env, { seq: 3, re: "question untimed", time, body: "Which colour?" });
    sendMail(env, { seq: 4, re: "question timed", time: "this afternoon", body: "Which name?" });
    await runs(C, env, ["check"], { driver });
    return { window, questions: readEvents(env, JSON.stringify(config)).filter((e) => e.type === "question") };
  }

  const timed = await questionsOf({ conductorEvents: true, unattendedAfterMinutes: 30 });
  assert.deepEqual(timed.questions, [
    question(1, timed.window, "Which port?", { asked: time, deadline: "2026-12-27T14:30:00Z" }),
    question(2, timed.window, "Approve the manifest?", { asked: time }),
    question(3, timed.window, "Which colour?", { asked: time }),
    { type: "question", kind: "timed-question", text: "Which name?", mail: 4, window: timed.window },
  ], "only the word timed gives a time limit, and a mail without a readable time has a limit but no deadline");

  const unset = await questionsOf({ conductorEvents: true });
  assert.deepEqual(unset.questions, [
    question(1, unset.window, "Which port?", { asked: time }),
    question(2, unset.window, "Approve the manifest?", { asked: time }),
    question(3, unset.window, "Which colour?", { asked: time }),
    { type: "question", kind: "human-only", text: "Which name?", mail: 4, window: unset.window },
  ], "without unattendedAfterMinutes no question has a time limit, because nobody decides in the human's place");
});

test("S5: the waves of a run, its hand-over and its end are written in the order they happen, and a run that ends while lanes wait is the human's", async () => {
  const C = await loadConductor();

  const env = makeEnv(ON);
  const { driver, window } = await openRecord(C, env);
  sendWaveDone(env, prItem(env, 1, [42, 43]));
  const handover = await runs(C, env, ["wave-done"], { driver });
  const conductor = lastWindow(handover);
  const successor = await runs(C, env, ["wave-done"], { driver });
  const second = lastWindow(successor);
  assert.equal(new Set([window, conductor, second]).size, 3, `the run opened an integrator, a conductor and an integrator\n${dump(successor)}`);
  writeLaunchRecords(env, { t1: 1, t2: 2 });
  sendWaveDone(env, prItem(env, 2, [44]));
  const last = await runs(C, env, ["wave-done"], { driver });
  assert.equal(last.out.at(-1), OUT.allDone(env.manifestKey), dump(last));
  assertEvents(env, [
    runStarted(env.recordKey),
    integratorOpened(1, window),
    waveClosed(1, env.manifestKey, [42, 43]),
    conductorOpened(conductor),
    closeByHand,
    integratorOpened(2, second, env.manifestKey),
    waveClosed(2, env.manifestKey, [44]),
    { type: "run-ended", kind: "progress", text: OUT.allDone(env.manifestKey), manifest: env.manifestKey, waiting: [] },
  ], "a run of two waves that a person started by hand");

  const lane = (id, wave, deps = [], rest = {}) => ({ lane: id, tickets: [id.toUpperCase()], wave, deps, ...rest });
  const held = makeLanesEnv(
    [lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 2, [], { approval: "human" }), lane("t4", 3, ["t1"], { approval: "human" })],
    { approval: true, ...ON },
  );
  writeLaunchRecords(held, { t1: 1 });
  writeWorktreeTicket(held, "t1", "T1", "stopped — which port should the server use?");
  const opened = await openWave(C, held, 1);
  sendWaveDone(held, { wave: 1, pr: 45 });
  const ended = await runs(C, held, ["wave-done"], { driver: opened.driver });
  const line = `no wave can open — ${held.manifestKey}; waiting: t1 (T1 stopped — which port should the server use?), t2 (depends on t1), t3 (approval is human), t4 (approval is human; depends on t1)`;
  assert.equal(ended.out.at(-1), line, dump(ended));
  assertEvents(held, [
    integratorOpened(1, opened.window, held.manifestKey),
    waveClosed(1, held.manifestKey, [45]),
    {
      type: "run-ended",
      kind: "human-only",
      text: line,
      manifest: held.manifestKey,
      waiting: [
        { lane: "t1", why: ["T1 stopped — which port should the server use?"] },
        { lane: "t2", why: ["depends on t1"] },
        { lane: "t3", why: ["approval is human"] },
        { lane: "t4", why: ["approval is human", "depends on t1"] },
      ],
    },
  ], "a run that ends while lanes wait names each lane with its reasons");
});

test("S6: each thing that goes wrong is one problem line that holds the line the command printed", async () => {
  const C = await loadConductor();
  const problems = (env) => readEvents(env, "problems").filter((e) => e.kind === "problem");
  const printedBy = (h, line) => {
    assert.ok(h.err.includes(line), `the command prints: ${line}\n${dump(h)}`);
    return line;
  };

  const env = makeEnv(ON);
  const { driver, window } = await openRecord(C, env);
  sendWaveDone(env, { wave: 1, pr: 41 });
  const unread = await fails(C, env, ["wave-done"], { driver, answers: { pr: { ok: false, why: "gh: not logged in" } } });
  setStuck(driver, window, true);
  const stuckInWaveDone = await fails(C, env, ["wave-done"], { driver });
  const stuckInClose = await fails(C, env, ["close"], { driver });
  setStuck(driver, window, false);
  driver.open = () => { throw new Error("iTerm2 is not running"); };
  const noConductor = await fails(C, env, ["wave-done"], { driver });
  const notClosed = (h) => ({ type: "window-not-closed", kind: "problem", text: printedBy(h, OUT.notClosed(window)), window, of: "integrator" });
  assert.deepEqual(problems(env), [
    {
      type: "pr-unverifiable",
      kind: "problem",
      text: printedBy(unread, "pull request #41 state cannot be verified (gh: not logged in) — ask the human; once they confirm it, run conductor.mjs wave-done --pr-confirmed"),
      pr: 41,
    },
    notClosed(stuckInWaveDone),
    notClosed(stuckInClose),
    { type: "conductor-not-opened", kind: "problem", text: printedBy(noConductor, HANDOVER.failed("iTerm2 is not running")) },
  ], "a pull request that cannot be read, an integrator that stays open twice, a conductor that does not start");

  const three = makeThreeWaveEnv(ON);
  const run1 = await openRecord(C, three);
  sendWaveDone(three, { wave: 1, pr: 51 });
  const conductor = lastWindow(await runs(C, three, ["wave-done"], { driver: run1.driver }));
  await runs(C, three, ["wave-done"], { driver: run1.driver });
  writeLaunchRecords(three, { t1: 1, t2: 2 });
  sendWaveDone(three, { wave: 2, pr: 52 });
  await runs(C, three, ["wave-done"], { driver: run1.driver });
  assert.deepEqual(problems(three), [], "a run that goes well has no problem line");
  setStuck(run1.driver, conductor, true);
  const stuckConductor = await runs(C, three, ["wave-done"], { driver: run1.driver });
  const integrator = lastWindow(stuckConductor);
  run1.driver.win(integrator).exists = false;
  const gone = await fails(C, three, ["check"], { driver: run1.driver });
  printedBy(gone, OUT.gone(3, three.manifestKey, integrator));
  assert.deepEqual(problems(three), [
    { type: "window-not-closed", kind: "problem", text: printedBy(stuckConductor, HANDOVER.prevNotClosed(conductor)), window: conductor, of: "conductor" },
    integratorGone(3, three.manifestKey, integrator),
  ], "an earlier conductor that stays open, then an integrator that is gone");
  assert.deepEqual(readEvents(three, "after the check").slice(-2), [alive("integrator-open", 3), integratorGone(3, three.manifestKey, integrator)], "the sign of life names the step that check found, before the problem");
});

test("S7: a refused state, open, close, wake, wave-done or check is one problem line, and precheck and the unattended commands write none", async () => {
  const C = await loadConductor();
  const env = makeEnv(ON);
  const silent = [["precheck", "--record", env.record], ["cap"], ["answer", "--ratify"], ["take-answers"], ["list"]];
  const launcherReasons = ["the first reason", "the second reason"];

  async function assertSilent(where, expectedFiles, expectedText) {
    for (const argv of silent) {
      const h = await fails(C, where, argv, { launcherReasons });
      const says = argv[0] === "precheck" ? "not ready — " : REFUSED;
      assert.ok(h.err.some((l) => l.startsWith(says)), `${argv[0]} prints why\n${dump(h)}`);
      assertFiles(where, expectedFiles, `${argv[0]} creates no event file`);
      if (expectedText !== undefined) assert.equal(read(where), expectedText, `${argv[0]} adds no line`);
    }
  }

  await assertSilent(env, []);

  await runs(C, env, ["check"]);
  const lines = [alive("none", 0)];
  const hinted = { prHost: { host: "github", source: "origin", originHost: "github.com" } };
  const open = await fails(C, env, ["open", "--record", env.record], { launcherReasons, answers: hinted });
  assert.deepEqual(refusalsOf(open), launcherReasons.map((r) => OUT.refused(`the lane launcher would refuse: ${r}`)), dump(open));
  assert.ok(open.err.length > 2, `a line that is no refusal stands beside the two\n${dump(open)}`);
  lines.push(refused("open", refusalsOf(open)));
  assertEvents(env, lines, "a refused open: both reasons in one line, and no hint of another kind");
  assertFiles(env, [EVENTS], "a refused open begins no run, so it renames nothing");

  for (const command of ["wave-done", "close", "wake"]) {
    const h = await fails(C, env, [command]);
    assert.equal(refusalsOf(h).length, 1, dump(h));
    lines.push(refused(command, refusalsOf(h)));
    assertEvents(env, lines, `a refused ${command}`);
  }

  fs.writeFileSync(env.statePath, "not json\n");
  for (const command of ["state", "check"]) {
    const h = await fails(C, env, [command]);
    assert.equal(refusalsOf(h).length, 1, dump(h));
    lines.push(refused(command, refusalsOf(h).map((l) => l.replaceAll(env.primary, "<primary>"))));
    assertEvents(env, lines, `a ${command} that is refused because the state file does not parse, with no sign of life`);
  }

  await assertSilent(env, [EVENTS], read(env));
});

test("S8: the whole list that the script printed is one line, the human's when something waits and progress when nothing does", async () => {
  const C = await loadConductor();
  const config = { conductorEvents: true, unattendedAfterMinutes: 30 };

  const env = makeEnv({ config });
  addDecisions(env, ["2026-12-20", AGENT, "裁決 T1：重試 3 次；依據：src/a.ts:10；改回：改成 5 次；起因：票沒寫上限；檢查：無"]);
  const { driver, window } = await openWave(C, env, 1);
  const listed = await runs(C, env, ["list"], { driver });
  assert.ok(listed.out.length > 2 && listed.out[0] === LIST.title(env.manifestKey), `a list of several lines\n${dump(listed)}`);
  const lines = [
    integratorOpened(1, window, env.manifestKey),
    { type: "list", kind: "human-only", text: listed.out.join("\n"), manifest: env.manifestKey, rulings: [1], checks: [] },
  ];
  assertEvents(env, lines, "every line that list printed, in one event");

  const one = await runs(C, env, ["list", "--ticket", "T1"], { driver });
  assert.ok(one.out.length > 0, dump(one));
  assertEvents(env, lines, "list --ticket answers the person at the window and writes nothing");

  const quiet = makeEnv({ config });
  const nothing = await runs(C, quiet, ["list", "--manifest", quiet.manifestKey]);
  assert.deepEqual(nothing.out, [LIST.empty(quiet.manifestKey)], dump(nothing));
  assertEvents(quiet, [{ type: "list", kind: "progress", text: LIST.empty(quiet.manifestKey), manifest: quiet.manifestKey, rulings: [], checks: [] }], "a list in which nothing waits asks nothing of the human");
});

test("S9: every text has the primary checkout's path as <primary> and the home directory as ~", async () => {
  const C = await loadConductor();
  const env = makeEnv(ON);
  const broken = makeEnv(ON);
  const linkDir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e723-home-"));
  const home = path.join(linkDir, "home");
  fs.symlinkSync(env.dir, home);
  const savedHome = process.env.HOME;
  try {
    const { driver, window } = await openRecord(C, env);
    sendMail(env, {
      seq: 1,
      body: [
        `Keep ${env.primary}/src/keep.ts or ${home}/notes/plan.md?`,
        `另一份在 ${env.dir}/notes/old.md，主檢出 ${env.primary}裡沒有。`,
        `The lane is in ${env.primary}-lanes/t1.`,
      ].join("\n"),
    });
    process.env.HOME = home;
    await runs(C, env, ["check"], { driver });
    assertEvents(env, [
      runStarted(env.recordKey),
      integratorOpened(1, window),
      alive("integrator-open", 1),
      question(1, window, [
        "Keep <primary>/src/keep.ts or ~/notes/plan.md?",
        "另一份在 ~/notes/old.md，主檢出 <primary>裡沒有。",
        "The lane is in ~/primary-lanes/t1.",
      ].join("\n")),
    ], "the checkout goes before the home directory that holds it, and a folder that only starts with its name is not the checkout");

    process.env.HOME = broken.dir;
    fs.writeFileSync(broken.statePath, "not json\n");
    const h = await fails(C, broken, ["check"]);
    assert.ok(refusalsOf(h)[0]?.includes(broken.statePath), `the window still shows the whole path\n${dump(h)}`);
    assertEvents(broken, [
      refused("check", ["conductor: refused — the conductor state <primary>/.git/agc-conductor.json does not parse; move it aside"]),
    ], "the state file is named from the checkout");

    for (const e of [env, broken]) {
      for (const secret of [e.primary, e.dir, home]) assert.ok(!read(e).includes(secret), "no path of the machine leaves in any part of a line");
    }
  } finally {
    if (savedHome === undefined) delete process.env.HOME;
    else process.env.HOME = savedHome;
    fs.rmSync(linkDir, { recursive: true, force: true });
  }
});

test("S10: an event that cannot be written is a stderr line and changes no command's output, exit code or effect", async () => {
  const C = await loadConductor();

  async function openThenCheck(config, block) {
    const env = makeEnv({ config: { unattendedAfterMinutes: 30, ...config } });
    if (block) {
      for (const name of [EVENTS, PREV]) {
        fs.mkdirSync(fileOf(env, name));
        fs.writeFileSync(path.join(fileOf(env, name), "kept.txt"), "kept\n");
      }
    }
    const open = await run(C, env, ["open", "--record", env.record]);
    sendMail(env, { seq: 1, body: "Approve the manifest?" });
    const check = await run(C, env, ["check"], { driver: open.driver });
    const window = lastWindow(open);
    const seen = (h) => ({ code: h.code, out: h.out, err: h.err.filter((l) => !l.startsWith(NOT_WRITTEN)) });
    return {
      env,
      calls: { open, check },
      result: { open: seen(open), check: seen(check), state: readState(env), opens: open.driver.opens.length, isOpen: open.driver.win(window).exists, writes: open.driver.win(window).writes },
    };
  }

  const plain = await openThenCheck({}, false);
  assert.deepEqual([plain.result.open.code, plain.result.check.code, plain.result.state.step, plain.result.isOpen], [0, 0, "integrator-open", true], dump(plain.calls.open));
  assert.ok(plain.result.open.err.length > 0, "open has a stderr line of its own here, which has to stay");

  const blocked = await openThenCheck({ conductorEvents: true }, true);
  assert.deepEqual(blocked.result, plain.result, "stdout, the commands' own stderr lines, exit codes, the recorded state and the window are those without the key");
  for (const [name, h] of Object.entries(blocked.calls)) {
    const told = h.err.filter((l) => l.startsWith(NOT_WRITTEN));
    assert.ok(told.length >= 1, `${name} says on stderr that an event was not written\n${dump(h)}`);
    for (const l of told) assert.ok(l.length > NOT_WRITTEN.length && !l.includes("\n"), `${name}: one line that names the reason\n${l}`);
  }
  for (const name of [EVENTS, PREV]) assert.deepEqual(fs.readdirSync(fileOf(blocked.env, name)), ["kept.txt"], `what stands in place of ${name} is left alone`);
});

test("S16: only an open --record that begins a run starts a new event file; a second one of the same run, and open --manifest, go on in the same file", async () => {
  const C = await loadConductor();

  const env = makeEnv(ON);
  fs.writeFileSync(fileOf(env, EVENTS), EARLIER_RUN);
  const notReady = makeDeps().driver;
  notReady.windowDefaults = { ready: false };
  const failed = await fails(C, env, ["open", "--record", env.record], { driver: notReady });
  assert.equal(readState(env).step, "opening", dump(failed));
  const lines = [runStarted(env.recordKey), refused("open", refusalsOf(failed))];
  assertEvents(env, lines, "an integrator whose session did not start");
  await runs(C, env, ["close"], { driver: notReady });
  notReady.windowDefaults = {};
  const again = await openRecord(C, env, { driver: notReady });
  lines.push(integratorOpened(1, again.window));
  assertEvents(env, lines, "the second open of the same run goes on after the lines that are there");
  assert.equal(read(env, PREV), EARLIER_RUN, "the second open renames nothing");

  again.driver.win(again.window).exists = false;
  await fails(C, env, ["check"], { driver: again.driver });
  const replaced = await openRecord(C, env, { driver: again.driver });
  lines.push(alive("integrator-open", 1), integratorGone(1, env.recordKey, again.window), integratorOpened(1, replaced.window));
  assertEvents(env, lines, "an integrator that is replaced in the first wave stays in the same run");
  assert.equal(read(env, PREV), EARLIER_RUN, "a replaced integrator renames nothing");

  await runs(C, env, ["close"], { driver: replaced.driver });
  const firstRun = read(env);
  const other = path.join(path.dirname(env.record), "2026-11-29-other.md");
  fs.writeFileSync(other, "# Discussion: another record\n");
  const otherRun = await runs(C, env, ["open", "--record", other], { driver: replaced.driver });
  assert.equal(read(env, PREV), firstRun, "another record begins a run: the file of the run before is kept");
  assertEvents(env, [runStarted("docs/discussions/2026-11-29-other.md"), integratorOpened(1, lastWindow(otherRun))], "the run of the other record");

  const done = makeEnv({ waves: 1, ...ON });
  const only = await openRecord(C, done);
  sendWaveDone(done, { wave: 1, pr: 61 });
  await runs(C, done, ["wave-done"], { driver: only.driver });
  assert.equal(readState(done).step, "done", "the run of the record is over");
  const overRun = read(done);
  const repeated = await openRecord(C, done, { driver: only.driver });
  assert.equal(read(done, PREV), overRun, "the same record once its run is over begins a run");
  assertEvents(done, [runStarted(done.recordKey), integratorOpened(1, repeated.window)], "the second run of the same record");

  const held = makeLanesEnv([{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] }], ON);
  const heldRun = await openRecord(C, held);
  writeLaunchRecords(held, { t1: 1 });
  writeWorktreeTicket(held, "t1", "T1", "stopped — which port should the server use?");
  sendWaveDone(held, { wave: 1, pr: 62 });
  const ended = await runs(C, held, ["wave-done"], { driver: heldRun.driver });
  assert.ok(ended.out.at(-1).startsWith("no wave can open — "), dump(ended));
  const before = readEvents(held, "after no wave can open");
  assert.equal(before.at(-1).type, "run-ended");
  writeWorktreeTicket(held, "t1", "T1", "done");
  pushFinishRecords(held, ["t1"]);
  const goesOn = await openWave(C, held, 2, { driver: heldRun.driver });
  assertEvents(held, [...before, integratorOpened(2, goesOn.window, held.manifestKey)], "a run that goes on after its end stays in its file");
  assertFiles(held, [EVENTS], "open --manifest renames nothing");
});
