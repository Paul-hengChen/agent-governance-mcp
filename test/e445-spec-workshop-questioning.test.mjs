// Coded by @qa-engineer
// Tests for specs/e445-spec-workshop-questioning.md (ticket E445): eight questioning rules folded into steps 2-5
// of content/skill-spec-workshop.md, with step headings and step count unchanged. One test per AC1-AC9.
// AC11 is test/context-budget.test.mjs AC21; AC12 is the hygiene run. Anchors are the spec's Copy / Strings rows,
// quoted verbatim.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const SOP = fs.readFileSync(path.join(ROOT, "content", "skill-spec-workshop.md"), "utf-8");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const DESCRIPTION =
  "Spec workshop — turn specs, design sources, issue-tracker items or an idea into dated rulings, ticket files and a wave table, in rounds with the human. Human-started; writes no handoff state.";

// Composed prompt, built once (the way test/e423-spec-workshop.test.mjs builds its bundle).
const SW_BUNDLE = (() => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e445-bundle-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole("skill-spec-workshop.md", DESCRIPTION, ws).messages[0].content.text;
})();

// ---------------------------------------------------------------------------
// Copy / Strings (spec table), verbatim
// ---------------------------------------------------------------------------

const S = {
  lookup:
    "Keep this survey short; send any deeper fact lookup to a subagent that runs while you ask, and hold back only the questions that depend on its answer.",
  facts:
    "Never ask the human a fact the code, docs or tools can answer; look it up. Your recommendation is not a ruling until the human answers it.",
  batch_cap: "at most 4 questions per batch.",
  batch_ready:
    "A question goes in a batch only when every decision it depends on already has a ruling, and no question in a batch depends on another in the same batch.",
  format:
    "Write each question as `Q<n> — <title>: <question>`, then your recommendation on its own line, then a worked example on its own line (a named case, step by step, what breaks under each option).",
  yes: 'Word each question so that "yes" accepts your recommendation; when it cannot be worded so, say so in the question.',
  by_number: "The human may answer by number.",
  // E462 re-pin (sw.reopen): the supersede clause is already in the ruling sentence, so the reopen sentence drops it.
  reopen: "When an answer shows an earlier ruling should change, reopen that question in the next batch.",
  prototype:
    "A question about how something looks or feels is marked `needs prototype` in the record, and its ruling waits until the human has seen one; this role does not build the prototype.",
  prototype_end: "A `needs prototype` question still open when the run ends makes the run end `not ready to cut`.",
  pushback:
    "Before asking for approval, if the human accepted every recommendation unchanged, say so once and ask them to confirm the rulings are theirs; a confirmation continues, and a changed answer is never required.",
};

// Base sentences the ticket keeps verbatim.
const B = {
  step2: "before the first question, read the current code and docs and tell the human what already exists that bears on the request. With no source document, the code and docs are the source.",
  step3: "send design extraction and codebase surveys to subagents; keep their summaries, not the raw dumps.",
  cap: "at most 4 questions per batch",
  example: "(a named case, step by step, what breaks under each option)",
  operator: "Address every question to the operator in this session; a tracker item's author is not here.",
  ruling: "Write each ruling to the record the moment it is made, with its date; a ruling that replaces an earlier one names the one it replaces.",
  // E462 re-pin (sw.done): the done condition also excludes an open `needs prototype` question.
  // E622 re-pin (change 4): the done condition also covers design references and the design file.
  done: "the work is ready to cut when every scenario has one verification, every device-or-person scenario is marked, every conflict between sources has a ruling, no `needs prototype` question is open, every design reference has been fetched and exported or ruled ignorable by the human, and, when the work has a design source, the design file is written and every row of its `## Visual Baselines` traces to a ruling.",
  verification:
    "Verification is one of: automated test, command, device-or-person; a ticket with any device-or-person scenario sets `needs device or person: yes`.",
  // E622 re-pin (change 5): a design-tool file, named by class (the key name is kept).
  figma: "Each divergence between a design-tool file and a prototype is a conflict.",
};

const HEADINGS = [
  "1. **Entry check**",
  "2. **Check what exists first**",
  "3. **Delegate bulk reading**",
  "4. **Ask in batches, record as you go**",
  "5. **Done condition**",
  "6. **End without filing**",
];

// Text from `start` up to (not including) `end`; asserts both anchors exist so a drift fails loudly.
function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: start anchor missing: ${start}`);
  const j = end === null ? text.length : text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: end anchor missing: ${end}`);
  return text.slice(i, j);
}
const step = (text, n) => between(text, HEADINGS[n - 1], n < 6 ? HEADINGS[n] : "## Short form", `step ${n}`);

// Asserts each needle is present in `text` and appears in the given order.
function assertOrder(text, needles, label) {
  let last = -1;
  for (const n of needles) {
    const i = text.indexOf(n);
    assert.ok(i !== -1, `${label}: missing: ${n}`);
    assert.ok(i > last, `${label}: out of order: ${n}`);
    last = i;
  }
}

// ---------------------------------------------------------------------------
// AC1 — headings, step count, short form
// ---------------------------------------------------------------------------

test("AC1: six step headings in the composed prompt, exactly six numbered steps", () => {
  // WHY: the rules fold INTO the existing steps; a new or renamed step changes the role's contract for every adopter.
  for (const h of HEADINGS) assert.ok(SW_BUNDLE.includes(h), `composed prompt missing heading: ${h}`);
  const stepsSpan = between(SOP, "## Steps", "## Short form", "steps span");
  assert.equal((stepsSpan.match(/^\d\. \*\*/gm) || []).length, 6, "exactly six numbered steps under ## Steps");
});

// ---------------------------------------------------------------------------
// AC2-AC6 — step 4
// ---------------------------------------------------------------------------

test("AC2: step 4 keeps the 4-question cap and admits only askable, mutually independent questions to a batch", () => {
  // WHY: a question whose premise is another open question in the same batch gets answered before its premise is ruled.
  const s4 = step(SOP, 4);
  assert.ok(s4.includes(B.cap), "cap kept: at most 4 questions per batch");
  assert.ok(s4.startsWith(`${HEADINGS[3]} — ${S.batch_cap} `), "sw.batch_cap opens step 4 after the heading dash and ends its sentence");
  assertOrder(s4, [S.batch_cap, S.batch_ready], "step 4");
});

test("AC3: step 4 sets the `Q<n> — <title>: <question>` format, recommendation and example on own lines, answer by number", () => {
  // WHY: a fixed, numbered format lets the human answer a whole batch by number instead of quoting questions back.
  const s4 = step(SOP, 4);
  assert.ok(s4.includes(S.format), "sw.format verbatim");
  assert.ok(s4.includes(B.example), "worked-example definition kept verbatim");
  assert.ok(s4.includes(S.by_number), "sw.by_number verbatim");
  assert.ok(!s4.includes("each with your recommendation and a worked example"), "the base clause sw.format replaces is gone");
  assertOrder(s4, [S.batch_ready, S.format, S.by_number], "step 4");
});

test("AC4: step 4 words each question so \"yes\" accepts the recommendation, and says so when it cannot", () => {
  // WHY: "yes" = accept keeps a batch answerable in one short reply; the stated exception stops a silent misread.
  const s4 = step(SOP, 4);
  assert.ok(s4.includes(S.yes), "sw.yes verbatim (straight double quotes around yes)");
  assertOrder(s4, [S.format, S.yes, S.by_number], "step 4");
});

test("AC5: step 4 keeps the dated/replacing ruling sentence and follows it with a separate reopen sentence", () => {
  // WHY: reopening an earlier ruling must leave an audit trail — the new ruling names the one it replaces.
  const s4 = step(SOP, 4);
  assert.ok(s4.includes(B.ruling), "base ruling sentence verbatim");
  assert.ok(s4.includes(`${B.ruling} ${S.reopen}`), "sw.reopen is a separate sentence directly after the ruling sentence");
  assertOrder(s4, [S.by_number, B.operator, B.ruling, S.reopen], "step 4");
});

test("AC6: step 4 marks look-and-feel questions `needs prototype`, defers them, builds none, and ends `not ready to cut` if open", () => {
  // WHY: talk cannot settle how something looks; without the mark the question is rephrased round after round.
  const s4 = step(SOP, 4);
  assert.ok(s4.includes(S.prototype), "sw.prototype verbatim");
  assert.ok(s4.includes(S.prototype_end), "sw.prototype_end verbatim");
  assertOrder(s4, [S.reopen, S.prototype, S.prototype_end], "step 4");
  assert.ok(s4.trimEnd().endsWith(S.prototype_end), "sw.prototype_end is the last sentence of step 4");
});

// ---------------------------------------------------------------------------
// AC7-AC9 — steps 2, 3, 5
// ---------------------------------------------------------------------------

test("AC7: step 2 keeps the survey before the first question, then keeps it short with parallel lookups", () => {
  // WHY: the up-front survey stays; deeper lookups run alongside the questions so only dependent questions wait.
  const s2 = step(SOP, 2);
  assert.ok(s2.includes(B.step2), "step 2 base text verbatim");
  assert.ok(s2.includes(S.lookup), "sw.lookup verbatim");
  assert.ok(s2.indexOf(S.lookup) >= s2.indexOf(B.step2) + B.step2.length, "sw.lookup follows the base text");
});

test("AC8: step 3 keeps delegated bulk reading, then never asks a lookup-able fact and treats a recommendation as no ruling", () => {
  // WHY: the record must hold only decisions the human made, not facts or the agent's own recommendations.
  const s3 = step(SOP, 3);
  assert.ok(s3.includes(B.step3), "step 3 base text verbatim");
  assert.ok(s3.includes(S.facts), "sw.facts verbatim");
  assert.ok(s3.indexOf(S.facts) >= s3.indexOf(B.step3) + B.step3.length, "sw.facts follows the base text");
});

test("AC9: step 5 keeps its three base sentences in order, then the one-time accept-all reminder", () => {
  // WHY: the reminder confirms the rulings are the human's own without changing when the run is done.
  const s5 = step(SOP, 5);
  assertOrder(s5, [B.done, B.verification, B.figma, S.pushback], "step 5");
  assert.ok(s5.trimEnd().endsWith(S.pushback), "sw.pushback is appended at the end of step 5");
});
