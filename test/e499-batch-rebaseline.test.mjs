// Coded by @qa-engineer
// Tests (T-E499-01a1) for docs/tickets/E499.md S1-S6 (specs/e499-batch-rebaseline.md, Copy / Strings
// lp.override, int.rebaseline, pm.rebaseline, cr.rebaseline, const.cut).
// WHY: a batch lane stopped for a person whenever a test outside its allowed paths turned red, even when the fix was
// only a re-baseline (a line count, an allow-list entry, a golden file, a frozen hash the ticket itself moved). The
// rule that such a test is not a stop lives in agc's shared documents: the integrator notes
// the test in the scope-cut cell instead of sending it back, the PM adds the scenario before the cut check, the code
// reviewer checks the three conditions, and the constitution's Manifest tier condition (3) no longer claims every cut
// file is in the owned set. S3–S6 read the shipped content file's raw text and find its anchor by its own text, never by
// a line index. Frozen "before" lines below are the cut-base text (HEAD c4962bfe) of the lines the ticket appends to,
// so "only this string was added" is exact. S7 and S8 are command scenarios (the judge runs them; see
// qa_reports/tests_e499-batch-rebaseline.md).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const count = (hay, needle) => hay.split(needle).length - 1;
const lineCount = (t) => t.split("\n").length;
/** The one line of `text` that starts with `prefix` (fails unless exactly one). */
function onlyLine(text, prefix, label) {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `${label}: exactly one line starts with ${JSON.stringify(prefix.slice(0, 40))}`);
  return hits[0];
}

// ---------------------------------------------------------------------------
// Copy / Strings of docs/tickets/E499.md, verbatim, in their file form (the ticket's notes: `## Added during build`,
// `check --cut`, `波次`, `check`, `docs/ticket-format.md`, `需要更新基準：<path>`, `需要更新基準`, `required` in
// backticks; *Batch summary* in italics in int.rebaseline).
// ---------------------------------------------------------------------------

const LP_OVERRIDE_CLAUSE = "§2 第一條的「只改派工 prompt『你擁有的檔案』」（只對本節停票規則的更新比對基準例外）、";
const INT_REBASELINE =
  "For a batch lane, the exception is a marked test whose fix is only a re-baseline (agc's `docs/ticket-format.md`, *Batch summary*), that no other lane of the same wave owns, that the lane's forbidden cell does not name exactly and that is not a shared generated file: do not send it back and do not add it to the lane's owned set; write `需要更新基準：<path>` in that lane's scope-cut cell, so the lane names it in an added scenario before its cut. When two lanes of one wave re-baseline the same file, merge them in turn; where the second conflicts on it, have qa redo the re-baseline once on the merged tree. No manifest needs a standing rule of its own for this.";
// E607 re-pin (docs/tickets/E607.md change 9, P4): the parenthesis names the ticket format's *Batch summary* and who
// writes the note.
const PM_REBASELINE =
  "When the cut names a test that only needs a re-baseline (`<agc install>/docs/ticket-format.md`, *Batch summary*: a `需要更新基準` note the integrator writes in the lane's scope-cut cell, or a red test you find), first add a scenario under `## Added during build` that names its full path in backticks, then run `check --cut`.";
const CR_REBASELINE =
  "A file the lane changed outside its ticket's allowed paths that an added scenario names (the fan-out check lists these as re-baselines) passes only when it is a test, fixture or golden file, all three conditions of the ticket format's re-baseline exception hold, and it is not a shared generated file; otherwise it is a `required` finding.";
const CONST_CUT_OLD = "(every file the cut names is in that row's owned set)";
const CONST_CUT = "(every file the cut names is in that row's owned set or is reported as a re-baseline)";

// ---------------------------------------------------------------------------
// FROZEN cut-base lines (before the ticket's edits).
// ---------------------------------------------------------------------------

const LP_PARA_BEFORE =
  "本小節是批次 lane 的唯一規則來源。它指名覆寫四處，只對批次 lane 生效，其餘 lane 照舊：本節第一條的「一律等人類在你這個 session 親手打字」、§5 規則 2 *cut 預審* 的「只有條件不成立……才把 cut 呈給人類」、憲法 §3.1 Cut-Approval Gate 的「人類在對話中核准 cut 之後」，以及 §3.1 Manifest tier 的「HALT exactly as today」。";
const LP_STOP_BEFORE =
  "- **只在兩種情況停票**：(1) 情境本身有問題：互相矛盾、漏了會改變行為的情況、做不出來，或需要修改、刪除一條既有情境；(2) 工作需要票沒授權的東西：允許路徑以外的檔案、schema 變更、對外合約，或上一條任何要人類決定的事。其餘都由做事的角色自己決定並記錄（記在哪裡見票檔格式的 *Batch summary*），不停。";
const INT_STEP1_BEFORE =
  "1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. \"Looks unrelated\" does not count (§7 read before write). For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket's allowed paths; a grep for the changed string alone does not complete this check. Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too. With a ready diff, run the tests and take the failure list as the answer. A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.";
// E620 re-pin (docs/tickets/E620.md change 14): "goes back to PM or to the human" becomes "goes back to the human, who reopens spec-workshop"; the rest of the line unchanged.
const INT_STEP4 =
  "4. **On conflict**: re-assign a file between lanes and write it in the manifest; anything that changes a ticket (split, scope) goes back to the human, who reopens spec-workshop — you never edit a ticket yourself; split-off wiring goes to the manifest's after-integration section.";
// E543 re-baseline: the span parenthesis carries pm.cut-path-root (specs/e543-coord-lease-pm-path-rule.md, pm.cut-path-paren).
const PM_CUT_BEFORE =
  "- **Cut** — MANDATORY in a fan-out lane (branch `feat/<lane>-…` and the branch's `specs/fanout-<id>.md` has this lane's row), otherwise optional: the Cut-Approval inline cut table verbatim (exact header below the Gate Summary), one row per ticket. Every `touches` cell lists backtick-quoted repo paths, tokenized like the manifest's `擁有` cell (a span is a path when it contains `/` or ends in an extension; a span with neither is also a path when the repository tracks a root file of exactly that name); a glob only when byte-identical to a token in the lane row's `擁有` cell; `—` for a ticket that writes only governance bookkeeping.";
// E606 re-pin (docs/tickets/E606.md changes 2-3, R1/R4): the coverage sentence moved to this repository's role guide;
// the role guide checks sentence takes its place.
const CR_STEP4_BEFORE =
  "4. **Review the tests** against the ticket scenarios: every automatable scenario has one test, on the public interface, whose assertion fails if the scenario's outcome is wrong. A missing scenario, a loose assertion (would pass on a wrong result) or a test of internals is a `required` finding and a rejection reason (test defect). A case no scenario covers that extends behaviour the ticket or existing code already decides is a test defect too (qa-engineer appends it under `## Added during build` and tests it); one that decides new behaviour is a scenario defect. An appended scenario without its `Added:` line or its verification line is a test defect. Accept the open interface details in `qa_reports/tests_<feature>.md` unless one contradicts a scenario or an existing interface. Role guide checks: run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none; if it lists none, skip this.";
// E607 re-pin (docs/tickets/E607.md changes 2, 9, 10): skill-pm.md goes from 119 lines to 89 (split length 90).
// E612 re-pin (docs/tickets/E612.md change 6): the Source-Credibility Gate row is deleted, 88 lines (split length 89).
// E615 re-pin (docs/tickets/E615.md change 8, S13): the Release-bookkeeping paragraph and its blank line are deleted,
// 86 lines (split length 87).
const PM_LINES_BEFORE = 87;
// E592 re-baseline (docs/tickets/E592.md S9): the Scope decision bullet folds into the Cut-Approval Gate bullet, one line fewer.
const CONST08_LINES_BEFORE = 12;

test("S2 — The batch-lane frozen guards hold: both lp.override anchors are in the cut-base paragraph and the cut-base stop bullet ends with 不停。", () => {
  // WHY: the frozen cut-base lines must still hold the anchors the batch-lane edit is defined against.
  const wantPara = LP_PARA_BEFORE.replace("它指名覆寫四處", "它指名覆寫五處").replace("其餘 lane 照舊：本節第一條的", `其餘 lane 照舊：${LP_OVERRIDE_CLAUSE}本節第一條的`);
  assert.notEqual(wantPara, LP_PARA_BEFORE, "frozen guard: both lp.override anchors exist in the cut-base paragraph");
  assert.ok(LP_STOP_BEFORE.endsWith("不停。"), "frozen guard: the cut-base bullet ends with 不停。");
});

test("S3 — The integrator notes the test in the scope cut instead of sending it back: Stage 1 step 1 ends with int.rebaseline and step 4 is unchanged", () => {
  // WHY: Stage 1 step 1 used to send every marked test outside the allowed paths back to the author; a re-baseline is
  // noted in the lane's scope-cut cell instead (adding it to the owned set would fail the wave-table comparison).
  // Step 4 (the conflict rule) is out of scope and must stay byte-identical.
  const sop = read("content/skill-integrator.md");
  const step1 = onlyLine(sop, "1. **Full file surface per ticket**", "integrator Stage 1 step 1");
  assert.equal(step1, `${INT_STEP1_BEFORE} ${INT_REBASELINE}`, "step 1 is the cut-base line with int.rebaseline appended after one space");
  assert.equal(count(sop, INT_REBASELINE), 1, "int.rebaseline appears once");
  const step4 = onlyLine(sop, "4. **On conflict**", "integrator Stage 1 step 4");
  assert.equal(step4, INT_STEP4, "Stage 1 step 4 is byte-unchanged");
});

test("S4 — The PM adds the scenario before the cut check: the Spec Schema **Cut** bullet ends with pm.rebaseline, and the file has as many lines as before", () => {
  // WHY: at the cut the PM is the first to find a re-baseline; the scenario must exist before check --cut runs, or the
  // check reports the file out of bounds. Appended on the same line, so the SOP's line count does not move.
  const sop = read("content/skill-pm.md");
  const cut = onlyLine(sop, "- **Cut** — ", "Spec Schema Cut bullet");
  assert.equal(cut, `${PM_CUT_BEFORE} ${PM_REBASELINE}`, "the Cut bullet is the cut-base bullet with pm.rebaseline appended after one space");
  assert.equal(count(sop, PM_REBASELINE), 1, "pm.rebaseline appears once");
  assert.equal(lineCount(sop), PM_LINES_BEFORE, `content/skill-pm.md keeps its ${PM_LINES_BEFORE} lines`);
});

test("S5 — The code reviewer checks the three conditions: step 4 ends with cr.rebaseline and step 4a follows it directly", () => {
  // WHY: the judge is the one who tells a real re-baseline from a loosened test; the check sits in step 4 (review the
  // tests) and step 4a (named tests) must still be the very next line.
  const sop = read("content/skill-code-reviewer.md");
  const ls = sop.split("\n");
  const step4 = onlyLine(sop, "4. **Review the tests**", "code-reviewer step 4");
  assert.equal(step4, `${CR_STEP4_BEFORE} ${CR_REBASELINE}`, "step 4 is the cut-base line with cr.rebaseline appended after one space");
  assert.equal(count(sop, CR_REBASELINE), 1, "cr.rebaseline appears once");
  assert.ok(ls[ls.indexOf(step4) + 1].startsWith("4a. **Named tests**"), "step 4a follows step 4 directly");
});

test("S6 — The Manifest tier condition matches the tool: condition (3) reads const.cut, and the fragment has as many lines as before", () => {
  // WHY: the fan-out check reports a re-baseline file separately instead of as out of bounds, so condition (3)'s
  // parenthesis must say so; the edit is in place, so the constitution fragment's line count does not move.
  const frag = read("content/const-08-chain-31-mid.md");
  const line = onlyLine(frag, "  - **Manifest tier**", "Manifest tier line");
  assert.equal(count(line, `exits 0 ${CONST_CUT}; (4)`), 1, "condition (3) of the Manifest tier reads const.cut");
  assert.ok(!frag.includes(CONST_CUT_OLD), "the old parenthesis is gone");
  assert.equal(lineCount(frag), CONST08_LINES_BEFORE, `content/const-08-chain-31-mid.md keeps its ${CONST08_LINES_BEFORE} lines`);
});
