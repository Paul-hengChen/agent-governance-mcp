import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeDeps, cleanup, dump, makeStartEnv, recordRun, command, start, whileItWaits, OUT, START,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const EVENTS = "agc-conductor-events.jsonl";
const PREV = "agc-conductor-events.prev.jsonl";
const ON = { config: { conductorEvents: true } };
const AT = "2026-11-28T10:30:00Z";
const EARLIER_RUN = `${JSON.stringify({ v: 1, seq: 1, at: "2026-11-20T08:00:00Z", type: "alive", kind: "alive", text: "conductor alive — step done, wave 1", step: "done", wave: 1 })}\n`;

const fileOf = (env, name) => path.join(env.gitCommonDir, name);
const bytesOf = (env, name) => (fs.existsSync(fileOf(env, name)) ? fs.readFileSync(fileOf(env, name), "utf8") : undefined);
const runStarted = (record, own = {}) => {
  const by = own.by === undefined ? "" : `, by ${own.by}`;
  return { type: "run-started", kind: "progress", text: `run started — record ${record}, target main${by}`, record, target: "main", ...own };
};
const integratorOpened = (window) => ({ type: "integrator-opened", kind: "progress", text: OUT.opened(1, window), wave: 1, window });

function assertEvents(text, expected, why) {
  assert.ok(text?.endsWith("\n"), `${why}: there is an event file and its last line is whole`);
  const lines = text.slice(0, -1).split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(lines, expected.map((event, i) => ({ v: 1, seq: i + 1, at: AT, ...event })), why);
}

test("S11: a start that passed begins the run's event file with who started which record, and the conductor's open adds to it without starting it again", async () => {
  const C = await loadConductor();
  const passes = async (env, options) => {
    const h = await start(C, env, options);
    assert.equal(h.code, 0, `start passes\n${dump(h)}`);
    return { driver: h.driver, id: h.driver.opens.at(-1).id };
  };
  const opens = async (env, driver) => {
    const h = await command(C, env, ["open", "--record", env.record], { driver });
    assert.equal(h.code, 0, `open --record\n${dump(h)}`);
    return driver.opens.at(-1).id;
  };

  const env = makeStartEnv(ON);
  fs.writeFileSync(fileOf(env, EVENTS), EARLIER_RUN);
  const { driver, id } = await passes(env, { by: "U123" });
  assert.equal(bytesOf(env, PREV), EARLIER_RUN, "the file of the run before is kept");
  const first = runStarted(env.recordKey, { window: id, by: "U123" });
  assertEvents(bytesOf(env, EVENTS), [first], "the start is line 1 of a new file");
  const integrator = await opens(env, driver);
  assertEvents(bytesOf(env, EVENTS), [first, integratorOpened(integrator)], "the conductor's open adds its line and no second run-started");
  assert.equal(bytesOf(env, PREV), EARLIER_RUN, "the conductor's open renames nothing");

  const refused = makeStartEnv(ON);
  fs.writeFileSync(fileOf(refused, EVENTS), EARLIER_RUN);
  const assertSilent = (what) => assert.deepEqual([bytesOf(refused, EVENTS), bytesOf(refused, PREV)], [EARLIER_RUN, undefined], `${what} writes no line and renames nothing`);
  recordRun(refused, { step: "wave-closed" });
  assert.deepEqual((await start(C, refused, { by: "U123" })).reasons, [START.underWay(refused.runRecordKey, 2, "wave-closed")]);
  assertSilent("a start that is refused");
  fs.rmSync(refused.statePath);
  const deaf = Object.assign(makeDeps().driver, { windowDefaults: { ready: false } });
  assert.equal((await start(C, refused, { by: "U123", driver: deaf })).code, 1);
  assertSilent("a start whose session does not start");

  const overtaken = makeStartEnv(ON);
  const both = makeDeps().driver;
  const waited = whileItWaits(both, () => opens(overtaken, both));
  assert.equal((await start(C, overtaken, { by: "U123", driver: both })).code, 1);
  assert.equal(waited.error, undefined);
  assertEvents(bytesOf(overtaken, EVENTS), [runStarted(overtaken.recordKey), integratorOpened(waited.result)], "a start that a run overtook adds nothing to that run's file");
  assert.equal(bytesOf(overtaken, PREV), undefined, "a start that a run overtook renames nothing");

  const alone = makeStartEnv(ON);
  const before = await passes(alone);
  const itsLine = bytesOf(alone, EVENTS);
  assertEvents(itsLine, [runStarted(alone.recordKey, { window: before.id })], "a start without a label names nobody");
  before.driver.win(before.id).exists = false;
  const byHand = await opens(alone, before.driver);
  assert.equal(bytesOf(alone, PREV), itsLine, "a hand start after a start whose window is gone keeps that start's one line");
  assertEvents(bytesOf(alone, EVENTS), [runStarted(alone.recordKey), integratorOpened(byHand)], "the hand start begins a file of its own, which names nobody");

  const off = makeStartEnv();
  await passes(off, { by: "U123" });
  assert.deepEqual([bytesOf(off, EVENTS), bytesOf(off, PREV)], [undefined, undefined], "without the key a start writes no event file");
});
