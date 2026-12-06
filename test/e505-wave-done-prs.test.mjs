// Coded by @qa-engineer
// Tests (T-E505-01) for docs/tickets/E505.md S1–S9 (specs/e505-wave-done-prs.md, Design decisions 1–6, Constraints
// C1–C7; rulings R4 and R11 of the 2026-12-05 discussion record).
// WHY: a human may land one wave in several pull requests (a ticket waiting on a person's manual check). The
// conductor must not close the wave's integrator until EVERY listed pull request is where `waveDoneAt` needs it —
// closing on the first merged one would abandon a half-landed wave — and it must name each holding pull request on
// its own, so the integrator and the human know exactly which one to act on. The contract this file pins:
//   - the wave-done report's first item may list several numbers separated by `, #`; one number reads as today
//     (S1, S4); any other separator is the existing unreadable-report fact, never a guess (S6);
//   - each distinct number is asked about once (S1, S9); an unmet one adds its own fact to the reply (S2), an
//     unverifiable one prints its own unverifiable line and is never replied to the integrator (S8);
//   - `pr-open` accepts open pull requests for every number (S3);
//   - `--pr-confirmed` confirms every listed number at once, one line each, with no host query (S5);
//   - the integrator and conductor SOPs state the list form and the plural (S7), leaving the conductor SOP's
//     `## Limits` section unread (C5: later lanes edit it).
// Driven through runConductorCli over the shared e466 stand-ins (scripted windows, fake clock, recording seams) and
// a real temp git primary with a local bare origin. The harness `prState` seam answers one state for every number,
// so each test replaces `h.deps.prState` with a per-number answer map that records its own calls (C4). The harness
// manifest has two waves; these scenarios report wave 2 and S1 needs a next wave, so `makeEnv3` rewrites it to
// three waves (t3 in 波次 3) and pushes it to origin. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, messages, gitOk, ROOT,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, CONDUCTOR_SLASH, conductorTakeoverLine, HANDOVER,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

after(cleanup);

// --- Copy / Strings (verbatim from docs/tickets/E505.md and the E490 strings they keep) --------------------------

const PR_UNVERIFIABLE = (n, why) =>
  `pull request #${n} state cannot be verified (${why}) — ask the human; once they confirm it, run conductor.mjs wave-done --pr-confirmed`;
const PR_CONFIRMED = (n) => `pull request #${n} taken as confirmed by the human (--pr-confirmed)`;
const FACT_REPORT = (n, manifest) => `the wave-done report does not read "wave ${n} of ${manifest}, pull request #<number>"`;
const firstItem = (manifest, list) => `- 做了什麼：wave 2 of ${manifest}, pull request ${list}`;

// S7 served text.
const INTEGRATOR_FIRST_ITEM = "its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>[, #<number>…]`";
const INTEGRATOR_FIRST_ITEM_OLD = "its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>`";
const CONDUCTOR_STEP3_FACT = "every pull request of the wave has merged (`merged`, the default) or is open (`pr-open`)";
const CONDUCTOR_STEP3_FACT_OLD = "the wave's pull request has merged (`merged`, the default) or is open (`pr-open`)";
const CONDUCTOR_UNVERIFIABLE =
  "When the script prints that a pull request's state cannot be verified, it sends no reply: tell the human which pull requests to check, and run `conductor.mjs wave-done --pr-confirmed` only after the human confirms it in this session.";
const CONDUCTOR_UNVERIFIABLE_OLD = "tell the human which pull request to check,";
const STEP3_HEAD = "3. **Wave-done report**";
const FACT_UNMET_HEAD = "   - A fact unmet: the integrator stays open and the script replies to it naming the unmet fact; keep watching.";
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

// --- helpers ------------------------------------------------------------------------------------------------------

const count = (hay, needle) => hay.split(needle).length - 1;
const allLines = (h) => [...h.out, ...h.err];

/** The lines of the `## <title>` section of a markdown file, up to the next `## ` heading (heading excluded). */
function h2Section(raw, title) {
  const lines = raw.split("\n");
  const at = lines.indexOf(`## ${title}`);
  assert.ok(at >= 0, `the file has a ## ${title} section`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end);
}

/**
 * The e466 harness env with its manifest rewritten to three waves (t1 → 1, t2 → 2 depending on t1, t3 → 3
 * depending on t2), committed and pushed to the local bare origin, so a wave-2 report has a next wave to open.
 */
function makeEnv3(opts = {}) {
  const env = makeEnv(opts);
  const base = /^base: (\S+)/m.exec(fs.readFileSync(env.manifest, "utf8"))[1];
  const lanes = [
    { lane: "t1", tickets: ["T1"], wave: 1 },
    { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] },
    { lane: "t3", tickets: ["T3"], wave: 3, deps: ["t2"] },
  ];
  fs.writeFileSync(env.manifest, manifestText({ base, lanes }));
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "three waves"], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);
  return env;
}

/** Opens the wave-2 integrator through the CLI and returns its driver, window id and write count after the open. */
async function openWave2(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], h), 0, dump(h));
  const driver = h.driver;
  const id = driver.opens.at(-1).id;
  return { driver, id, writes: driver.win(id).writes.length, opens: driver.opens.length };
}

/**
 * Harness deps for one wave-done run whose `prState` seam answers per pull-request number: `states[n]` is a state
 * string (`MERGED`, `OPEN`, `CLOSED`) or `{ ok: false, why }`; a number not in the map fails the test. Every call is
 * recorded in `asked` (the numbers, in call order).
 */
function depsWithStates(driver, states, answers = {}) {
  const h = makeDeps({ driver, answers: { handoff: 0, ...answers } });
  const asked = [];
  h.deps.prState = (pr) => {
    asked.push(pr);
    const a = states[pr];
    if (a === undefined) throw new Error(`prState asked about #${pr}, which the report does not list`);
    return typeof a === "string" ? { ok: true, state: a } : a;
  };
  return { h, asked };
}

/** The wave-2 integrator is untouched: no /exit, its window still there, no window opened, no close-finished. */
function assertKeptOpen(h, w, label) {
  const win = w.driver.win(w.id);
  assert.equal(win.writes.length, w.writes, `${label}: no /exit to the integrator\n${dump(h)}`);
  assert.equal(win.exists, true, `${label}: the integrator window stays open`);
  assert.equal(w.driver.opens.length, w.opens, `${label}: no window opened`);
  assert.equal(h.calls.closeFinished.length, 0, `${label}: no launcher close-finished run`);
  assert.equal(readState(w.env).step, "integrator-open", `${label}: the state step is kept`);
}

/**
 * The wave-2 integrator closed (/exit, window gone) and the wave done. Re-baselined for E515 S1 (only the
 * assertions that conflict with it changed): with wave 3 to come, the met call hands over to a fresh conductor —
 * one conductor window started with the hand-over line, no close-finished, state at wave-closed; the fresh
 * conductor, not this call, runs close-finished and opens wave 3's integrator.
 */
function assertWaveDone(h, w, label) {
  const win = w.driver.win(w.id);
  assert.deepEqual(win.writes.slice(w.writes), sent(EXIT), `${label}: /exit to the wave-2 integrator\n${dump(h)}`);
  assert.equal(win.exists, false, `${label}: the wave-2 integrator window is gone`);
  assert.ok(h.out.includes(OUT.closed(w.id)), `${label}\n${dump(h)}`);
  assert.equal(h.calls.closeFinished.length, 0, `${label}: no close-finished in the hand-over call`);
  assert.equal(w.driver.opens.length, w.opens + 1, `${label}: one window opened, the conductor's`);
  const cid = w.driver.opens.at(-1).id;
  assert.deepEqual(w.driver.win(cid).writes, sent(CONDUCTOR_SLASH, conductorTakeoverLine(w.env.manifestKey, 2)), `${label}: conductor prompt, then the hand-over line`);
  assert.ok(h.out.includes(HANDOVER.opened(cid)), `${label}\n${dump(h)}`);
  const st = readState(w.env);
  assert.deepEqual([st.wave, st.step], [2, "wave-closed"], `${label}: state at wave-closed for the fresh conductor`);
  assert.equal(messages(w.env.toIntegrator).length, 0, `${label}: no reply when every fact holds`);
}

/** A three-wave env with the wave-2 integrator open and one wave-2 report whose first item lists `list`. */
async function setup(C, list, config) {
  const env = makeEnv3(config ? { config } : {});
  const w = { env, ...(await openWave2(C, env)) };
  sendWaveDone(env, { wave: 2, firstItem: firstItem(env.manifestKey, list) });
  return w;
}

// ---------------------------------------------------------------------------------------------------------------

test("S1: a wave-done report listing #256, #257, both merged, asks the host about each once and closes the wave like one merged pull request", async () => {
  const C = await loadConductor();
  const w = await setup(C, "#256, #257");
  const { h, asked } = depsWithStates(w.driver, { 256: "MERGED", 257: "MERGED" });
  assert.equal(await cli(C, w.env, ["wave-done"], h), 0, dump(h));
  assert.deepEqual(asked, [256, 257], "the host is asked about #256 and #257, once each, in report order");
  assert.ok(!allLines(h).some((l) => l.includes("not done") || l.includes("cannot be verified")), dump(h));
  assertWaveDone(h, w, "both merged");
});

test("S2: with #256 merged and #257 open under the default waveDoneAt, the reply names #257 alone and the window stays open", async () => {
  const C = await loadConductor();
  const w = await setup(C, "#256, #257");
  const { h, asked } = depsWithStates(w.driver, { 256: "MERGED", 257: "OPEN" });
  assert.equal(await cli(C, w.env, ["wave-done"], h), 1, dump(h));
  assert.deepEqual(asked, [256, 257]);
  const replies = messages(w.env.toIntegrator);
  assert.equal(replies.length, 1, "one reply to the integrator");
  assert.equal(
    replies[0].body.trim(),
    "Wave 2 is not done yet: pull request #257 is OPEN, waveDoneAt merged needs MERGED. Fix it and send the wave-done report again.",
    "the reply names the one unmet pull request, verbatim",
  );
  assert.ok(h.err.includes(OUT.unmet(2, OUT.factPr(257, "OPEN", "merged", "MERGED"))), dump(h));
  assert.ok(!allLines(h).some((l) => l.includes("pull request #256 is")), "the met pull request is not reported");
  assertKeptOpen(h, w, "one of two open");
});

test("S3: under waveDoneAt pr-open, a report listing #256, #257, both open, counts the wave as done", async () => {
  const C = await loadConductor();
  const w = await setup(C, "#256, #257", { waveDoneAt: "pr-open" });
  const { h, asked } = depsWithStates(w.driver, { 256: "OPEN", 257: "OPEN" });
  assert.equal(await cli(C, w.env, ["wave-done"], h), 0, dump(h));
  assert.deepEqual(asked, [256, 257]);
  assertWaveDone(h, w, "pr-open, both open");
});

test("S4: a report naming one pull request #42 asks the host about #42 only, with today's outcome merged and open", async () => {
  const C = await loadConductor();
  // Open: the same reply and kept window as before this change.
  const wo = await setup(C, "#42");
  const ho = depsWithStates(wo.driver, { 42: "OPEN" });
  assert.equal(await cli(C, wo.env, ["wave-done"], ho.h), 1, dump(ho.h));
  assert.deepEqual(ho.asked, [42], "the host is asked about #42 only");
  const fact = OUT.factPr(42, "OPEN", "merged", "MERGED");
  assert.ok(ho.h.err.includes(OUT.unmet(2, fact)), dump(ho.h));
  assert.deepEqual(messages(wo.env.toIntegrator).map((m) => m.body.trim()), [OUT.replyUnmet(2, [fact])]);
  assertKeptOpen(ho.h, wo, "one open");
  // Merged: the wave closes and the next one opens, as before this change.
  const wm = await setup(C, "#42");
  const hm = depsWithStates(wm.driver, { 42: "MERGED" });
  assert.equal(await cli(C, wm.env, ["wave-done"], hm.h), 0, dump(hm.h));
  assert.deepEqual(hm.asked, [42], "the host is asked about #42 only");
  assertWaveDone(hm.h, wm, "one merged");
});

test("S5: wave-done --pr-confirmed on a two-number report prints the confirmed line for #256 and for #257 and never queries the host", async () => {
  const C = await loadConductor();
  const w = await setup(C, "#256, #257");
  // The host cannot be verified: any query would come back unverifiable.
  const unverifiable = { ok: false, why: "gh: not logged in" };
  const { h, asked } = depsWithStates(w.driver, { 256: unverifiable, 257: unverifiable });
  assert.equal(await cli(C, w.env, ["wave-done", "--pr-confirmed"], h), 0, dump(h));
  assert.deepEqual(asked, [], "the host is not queried under --pr-confirmed");
  const confirmed = h.out.filter((l) => l.endsWith("taken as confirmed by the human (--pr-confirmed)"));
  assert.deepEqual(confirmed, [PR_CONFIRMED(256), PR_CONFIRMED(257)], "one confirmed line per listed number, in report order");
  assert.ok(!allLines(h).some((l) => l.includes("cannot be verified")), dump(h));
  assertWaveDone(h, w, "confirmed");
});

test("S6: a first item listing #256 #257 without the comma separator is refused as an unreadable report, and other malformed lists too", async () => {
  const C = await loadConductor();
  // The scenario, plus boundary forms (security smoke): no space after the comma, a trailing separator, an empty
  // number, a number beyond the safe-integer range, and a shell-looking tail. Each is the unreadable-report fact,
  // never a partial read: no host query, no handoff check, the window kept.
  for (const list of ["#256 #257", "#256,#257", "#256, #", "#256, ", "#, #257", "#256, #99999999999999999999", "#256, #$(rm -rf ~)"]) {
    const w = await setup(C, list);
    const { h, asked } = depsWithStates(w.driver, {});
    assert.equal(await cli(C, w.env, ["wave-done"], h), 1, `${list}\n${dump(h)}`);
    const fact = FACT_REPORT(2, w.env.manifestKey);
    assert.ok(h.err.includes(OUT.unmet(2, fact)), `${list}: names the unreadable-report fact\n${dump(h)}`);
    assert.deepEqual(messages(w.env.toIntegrator).map((m) => m.body.trim()), [OUT.replyUnmet(2, [fact])], `${list}: the reply`);
    assert.deepEqual(asked, [], `${list}: no host query`);
    assert.equal(h.calls.handoffCheck.length, 0, `${list}: no handoff check`);
    assertKeptOpen(h, w, list);
  }
});

test("S8: with #256 open and the host query for #257 failing, the reply names #256's fact, #257's unverifiable line is printed, and the window stays open", async () => {
  const C = await loadConductor();
  const w = await setup(C, "#256, #257");
  const { h, asked } = depsWithStates(w.driver, { 256: "OPEN", 257: { ok: false, why: "gh: not logged in" } });
  assert.equal(await cli(C, w.env, ["wave-done"], h), 1, dump(h));
  assert.deepEqual(asked, [256, 257]);
  const fact = OUT.factPr(256, "OPEN", "merged", "MERGED");
  assert.ok(h.err.includes(OUT.unmet(2, fact)), dump(h));
  assert.ok(h.err.includes(PR_UNVERIFIABLE(257, "gh: not logged in")), dump(h));
  assert.deepEqual(messages(w.env.toIntegrator).map((m) => m.body.trim()), [OUT.replyUnmet(2, [fact])], "the reply names #256 only: an unverifiable state goes to the human, not the integrator");
  assert.ok(!allLines(h).some((l) => l.includes("pull request #257 is")), "no fact line for #257");
  assertKeptOpen(h, w, "unmet + unverifiable");
});

test("S9: a report listing #256, #256, merged, asks the host about #256 once and counts the wave as done", async () => {
  const C = await loadConductor();
  const w = await setup(C, "#256, #256");
  const { h, asked } = depsWithStates(w.driver, { 256: "MERGED" });
  assert.equal(await cli(C, w.env, ["wave-done"], h), 0, dump(h));
  assert.deepEqual(asked, [256], "a number listed twice is asked about once");
  assertWaveDone(h, w, "repeated number");
});

test("S7: the integrator SOP shows the first item as a list of pull requests, and the conductor SOP's step 3 and unverifiable bullet speak of every pull request of the wave", () => {
  const integrator = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf8");
  assert.equal(count(integrator, INTEGRATOR_FIRST_ITEM), 1, "the report-format sentence shows the list form once");
  assert.equal(count(integrator, INTEGRATOR_FIRST_ITEM_OLD), 0, "the single-number form is replaced, not kept beside it");
  // The full pre-existing heading (`## Stage 3 — Dispatch`), matched exactly: E505 leaves every SOP heading unchanged.
  const stage3 = h2Section(integrator, "Stage 3 — Dispatch");
  assert.equal(stage3.filter((l) => l.includes(INTEGRATOR_FIRST_ITEM)).length, 1, "on one Stage 3 line");

  const conductor = fs.readFileSync(path.join(ROOT, "content", "skill-conductor.md"), "utf8");
  const loop = h2Section(conductor, "Loop");
  const step3 = loop.filter((l) => l.startsWith(STEP3_HEAD));
  assert.equal(step3.length, 1, "the Loop section has one step 3");
  assert.ok(step3[0].includes(CONDUCTOR_STEP3_FACT), "step 3: every pull request of the wave has merged or is open under pr-open");
  assert.ok(!step3[0].includes(CONDUCTOR_STEP3_FACT_OLD), "step 3: the single pull-request fact is replaced");
  const unmet = loop.filter((l) => l.startsWith(FACT_UNMET_HEAD));
  assert.equal(unmet.length, 1, "the Loop section has one fact-unmet bullet");
  assert.ok(unmet[0].includes(FACT_UNMET_HEAD + " " + CONDUCTOR_UNVERIFIABLE), "the unverifiable sentence, plural, right after the bullet's opening");
  assert.equal(count(conductor, CONDUCTOR_UNVERIFIABLE), 1, "the plural sentence appears once");
  assert.equal(count(conductor, CONDUCTOR_UNVERIFIABLE_OLD), 0, "the singular wording is gone");

  for (const s of [INTEGRATOR_FIRST_ITEM, CONDUCTOR_STEP3_FACT, CONDUCTOR_UNVERIFIABLE]) {
    assert.doesNotMatch(s, BARE_TICKET_RE, "served text carries no bare ticket id");
  }
});
