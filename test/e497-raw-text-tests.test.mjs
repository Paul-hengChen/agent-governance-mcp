// Coded by @qa-engineer
// Tests (T-E497-01) for docs/tickets/E497.md S1-S3 (specs/e486-e497-raw-text-tests.md, Copy / Strings sop.sw,
// sop.int, sop.tr).
// WHY: the three test-impact checks (spec-workshop step 2, integrator Stage 1 step 1, ticket-reviewer check 3)
// marked only tests that compare a whole output. A test that reads a changed file's raw text and locks part of it
// with a regex, a substring or one line slipped past all three, and a lane stopped at its cut on such a red test
// outside the ticket's allowed paths. Each check now also finds those raw-text readers and lists the ones whose
// matched part the ticket changes (not every test that reads the file).
// Each test reads the SOP as its registered prompt serves it (what an adopter's session receives). For the
// spec-workshop and ticket-reviewer SOPs, the pre-change line is frozen below as it stood at the cut base; the served
// line must equal it with only the Copy sentence inserted at its anchor. The integrator line is held by its head and
// tail around sop.int (E511d dropped its frozen before-line and the integrator line count; the whole-line comparison
// itself stays, ruling R5).
// S4 (the suite stays green with the re-pins) is the full-suite command, not a test in this file.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const count = (hay, needle) => hay.split(needle).length - 1;

const TMP_DIRS = [];
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

// ---------------------------------------------------------------------------
// Copy / Strings of the ticket, verbatim.
// ---------------------------------------------------------------------------

const SOP_SW =
  "For each file a ticket changes, find the tests that read its raw text and match part of it (a regex, a substring or one line), and list in the allowed paths those whose matched part the ticket changes.";
const SOP_INT =
  "Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too.";
const SOP_TR =
  "For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.";

// ---------------------------------------------------------------------------
// FROZEN pre-change lines (cut base) of the spec-workshop and ticket-reviewer SOPs, and the integrator head/tail,
// split at the insertion anchor.
// ---------------------------------------------------------------------------

// spec-workshop step 2: everything up to the anchor, then the three sentences the step ended with before
// (the lookup sentence, the callers sentence, the ready-diff sentence).
const SW_HEAD =
  "2. **Check what exists first** — before the first question, read the current code and docs and tell the human what already exists that bears on the request. With no source document, the code and docs are the source.";
const SW_LOOKUP =
  "Keep this survey short; send any deeper fact lookup to a subagent that runs while you ask, and hold back only the questions that depend on its answer.";
const SW_CALLERS =
  "When a ticket changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and list all of them in the ticket's allowed paths; a grep for the changed string alone does not complete this check.";
const SW_RUN = "With a ready diff, run the tests and take the failure list as the answer.";
const SW_TAIL = [SW_LOOKUP, SW_CALLERS, SW_RUN].join(" ");
const SW_STEP2_BEFORE =
  "2. **Check what exists first** — before the first question, read the current code and docs and tell the human what already exists that bears on the request. With no source document, the code and docs are the source. Keep this survey short; send any deeper fact lookup to a subagent that runs while you ask, and hold back only the questions that depend on its answer. When a ticket changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and list all of them in the ticket's allowed paths; a grep for the changed string alone does not complete this check. With a ready diff, run the tests and take the failure list as the answer.";

// integrator Stage 1 step 1: up to and including the grep sentence, then the ready-diff and send-back sentences.
const IN_HEAD =
  '1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. "Looks unrelated" does not count (§7 read before write). For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket\'s allowed paths; a grep for the changed string alone does not complete this check.';
const IN_GREP_SENTENCE_END = "a grep for the changed string alone does not complete this check.";
const IN_TAIL =
  "With a ready diff, run the tests and take the failure list as the answer. A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.";
// E499 re-pin (docs/tickets/E499.md int.rebaseline, ruling R5): step 1 now ends with the batch-lane re-baseline
// exception, appended after one space; was [IN_HEAD, SOP_INT, IN_TAIL].
const IN_REBASELINE =
  "For a batch lane, the exception is a marked test whose fix is only a re-baseline (agc's `docs/ticket-format.md`, *Batch summary*), that no other lane of the same wave owns, that the lane's forbidden cell does not name exactly and that is not a shared generated file: do not send it back and do not add it to the lane's owned set; write `需要更新基準：<path>` in that lane's scope-cut cell, so the lane names it in an added scenario before its cut. When two lanes of one wave re-baseline the same file, merge them in turn; where the second conflicts on it, have qa redo the re-baseline once on the merged tree. No manifest needs a standing rule of its own for this.";

// ticket-reviewer check 3: the whole pre-change line; sop.tr is appended after one space.
const TR_CHECK3_BEFORE =
  "3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths.";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** The composed text of the registered prompt `name`, built the way the registered prompt builds it. */
function served(name, skillFile) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  assert.equal(entry.skillFile, skillFile, `the ${name} prompt serves ${skillFile}`);
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), `e497-${name}-`));
  TMP_DIRS.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

/** The one served line starting with `prefix`; fails unless exactly one exists. */
function lineStarting(text, prefix, label) {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `${label}: exactly one served line starts with ${prefix}`);
  return hits[0];
}

// ---------------------------------------------------------------------------
// S1 — spec-workshop step 2
// ---------------------------------------------------------------------------

test("S1 — spec-workshop step 2 holds sop.sw once, right before the survey sentence, and still ends with its three prior sentences", () => {
  // WHY: the workshop is where allowed paths are first written; a raw-text reader it misses stops the lane later.
  assert.equal(SW_STEP2_BEFORE, [SW_HEAD, SW_TAIL].join(" "), "frozen guard: the base line splits at the survey sentence");
  const text = served("spec-workshop", "skill-spec-workshop.md");
  const step2 = lineStarting(text, "2. **Check what exists first**", "spec-workshop step 2");
  // E562 re-baseline: sw.map-read (specs/e562-agent-map-index.md) is appended after one space at the end of step 2.
  const E562_SW_MAP_READ = "When the prompt carries an architecture map index, read the section that matches the question before you state how the project works.";
  // E622 re-baseline (docs/tickets/E622.md change 2): the stale-documents sentence sits between the callers and the
  // ready-diff sentences, one space on each side.
  const E622_SW_STALE = "List in the allowed paths, too, every user document whose text the change makes stale.";
  assert.equal(step2, [SW_HEAD, SOP_SW, SW_LOOKUP, SW_CALLERS, E622_SW_STALE, SW_RUN, E562_SW_MAP_READ].join(" "), "step 2 is the base line with only sop.sw inserted before the survey sentence, one space on each side (and E562's sw.map-read appended after one space at the end, E622's stale-documents sentence before the ready-diff sentence)");
  assert.equal(count(text, SOP_SW), 1, "sop.sw is served exactly once");
  assert.ok(step2.includes(`${SOP_SW} ${SW_LOOKUP}`), "sop.sw sits right before the sentence starting `Keep this survey short`");
  assert.ok(step2.endsWith(` ${SW_LOOKUP} ${SW_CALLERS} ${E622_SW_STALE} ${SW_RUN} ${E562_SW_MAP_READ}`), "step 2 still ends with the lookup, callers and ready-diff sentences (E622's stale-documents sentence before the last), then E562's sw.map-read");
});

// ---------------------------------------------------------------------------
// S2 — integrator Stage 1 step 1
// ---------------------------------------------------------------------------

test("S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence", () => {
  // WHY: Stage 1 is the integrator's last check before lanes start; it must catch the raw-text readers too.
  assert.ok(IN_HEAD.endsWith(IN_GREP_SENTENCE_END), "frozen guard: the head ends with the grep sentence");
  const text = served("integrator", "skill-integrator.md");
  const step1 = lineStarting(text, "1. **Full file surface per ticket**", "integrator Stage 1 step 1");
  assert.equal(step1, [IN_HEAD, SOP_INT, IN_TAIL, IN_REBASELINE].join(" "), "step 1 is the base line with only sop.int inserted after the grep sentence, one space on each side (and E499's int.rebaseline appended after one space at the end)");
  assert.equal(count(text, SOP_INT), 1, "sop.int is served exactly once");
  assert.ok(step1.includes(`${IN_GREP_SENTENCE_END} ${SOP_INT}`), "sop.int sits right after the grep sentence");
});

// ---------------------------------------------------------------------------
// S3 — ticket-reviewer check 3
// ---------------------------------------------------------------------------

test("S3 — ticket-reviewer check 3 ends with sop.tr", () => {
  // WHY: the reviewer redoes the workshop's test-impact check; it must redo the raw-text part as well.
  const text = served("ticket-reviewer", "skill-ticket-reviewer.md");
  const check3 = lineStarting(text, "3. Redo the test-impact check", "ticket-reviewer check 3");
  assert.equal(check3, `${TR_CHECK3_BEFORE} ${SOP_TR}`, "check 3 is the base line with only sop.tr appended after one space");
  assert.ok(check3.endsWith(SOP_TR), "check 3 ends with sop.tr");
  assert.equal(count(text, SOP_TR), 1, "sop.tr is served exactly once");
});
