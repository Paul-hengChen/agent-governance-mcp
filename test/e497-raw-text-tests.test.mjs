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

const SOP_SW =
  "For each file a ticket changes, find the tests that read its raw text and match part of it (a regex, a substring or one line), and list in the allowed paths those whose matched part the ticket changes.";
const SOP_INT =
  "Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too.";
const SOP_TR =
  "For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.";

const SW_HEAD =
  "2. **Check what exists first** — before the first question, read the current code and docs and tell the human what already exists that bears on the request. With no source document, the code and docs are the source.";
const SW_LOOKUP =
  "Keep this survey short; send any deeper fact lookup to a subagent that runs while you ask, and hold back only the questions that depend on its answer.";
const SW_CALLERS =
  "When a ticket changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and list all of them in the ticket's allowed paths; a grep for the changed string alone does not complete this check.";
const SW_RUN = "With a ready diff, run the tests and take the failure list as the answer.";

const IN_HEAD =
  '1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. "Looks unrelated" does not count (§7 read before write). For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket\'s allowed paths; a grep for the changed string alone does not complete this check.';
const IN_GREP_SENTENCE_END = "a grep for the changed string alone does not complete this check.";
const IN_TAIL =
  "With a ready diff, run the tests and take the failure list as the answer. A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.";
const IN_REBASELINE =
  "For a batch lane, the exception is a marked test whose fix is only a re-baseline (agc's `docs/ticket-format.md`, *Batch summary*), that no other lane of the same wave owns, that the lane's forbidden cell does not name exactly and that is not a shared generated file: do not send it back and do not add it to the lane's owned set; write `需要更新基準：<path>` in that lane's scope-cut cell, so the lane names it in an added scenario before its cut. When two lanes of one wave re-baseline the same file, merge them in turn; where the second conflicts on it, have qa redo the re-baseline once on the merged tree. No manifest needs a standing rule of its own for this.";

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

function lineStarting(text, prefix, label) {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `${label}: exactly one served line starts with ${prefix}`);
  return hits[0];
}

test("S1 — spec-workshop step 2 holds sop.sw once, right before the survey sentence", () => {
  const text = served("spec-workshop", "skill-spec-workshop.md");
  const step2 = lineStarting(text, "2. **Check what exists first**", "spec-workshop step 2");
  const E562_SW_MAP_READ = "When the prompt carries an architecture map index, read the section that matches the question before you state how the project works.";
  const E622_SW_STALE = "List in the allowed paths, too, every user document whose text the change makes stale.";
  assert.equal(step2, [SW_HEAD, SOP_SW, SW_LOOKUP, SW_CALLERS, E622_SW_STALE, SW_RUN, E562_SW_MAP_READ].join(" "), "step 2 is the base line with only sop.sw inserted before the survey sentence, one space on each side (and E562's sw.map-read appended after one space at the end, E622's stale-documents sentence before the ready-diff sentence)");
  assert.equal(count(text, SOP_SW), 1, "sop.sw is served exactly once");
  assert.ok(step2.includes(`${SOP_SW} ${SW_LOOKUP}`), "sop.sw sits right before the sentence starting `Keep this survey short`");
  assert.ok(step2.endsWith(` ${SW_LOOKUP} ${SW_CALLERS} ${E622_SW_STALE} ${SW_RUN} ${E562_SW_MAP_READ}`), "step 2 still ends with the lookup, callers and ready-diff sentences (E622's stale-documents sentence before the last), then E562's sw.map-read");
});

test("S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence", () => {
  const text = served("integrator", "skill-integrator.md");
  const step1 = lineStarting(text, "1. **Full file surface per ticket**", "integrator Stage 1 step 1");
  assert.equal(step1, [IN_HEAD, SOP_INT, IN_TAIL, IN_REBASELINE].join(" "), "step 1 is the base line with only sop.int inserted after the grep sentence, one space on each side (and E499's int.rebaseline appended after one space at the end)");
  assert.equal(count(text, SOP_INT), 1, "sop.int is served exactly once");
  assert.ok(step1.includes(`${IN_GREP_SENTENCE_END} ${SOP_INT}`), "sop.int sits right after the grep sentence");
});

test("S3 — ticket-reviewer check 3 ends with sop.tr", () => {
  const text = served("ticket-reviewer", "skill-ticket-reviewer.md");
  const check3 = lineStarting(text, "3. Redo the test-impact check", "ticket-reviewer check 3");
  assert.ok(check3.endsWith(" " + SOP_TR), "sop.tr is appended after one space");
  assert.ok(check3.endsWith(SOP_TR), "check 3 ends with sop.tr");
  assert.equal(count(text, SOP_TR), 1, "sop.tr is served exactly once");
});
