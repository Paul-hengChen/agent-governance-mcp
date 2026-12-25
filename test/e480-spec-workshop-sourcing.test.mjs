import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildPromptForRole, stripRationale, stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const SOP = fs.readFileSync(path.join(ROOT, "content", "skill-spec-workshop.md"), "utf-8");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const DESCRIPTION =
  "Spec workshop — turn specs, design sources, issue-tracker items or an idea into dated rulings, ticket files and a wave table, in rounds with the human. Human-started; writes no handoff state.";

const AGC_INSTALL_STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standInInstall = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join(AGC_INSTALL_STAND_IN), text);
const standInPlaceholder = (text) => text.split("<agc install>").join(AGC_INSTALL_STAND_IN);

const SW_SERVED = (() => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e480-bundle-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return standInInstall(buildPromptForRole("skill-spec-workshop.md", DESCRIPTION, ws).messages[0].content.text);
})();

const COPY = {
  s2Anchor:
    "Keep this survey short; send any deeper fact lookup to a subagent that runs while you ask, and hold back only the questions that depend on its answer.",
  s2Callers:
    "When a ticket changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and list all of them in the ticket's allowed paths; a grep for the changed string alone does not complete this check.",
  s2Run: "With a ready diff, run the tests and take the failure list as the answer.",
  s1Anchor: "The human may answer by number.",
  s1Source:
    "Each current-state fact in a question, its recommendation or its example carries a `file:line` or a command that was run; a fact with no source is looked up before it goes into a question, never guessed.",
  s1ScopeAnchor: "When an answer shows an earlier ruling should change, reopen that question in the next batch.",
  s1Scope: "When a ruling widens the scope, check the new scope again before the next batch.",
  s5Anchor: "Each divergence between a design-tool file and a prototype is a conflict.",
  s5Checkers:
    "Before asking for approval, run every checker the next reader of your outputs runs and take its result as the answer: `node <agc install>/scripts/check-tickets.mjs <ticket files>` on the ticket files and `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>` on the wave table, with a trial manifest when none exists; a trial manifest is scratch work, never committed.",
  shortWas:
    "For a small, clear tracker item: read it, check the code, write its scenarios and their verifications, ask for one confirmation, then write the ticket file.",
  short:
    "For a small, clear tracker item: read it, check the code, find the tests that compare any output it changes as step 2 requires, write the ticket file with its scenarios and their verifications, and a wave table in the record, one row per ticket, run the checks of step 5, then ask for one confirmation, which approves both; when the human declines, delete the ticket file.",
};

const BASE = {
  operator: "Address every question to the operator in this session; a tracker item's author is not here.",
  prototype:
    "A question about how something looks or feels is marked `needs prototype` in the record, and its ruling waits until the human has seen one; this role does not build the prototype.",
  prototypeEnd: "A `needs prototype` question still open when the run ends makes the run end `not ready to cut`.",
  pushback:
    "Before asking for approval, if the human accepted every recommendation unchanged, say so once and ask them to confirm the rulings are theirs; a confirmation continues, and a changed answer is never required.",
  shortRest: "Anything unclear, an item that needs a split, or an item with any design source goes back to the full steps.",
};

const NEW_SENTENCES = [COPY.s2Callers, COPY.s2Run, COPY.s1Source, COPY.s1Scope, COPY.s5Checkers, COPY.short];

const HEADINGS = [
  "1. **Entry check**",
  "2. **Check what exists first**",
  "3. **Delegate bulk reading**",
  "4. **Ask in batches, record as you go**",
  "5. **Done condition**",
  "6. **End without filing**",
];

function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: start anchor missing: ${start}`);
  const j = end === null ? text.length : text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: end anchor missing: ${end}`);
  return text.slice(i, j);
}
const step = (text, n) => between(text, HEADINGS[n - 1], n < 6 ? HEADINGS[n] : "## Short form", `step ${n}`);
const shortForm = (text) => between(text, "## Short form", "## Outputs", "short form");
const served = (s) => standInPlaceholder(s);

test("S1: served step 4 requires a `file:line` or a run command for every current-state fact, looks up unsourced facts, and rechecks a widened scope", () => {
  const s4 = step(SW_SERVED, 4);
  assert.ok(s4.includes(`${COPY.s1Anchor} ${COPY.s1Source} ${BASE.operator}`), "sw.s1.source sits directly after the answer-by-number sentence and before the operator sentence");
  assert.ok(s4.includes(`${COPY.s1ScopeAnchor} ${COPY.s1Scope} ${BASE.prototype}`), "sw.s1.scope sits directly after the reopen sentence and before the `needs prototype` sentences");
  assert.ok(s4.trimEnd().endsWith(BASE.prototypeEnd), "step 4 still ends with the `needs prototype` sentence");
  assert.equal(SW_SERVED.split(COPY.s1Source).length - 1, 1, "the source rule is served exactly once");
  assert.equal(SW_SERVED.split(COPY.s1Scope).length - 1, 1, "the widened-scope rule is served exactly once");
});

test("S2: served step 2 requires finding the tests that compare a changed output whole, listing them in allowed paths, and a real test run on a ready diff", () => {
  const s2 = step(SW_SERVED, 2);
  const E562_SW_MAP_READ = "When the prompt carries an architecture map index, read the section that matches the question before you state how the project works.";
  const E622_SW_STALE = "List in the allowed paths, too, every user document whose text the change makes stale.";
  assert.ok(s2.trimEnd().endsWith(`${COPY.s2Anchor} ${COPY.s2Callers} ${E622_SW_STALE} ${COPY.s2Run} ${E562_SW_MAP_READ}`), "step 2 ends: lookup sentence, sw.s2.callers, E622's stale-documents sentence, sw.s2.run, then E562's sw.map-read, one space apart");
  assert.ok(COPY.s2Callers.includes("a grep for the changed string alone does not complete this check"), "sanity: the grep-is-not-enough clause is in the Copy");
  assert.equal(SW_SERVED.split(COPY.s2Callers).length - 1, 1, "the callers rule is served exactly once");
  assert.equal(SW_SERVED.split(COPY.s2Run).length - 1, 1, "the ready-diff rule is served exactly once");
});

test("S3: served short form also requires finding the tests that compare a changed output, as step 2 does", () => {
  const sf = shortForm(SW_SERVED);
  assert.equal(sf, `## Short form\n\n${COPY.short} ${BASE.shortRest}\n\n`, "short form is sw.short followed by its unchanged remaining sentences");
  assert.ok(!sf.includes(COPY.shortWas), "the old first sentence is gone");
});

test("S5: served step 5 runs the ticket checker and the fan-out wave checker (trial manifest, never committed) before asking for approval", () => {
  const s5 = step(SW_SERVED, 5);
  assert.ok(s5.includes(`${COPY.s5Anchor} ${served(COPY.s5Checkers)} ${BASE.pushback}`), "sw.s5.checkers sits after the Figma sentence and directly before the closing accept-all sentence");
  assert.ok(s5.trimEnd().endsWith(BASE.pushback), "the accept-all sentence stays the closing sentence of step 5");
  assert.ok(s5.includes(`\`node ${AGC_INSTALL_STAND_IN}/scripts/check-tickets.mjs <ticket files>\``), "ticket checker named by its install path");
  assert.ok(s5.includes(`\`node ${AGC_INSTALL_STAND_IN}/scripts/fanout.mjs waves <manifest> <wave-table file>\``), "wave checker named by its install path");
  assert.ok(!SW_SERVED.includes("<agc install>/scripts/"), "the composed prompt resolves the `<agc install>` placeholder");
});

test("E480 structure: the SOP keeps exactly six numbered steps, served in order, and the raw file carries every new sentence once", () => {
  const stepsSpan = between(SOP, "## Steps", "## Short form", "steps span");
  assert.equal((stepsSpan.match(/^\d\. \*\*/gm) || []).length, 6, "exactly six numbered steps in the raw SOP");
  const servedSpan = between(SW_SERVED, "## Steps", "## Short form", "served steps span");
  assert.equal((servedSpan.match(/^\d\. \*\*/gm) || []).length, 6, "exactly six numbered steps in the composed prompt");
  let last = -1;
  for (const h of HEADINGS) {
    const i = servedSpan.indexOf(h);
    assert.ok(i > last, `heading in order: ${h}`);
    last = i;
  }
  for (const s of NEW_SENTENCES) assert.equal(SOP.split(s).length - 1, 1, `raw SOP carries once: ${s.slice(0, 60)}`);
});

const REPO_ONLY = [
  /(?<![\w<>/-])specs\/(?!<)/,
  /(?<![\w<>/-])research\//,
  /docs\/discussion-/,
  /docs\/backlog\.md/,
  /(?<!<agc install>\/)(?<![\w/-])(?:tools|gates)\/[\w-]+\.ts/,
  /(?<!<agc install>\/)(?<![\w/-])scripts\/[\w-]+\.mjs/,
  /(?<!<agc install>\/)docs\/ticket-format\.md/,
  /(?<!<agc install>\/)templates\/ticket\.md/,
  /\bE\d{3}\b/,
];

test("E480 served-text scan: the new sentences, as served, name no repository-only path, no bare ticket id and no URL", () => {
  const view = stripRationale(stripOriginTags(SOP));
  for (const s of NEW_SENTENCES) {
    assert.ok(view.includes(s), `dispatch view carries: ${s.slice(0, 60)}`);
    assert.ok(SW_SERVED.includes(served(s)), `composed prompt carries: ${s.slice(0, 60)}`);
    for (const re of REPO_ONLY) assert.ok(!re.test(s), `${re} matched: ${s.slice(0, 120)}`);
    assert.ok(!/\bE\d{3}\b/.test(s), `bare ticket id in: ${s.slice(0, 120)}`);
    assert.ok(!/:\/\/|\bwww\./i.test(s), `URL in: ${s.slice(0, 120)}`);
  }
});
