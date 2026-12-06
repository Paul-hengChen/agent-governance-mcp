// Coded by @qa-engineer
// Tests (T-E506-01) for docs/tickets/E506.md S1-S7 (spec: specs/e506-integrator-rotation.md, Copy / Strings and
// design decisions 1-3). S8 lives in test/e466-integrator-sop.test.mjs (re-baselined heading assertion).
// WHY: a wave's integrator whose context grew too long must be replaceable in the middle of the wave by one written
// procedure, the same way every time: the integrator triggers it with a checked handoff and a `rotate <n>` report;
// the conductor checks the handoff, closes and reopens the integrator without human approval, retries a failed
// step before telling the human, and never rotates in wave 1 (the manifest is not on origin yet). The new
// integrator's launcher re-run only takes over polling, so no lane is dispatched twice.
// S1-S4 and S6-S7 read the SERVED SOP (the composed prompt, as test/e507-iterm-timeout.test.mjs does): what an agent
// actually receives, with the served install root mapped back to the `<agc install>` placeholder it fills. S5 reads
// the raw content/ files: the text that ships to adopters. Only the new step / section and the renumbered Last wave line are asserted; no other section
// (in particular not the conductor SOP's Limits) is frozen. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------------------------------------------
// Copy / Strings (specs/e506-integrator-rotation.md), frozen verbatim. Each is one line in the SOP file.
// ---------------------------------------------------------------------------------------------------------------

const S = {
  "conductor.rotation":
    "4. **Rotation** (a `type: report` whose `re:` starts `rotate`): the integrator asks to be replaced in the middle of wave `<n>`, the wave its `re:` names. Replace it without asking the human for approval; the conductor never judges the integrator's context itself, the integrator's report is the only trigger. First run `conductor.mjs state`: when it prints `manifest —`, no manifest is recorded (the first wave), so do not replace the integrator; keep watching. Otherwise run `fanout.mjs handoff --check <manifest>`, `<manifest>` as `state` prints it: the same check `wave-done` runs, and the one exception to reading the manifest only through `conductor.mjs`. Any exit other than 0: do nothing and keep watching. Exit 0: run `conductor.mjs close`, then `conductor.mjs open --manifest <manifest> --wave <n>`, then tell the human in one line that wave `<n>`'s integrator was replaced.",
  "conductor.rotation.retry":
    "   - A replacement that fails midway is retried, not handed to the human at once: when `close` reports the window not closed, run `conductor.mjs close` again at a later watch expiry; when `close` succeeded and `open` is refused, run `conductor.mjs open --manifest <manifest> --wave <n>` again at a later watch expiry; each at most 2 more times. While the replacement is unfinished, an `integrator gone` line from `check` is expected and is not treated as a gone integrator. Only when the retries are used up, tell the human which step failed.",
  "integrator.rotation.heading": "## Rotation (under a conductor)",
  "integrator.rotation.intro":
    "Under a conductor (Stage 3) only: when your context has grown too long to carry the wave on, ask the conductor to replace you, in this order:",
  "integrator.rotation.step1":
    "1. Write the handoff: `node <agc install>/scripts/fanout.mjs handoff <manifest>`, and write the printed section into the manifest as Stage 4's *Two-hour idle stop* does.",
  "integrator.rotation.step2":
    "2. Run `node <agc install>/scripts/fanout.mjs handoff --check <manifest>`; continue only on exit 0.",
  "integrator.rotation.step3":
    "3. Send one `type: report` to the conductor's mailbox: `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type report --re \"rotate <n>\" --body …`, `<n>` the current wave.",
  "integrator.rotation.wave1":
    "In wave 1, send no `rotate`: the new integrator could not be opened before the wave's pull request merges, since the conductor opens it from the manifest on `origin/<target>`.",
  "integrator.rotation.retry":
    "Still open at your next watch expiry after sending `rotate`: re-run `handoff --check <manifest>`; on a non-zero exit, rewrite the handoff and send `rotate <n>` again. After two rotate reports that did not replace you, drop the rotation and finish the wave yourself.",
  "integrator.rotation.launcher":
    "Your lane launcher run ends with this window. The new integrator, opened with `接手 <manifest>，開始第 <n> 波次`, re-runs the launcher after *Take-over* only to take over polling: a lane that already has a launch record is not started again, so no lane is dispatched again.",
};

// The Last wave step's text after its number: unchanged by this ticket, only renumbered 4 -> 5 (decision 1).
const LAST_WAVE_TAIL =
  " **Last wave**: when `wave-done` prints `all waves done`, notify the human that every wave of the manifest is done, and stop. Never start another manifest: a new manifest always needs the human.";

// ---------------------------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------------------------

const served = new Map();
/** The served prompt text of a role SOP (constitution + SOP, as an agent receives it), with the filled install
 *  root put back as `<agc install>` so the frozen strings compare byte for byte. */
async function servedText(file) {
  if (served.has(file)) return served.get(file);
  const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const { INSTALL_ROOT } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
  const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e506-prompt-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const text = buildPromptForRole(file, "e506 test", ws).messages[0].content.text.split(INSTALL_ROOT).join("<agc install>");
  served.set(file, text);
  return text;
}

/** The raw shipped SOP file under content/. */
const rawText = async (file) => fs.readFileSync(path.join(ROOT, "content", file), "utf-8");

/** Lines of the conductor SOP's `## Loop` section (heading included), up to the next `## ` heading. */
async function conductorLoop(source = servedText) {
  const lines = (await source("skill-conductor.md")).split("\n");
  const at = lines.findIndex((l) => l === "## Loop");
  assert.ok(at >= 0, "the served conductor SOP has a ## Loop section");
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** Index of the conductor rotation step line inside the Loop section (asserts it is there exactly once). */
function rotationAt(loop) {
  const hits = loop.map((l, i) => (l.startsWith("4. **Rotation**") ? i : -1)).filter((i) => i >= 0);
  assert.equal(hits.length, 1, "the Loop has exactly one step opening `4. **Rotation**`");
  return hits[0];
}

/** Lines of the integrator SOP's rotation section (heading included) and the full SOP lines. */
async function integratorRotation(source = servedText) {
  const lines = (await source("skill-integrator.md")).split("\n");
  const heading = S["integrator.rotation.heading"];
  const hits = lines.map((l, i) => (l === heading ? i : -1)).filter((i) => i >= 0);
  assert.equal(hits.length, 1, `the served integrator SOP has exactly one ${heading} heading`);
  const at = hits[0];
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  assert.ok(end > at, "a level-2 heading follows the rotation section");
  return { lines, at, end, section: lines.slice(at, end) };
}

/** Asserts `needles` occur in `hay` in the given order. */
function inOrder(hay, needles, what) {
  let from = 0;
  for (const n of needles) {
    const i = hay.indexOf(n, from);
    assert.ok(i >= 0, `${what}: "${n}" present after the previous item`);
    from = i + n.length;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — the conductor SOP has a rotation step
// ---------------------------------------------------------------------------------------------------------------

test("S1: the served conductor SOP's Loop has a Rotation step for a rotate report between Wave-done report and Last wave, checking state and the handoff before close then open, without human approval", async () => {
  // WHY: the conductor must replace a mid-wave integrator the same way every time, on the integrator's own report
  // only (it never judges context length), and only after a passing handoff check: a failed check means the new
  // session could not take over, so nothing happens. In wave 1 no manifest is recorded and `open --manifest`
  // would be refused, so `state` printing `manifest —` stops the replacement.
  const loop = await conductorLoop();
  const r = rotationAt(loop);
  const line = loop[r];
  assert.equal(line, S["conductor.rotation"], "the Rotation step is conductor.rotation verbatim");

  // Placement: after step 3 (Wave-done report) and its sub-bullets, before step 5 (Last wave).
  const wd = loop.findIndex((l) => l.startsWith("3. **Wave-done report**"));
  assert.ok(wd >= 0 && wd < r, "Wave-done report (step 3) comes before Rotation");
  assert.ok(loop.slice(wd + 1, r).every((l) => l.startsWith("   - ")), "only step 3's sub-bullets sit between step 3 and Rotation");
  assert.ok(loop[r - 1].startsWith("   - Under `pr-open`,"), "Rotation follows step 3's last sub-bullet (Under `pr-open`, …)");
  const lw = loop.findIndex((l) => l.startsWith("5. **Last wave**"));
  assert.ok(lw > r, "Last wave, renumbered 5, comes after Rotation");
  assert.equal(loop[lw], "5" + "." + LAST_WAVE_TAIL, "Last wave's text after its number is unchanged");
  assert.ok(!loop.some((l) => l.startsWith("4. **Last wave**")), "no Last wave step is still numbered 4");

  // The trigger: a type: report whose re: starts rotate.
  assert.ok(line.includes("(a `type: report` whose `re:` starts `rotate`)"), "triggered by a type: report whose re: starts rotate");
  // Order: state first, then handoff --check, then (exit 0 only) close, then open --manifest, then tell the human.
  inOrder(line, [
    "First run `conductor.mjs state`",
    "run `fanout.mjs handoff --check <manifest>`",
    "Exit 0: run `conductor.mjs close`",
    "then `conductor.mjs open --manifest <manifest> --wave <n>`",
    "then tell the human in one line that wave `<n>`'s integrator was replaced",
  ], "rotation order");
  // manifest — : do not replace.
  assert.ok(line.includes("when it prints `manifest —`, no manifest is recorded (the first wave), so do not replace the integrator"), "manifest — means no replacement");
  // Any other exit: nothing.
  assert.ok(line.includes("Any exit other than 0: do nothing and keep watching."), "any other exit: do nothing, keep watching");
  // The read-only exception.
  assert.ok(line.includes("the one exception to reading the manifest only through `conductor.mjs`"), "handoff --check named as the one exception to the conductor.mjs-only read rule");
  // No approval; never judges context.
  assert.ok(line.includes("Replace it without asking the human for approval"), "no human approval asked");
  assert.ok(line.includes("the conductor never judges the integrator's context itself"), "the conductor never judges the integrator's context");
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — the integrator SOP has a rotation section
// ---------------------------------------------------------------------------------------------------------------

test("S2: the served integrator SOP has a Rotation (under a conductor) section directly before Take-over whose steps write the handoff, check it (exit 0 only) and send a rotate report to the conductor's mailbox, in that order", async () => {
  // WHY: the integrator is the only trigger of a rotation, and the conductor replaces it only on a passing
  // handoff check; the integrator therefore writes the handoff, checks it itself and only then asks. Placing the
  // section directly before Take-over keeps the two sides of the hand-over next to each other.
  const { lines, end, section } = await integratorRotation();
  assert.ok(lines[end].startsWith("## Take-over"), "the next level-2 heading after Rotation is ## Take-over");

  // Layout (decision 2): heading, blank, intro, blank, steps 1-3, blank, wave1, blank, retry, blank, launcher, blank.
  assert.deepEqual(section, [
    S["integrator.rotation.heading"],
    "",
    S["integrator.rotation.intro"],
    "",
    S["integrator.rotation.step1"],
    S["integrator.rotation.step2"],
    S["integrator.rotation.step3"],
    "",
    S["integrator.rotation.wave1"],
    "",
    S["integrator.rotation.retry"],
    "",
    S["integrator.rotation.launcher"],
    "",
  ], "the rotation section is exactly the frozen strings in the decided layout");

  // Order and content of the three steps.
  const steps = section.filter((l) => /^\d\. /.test(l));
  assert.equal(steps.length, 3, "three numbered steps");
  assert.ok(steps[0].startsWith("1. ") && steps[0].includes("fanout.mjs handoff <manifest>"), "step 1 writes the handoff");
  assert.ok(steps[1].startsWith("2. ") && steps[1].includes("fanout.mjs handoff --check <manifest>") && steps[1].includes("continue only on exit 0"), "step 2 checks it and continues only on exit 0");
  assert.ok(steps[2].startsWith("3. ") && steps[2].includes("`type: report` to the conductor's mailbox") && steps[2].includes("--type report --re \"rotate <n>\""), "step 3 sends a type: report with re: rotate <n> to the conductor's mailbox");
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — a failed replacement is retried before the human hears of it
// ---------------------------------------------------------------------------------------------------------------

test("S7: the served conductor SOP's Rotation step retries a failed close or a refused open at a later watch expiry, at most 2 more times each, treats integrator gone as expected meanwhile, and tells the human only when retries are used up", async () => {
  // WHY: a window that did not close, or an open refused right after a close, is usually transient; escalating
  // at once would page the human for nothing. While the replacement is unfinished the old window is gone on
  // purpose, so `check`'s integrator gone line must not trigger The integrator gone handling.
  const loop = await conductorLoop();
  const r = rotationAt(loop);
  const bullet = loop[r + 1];
  assert.equal(bullet, S["conductor.rotation.retry"], "the Rotation step's sub-bullet is conductor.rotation.retry verbatim");
  assert.ok(loop[r + 2].startsWith("5. **Last wave**"), "the retry sub-bullet is the Rotation step's only sub-bullet");

  assert.ok(bullet.includes("when `close` reports the window not closed, run `conductor.mjs close` again at a later watch expiry"), "a close leaving the window open is run again at a later watch expiry");
  assert.ok(bullet.includes("when `close` succeeded and `open` is refused, run `conductor.mjs open --manifest <manifest> --wave <n>` again at a later watch expiry"), "an open refused after a successful close is run again at a later watch expiry");
  assert.ok(bullet.includes("each at most 2 more times"), "each retried at most 2 more times");
  assert.ok(bullet.includes("While the replacement is unfinished, an `integrator gone` line from `check` is expected and is not treated as a gone integrator."), "integrator gone is expected while unfinished");
  assert.ok(bullet.includes("Only when the retries are used up, tell the human which step failed."), "the human hears only when retries are used up, with the failed step");
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — no rotation in wave 1
// ---------------------------------------------------------------------------------------------------------------

test("S6: the served integrator SOP's rotation section says to send no rotate in wave 1, since the new integrator could not be opened before the wave's pull request merges", async () => {
  // WHY: `open --manifest` reads the manifest from origin/<target>, which a wave-1 manifest reaches only with
  // that wave's pull request; a wave-1 rotate would be a report the conductor must ignore.
  const { section } = await integratorRotation();
  const hits = section.filter((l) => l === S["integrator.rotation.wave1"]);
  assert.equal(hits.length, 1, "integrator.rotation.wave1 is a paragraph of the rotation section");
  assert.ok(hits[0].startsWith("In wave 1, send no `rotate`"), "no rotate in wave 1");
  assert.ok(hits[0].includes("could not be opened before the wave's pull request merges"), "the reason: not openable before the wave's PR merges");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — the integrator retries, then gives up
// ---------------------------------------------------------------------------------------------------------------

test("S3: the served integrator SOP's rotation section re-runs handoff --check at the next watch expiry, rewrites and re-sends rotate on a non-zero exit, and drops the rotation after two unanswered rotate reports", async () => {
  // WHY: the conductor does nothing on a failing check, so a stale handoff would strand the rotation silently;
  // the integrator re-checks and re-sends. A bounded retry keeps the wave moving: after two reports that did not
  // replace it, the integrator finishes the wave itself.
  const { section } = await integratorRotation();
  const hits = section.filter((l) => l === S["integrator.rotation.retry"]);
  assert.equal(hits.length, 1, "integrator.rotation.retry is a paragraph of the rotation section");
  const p = hits[0];
  inOrder(p, [
    "Still open at your next watch expiry after sending `rotate`",
    "re-run `handoff --check <manifest>`",
    "on a non-zero exit, rewrite the handoff and send `rotate <n>` again",
  ], "integrator retry order");
  assert.ok(p.includes("After two rotate reports that did not replace you, drop the rotation and finish the wave yourself."), "gives up after two unanswered rotate reports");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — the launcher is taken over, not re-dispatched
// ---------------------------------------------------------------------------------------------------------------

test("S4: the served integrator SOP's rotation section says the old launcher run ends with its window and the new integrator re-runs the launcher after Take-over only to take over polling, dispatching no lane again", async () => {
  // WHY: the launcher starts no lane that already has a launch record, so its re-run by the new integrator is
  // safe and needed (the old run died with the old window); the SOP must say so or a new integrator might
  // hand-start lanes a second time.
  const { section } = await integratorRotation();
  const hits = section.filter((l) => l === S["integrator.rotation.launcher"]);
  assert.equal(hits.length, 1, "integrator.rotation.launcher is a paragraph of the rotation section");
  const p = hits[0];
  assert.ok(p.startsWith("Your lane launcher run ends with this window."), "the old launcher run ends with the window");
  assert.ok(p.includes("opened with `接手 <manifest>，開始第 <n> 波次`"), "the new integrator's opening line");
  assert.ok(p.includes("re-runs the launcher after *Take-over* only to take over polling"), "re-run after Take-over only to take over polling");
  assert.ok(p.includes("so no lane is dispatched again"), "no lane dispatched again");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — the served text is adopter-safe
// ---------------------------------------------------------------------------------------------------------------

test("S5: every line this ticket adds or changes in the shipped conductor and integrator SOP files holds no URL, no agc-repo-only path, no bare ticket id and no version label", async () => {
  // WHY: content/** ships to every adopter; a URL, a path that exists only in agc's own repository, a ticket id
  // or a version label is noise (or a dead reference) in an adopter's workspace. The added lines are read from
  // the raw content/ files (what ships), so the check covers the shipped text, not only the spec's strings.
  const loop = await conductorLoop(rawText);
  const r = rotationAt(loop);
  const lw = loop.findIndex((l) => l.startsWith("5. **Last wave**"));
  const { section } = await integratorRotation(rawText);
  const added = [loop[r], loop[r + 1], loop[lw], ...section].filter((l) => l !== "");
  assert.ok(added.length >= 3 + 8, "sanity: the added conductor lines and the rotation section lines were found");
  for (const s of Object.values(S)) assert.ok(added.includes(s), `sanity: shipped text carries the string ${s.slice(0, 40)}…`);

  for (const l of added) {
    assert.ok(!/https?:\/\//.test(l), `no URL: ${l}`);
    assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(l), `no bare ticket id: ${l}`);
    assert.ok(!/\bv\d+\.\d+/.test(l), `no version label: ${l}`);
    const scrubbed = l.split("<agc install>/scripts/").join("");
    for (const p of ["docs/discussions/", "docs/tickets/", "specs/", "tools/", "scripts/"]) {
      assert.ok(!scrubbed.includes(p), `no agc-repo-only path ${p} (scripts/ only as <agc install>/scripts/…): ${l}`);
    }
  }
});
