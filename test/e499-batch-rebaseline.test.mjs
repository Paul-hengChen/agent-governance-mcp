import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const count = (hay, needle) => hay.split(needle).length - 1;
function onlyLine(text, prefix, label) {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `${label}: exactly one line starts with ${JSON.stringify(prefix.slice(0, 40))}`);
  return hits[0];
}

const INT_REBASELINE =
  "For a batch lane, the exception is a marked test whose fix is only a re-baseline (agc's `docs/ticket-format.md`, *Batch summary*), that no other lane of the same wave owns, that the lane's forbidden cell does not name exactly and that is not a shared generated file: do not send it back and do not add it to the lane's owned set; write `需要更新基準：<path>` in that lane's scope-cut cell, so the lane names it in an added scenario before its cut. When two lanes of one wave re-baseline the same file, merge them in turn; where the second conflicts on it, have qa redo the re-baseline once on the merged tree. No manifest needs a standing rule of its own for this.";
const PM_REBASELINE =
  "When the cut names a test that only needs a re-baseline (`<agc install>/docs/ticket-format.md`, *Batch summary*: a `需要更新基準` note the integrator writes in the lane's scope-cut cell, or a red test you find), first add a scenario under `## Added during build` that names its full path in backticks, then run `check --cut`.";
const CR_REBASELINE =
  "A file the lane changed outside its ticket's allowed paths that an added scenario names (the fan-out check lists these as re-baselines) passes only when it is a test, fixture or golden file, all three conditions of the ticket format's re-baseline exception hold, and it is not a shared generated file; otherwise it is a `required` finding.";
const CONST_CUT_OLD = "(every file the cut names is in that row's owned set)";
const CONST_CUT = "(every file the cut names is in that row's owned set or is reported as a re-baseline)";

const INT_STEP1_BEFORE =
  "1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. \"Looks unrelated\" does not count (§7 read before write). For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket's allowed paths; a grep for the changed string alone does not complete this check. Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too. With a ready diff, run the tests and take the failure list as the answer. A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.";
const INT_STEP4 =
  "4. **On conflict**: re-assign a file between lanes and write it in the manifest; anything that changes a ticket (split, scope) goes back to the human, who reopens spec-workshop — you never edit a ticket yourself; split-off wiring goes to the manifest's after-integration section.";
const PM_CUT_BEFORE =
  "- **Cut** — MANDATORY in a fan-out lane (branch `feat/<lane>-…` and the branch's `specs/fanout-<id>.md` has this lane's row), otherwise optional: the Cut-Approval inline cut table verbatim (exact header below the Gate Summary), one row per ticket. Every `touches` cell lists backtick-quoted repo paths, tokenized like the manifest's `擁有` cell (a span is a path when it contains `/` or ends in an extension; a span with neither is also a path when the repository tracks a root file of exactly that name); a glob only when byte-identical to a token in the lane row's `擁有` cell; `—` for a ticket that writes only governance bookkeeping.";
const CR_STEP4_BEFORE =
  "4. **Review the tests** against the ticket scenarios: every automatable scenario has one test, on the public interface, whose assertion fails if the scenario's outcome is wrong. A missing scenario, a loose assertion (would pass on a wrong result) or a test of internals is a `required` finding and a rejection reason (test defect). A case no scenario covers that extends behaviour the ticket or existing code already decides is a test defect too (qa-engineer appends it under `## Added during build` and tests it); one that decides new behaviour is a scenario defect. An appended scenario without its `Added:` line or its verification line is a test defect. Accept the open interface details in `qa_reports/tests_<feature>.md` unless one contradicts a scenario or an existing interface. Role guide checks: run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none; if it lists none, skip this.";

test("S3 — The integrator notes the test in the scope cut instead of sending it back: Stage 1 step 1 ends with int.rebaseline and step 4 is unchanged", () => {
  const sop = read("content/skill-integrator.md");
  const step1 = onlyLine(sop, "1. **Full file surface per ticket**", "integrator Stage 1 step 1");
  assert.equal(step1, `${INT_STEP1_BEFORE} ${INT_REBASELINE}`, "step 1 is the cut-base line with int.rebaseline appended after one space");
  assert.equal(count(sop, INT_REBASELINE), 1, "int.rebaseline appears once");
  const step4 = onlyLine(sop, "4. **On conflict**", "integrator Stage 1 step 4");
  assert.equal(step4, INT_STEP4, "Stage 1 step 4 is byte-unchanged");
});

test("S4 — The PM adds the scenario before the cut check: the Spec Schema **Cut** bullet ends with pm.rebaseline", () => {
  const sop = read("content/skill-pm.md");
  const cut = onlyLine(sop, "- **Cut** — ", "Spec Schema Cut bullet");
  assert.equal(cut, `${PM_CUT_BEFORE} ${PM_REBASELINE}`, "the Cut bullet is the cut-base bullet with pm.rebaseline appended after one space");
  assert.equal(count(sop, PM_REBASELINE), 1, "pm.rebaseline appears once");
});

test("S5 — The code reviewer checks the three conditions: step 4 ends with cr.rebaseline and step 4a follows it directly", () => {
  const sop = read("content/skill-code-reviewer.md");
  const ls = sop.split("\n");
  const step4 = onlyLine(sop, "4. **Review the tests**", "code-reviewer step 4");
  assert.equal(step4, `${CR_STEP4_BEFORE} ${CR_REBASELINE}`, "step 4 is the cut-base line with cr.rebaseline appended after one space");
  assert.equal(count(sop, CR_REBASELINE), 1, "cr.rebaseline appears once");
  assert.ok(ls[ls.indexOf(step4) + 1].startsWith("4a. **Named tests**"), "step 4a follows step 4 directly");
});

test("S6 — The Manifest tier condition matches the tool: condition (3) reads const.cut", () => {
  const frag = read("content/const-08-chain-31-mid.md");
  const line = onlyLine(frag, "  - **Manifest tier**", "Manifest tier line");
  assert.equal(count(line, `exits 0 ${CONST_CUT}; (4)`), 1, "condition (3) of the Manifest tier reads const.cut");
  assert.ok(!frag.includes(CONST_CUT_OLD), "the old parenthesis is gone");
});
