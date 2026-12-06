// Coded by @qa-engineer
// Tests (T-E515-01) for docs/tickets/E515.md S1, S4 and S5 (specs/e515-conductor-refresh.md, design decisions 1-5;
// Copy / Strings state.*, line.conductor-takeover, out.handover, err.handover-failed).
// WHY (S1): the conductor session holds the SOP text and server code it loaded at its start; a wave that changed
// either leaves it running stale. So the call that closes a wave hands over instead of carrying on: it opens a fresh
// conductor session with the script and stops, and that fresh session (holding the current SOP) opens the next
// integrator. The three conductor-window fields are saved right after the window opens, before any line reaches
// it, so a successor that starts at once already finds which window to close (or that a reminder is owed).
// WHY (S4): a hand-over with nothing after it would leave an idle session the human pays for; the last conductor
// keeps the done notice instead.
// WHY (S5): a hand-over that fails must not leave the run without a conductor and without a word: the state stays
// at `wave-closed` so a conductor the human opens continues from there, a half-opened window is closed, and the
// human is told to open one.
// Driven through runConductorCli over the e466 stand-ins (test/fixtures/e466/harness.mjs): scripted window driver,
// fake clock, scripted pull-request / handoff / close-finished seams, a temp git primary with a bare origin.
// Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, gitOk,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, MANIFEST_REL,
  CONDUCTOR_SLASH, conductorTakeoverLine, conductorCommand, HANDOVER, isHandoverFailed, conductorFields,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

after(cleanup);

/** `open --manifest <manifest> --wave <n>` on a fresh driver; the integrator window and the driver. */
async function openWave(C, env, wave = 1) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  return { driver: h.driver, id: h.driver.opens.at(-1).id };
}

/** Rewrites the stored state with `patch` merged in (a key set to `undefined` is removed). */
function patchState(env, patch) {
  const st = { ...readState(env), ...patch };
  for (const k of Object.keys(st)) if (st[k] === undefined) delete st[k];
  fs.writeFileSync(env.statePath, `${JSON.stringify(st, null, 2)}\n`);
}

/**
 * Wraps the driver so the state file is read at the first write to any window opened after this call: the
 * snapshot S1 needs ("right after the window opens, and before any line is sent to it").
 */
function snapshotAtFirstWrite(driver, env) {
  const known = new Set(driver.windows.keys());
  const snap = { state: undefined, id: undefined };
  const write = driver.writeText.bind(driver);
  driver.writeText = async (id, text, newline) => {
    if (!known.has(id) && snap.state === undefined) {
      snap.state = readState(env);
      snap.id = id;
    }
    return write(id, text, newline);
  };
  return snap;
}

const handoverLines = (h) => [...h.out, ...h.err].filter((l) => l.includes(" conductor — window ") || l.startsWith("conductor not opened") || l.startsWith("close the earlier conductor"));

// ---------------------------------------------------------------------------------------------------------------
// S1 — A met wave-done with a later wave opens a fresh conductor, not the next integrator
// ---------------------------------------------------------------------------------------------------------------

test("S1: a met wave-done with a later unfinished wave closes the integrator, saves wave-closed, opens one conductor window (fields saved before any line is sent), starts the conductor prompt with 接手調節 <manifest>，第 <n> 波次已關閉, prints opened conductor and exits 0 — no close-finished, no integrator; a run at wave-closed opens no conductor window", async () => {
  const C = await loadConductor();

  // --- (a) a run whose conductor the human opened: conductorWindowId absent (null) ---------------------------
  const env = makeEnv();
  const { driver, id: id1 } = await openWave(C, env, 1);
  const win1 = driver.win(id1);
  const at1 = win1.writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });
  const snap = snapshotAtFirstWrite(driver, env);
  const opensBefore = driver.opens.length;

  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));

  // The integrator is closed as before.
  assert.deepEqual(win1.writes.slice(at1), sent(EXIT), "/exit to the wave-1 integrator");
  assert.equal(win1.exists, false, "the wave-1 integrator window is gone");
  assert.ok(h.out.includes(OUT.closed(id1)), dump(h));

  // Exactly one new window: the conductor's, opened with the launcher's command named conductor.
  assert.equal(driver.opens.length, opensBefore + 1, `one window opened\n${dump(h)}`);
  const cid = driver.opens.at(-1).id;
  assert.equal(driver.opens.at(-1).command, conductorCommand(env.primary), "the conductor window is opened with the launcher's command, session name conductor");
  assert.deepEqual(driver.win(cid).writes, sent(CONDUCTOR_SLASH, conductorTakeoverLine(env.manifestKey, 1)), "the conductor prompt's slash line, then the hand-over line naming the manifest and the closed wave");
  assert.equal(conductorTakeoverLine(env.manifestKey, 1), "接手調節 specs/fanout-e466-fixture.md，第 1 波次已關閉", "sanity: line.conductor-takeover verbatim");

  // The fields were saved right after the window opened, before its first line.
  assert.equal(snap.id, cid, "the first write to a new window went to the conductor window");
  assert.ok(snap.state, "state read at the first write");
  assert.equal(snap.state.step, "wave-closed", "step wave-closed already saved when the conductor window gets its first line");
  assert.deepEqual(conductorFields(snap.state), { conductorWindowId: cid, previousConductorWindowId: null, conductorReminderDue: true }, "fields saved before any line is sent (earlier conductorWindowId was null → reminder due)");

  // The opened line, and nothing of the next wave in this call.
  assert.ok(h.out.includes(HANDOVER.opened(cid)), dump(h));
  assert.equal(h.out.at(-1), HANDOVER.opened(cid), "the opened conductor line is the call's last line");
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished run in the hand-over call");
  assert.ok(!driver.opens.some((o) => o.command.endsWith("-n integrator") && o.id !== id1), "no integrator opened");
  assert.ok(!h.out.some((l) => l.startsWith("opened integrator")), "no opened integrator line");
  assert.ok(!h.out.some((l) => l.startsWith("all waves done")), "not all waves done");
  const st = readState(env);
  assert.equal(st.step, "wave-closed");
  assert.equal(st.wave, 1, "the state stays at the closed wave");
  assert.deepEqual(conductorFields(st), { conductorWindowId: cid, previousConductorWindowId: null, conductorReminderDue: true });

  // A run that starts at wave-closed never opens a conductor window: the fresh conductor opens the integrator.
  const s = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const opensMid = driver.opens.length;
  assert.equal(await cli(C, env, ["wave-done"], s), 0, dump(s));
  assert.equal(driver.opens.length, opensMid + 1, "one window: the next integrator");
  assert.ok(driver.opens.at(-1).command.endsWith("-n integrator"), "the window opened at wave-closed is the integrator's");
  assert.deepEqual(driver.win(driver.opens.at(-1).id).writes, sent(INTEGRATOR_SLASH, takeoverLine(env.manifestKey, 2)));
  assert.ok(!s.out.some((l) => l.startsWith("opened conductor")), dump(s));

  // --- (b) a run whose conductor the script opened: the earlier conductorWindowId becomes the previous one ----
  const envB = makeEnv();
  const { driver: dB, id: b1 } = await openWave(C, envB, 1);
  const oldConductor = await dB.open(conductorCommand(envB.primary));
  patchState(envB, { conductorWindowId: oldConductor, previousConductorWindowId: null, conductorReminderDue: false });
  sendWaveDone(envB, { wave: 1, pr: 5 });
  const snapB = snapshotAtFirstWrite(dB, envB);
  const hb = makeDeps({ driver: dB, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, envB, ["wave-done"], hb), 0, dump(hb));
  const cidB = dB.opens.at(-1).id;
  assert.notEqual(cidB, oldConductor);
  assert.ok(hb.out.includes(OUT.closed(b1)), dump(hb));
  assert.ok(hb.out.includes(HANDOVER.opened(cidB)), dump(hb));
  assert.deepEqual(conductorFields(snapB.state), { conductorWindowId: cidB, previousConductorWindowId: oldConductor, conductorReminderDue: false }, "previous = the earlier conductorWindowId; no reminder due when it was set");
  assert.deepEqual(conductorFields(readState(envB)), { conductorWindowId: cidB, previousConductorWindowId: oldConductor, conductorReminderDue: false });
  assert.deepEqual(dB.win(oldConductor).writes, [], "the hand-over call sends nothing to the old conductor window");
  assert.equal(dB.win(oldConductor).exists, true, "the hand-over call does not close the old conductor window");

  // --- (c) --pr-confirmed reaches the same hand-over ----------------------------------------------------------
  const envC = makeEnv();
  const { driver: dC } = await openWave(C, envC, 1);
  sendWaveDone(envC, { wave: 1, pr: 6 });
  const hc = makeDeps({ driver: dC, answers: { pr: { ok: false, why: "gh: not logged in" }, handoff: 0 } });
  assert.equal(await cli(C, envC, ["wave-done", "--pr-confirmed"], hc), 0, dump(hc));
  assert.ok(hc.out.includes(HANDOVER.opened(dC.opens.at(-1).id)), dump(hc));
  assert.equal(hc.calls.closeFinished.length, 0);
  assert.equal(readState(envC).step, "wave-closed");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — No hand-over when nothing follows the wave
// ---------------------------------------------------------------------------------------------------------------

test("S4: a met wave-done with no integrator after it (the last wave, a closed manifest, every later lane finished) opens no conductor window; output and state as before, all waves done and step done included", async () => {
  const C = await loadConductor();

  /** Commits `change(primary)` and pushes it to origin main (the conductor reads origin/main after a fetch). */
  const onOrigin = (env, change) => {
    change(env.primary);
    gitOk(["add", "-A"], env.primary);
    gitOk(["commit", "-q", "-m", "origin moves"], env.primary);
    gitOk(["push", "-q", "origin", "main"], env.primary);
  };
  const assertNoHandover = (env, driver, h, opensBefore, label) => {
    assert.equal(driver.opens.length, opensBefore, `${label}: no window opened\n${dump(h)}`);
    assert.deepEqual(handoverLines(h), [], `${label}: no hand-over line\n${dump(h)}`);
    assert.equal(h.calls.closeFinished.length, 1, `${label}: close-finished runs as before`);
    assert.equal(h.out.at(-1), OUT.allDone(env.manifestKey), `${label}: all waves done is the last line`);
    const st = readState(env);
    assert.equal(st.step, "done", `${label}: step done`);
    assert.deepEqual(conductorFields(st), { conductorWindowId: null, previousConductorWindowId: null, conductorReminderDue: false }, `${label}: no conductor-window field set`);
  };

  // (a) the last wave: a one-wave manifest.
  const envA = makeEnv({ waves: 1 });
  const { driver: dA, id: a1 } = await openWave(C, envA, 1);
  sendWaveDone(envA, { wave: 1, pr: 1 });
  const ha = makeDeps({ driver: dA, answers: { pr: "MERGED", handoff: 0 } });
  const opensA = dA.opens.length;
  assert.equal(await cli(C, envA, ["wave-done"], ha), 0, dump(ha));
  assert.deepEqual(ha.out, [OUT.closed(a1), OUT.allDone(envA.manifestKey)], "output exactly as before");
  assertNoHandover(envA, dA, ha, opensA, "last wave");

  // (b) a closed manifest: wave 2 exists, the manifest reads 狀態：已結案 on origin/main.
  const envB = makeEnv();
  const { driver: dB, id: b1 } = await openWave(C, envB, 1);
  const base = gitOk(["rev-parse", "HEAD~1"], envB.primary);
  onOrigin(envB, (dir) => {
    const lanes = [{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] }];
    fs.writeFileSync(path.join(dir, MANIFEST_REL), manifestText({ base, lanes }).replace(/^(mailbox: .*)$/m, "$1\n狀態：已結案"));
  });
  sendWaveDone(envB, { wave: 1, pr: 2 });
  const hb = makeDeps({ driver: dB, answers: { pr: "MERGED", handoff: 0 } });
  const opensB = dB.opens.length;
  assert.equal(await cli(C, envB, ["wave-done"], hb), 0, dump(hb));
  assert.deepEqual(hb.out, [OUT.closed(b1), `manifest closed — ${envB.manifestKey}; no later wave opened`, OUT.allDone(envB.manifestKey)], "output exactly as before");
  assertNoHandover(envB, dB, hb, opensB, "closed manifest");

  // (c) every later wave's lanes already have a finish record on origin/main.
  const envC = makeEnv();
  const { driver: dC, id: c1 } = await openWave(C, envC, 1);
  onOrigin(envC, (dir) => {
    const rec = path.join(dir, ".current", "history", "2026-11", "t2");
    fs.mkdirSync(rec, { recursive: true });
    fs.writeFileSync(path.join(rec, "handoff.md"), "# t2 finished\n");
  });
  sendWaveDone(envC, { wave: 1, pr: 3 });
  const hc = makeDeps({ driver: dC, answers: { pr: "MERGED", handoff: 0 } });
  const opensC = dC.opens.length;
  assert.equal(await cli(C, envC, ["wave-done"], hc), 0, dump(hc));
  assert.deepEqual(hc.out, [OUT.closed(c1), "wave 2 skipped — every lane has a finish record", OUT.allDone(envC.manifestKey)], "output exactly as before");
  assertNoHandover(envC, dC, hc, opensC, "every later lane finished");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — A failed hand-over goes to the human
// ---------------------------------------------------------------------------------------------------------------

test("S5: when the conductor window does not open (driver.open throws, rejects, times out or returns no window) or its prompt does not start, wave-done stays at wave-closed with previous = the earlier conductorWindowId, conductorWindowId null, reminder due when that was null, closes a window that opened, prints conductor not opened — <why>, exits 1 and opens no integrator; a human-opened conductor then continues as S2 or S3", async () => {
  const C = await loadConductor();

  /** A met wave 1 at integrator-open, with `earlier` as the stored conductorWindowId; `breakIt(driver)` arms the failure. */
  async function failedHandover(label, breakIt, earlier = null) {
    const env = makeEnv();
    const { driver, id: id1 } = await openWave(C, env, 1);
    let earlierId = null;
    if (earlier === "script") {
      earlierId = await driver.open(conductorCommand(env.primary));
      patchState(env, { conductorWindowId: earlierId, previousConductorWindowId: null, conductorReminderDue: false });
    }
    sendWaveDone(env, { wave: 1, pr: 42 });
    const knownBefore = new Set(driver.windows.keys());
    breakIt(driver);
    const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
    let code;
    await assert.doesNotReject(async () => { code = await cli(C, env, ["wave-done"], h); }, `${label}: a failed window call does not throw out of wave-done`);
    assert.equal(code, 1, `${label}: exit 1\n${dump(h)}`);
    assert.ok(h.out.includes(OUT.closed(id1)), `${label}: the integrator was closed first\n${dump(h)}`);
    const failed = h.err.filter(isHandoverFailed);
    assert.equal(failed.length, 1, `${label}: one conductor not opened line on stderr\n${dump(h)}`);
    assert.ok(failed[0].length > HANDOVER.failed("").length, `${label}: the line names why`);
    assert.ok(!h.out.some((l) => l.startsWith("opened conductor")), `${label}: no opened conductor line`);
    assert.equal(h.calls.closeFinished.length, 0, `${label}: no close-finished`);
    assert.ok(!driver.opens.some((o) => o.command.endsWith("-n integrator") && o.id !== id1), `${label}: no integrator opened`);
    const st = readState(env);
    assert.equal(st.step, "wave-closed", `${label}: step wave-closed`);
    assert.deepEqual(conductorFields(st), { conductorWindowId: null, previousConductorWindowId: earlierId, conductorReminderDue: earlierId === null }, `${label}: fields as S5 states`);
    for (const [id, w] of driver.windows) if (!knownBefore.has(id)) assert.equal(w.exists, false, `${label}: the window that opened (${id}) is closed again`);
    return { env, driver, earlierId };
  }

  // driver.open throws (synchronously), rejects, times out (E507 ETIMEDOUT), returns no window.
  await failedHandover("open throws", (d) => { d.open = () => { throw new Error("osascript: iTerm2 not running"); }; });
  await failedHandover("open rejects", (d) => { d.open = async () => { throw new Error("osascript exited 1"); }; });
  await failedHandover("open times out", (d) => { d.open = async () => { throw Object.assign(new Error("spawnSync osascript ETIMEDOUT"), { code: "ETIMEDOUT" }); }; });
  await failedHandover("open returns no window", (d) => { d.open = async () => undefined; });
  // The window opens but the prompt does not start: no ready marker, or Unknown command on every slash form.
  await failedHandover("not ready", (d) => { d.windowDefaults = { ready: false }; });
  await failedHandover("unknown command", (d) => { d.windowDefaults = { slashUnknown: "always" }; });

  // An earlier script-opened conductor: previous keeps it, no reminder due; the human's conductor continues as S2.
  const { env: envS2, driver: dS2, earlierId } = await failedHandover("script-opened earlier, not ready", (d) => { d.windowDefaults = { ready: false }; }, "script");
  dS2.windowDefaults = {};
  const human2 = makeDeps({ driver: dS2, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, envS2, ["wave-done"], human2), 0, dump(human2));
  assert.ok(human2.out.includes(HANDOVER.prevClosed(earlierId)), `continues as S2: closes the earlier conductor\n${dump(human2)}`);
  assert.equal(dS2.win(earlierId).exists, false);
  assert.ok(!human2.out.includes(HANDOVER.reminder), "no reminder under S2");
  assert.equal(human2.calls.closeFinished.length, 1);
  assert.ok(human2.out.includes(OUT.opened(2, dS2.opens.at(-1).id)), "the next integrator opened");

  // A human-opened earlier conductor: the human's conductor continues as S3.
  const { env: envS3, driver: dS3 } = await failedHandover("human-opened earlier, open throws", (d) => { d.open = () => { throw new Error("no iTerm2"); }; });
  delete dS3.open; // back to the FakeDriver method
  const human3 = makeDeps({ driver: dS3, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, envS3, ["wave-done"], human3), 0, dump(human3));
  assert.equal(human3.out.filter((l) => l === HANDOVER.reminder).length, 1, `continues as S3: one reminder\n${dump(human3)}`);
  assert.equal(human3.calls.closeFinished.length, 1);
  assert.ok(human3.out.includes(OUT.opened(2, dS3.opens.at(-1).id)), "the next integrator opened");
  assert.equal(readState(envS3).conductorReminderDue, false);
});
