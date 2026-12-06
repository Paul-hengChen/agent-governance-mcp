// Coded by @qa-engineer
// Tests (T-E466-13) for docs/tickets/E466.md `## Added during build` S10, S11 and S12 (specs/e466-conductor.md,
// amendment 2026-11-30: Build contract S10/S11/S12, Copy / Strings out.closed, out.not-closed, refused.start).
// WHY (S10): the real two-wave run left every integrator window open while the conductor reported it closed. A
// close is only true when the window is gone, so the conductor must close with the launcher's shared close routine
// (`/exit`, `1` on a *Background work is running* prompt, a bounded wait, a forced close, re-checks) and print
// `closed integrator — window <id>` only after the driver says the window no longer exists — and open the next
// wave's integrator only after that line, so two integrators never hold the manifest at once.
// WHY (S11): a close that is not confirmed must never be reported as done. A window that survives the forced close
// stops the rotation where it is: no `closed` line, no close-finished run, no next integrator, the window id named
// as not closed, and the state left at its step so a later `wave-done` (after the human closes it) continues.
// WHY (S12): integrator windows stayed at a shell prompt after the session ended, and an integrator started with
// the old slash form alone hangs on `Unknown command`. The conductor must open the window with the launcher's
// command (the launcher's iTerm2 driver wraps it in the session command, so the shell and the window end with
// Claude Code) and start it with the launcher's exported start routine for prompt `integrator`, which falls back
// to the new slash form on `Unknown command`.
// Driven through runConductorCli over the ConductorDeps stand-ins of test/fixtures/e466/harness.mjs, whose window
// driver models what a real window does with `/exit`, `1`, a forced close and the slash lines. No iTerm2.
// Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  loadConductor, loadLaunch, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, messages,
  FakeDriver, FakeClock, INTEGRATOR_SLASH, INTEGRATOR_SLASH_NEW, EXIT, OUT, takeoverLine, HANDOVER, handOver,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

/** Opens the wave-`wave` integrator through the CLI and returns its window id. */
async function openWave(C, env, driverFrom, wave) {
  const h = makeDeps(driverFrom ? { driver: driverFrom } : {});
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  return { h, id: h.driver.opens.at(-1).id };
}
const indexOf = (h, pred) => h.timeline.findIndex(pred);
const outAt = (h, line) => indexOf(h, (e) => e.kind === "out" && e.line === line);
const goneAt = (h, id) => indexOf(h, (e) => e.kind === "gone" && e.id === id);

// ---------------------------------------------------------------------------------------------------------------
// S10 — the integrator window is closed with the shared close routine
// ---------------------------------------------------------------------------------------------------------------

test("S10: with every fact met, wave-done closes the integrator with the launcher's shared close routine — answers the Background work prompt with 1, prints closed integrator — window <id> only after the driver says the window is gone, and opens the next integrator only after that line", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const { h: h0, id: id1 } = await openWave(C, env, undefined, 1);
  const driver = h0.driver;
  const decoy = await driver.open("cd '/elsewhere' && claude -n t1");
  const win1 = driver.win(id1);
  // /exit meets running background work: Claude Code asks, option 1 is *Exit and stop tasks*.
  win1.onExit = "background";
  const at1 = win1.writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });

  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));

  // The shared close routine: /exit, then 1 on the new Background work prompt, each with the launcher's send method.
  assert.deepEqual(win1.writes.slice(at1), sent(EXIT, "1"), "/exit then 1, each via sendText, to the integrator's window");
  assert.equal(win1.exists, false, "the integrator window is gone");
  assert.deepEqual(driver.closes, [], "it ended on 1: no forced close needed");

  // `closed integrator — window <id>` printed once, after the driver said the window no longer exists.
  assert.equal(h.out.filter((l) => l === OUT.closed(id1)).length, 1, dump(h));
  const closedAt = outAt(h, OUT.closed(id1));
  assert.ok(goneAt(h, id1) >= 0 && goneAt(h, id1) < closedAt, "the window was gone before the closed line");
  const lastProbe = h.timeline.slice(0, closedAt).filter((e) => e.kind === "exists" && e.id === id1).at(-1);
  assert.ok(lastProbe && lastProbe.result === false, "the last check before the closed line: the driver said the window does not exist");

  // Then close-finished, then the next wave's integrator — strictly after the closed line. Re-baselined for E515
  // S1: this call hands over (the conductor window opens after the closed line, no close-finished here); the fresh
  // conductor's wave-done at wave-closed runs close-finished and then opens the next wave's integrator.
  const cid = driver.opens.at(-1).id;
  assert.ok(h.out.includes(HANDOVER.opened(cid)), dump(h));
  assert.ok(closedAt < indexOf(h, (e) => e.kind === "open"), "driver.open of the conductor window after the closed line");
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished in the hand-over call");
  const hs = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], hs), 0, dump(hs));
  const id2 = driver.opens.at(-1).id;
  assert.notEqual(id2, id1);
  assert.notEqual(id2, cid);
  assert.ok(indexOf(hs, (e) => e.kind === "closeFinished") >= 0 && indexOf(hs, (e) => e.kind === "closeFinished") < indexOf(hs, (e) => e.kind === "open"), "close-finished before the next integrator opens");
  assert.ok(outAt(hs, OUT.opened(2, id2)) >= 0, dump(hs));
  assert.deepEqual(readState(env).windowId, id2);
  assert.deepEqual(driver.win(decoy).writes, [], "the other window got nothing");
  assert.ok(!driver.closes.includes(decoy), "the other window was never force-closed");

  // A window that stays after /exit: the routine's bounded wait, then the forced close of that window only;
  // `closed` only after it is gone. Through the `close` command, which uses the same routine.
  const win2 = driver.win(id2);
  win2.onExit = "stay";
  const at2 = win2.writes.length;
  const hc = makeDeps({ driver });
  assert.equal(await cli(C, env, ["close"], hc), 0, dump(hc));
  assert.deepEqual(win2.writes.slice(at2), sent(EXIT), "/exit once to the recorded window");
  assert.deepEqual(driver.closes, [id2], "the forced close goes to the recorded window only");
  assert.equal(win2.exists, false);
  const forcedAt = indexOf(hc, (e) => e.kind === "close" && e.id === id2);
  assert.ok(forcedAt >= 0 && forcedAt < outAt(hc, OUT.closed(id2)), "closed printed after the forced close took the window away");
  assert.ok(hc.deps.clock.now() - Date.parse("2026-11-28T09:00:00.000Z") > 0, "the routine waited (fake clock) before forcing the close");

  // A recorded window that is already gone: the routine answers closed at once, and the line is printed then too.
  const env3 = makeEnv();
  const { h: g0, id: g1 } = await openWave(C, env3, undefined, 1);
  sendWaveDone(env3, { wave: 1, pr: 9 });
  const gwin = g0.driver.win(g1);
  const gAt = gwin.writes.length;
  gwin.exists = false;
  const hg = makeDeps({ driver: g0.driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env3, ["wave-done"], hg), 0, dump(hg));
  assert.ok(hg.out.includes(OUT.closed(g1)), dump(hg));
  assert.equal(gwin.writes.length, gAt, "nothing is sent to a window that no longer exists");
  assert.deepEqual(g0.driver.closes, [], "no forced close of a gone window");
  assert.ok(outAt(hg, OUT.closed(g1)) < indexOf(hg, (e) => e.kind === "open"), "the next integrator opens after the closed line");
});

// ---------------------------------------------------------------------------------------------------------------
// S11 — an integrator window that will not close stops the rotation
// ---------------------------------------------------------------------------------------------------------------

test("S11: when the integrator window still exists after the shared close routine's forced close, wave-done prints no closed line, runs no close-finished, opens no next integrator, reports not closed integrator — window <id>, and keeps the state at its step", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const { h: h0, id: id1 } = await openWave(C, env, undefined, 1);
  const driver = h0.driver;
  const win1 = driver.win(id1);
  win1.onExit = "stay";
  win1.stuck = true;
  sendWaveDone(env, { wave: 1, pr: 42 });
  const stateBefore = fs.readFileSync(env.statePath, "utf8");
  const repliesBefore = messages(env.toIntegrator).length;
  const opensBefore = driver.opens.length;

  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 1, dump(h));
  assert.deepEqual(driver.closes, [id1], "the routine forced the close of the recorded window");
  assert.equal(win1.exists, true, "sanity: the stand-in window survived the forced close");
  assert.ok(h.err.includes(OUT.notClosed(id1)), `not closed integrator — window ${id1} on stderr\n${dump(h)}`);
  assert.ok(!h.out.some((l) => l.startsWith("closed integrator")), "no closed line");
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished run");
  assert.equal(driver.opens.length, opensBefore, "no next integrator opened");
  assert.equal(messages(env.toIntegrator).length, repliesBefore, "no reply to the integrator");
  assert.equal(fs.readFileSync(env.statePath, "utf8"), stateBefore, "the state file is not rewritten");
  const st = readState(env);
  assert.deepEqual([st.step, st.windowId, st.wave], ["integrator-open", id1, 1], "the state keeps its step, window and wave");

  // The `close` command with the same window: not closed on stderr, exit 1, state unchanged.
  const hc = makeDeps({ driver });
  assert.equal(await cli(C, env, ["close"], hc), 1, dump(hc));
  assert.ok(hc.err.includes(OUT.notClosed(id1)), dump(hc));
  assert.ok(!hc.out.some((l) => l.startsWith("closed integrator")), "close prints no closed line either");
  assert.equal(fs.readFileSync(env.statePath, "utf8"), stateBefore, "close leaves the state as it was");

  // After the human closes the window, a later wave-done re-checks the facts and continues in S10's order.
  // Re-baselined for E515 S1: the met call hands over; the fresh conductor opens the next integrator.
  win1.exists = false;
  const hl = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const timeline = hl.timeline;
  const { s: hs } = await handOver(C, env, hl);
  assert.equal(hl.calls.prState.length, 1, "the facts are checked again");
  assert.equal(hl.calls.handoffCheck.length, 1);
  const id2 = driver.opens.at(-1).id;
  assert.notEqual(id2, id1, "the next integrator opened");
  const closedL = timeline.findIndex((e) => e.kind === "out" && e.line === OUT.closed(id1));
  assert.ok(closedL >= 0 && closedL < timeline.findIndex((e) => e.kind === "open"), dump(hl));
  assert.equal(hs.calls.closeFinished.length, 1);
  assert.deepEqual([readState(env).wave, readState(env).windowId], [2, id2]);
});

// ---------------------------------------------------------------------------------------------------------------
// S12 — the integrator is opened so its window ends with its session
// ---------------------------------------------------------------------------------------------------------------

test("S12: open uses the launcher's command (the iTerm2 driver wraps it in the session command, so the window ends with Claude Code) and starts the integrator with the launcher's start routine for prompt integrator — an Unknown command on the old slash form falls back to the new one", async () => {
  const C = await loadConductor();
  const L = await loadLaunch();
  const env = makeEnv();

  // The old slash form prints Unknown command; the new one works.
  const h = makeDeps();
  h.driver.windowDefaults = { slashUnknown: true };
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], h), 0, dump(h));
  const { id, command } = h.driver.opens.at(-1);
  assert.equal(h.driver.opens.length, 1, "one window");
  assert.equal(command, L.launchCommand(env.primary, "integrator"), "the launcher's command, unwrapped");
  assert.ok(!command.includes("; exit"), "the conductor does not wrap the command itself (the driver does)");
  const writes = h.driver.win(id).writes;
  assert.deepEqual(writes, sent(INTEGRATOR_SLASH, INTEGRATOR_SLASH_NEW, takeoverLine(env.manifestKey, 2)), "old slash, new slash after Unknown command, then the take-over line");
  assert.equal(INTEGRATOR_SLASH, L.oldSlashLine("integrator"));
  assert.equal(INTEGRATOR_SLASH_NEW, L.newSlashLine("integrator"));
  assert.ok(h.out.includes(OUT.opened(2, id)), dump(h));
  assert.equal(readState(env).step, "integrator-open");

  // Exactly what the launcher's exported start routine does for prompt `integrator` on the same window behaviour.
  const twin = new FakeDriver([]);
  twin.windowDefaults = { slashUnknown: true };
  const tid = await twin.open(command);
  const r = await L.startSession(twin, new FakeClock(), tid, takeoverLine(env.manifestKey, 2), "integrator");
  assert.equal(r.ok, true);
  assert.deepEqual(writes, twin.win(tid).writes, "the conductor's writes equal startSession(…, \"integrator\")'s");
  const C2 = await loadConductor();
  assert.equal(C2.INTEGRATOR_SLASH_LINE, L.oldSlashLine("integrator"), "INTEGRATOR_SLASH_LINE stays the launcher's old slash form");

  // The window ends with the session: the launcher's iTerm2 driver types sessionOpenCommand(command) =
  // `<command>; exit`, and the conductor's host deps use that driver.
  assert.equal(L.sessionOpenCommand(command), `${command}; exit`);
  const typed = [];
  const iterm = L.createItermDriver((_script, args) => {
    typed.push(args);
    return "7\n";
  });
  assert.equal(await iterm.open(command), "7");
  assert.deepEqual(typed[0], [L.sessionOpenCommand(command)], "the iTerm2 driver opens the window with the session command");
  const host = C.createConductorHostDeps();
  assert.equal(String(host.driver.open), String(L.createItermDriver().open), "the conductor's host driver is the launcher's iTerm2 driver");
  assert.equal(typeof host.driver.close, "function", "with the forced close action");

  // A start the routine refuses: refused.start carries its reason verbatim, exit 1, the state stays at opening.
  for (const [knobs, why] of [
    [{ slashUnknown: "always" }, `Unknown command after ${L.RESEND_BOUND} resends`],
    [{ ready: false }, `not ready after ${L.READY_TIMEOUT_MS / 1000} s`],
  ]) {
    const envF = makeEnv();
    const hf = makeDeps();
    hf.driver.windowDefaults = knobs;
    assert.equal(await cli(C, envF, ["open", "--manifest", envF.manifest, "--wave", "1"], hf), 1, dump(hf));
    const fid = hf.driver.opens.at(-1).id;
    assert.ok(hf.err.includes(OUT.refused(OUT.refusedStart(fid, why))), `refused.start for ${JSON.stringify(knobs)}\n${dump(hf)}`);
    assert.ok(!hf.driver.win(fid).writes.some(([t]) => t.startsWith("接手 ")), "no take-over line after a failed start");
    const sf = readState(envF);
    assert.deepEqual([sf.step, sf.windowId], ["opening", fid], "state stays at opening with the window id");
    if (knobs.slashUnknown) {
      assert.deepEqual(hf.driver.win(fid).writes, sent(INTEGRATOR_SLASH, ...Array(L.RESEND_BOUND).fill(INTEGRATOR_SLASH_NEW)), "old form once, then the new form up to the launcher's resend bound");
    }
  }
});
