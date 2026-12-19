// Coded by @qa-engineer
// Tests (T-E482-01) for docs/tickets/E482.md S1 (specs/e480-e482-integrator-test-impact.md, Copy / Strings
// in.s1.anchor, in.s1.find, in.s1.run, in.s1.back).
// WHY: in Stage 1 the integrator found each ticket's file surface, and the existing tests a lane may break, by
// grepping the paths and strings the ticket names. A test that compares a whole output (a frozen hash, a golden
// fixture, a byte-for-byte parity) never contains the changed string, so the grep missed it, and two batch lanes
// stopped after approval on a red test outside their allowed paths. Stage 1 step 1 now tells the integrator to
// find the tests that read each changed file (or call the function that serves it), mark the whole-output
// comparers, check each is in the ticket's allowed paths, treat a string grep as not enough, take a real test run's
// failure list as the answer once a diff is ready, and send a missing path back to the ticket's author before
// Stage 2 rather than editing the ticket itself (the step 4 rule).
// S1 reads the COMPOSED `integrator` prompt (what an adopter's session receives) plus the raw SOP file for the
// placement contract (step 1's sentences on one line). Each step is found by its own text, never by a line index,
// so an unrelated edit elsewhere in the SOP does not turn this test red. S2 (existing guarantees) is the full suite run, not a test in this file: see
// qa_reports/tests_e480-e482-integrator-test-impact.md.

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

// ---------------------------------------------------------------------------
// FROZEN Copy / Strings of specs/e480-e482-integrator-test-impact.md, verbatim.
// ---------------------------------------------------------------------------

// in.s1.anchor — current Stage 1 step 1 text (kept; the three inserts follow it on the same line).
const ANCHOR =
  '1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. "Looks unrelated" does not count (§7 read before write).';
// in.s1.find
const FIND =
  "For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket's allowed paths; a grep for the changed string alone does not complete this check.";
// in.s1.run
const RUN = "With a ready diff, run the tests and take the failure list as the answer.";
// in.s1.back
const BACK =
  "A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.";
// E497 re-pin: sop.int (raw-text test-impact sentence) joins step 1 between in.s1.find and in.s1.run; was [ANCHOR, FIND, RUN, BACK].
// E499 re-pin (docs/tickets/E499.md int.rebaseline, a re-baseline): the batch-lane re-baseline exception is appended after
// one space at the end of step 1; was [ANCHOR, FIND, sop.int, RUN, BACK].
const INT_REBASELINE =
  "For a batch lane, the exception is a marked test whose fix is only a re-baseline (agc's `docs/ticket-format.md`, *Batch summary*), that no other lane of the same wave owns, that the lane's forbidden cell does not name exactly and that is not a shared generated file: do not send it back and do not add it to the lane's owned set; write `需要更新基準：<path>` in that lane's scope-cut cell, so the lane names it in an added scenario before its cut. When two lanes of one wave re-baseline the same file, merge them in turn; where the second conflicts on it, have qa redo the re-baseline once on the merged tree. No manifest needs a standing rule of its own for this.";
const STEP1_LINE = [ANCHOR, FIND, "Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too.", RUN, BACK, INT_REBASELINE].join(" ");

// Stage 1 step 1 and step 4 are found by their own text (the numbered-step prefix and bold label).
const STEP1_PREFIX = "1. **Full file surface per ticket**";
const STEP4_PREFIX = "4. **On conflict**";
// The rule in.s1.back points at: Stage 1 step 4 sends a ticket change back and never lets the integrator edit it.
// E620 re-pin (docs/tickets/E620.md change 14): a ticket change goes back to the human, who reopens spec-workshop; was "goes back to PM or to the human".
const STEP4_RULES = ["goes back to the human, who reopens spec-workshop", "you never edit a ticket yourself"];

// Served-text rules (the new sentences ship to every adopter). Same repo-only patterns as the spec-workshop
// served-text scan, plus a bare ticket id and a URL.
const REPO_ONLY = [
  /(?<![\w<>/-])specs\/(?!<)/,
  /(?<![\w<>/-])research\//,
  /docs\/discussion-/,
  /docs\/backlog\.md/,
  /(?<!<agc install>\/)(?<![\w/-])(?:tools|gates)\/[\w-]+\.ts/,
  /(?<!<agc install>\/)(?<![\w/-])scripts\/[\w-]+\.mjs/,
  /(?<!<agc install>\/)docs\/ticket-format\.md/,
  /(?<!<agc install>\/)templates\/ticket\.md/,
  /(?<![\w/-])test\/[\w./-]+/,
  /(?<![\w/-])content\/[\w./-]+/,
];
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;
const URL_RE = /https?:\/\//;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

/** The composed text of the registered `integrator` prompt, built the way the registered prompt builds it. */
function servedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e482-integrator-"));
  TMP_DIRS.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}
const rawSop = () => fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf-8");

/** The lines of the `## Stage 1 — …` section, heading excluded, up to the next `## ` heading. */
function stage1Lines(text) {
  const ls = text.split("\n");
  const i = ls.findIndex((l) => l.startsWith("## Stage 1 "));
  assert.ok(i >= 0, "the SOP has a Stage 1 section");
  let j = i + 1;
  while (j < ls.length && !ls[j].startsWith("## ")) j++;
  return ls.slice(i + 1, j);
}

test("S1 — Stage 1 finds the tests that compare a changed output whole: step 1 finds the tests that read each changed file or call the function that serves it, marks whole-output comparers, checks each is in the allowed paths, says a string grep alone does not complete the check, takes a real test run's failure list with a ready diff, and sends a missing path back to the ticket's author before Stage 2", () => {
  // Placement contract on the raw file: the three sentences sit on step 1's own line.
  const raw = rawSop();
  assert.equal(count(raw, "\n" + STEP1_LINE + "\n"), 1, "the raw SOP's Stage 1 step 1 line is in.s1.anchor + find + run + back, one space apart, ending the line");

  // The composed prompt (what an adopter receives).
  const text = servedIntegrator();
  const stage1 = stage1Lines(text);
  const steps = stage1.filter((l) => /^\d+\. /.test(l));
  assert.deepEqual(steps.map((l) => l.split(".")[0]), ["1", "2", "3", "4", "5", "6"], "Stage 1 keeps exactly six numbered steps");
  const step1 = steps.filter((l) => l.startsWith(STEP1_PREFIX));
  assert.equal(step1.length, 1, "Stage 1 has exactly one step 1 Full file surface per ticket");
  const servedLine = fillInstallRoot(STEP1_LINE);
  assert.equal(step1[0], servedLine, "served Stage 1 step 1 is the anchor, then in.s1.find, in.s1.run, in.s1.back, joined by one space");
  const step4 = steps.filter((l) => l.startsWith(STEP4_PREFIX));
  assert.equal(step4.length, 1, "Stage 1 has exactly one step 4 On conflict");
  for (const rule of STEP4_RULES) {
    assert.ok(step4[0].includes(rule), `Stage 1 step 4 (the rule in.s1.back points at) still holds: ${rule}`);
  }
  for (const [id, s] of [["in.s1.find", FIND], ["in.s1.run", RUN], ["in.s1.back", BACK]]) {
    assert.equal(count(text, s), 1, `${id} is served exactly once`);
  }
  const line = step1[0];
  assert.ok(line.indexOf(ANCHOR) === 0 && line.indexOf(FIND) > ANCHOR.length && line.indexOf(RUN) > line.indexOf(FIND) && line.indexOf(BACK) > line.indexOf(RUN), "order: anchor, find, run, back");

  // Scenario mapping, one assertion per S1 bullet.
  assert.ok(line.includes("For each file a ticket changes, find the tests that read it or call the function that serves it"), "S1: for each changed file, find the tests that read it or call the function that serves it");
  assert.ok(line.includes("mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash)"), "S1: mark whole-output comparers (equality, deep equality, golden file, parity, frozen hash)");
  assert.ok(line.includes("check that each marked test is in the ticket's allowed paths"), "S1: check each marked test is in the ticket's allowed paths");
  assert.ok(line.includes("a grep for the changed string alone does not complete this check"), "S1: a grep for the changed string alone does not complete the check");
  assert.ok(line.includes("With a ready diff, run the tests and take the failure list as the answer."), "S1: with a ready diff, a real test run is made and its failure list is the answer");
  assert.ok(line.includes("A marked test missing from the allowed paths goes back to the ticket's author before Stage 2"), "S1: a missing marked test goes back to the ticket's author before Stage 2");
  assert.ok(line.includes("you never edit the ticket yourself"), "S1: never edited into the ticket by the integrator");

  // Served-text rules on the three new sentences.
  for (const [id, s] of [["in.s1.find", FIND], ["in.s1.run", RUN], ["in.s1.back", BACK]]) {
    for (const re of REPO_ONLY) assert.ok(!re.test(s), `${id}: names no repository-only path (${re})`);
    assert.ok(!BARE_TICKET_RE.test(s), `${id}: carries no bare ticket id`);
    assert.ok(!URL_RE.test(s), `${id}: carries no URL`);
  }
});
