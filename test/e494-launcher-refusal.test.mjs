// Coded by @qa-engineer
// Test (T-E494-01) for docs/tickets/E494.md S1 (specs/e486-e494-launcher-refusal.md, Copy / Strings sop.refusal).
// S2 is the full suite (command npm test) with the three re-pinned literals in test/e428-tracker-mirror.test.mjs,
// test/e443b-served-text.test.mjs and test/e466-integrator-sop.test.mjs.
// WHY: the Stage 3 launcher paragraph ended with one unconditional sentence (a refused wave stays hand-started).
// It did not tell a run under a conductor from one without, so an integrator under a conductor read it as
// permission to hand out prompts — the work the conductor exists to remove. The ticket replaces that last
// sentence, on the same line, with the conductor rule: without a conductor the hand-start rule is kept; under a
// conductor a refusal stops the integrator, which asks the human through the conductor's mailbox. The rule is SOP
// text only and the edit is in place, so everything before the sentence stays byte-identical and the SOP keeps
// its line count (other tests pin it).
// The served check reads the COMPOSED integrator prompt (what an adopter's integrator receives); the
// byte-identity check reads the content file, because the prompt build rewrites parts of that line (origin tags),
// and "byte-identical to before the change" is a property of the file. The title starts with the scenario id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

// FROZEN: Copy / Strings sop.refusal of docs/tickets/E494.md, verbatim.
const REFUSAL =
  "Without a conductor, a wave it refuses stays hand-started: render and hand out the prompts as above. Under a conductor, a refusal stops you: send its reasons and their fixes to the conductor's mailbox as one `type: question`, change no wave the human approved, never propose or start hand-started lanes, and re-run the launcher once the human answers; hand-start a wave only when the human says so in this session, with a Decisions row decided by `human`.";
// The sentence sop.refusal replaces (the old end of the launcher paragraph).
const OLD_SENTENCE = "A wave it refuses stays hand-started: render and hand out the prompts as above.";
// FROZEN: the Stage 3 `**Render**` line of content/skill-integrator.md before this ticket (lane base 5cf8ff8c),
// byte for byte, up to and including the space before the replaced sentence.
// Re-pinned by E491 (specs/e486-e491-target-branch.md sop.target-rule, ruling R35): only "local `main` is pulled" → "local `<target>` is pulled".
// Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.watch-host): the pr-open watch names the other host's state command (" — on another host, the state command in Stage 6 step 3's host list" after the `gh pr view <number> --json state` parenthesis); was the same text without it.
const BEFORE_PREFIX =
  "**Render**: `node <agc install>/scripts/fanout.mjs render <manifest> <lane> --summary … --reading … --mailbox-root <lanes-root>/_mailbox --base <sha>`<!-- origin:start --> (E177a)<!-- origin:end -->. The dispatch-prompt template is the single copy inside that tool (`PROMPT_TEMPLATE_3B`); do not write prompts by hand and do not keep a second copy. Shared rules live in two layers only — agc's generic `docs/lane-protocol.md` and, when `laneProtocolAddendum` is set in `.current/.config.json`, the repo addendum it names (`render` points the lane at both); the prompt carries lane-specific fields only. **Lane launcher**: when the manifest has the `波次` column and checks 1–3 hold, run `node <agc install>/scripts/lane-launch.mjs <manifest>` as a background process instead of handing out prompts: it starts each batch lane of the current wave in its own terminal window with `render --batch`'s output, at most `laneLaunchLimit` (a `.current/.config.json` key) open at once, lists every lane it leaves unstarted with the reason, and polls until each started lane has sent its final report (a lane report, or the report after a batch stop) or is paused. Re-run it after each `波次`'s pull request has merged and local `<target>` is pulled (Stage 6 step 5), to start the next `波次`. **Under a conductor** — `agc-conductor.json` in the directory `git rev-parse --git-common-dir` prints exists, its `step` is not `done`, and it names this manifest or, for the first wave, the discussion record of your `fan-out` line; its mailbox is the folder `agc-conductor/` beside that file — the conductor opens you with `fan-out <record>` (first wave) or `接手 <manifest>，開始第 <n> 波次` (after *Take-over* passes, run Stage 3 checks 1–3, then start wave `<n>` with the launcher), and you carry the wave through Stage 6 in this session (no `fan-in` line comes). At the moment `waveDoneAt` (`.current/.config.json`) names — the wave's pull request merged (`merged`, the default: after Stage 6 step 6) or opened (`pr-open`: after Stage 6 step 3) — report wave-done to the conductor's mailbox: one `type: report` sent with `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type report --re \"wave-done <n>\" --body …` in the session-report format of agc's generic `docs/lane-protocol.md` §5, its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>`; it replaces the re-run above and Stage 6 step 7's (the next integrator starts the next `波次`). Then watch `<mailbox>/to-integrator.md`: a reply names an unmet fact — fix it and report again; the conductor closes this session once every fact holds. Under `pr-open`, when your launcher run lists lanes waiting on the earlier wave's pull request, watch that pull request (`gh pr view <number> --json state`) — on another host, the state command in Stage 6 step 3's host list; when it merges, run Stage 6 steps 5–6 for it and re-run the launcher — your own wave is not done until those waiting lanes finish. ";
// FROZEN: content/skill-integrator.md line count (test/e410-task-alias-content-tail.test.mjs and others pin it too).
const SOP_LINES = 269;

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e494-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

/** Lines of the `## <name>` section (heading included), up to the next `## ` heading. */
function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The one Stage 3 line that carries the launcher paragraph (the `**Render**` line holding `**Lane launcher**`). */
function launcherLine(lines) {
  const host = section(lines, "Stage 3").filter((l) => l.startsWith("**Render**:") && l.includes("**Lane launcher**:"));
  assert.equal(host.length, 1, "exactly one Stage 3 **Render** line carries the launcher paragraph");
  return host[0];
}

test("S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, the text before it is byte-identical to before the change, and the SOP keeps 269 lines", () => {
  // Sanity on the frozen literals: the Copy is adopter-portable and keeps the no-conductor rule word for word.
  assert.ok(!BARE_TICKET_RE.test(REFUSAL), "sop.refusal carries no bare ticket id (content/** ships to adopters)");
  assert.ok(REFUSAL.startsWith("Without a conductor, " + OLD_SENTENCE.replace(/^A /, "a ")), "sanity: sop.refusal keeps the old hand-start rule for runs without a conductor");
  assert.ok(BEFORE_PREFIX.startsWith("**Render**:") && BEFORE_PREFIX.endsWith("those waiting lanes finish. "), "sanity: the frozen prefix is the whole line up to the replaced sentence");

  // Served text: what an integrator actually reads. The launcher paragraph ends with sop.refusal, once, and the
  // old unconditional sentence is gone.
  const served = composedIntegrator();
  const servedLine = launcherLine(served.split("\n"));
  assert.ok(servedLine.endsWith(" " + REFUSAL), "served launcher paragraph ends with sop.refusal, one space after the previous sentence");
  assert.equal(count(served, REFUSAL), 1, "sop.refusal occurs exactly once in the composed prompt");
  assert.equal(count(served, OLD_SENTENCE), 0, "the old unconditional refused-wave sentence is no longer served");

  // Content file: the same line is the frozen prefix followed by sop.refusal — the text before the sentence is
  // byte-identical to before the change, and nothing follows it on the line.
  const sop = fs.readFileSync(SOP_FILE, "utf-8");
  const lines = sop.split("\n");
  const line = launcherLine(lines);
  assert.ok(line.endsWith(" " + REFUSAL), "content launcher paragraph ends with sop.refusal");
  assert.equal(line.slice(0, line.length - REFUSAL.length), BEFORE_PREFIX, "the text before sop.refusal on the line is byte-identical to before the change");
  assert.equal(line, BEFORE_PREFIX + REFUSAL, "the launcher line is the unchanged prefix plus sop.refusal, in place");
  assert.equal(count(sop, REFUSAL), 1, "sop.refusal occurs exactly once in the content file");
  assert.equal(count(sop, OLD_SENTENCE), 0, "the old unconditional refused-wave sentence is replaced");

  // In place: no line added or removed.
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (the rule is in place, no line added)`);
});
