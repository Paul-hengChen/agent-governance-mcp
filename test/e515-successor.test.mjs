// Coded by @qa-engineer
// Tests (T-E515-02) for docs/tickets/E515.md S2 and S3 (specs/e515-conductor-refresh.md, design decisions 2-4;
// Copy / Strings out.prev-closed, err.prev-not-closed, out.reminder).
// WHY (S2): each hand-over leaves the old conductor's window behind; the script opened it, so the script can close
// it. The fresh conductor closes it before anything else, and a window that will not close is named to the human
// but never stops the run: the next wave still needs its integrator.
// WHY (S3): the script cannot close a window it did not open (the first conductor, opened by the human), so the
// human is told once — and only once: a reminder repeated on every retry would bury the lines that matter.
// Driven through runConductorCli over the e466 stand-ins (test/fixtures/e466/harness.mjs). Every title starts with
// its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine,
  conductorCommand, HANDOVER, conductorFields,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

async function openWave(C, env, wave = 1) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  return { driver: h.driver, id: h.driver.opens.at(-1).id };
}

function patchState(env, patch) {
  const st = { ...readState(env), ...patch };
  for (const k of Object.keys(st)) if (st[k] === undefined) delete st[k];
  fs.writeFileSync(env.statePath, `${JSON.stringify(st, null, 2)}\n`);
}

/**
 * The state after S1: wave 1 of a two-wave run met and handed over. `earlier` is the stored conductorWindowId
 * before the hand-over — a window this helper opens as the script would (`"script"`), or null (the human opened
 * the conductor). Returns the env, the driver, the earlier window id and the new conductor window id.
 */
async function afterHandover(C, earlier) {
  const env = makeEnv();
  const { driver } = await openWave(C, env, 1);
  let earlierId = null;
  if (earlier === "script") {
    earlierId = await driver.open(conductorCommand(env.primary));
    patchState(env, { conductorWindowId: earlierId, previousConductorWindowId: null, conductorReminderDue: false });
  }
  sendWaveDone(env, { wave: 1, pr: 42 });
  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 0, `the S1 hand-over\n${dump(h)}`);
  const cid = driver.opens.at(-1).id;
  assert.ok(h.out.includes(HANDOVER.opened(cid)), `the S1 hand-over printed opened conductor\n${dump(h)}`);
  assert.deepEqual(conductorFields(readState(env)), { conductorWindowId: cid, previousConductorWindowId: earlierId, conductorReminderDue: earlierId === null }, "the state after S1");
  return { env, driver, earlierId, cid };
}

const at = (h, pred) => h.timeline.findIndex(pred);
const outAt = (h, line) => at(h, (e) => (e.kind === "out" || e.kind === "err") && e.line === line);

// ---------------------------------------------------------------------------------------------------------------
// S2 — The fresh conductor closes a script-opened predecessor, then opens the next integrator
// ---------------------------------------------------------------------------------------------------------------

test("S2: the fresh conductor's wave-done closes the window previousConductorWindowId names, prints closed conductor — window <id>, clears the field, then runs close-finished and opens the next integrator with the take-over line; a window that does not close prints not closed conductor — window <id>; close it by hand, clears the field and still goes on", async () => {
  const C = await loadConductor();

  // --- the earlier conductor window closes -------------------------------------------------------------------
  const { env, driver, earlierId, cid } = await afterHandover(C, "script");
  const old = driver.win(earlierId);
  const s = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], s), 0, dump(s));
  assert.deepEqual(old.writes, sent(EXIT), "/exit to the earlier conductor's window, with the shared close routine");
  assert.equal(old.exists, false, "the earlier conductor window is gone");
  assert.ok(s.out.includes(HANDOVER.prevClosed(earlierId)), dump(s));
  assert.deepEqual(driver.win(cid).writes.slice(2 * 2), [], "nothing more is sent to the new conductor's own window");
  assert.equal(driver.win(cid).exists, true, "the new conductor's own window stays");
  assert.ok(!s.out.includes(HANDOVER.reminder), "no reminder: the script opened the earlier window");

  // Then close-finished, then the next integrator, as before this ticket.
  assert.equal(s.calls.closeFinished.length, 1, "one close-finished run");
  const id2 = driver.opens.at(-1).id;
  assert.ok(driver.opens.at(-1).command.endsWith("-n integrator"), "the window opened is the next integrator's");
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(env.manifestKey, 2)), "take-over line, as before");
  assert.ok(s.out.includes(OUT.opened(2, id2)), dump(s));
  const closedAt = outAt(s, HANDOVER.prevClosed(earlierId));
  assert.ok(closedAt < at(s, (e) => e.kind === "closeFinished"), "closed conductor before close-finished");
  assert.ok(at(s, (e) => e.kind === "closeFinished") < at(s, (e) => e.kind === "open"), "close-finished before the integrator opens");
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step], [2, id2, "integrator-open"]);
  assert.deepEqual(conductorFields(st), { conductorWindowId: cid, previousConductorWindowId: null, conductorReminderDue: false }, "previous cleared; the new conductor stays recorded");

  // --- the earlier conductor window will not close ------------------------------------------------------------
  const b = await afterHandover(C, "script");
  const stuck = b.driver.win(b.earlierId);
  stuck.onExit = "stay";
  stuck.stuck = true;
  const sb = makeDeps({ driver: b.driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, b.env, ["wave-done"], sb), 0, dump(sb));
  assert.equal(stuck.exists, true, "sanity: the stand-in window survived the forced close");
  assert.ok(b.driver.closes.includes(b.earlierId), "the shared close routine forced the close");
  assert.ok(sb.err.includes(HANDOVER.prevNotClosed(b.earlierId)), `not closed conductor on stderr\n${dump(sb)}`);
  assert.ok(!sb.out.includes(HANDOVER.prevClosed(b.earlierId)), "no closed conductor line");
  assert.equal(sb.calls.closeFinished.length, 1, "close-finished still runs");
  const bid2 = b.driver.opens.at(-1).id;
  assert.ok(sb.out.includes(OUT.opened(2, bid2)), "the next integrator still opens");
  assert.deepEqual(conductorFields(readState(b.env)), { conductorWindowId: b.cid, previousConductorWindowId: null, conductorReminderDue: false }, "previous cleared even though the window stayed");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — The fresh conductor reminds the human about a conductor the script did not open
// ---------------------------------------------------------------------------------------------------------------

test("S3: with previousConductorWindowId null and conductorReminderDue true, the fresh conductor's wave-done closes no conductor window, prints the reminder once, clears conductorReminderDue, runs close-finished and opens the next integrator; a later run at wave-closed in the same wave, after S2, or from an old state file prints no reminder", async () => {
  const C = await loadConductor();

  // --- reminder owed ------------------------------------------------------------------------------------------
  const { env, driver, cid } = await afterHandover(C, null);
  const s = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], s), 0, dump(s));
  assert.deepEqual(driver.closes, [], "no forced close");
  assert.equal(driver.win(cid).exists, true, "the new conductor's own window stays");
  assert.ok(![...s.out, ...s.err].some((l) => l.startsWith("closed conductor") || l.startsWith("not closed conductor")), dump(s));
  assert.equal(s.out.filter((l) => l === HANDOVER.reminder).length, 1, `the reminder once\n${dump(s)}`);
  assert.ok(outAt(s, HANDOVER.reminder) < at(s, (e) => e.kind === "closeFinished"), "reminder before close-finished");
  assert.equal(s.calls.closeFinished.length, 1);
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(env.manifestKey, 2)));
  assert.ok(s.out.includes(OUT.opened(2, id2)), dump(s));
  assert.deepEqual(conductorFields(readState(env)), { conductorWindowId: cid, previousConductorWindowId: null, conductorReminderDue: false });

  // --- a later run at wave-closed in the same wave: the first one's integrator open is refused ----------------
  const r = await afterHandover(C, null);
  const refusing = makeDeps({ driver: r.driver, answers: { pr: "MERGED", handoff: 0 } });
  refusing.deps.launcherChecks = () => ["a launcher refusal for this test"];
  assert.equal(await cli(C, r.env, ["wave-done"], refusing), 1, dump(refusing));
  assert.equal(refusing.out.filter((l) => l === HANDOVER.reminder).length, 1, `the reminder once in the first run\n${dump(refusing)}`);
  let st = readState(r.env);
  assert.equal(st.step, "wave-closed", "the refused integrator open leaves the run at wave-closed");
  assert.equal(st.conductorReminderDue, false, "the reminder is spent before the integrator open");
  const again = makeDeps({ driver: r.driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, r.env, ["wave-done"], again), 0, dump(again));
  assert.ok(!again.out.includes(HANDOVER.reminder), `no reminder the second time\n${dump(again)}`);
  assert.ok(again.out.includes(OUT.opened(2, r.driver.opens.at(-1).id)), dump(again));

  // --- after S2 closed the previous window and the integrator open failed: no reminder on the retry -----------
  const p = await afterHandover(C, "script");
  const ps = makeDeps({ driver: p.driver, answers: { pr: "MERGED", handoff: 0 } });
  ps.deps.launcherChecks = () => ["a launcher refusal for this test"];
  assert.equal(await cli(C, p.env, ["wave-done"], ps), 1, dump(ps));
  assert.ok(ps.out.includes(HANDOVER.prevClosed(p.earlierId)), dump(ps));
  const pr = makeDeps({ driver: p.driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, p.env, ["wave-done"], pr), 0, dump(pr));
  assert.ok(![...pr.out, ...pr.err].some((l) => l === HANDOVER.reminder || l.includes(" conductor — window ")), `no reminder and no conductor close on the retry\n${dump(pr)}`);

  // --- a state file written before this ticket, at wave-closed: no reminder, no conductor close ---------------
  const o = await afterHandover(C, null);
  patchState(o.env, { conductorWindowId: undefined, previousConductorWindowId: undefined, conductorReminderDue: undefined });
  st = readState(o.env);
  assert.ok(!("conductorWindowId" in st) && !("previousConductorWindowId" in st) && !("conductorReminderDue" in st), "sanity: no conductor-window field stored");
  const closesBefore = o.driver.closes.length;
  const os = makeDeps({ driver: o.driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, o.env, ["wave-done"], os), 0, dump(os));
  assert.ok(![...os.out, ...os.err].some((l) => l === HANDOVER.reminder || l.includes(" conductor — window ")), `old state file: no reminder, no conductor close\n${dump(os)}`);
  assert.equal(o.driver.closes.length, closesBefore);
  assert.ok(os.out.includes(OUT.opened(2, o.driver.opens.at(-1).id)), dump(os));
});
