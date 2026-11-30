// Coded by @qa-engineer
// Tests (T-E477-01) for docs/tickets/E477.md S1–S4 (specs/e468-slash-fallback.md; rulings Q8 and Q14 of
// docs/discussions/2026-11-30-conductor-s9-findings.md / specs/fanout-conductor-s9.md).
// WHY: the launcher starts a lane by sending `/mcp__agent-governance-mcp__teamwork` and, on a new
// `Unknown command`, used to resend that same line. A Claude Code that no longer knows the old form then fails
// every resend and the lane never starts. The contract pinned here: the first slash line is the old form; every
// resend after a new `Unknown command` is the new form `/agent-governance-mcp:<prompt>`; the lane prompt is sent
// once, only after a slash line that worked; when neither form is known the start still fails after the existing
// bound (RESEND_BOUND = 3) with the unchanged reason; and the exported start routine takes the prompt name so the
// conductor (E466) can start its integrator session by the same rules.
// Over the E443b stand-ins (test/fixtures/e443b/harness.mjs: scripted window driver whose `unknownOnSlash` /
// `unknownOnNewSlash` budgets answer `Unknown command` to the old / new slash form, fake clock, temp git
// primary). No iTerm2. Every title starts with its scenario id.
//
// Interface decided by the test author (qa_reports/tests_e468-slash-fallback.md, ## Open Interface Details):
//   startSession(driver, clock, windowId, prompt, promptName = "teamwork"): Promise<StartOutcome>
//     — the prompt name is a trailing optional positional parameter; the launcher's own call omits it.
//   oldSlashLine(promptName: string): string  -> `/mcp__agent-governance-mcp__<promptName>`
//   newSlashLine(promptName: string): string  -> `/agent-governance-mcp:<promptName>`
//   SLASH_LINE unchanged (=== oldSlashLine("teamwork")).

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

/** The lane's `render --batch` prompt for base `base`, as the launcher must send it. */
async function batchPrompt(env, id, base) {
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const r = renderPrompt(parseManifest(fs.readFileSync(env.manifest, "utf8")), id, { batch: true, base, primary: env.primary });
  assert.ok(r.ok, JSON.stringify(r.errors));
  return r.prompt;
}

test("S1: unknown old form switches to the new form — the next slash line after an old-form Unknown command is /agent-governance-mcp:teamwork", async () => {
  // WHY: a Claude Code that no longer knows the old form answers it with Unknown command forever; resending the
  // same line can never start the lane, so the very next slash line must be the new form.
  const L = await loadLaunch();
  const env = makeEnv({ lanes: [lane("t1", "T1")] });
  const h = makeDeps(env, { onPoll: () => laneReport(env, "t1") });
  h.driver.unknownOnSlash.set("t1", Infinity); // the old form is never known
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0);
  const slashLines = h.driver.of("t1")[0].writes.filter((w) => isSlash(w[0])).map((w) => w[0]);
  assert.deepEqual(slashLines, [SLASH, SLASH_NEW], "old form first, then the new form (never the old form again)");
  assert.equal(laneStatus(env, "t1"), "finished", "the lane started on the new form and ran to its report");
});

test("S2: the prompt follows a slash line that worked — the lane prompt is sent once, after the accepted new form", async () => {
  // WHY: the lane prompt typed into a session that rejected the slash command would run without the teamwork
  // coordinator loaded; it must go once, and only after the slash line the session accepted.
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
  // WHY: a session that knows neither form must not hold a launch slot forever; the existing bound and failure
  // text stay, so the integrator's reading of a start failure does not change.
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
  // WHY: the conductor (E466) starts its integrator session through the same exported routine; it must get the
  // same old-then-new fallback for its own prompt name, not a hard-coded teamwork line.
  const L = await loadLaunch();
  assert.equal(typeof L.startSession, "function", "startSession is exported");
  assert.equal(L.oldSlashLine("integrator"), "/mcp__agent-governance-mcp__integrator");
  assert.equal(L.newSlashLine("integrator"), "/agent-governance-mcp:integrator");
  assert.equal(L.SLASH_LINE, L.oldSlashLine("teamwork"), "SLASH_LINE is unchanged");

  const driver = new FakeDriver();
  const clock = new FakeClock();
  const id = await driver.open("cd '/tmp/e477 conductor' && claude --permission-mode bypassPermissions -n integ");
  driver.unknownOnSlash.set("integ", 1); // one Unknown command on the old form, the new form is accepted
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
