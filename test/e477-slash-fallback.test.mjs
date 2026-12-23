import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  loadLaunch,
  loadManifestTools,
  makeEnv,
  makeDeps,
  runCore,
  cleanup,
  laneRecord,
  laneStatus,
  laneReport,
  FakeDriver,
  FakeClock,
  SLASH,
  SLASH_NEW,
  oldSlash,
  newSlash,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const lane = (id, ticket, wave = 1) => ({ lane: id, tickets: [ticket], wave, deps: [] });
const isSlash = (text) => text === SLASH || text === SLASH_NEW;

async function batchPrompt(env, id, base) {
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const r = renderPrompt(parseManifest(fs.readFileSync(env.manifest, "utf8")), id, { batch: true, base, primary: env.primary });
  assert.ok(r.ok, JSON.stringify(r.errors));
  return r.prompt;
}

test("S1: unknown old form switches to the new form — the next slash line after an old-form Unknown command is /agent-governance-mcp:teamwork", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [lane("t1", "T1")] });
  const h = makeDeps(env, { onPoll: () => laneReport(env, "t1") });
  h.driver.unknownOnSlash.set("t1", Infinity);
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0);
  const slashLines = h.driver.of("t1")[0].writes.filter((w) => isSlash(w[0])).map((w) => w[0]);
  assert.deepEqual(slashLines, [SLASH, SLASH_NEW], "old form first, then the new form (never the old form again)");
  assert.equal(laneStatus(env, "t1"), "finished", "the lane started on the new form and ran to its report");
});

test("S2: the prompt follows a slash line that worked — the lane prompt is sent once, after the accepted new form", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [lane("t1", "T1")] });
  const h = makeDeps(env, { onPoll: () => laneReport(env, "t1") });
  h.driver.unknownOnSlash.set("t1", Infinity);
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0);
  const prompt = await batchPrompt(env, "t1", env.baseSha);
  assert.deepEqual(
    h.driver.of("t1")[0].writes,
    [[SLASH, false], ["", true], [SLASH_NEW, false], ["", true], [prompt, false], ["", true]],
    "old form, new form, then the whole prompt in one write text — each followed by an empty write text",
  );
  assert.equal(h.driver.of("t1")[0].writes.filter((w) => w[0] === prompt).length, 1, "the prompt is sent exactly once");
});

test("S3: both forms unknown still ends in a bounded failure — 1 old-form send + 3 new-form resends, then start-failed", async () => {
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [lane("t1", "T1")] });
  const h = makeDeps(env);
  h.driver.unknownOnSlash.set("t1", Infinity);
  h.driver.unknownOnNewSlash.set("t1", Infinity);
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0);
  const win = h.driver.of("t1")[0];
  const slashLines = win.writes.filter((w) => isSlash(w[0])).map((w) => w[0]);
  assert.deepEqual(slashLines, [SLASH, SLASH_NEW, SLASH_NEW, SLASH_NEW], "the slash line plus RESEND_BOUND (3) resends");
  assert.equal(L.RESEND_BOUND, 3, "the bound is unchanged");
  assert.ok(!win.writes.some((w) => w[0].startsWith("開始做")), "the prompt is never sent");
  assert.equal(laneStatus(env, "t1"), "start-failed");
  assert.equal(laneRecord(env, "t1").reason, "Unknown command after 3 resends");
  assert.ok(h.out.includes("start failed t1 — Unknown command after 3 resends"), h.out.join("\n"));
});

test("S4: the start routine takes the prompt name — startSession(..., 'integrator') sends /mcp__agent-governance-mcp__integrator, then /agent-governance-mcp:integrator", async () => {
  const L = await loadLaunch();
  assert.equal(typeof L.startSession, "function", "startSession is exported");
  assert.equal(L.oldSlashLine("integrator"), "/mcp__agent-governance-mcp__integrator");
  assert.equal(L.newSlashLine("integrator"), "/agent-governance-mcp:integrator");
  assert.equal(L.SLASH_LINE, L.oldSlashLine("teamwork"), "SLASH_LINE is unchanged");

  const driver = new FakeDriver();
  const clock = new FakeClock();
  const id = await driver.open("cd '/tmp/e477 conductor' && claude --permission-mode bypassPermissions -n integ");
  driver.unknownOnSlash.set("integ", 1);
  const prompt = "integrator: start the conductor run";
  const outcome = await L.startSession(driver, clock, id, prompt, "integrator");
  assert.equal(outcome.ok, true, JSON.stringify(outcome));
  assert.deepEqual(driver.windows.get(id).writes, [
    [oldSlash("integrator"), false],
    ["", true],
    [newSlash("integrator"), false],
    ["", true],
    [prompt, false],
    ["", true],
  ]);
});
