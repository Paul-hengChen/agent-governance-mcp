// Coded by @qa-engineer
// Tests (T-E621-01) for docs/tickets/E621.md S1 to S3 (specs/e621-conductor-sop.md, Copy / Strings sop.tool-calls,
// sop.loop-3-facts, sop.handover-line). S4 (the full suite) is a command: `node scripts/test-lock.mjs -- npm test`.
//
// WHY (S1): the conductor reads `.current/.config.json` only through `conductor.mjs`, which never reads
// `laneProtocolAddendum`; a Tool calls line that sends it looking for an addendum's call form contradicts the same line.
// One call form, under the install path, is the contract.
// WHY (S2): `conductor.mjs wave-done` checks four facts (the report's first item, the manifest's `target:` line, the
// `waveDoneAt` pull-request fact, `fanout.mjs handoff --check`); a conductor told of only two cannot tell the integrator
// what an unmet-fact reply refers to. The SOP lists all four, in the order the script checks them.
// WHY (S3): a fresh conductor is started with one line and no explanation; the SOP must say what that line means (the
// wave just closed) and that it names no mode: start at Loop step 1, where `state` shows `wave-closed`.
//
// Both the raw SOP file and the served `conductor` prompt are checked: the served text is what the agent receives.
// Anchored on line prefixes and section headings only, never line numbers. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const PLACEHOLDER = "<agc install>";
const DESCRIPTION =
  "Conductor — open a fresh integrator session for each wave of an approved fan-out manifest, check its wave-done report, close it. Human-started; writes no handoff state.";

// Exact target text, docs/tickets/E621.md Context items 1–3.
const TOOL_CALLS_HEAD =
  "**Tool calls**: `node <agc install>/scripts/conductor.mjs <command>`, where `<agc install>` is the directory agc is installed in. The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`. **Where it reads**: ";
const SAME_HOLDS = "The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`.";
const STEP3_SENTENCE =
  "It checks that the report's first item reads `- 做了什麼：wave <n> of <manifest>, pull request #<number>[, #<number>…]` for this run's wave and, once one is recorded, its manifest; that the manifest's `target:` line names the run's target branch (`main` when the line is absent); the facts `waveDoneAt` in `.current/.config.json` names — every pull request of the wave has merged (`merged`, the default) or is open (`pr-open`); and that `fanout.mjs handoff --check <manifest>` exits 0.";
const HANDOVER_PREFIX =
  "- The fresh conductor is started with the line `接手調節 <manifest>，第 <n> 波次已關閉`, `<n>` being the wave just closed; it names no mode to choose: start at *Loop* step 1, where `state` shows step `wave-closed`. A conductor that starts at step `wave-closed` (the fresh one, or one the human opened) runs `conductor.mjs wave-done`: ";

const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const rawSop = () => fs.readFileSync(path.join(ROOT, "content", "skill-conductor.md"), "utf8");

/** The composed `conductor` prompt text as an MCP client receives it. */
async function servedConductor() {
  const { buildPromptForRole } = await imp("dist/prompts/build.js");
  const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e621-sop-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return buildPromptForRole("skill-conductor.md", DESCRIPTION, ws).messages[0].content.text;
}

/** Both texts, the served one with the install placeholder put back so raw-text anchors apply to it too. */
async function bothTexts() {
  const served = await servedConductor();
  assert.ok(!served.includes(PLACEHOLDER), "served prompt: the install placeholder is filled in");
  return [
    ["SOP file", rawSop()],
    ["served prompt", served.split(ROOT).join(PLACEHOLDER)],
  ];
}

const linesStarting = (text, prefix) => text.split("\n").filter((l) => l.startsWith(prefix));

/** The lines of the `## <name>` section (heading excluded), up to the next `## ` heading. */
function h2Section(text, name) {
  const lines = text.split("\n");
  const at = lines.indexOf(`## ${name}`);
  if (at < 0) return undefined;
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end);
}

test("S1 — The Tool calls line gives one call form", async () => {
  for (const [label, text] of await bothTexts()) {
    const lines = linesStarting(text, "**Tool calls**:");
    assert.equal(lines.length, 1, `${label}: exactly one Tool calls line`);
    const line = lines[0];
    assert.ok(!line.includes("laneProtocolAddendum"), `${label}: the Tool calls line holds no laneProtocolAddendum`);
    assert.ok(!/call form/.test(line), `${label}: the Tool calls line holds no "call form"`);
    assert.ok(line.includes("`node <agc install>/scripts/conductor.mjs <command>`"), `${label}: names conductor.mjs under the install path`);
    assert.ok(line.includes(`${SAME_HOLDS} **Where it reads**: `), `${label}: "The same holds for …" is followed on the line by the Where it reads sentence`);
    assert.ok(line.startsWith(TOOL_CALLS_HEAD), `${label}: the Tool calls line reads as ticket Context item 1`);
  }
  // Nowhere in the SOP is the conductor sent to an addendum for a call form.
  assert.ok(!rawSop().includes("laneProtocolAddendum"), "SOP file: no laneProtocolAddendum anywhere");
});

test("S2 — Loop step 3 lists every fact wave-done checks", async () => {
  for (const [label, text] of await bothTexts()) {
    const loop = h2Section(text, "Loop");
    assert.ok(loop, `${label}: has a ## Loop section`);
    const steps = loop.filter((l) => l.startsWith("3. **Wave-done report**"));
    assert.equal(steps.length, 1, `${label}: exactly one Loop step 3`);
    const step = steps[0];
    const order = [
      "the report's first item reads `- 做了什麼：wave <n> of <manifest>, pull request #<number>[, #<number>…]` for this run's wave and, once one is recorded, its manifest",
      "the manifest's `target:` line names the run's target branch (`main` when the line is absent)",
      "the facts `waveDoneAt` in `.current/.config.json` names",
      "`fanout.mjs handoff --check <manifest>` exits 0",
    ];
    let from = 0;
    for (const fact of order) {
      const at = step.indexOf(fact, from);
      assert.ok(at >= 0, `${label}: step 3 names, after the previous fact, ${JSON.stringify(fact)}`);
      from = at + fact.length;
    }
    assert.ok(step.includes(STEP3_SENTENCE), `${label}: step 3 holds the sentence of ticket Context item 2`);
  }
});

test("S3 — The hand-over line is explained", async () => {
  // The quoted line is the one the script sends (conductorTakeoverLine), with its placeholders.
  const { conductorTakeoverLine } = await imp("dist/tools/conductor.js");
  const quoted = conductorTakeoverLine("<manifest>", "<n>");
  assert.equal(quoted, "接手調節 <manifest>，第 <n> 波次已關閉", "the script's takeover line matches the quoted form");

  for (const [label, text] of await bothTexts()) {
    const section = h2Section(text, "Hand-over");
    assert.ok(section, `${label}: has a ## Hand-over section`);
    const lines = section.filter((l) => l.includes(`\`${quoted}\``));
    assert.equal(lines.length, 1, `${label}: one Hand-over line quotes the fresh conductor's start line`);
    const line = lines[0];
    assert.ok(line.includes("`<n>` being the wave just closed"), `${label}: says <n> is the wave just closed`);
    assert.ok(line.includes("start at *Loop* step 1"), `${label}: says to start at Loop step 1`);
    assert.ok(line.includes("`wave-closed`") && line.includes("`conductor.mjs wave-done`"), `${label}: the same line still says a conductor at wave-closed runs conductor.mjs wave-done`);
    assert.ok(line.startsWith(HANDOVER_PREFIX), `${label}: the Hand-over line reads as ticket Context item 3`);
  }
});
