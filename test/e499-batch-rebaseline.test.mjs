// Coded by @qa-engineer
// Tests (T-E499-01a1) for docs/tickets/E499.md S1-S6 (specs/e499-batch-rebaseline.md, Copy / Strings tf.rebaseline,
// lp.rebaseline, lp.override, int.rebaseline, pm.rebaseline, cr.rebaseline, const.cut).
// WHY: a batch lane stopped for a person whenever a test outside its allowed paths turned red, even when the fix was
// only a re-baseline (a line count, an allow-list entry, a golden file, a frozen hash the ticket itself moved). The
// rule that such a test is not a stop lives in agc's shared documents: the ticket format states the three conditions,
// the lane protocol applies them to batch lanes and names the file-boundary rule it overrides, the integrator notes
// the test in the scope-cut cell instead of sending it back, the PM adds the scenario before the cut check, the code
// reviewer checks the three conditions, and the constitution's Manifest tier condition (3) no longer claims every cut
// file is in the owned set. Each test reads the shipped file's raw text and finds its anchor by its own text, never by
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
const norm = (s) => s.replace(/\s+/g, " ").trim();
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

const TF_REBASELINE =
  "A test that turns red only because the ticket's own change moved what it compares is not a stop when updating it is only a re-baseline: only the test file, or a fixture or golden file it compares, changes; the kind of assertion and what it checks stay the same; and the new expected value is exactly what the ticket's change produces, such as a line count, one more or one fewer list entry, a regenerated golden file or a new frozen hash. Deleting or skipping a test, loosening an assertion, or changing what it checks is not a re-baseline. When tickets run as lanes of a fan-out, it is still a stop when another lane of the same wave owns the file (any other lane when the plan has no waves), when this lane's forbidden paths name it exactly, or when the lane rules list it as a shared generated file. Otherwise the work goes on, with no limit on the number of such files: whoever finds one first adds a scenario under `## Added during build` that names its full path in backticks, before the cut is checked when found at the cut; the test is updated by whoever writes tests; and the code reviewer checks the three conditions. The summary lists the added scenario.";
const LP_REBASELINE =
  "例外：只因本票改動而紅、修正只是更新比對基準的測試或它比對的 fixture／golden 檔（三個條件見票檔格式的 *Batch summary*），不算 (2)，不停票：誰先發現，誰就在票檔 `## Added during build` 加一條情境，用反引號裡的完整路徑指名該檔（cut 階段發現的由 PM 在跑 `check --cut` 之前加），測試由 qa-engineer 更新。同一波別條 lane 擁有該檔（清單沒有 `波次` 欄時是任何別條 lane）、本 lane 禁止欄有一個 token 正好是它，或它是共享生成物（§2 共享生成物那條照舊）時，仍停。fan-out 清單工具的 `check` 與 `check --cut` 把這類檔另列為基準更新，不算越界。";
const LP_OVERRIDE_CLAUSE = "§2 第一條的「只改派工 prompt『你擁有的檔案』」（只對本節停票規則的更新比對基準例外）、";
const INT_REBASELINE =
  "For a batch lane, the exception is a marked test whose fix is only a re-baseline (agc's `docs/ticket-format.md`, *Batch summary*), that no other lane of the same wave owns, that the lane's forbidden cell does not name exactly and that is not a shared generated file: do not send it back and do not add it to the lane's owned set; write `需要更新基準：<path>` in that lane's scope-cut cell, so the lane names it in an added scenario before its cut. When two lanes of one wave re-baseline the same file, merge them in turn; where the second conflicts on it, have qa redo the re-baseline once on the merged tree. No manifest needs a standing rule of its own for this.";
const PM_REBASELINE =
  "When the cut names a test that only needs a re-baseline (the ticket format's batch rule: a `需要更新基準` note in the lane's scope-cut cell, or a red test you find), first add a scenario under `## Added during build` that names its full path in backticks, then run `check --cut`.";
const CR_REBASELINE =
  "A file the lane changed outside its ticket's allowed paths that an added scenario names (the fan-out check lists these as re-baselines) passes only when it is a test, fixture or golden file, all three conditions of the ticket format's re-baseline exception hold, and it is not a shared generated file; otherwise it is a `required` finding.";
const CONST_CUT_OLD = "(every file the cut names is in that row's owned set)";
const CONST_CUT = "(every file the cut names is in that row's owned set or is reported as a re-baseline)";

// ---------------------------------------------------------------------------
// FROZEN cut-base lines (before the ticket's edits).
// ---------------------------------------------------------------------------

const TF_BEFORE = "Everything else, whoever does the work decides and records.";
const TF_AFTER = "At the end one summary lists";
const LP_PARA_BEFORE =
  "本小節是批次 lane 的唯一規則來源。它指名覆寫四處，只對批次 lane 生效，其餘 lane 照舊：本節第一條的「一律等人類在你這個 session 親手打字」、§5 規則 2 *cut 預審* 的「只有條件不成立……才把 cut 呈給人類」、憲法 §3.1 Cut-Approval Gate 的「人類在對話中核准 cut 之後」，以及 §3.1 Manifest tier 的「HALT exactly as today」。";
const LP_STOP_BEFORE =
  "- **只在兩種情況停票**：(1) 情境本身有問題：互相矛盾、漏了會改變行為的情況、做不出來，或需要修改、刪除一條既有情境；(2) 工作需要票沒授權的東西：允許路徑以外的檔案、schema 變更、對外合約，或上一條任何要人類決定的事。其餘都由做事的角色自己決定並記錄（記在哪裡見票檔格式的 *Batch summary*），不停。";
const INT_STEP1_BEFORE =
  "1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. \"Looks unrelated\" does not count (§7 read before write). For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket's allowed paths; a grep for the changed string alone does not complete this check. Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too. With a ready diff, run the tests and take the failure list as the answer. A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.";
const INT_STEP4 =
  "4. **On conflict**: re-assign a file between lanes and write it in the manifest; anything that changes a ticket (split, scope) goes back to PM or to the human — you never edit a ticket yourself; split-off wiring goes to the manifest's after-integration section.";
const PM_CUT_BEFORE =
  "- **Cut** — MANDATORY in a fan-out lane (branch `feat/<lane>-…` and the branch's `specs/fanout-<id>.md` has this lane's row), otherwise optional: the Cut-Approval inline cut table verbatim (exact header below the Gate Summary), one row per ticket. Every `touches` cell lists backtick-quoted repo paths, tokenized like the manifest's `擁有` cell (a span is a path when it contains `/` or ends in an extension); a glob only when byte-identical to a token in the lane row's `擁有` cell; `—` for a ticket that writes only governance bookkeeping.";
const CR_STEP4_BEFORE =
  "4. **Review the tests** against the ticket scenarios: every automatable scenario has one test, on the public interface, whose assertion fails if the scenario's outcome is wrong. A missing scenario, a loose assertion (would pass on a wrong result) or a test of internals is a `required` finding and a rejection reason (test defect). A case no scenario covers that extends behaviour the ticket or existing code already decides is a test defect too (qa-engineer appends it under `## Added during build` and tests it); one that decides new behaviour is a scenario defect. An appended scenario without its `Added:` line or its verification line is a test defect. Accept the open interface details in `qa_reports/tests_<feature>.md` unless one contradicts a scenario or an existing interface. Coverage: ≥ 80% line coverage on new/modified files when tooling measures it; say so when it cannot.";
const PM_LINES_BEFORE = 120;
const CONST08_LINES_BEFORE = 13;

const SUMMARY_ITEMS = [
  "done", "stopped, with its question", "waiting, with the ticket it waits on", "awaiting manual verification",
  "scenarios added during the work", "decisions made during the work", "interface details the test author decided",
  "accepted visual differences",
];

test("S1 — The ticket format states the re-baseline exception: *Batch summary* holds tf.rebaseline once, right after 'Everything else, whoever does the work decides and records.' and before 'At the end one summary lists'; the summary table lists the same items", () => {
  // WHY: the ticket format is the adopter's contract for batch stops; the three re-baseline conditions must sit in the
  // stop rule itself, so a lane reading "a file outside allowed paths stops" reads the exception in the same place.
  // The file wraps prose, so the text is compared with whitespace normalized.
  const doc = read("docs/ticket-format.md");
  const ls = doc.split("\n");
  const at = ls.indexOf("## Batch summary");
  assert.ok(at >= 0, "the ticket format has a ## Batch summary section");
  let end = ls.findIndex((l, i) => i > at && l.startsWith("## "));
  if (end < 0) end = ls.length;
  const sec = ls.slice(at, end).join("\n");
  const flat = norm(sec);
  assert.equal(count(norm(doc), TF_REBASELINE), 1, "tf.rebaseline appears exactly once in the ticket format");
  assert.equal(count(flat, TF_REBASELINE), 1, "tf.rebaseline is inside *Batch summary*");
  assert.equal(count(flat, `${TF_BEFORE} ${TF_REBASELINE} ${TF_AFTER}`), 1,
    "tf.rebaseline follows 'decides and records.' after one space and is followed by 'At the end one summary lists'");
  const rows = sec.split("\n").filter((l) => l.startsWith("|")).slice(2).map((r) => r.split("|").slice(1, -1).map((c) => c.trim()));
  assert.deepEqual(rows.map((r) => r[0]), SUMMARY_ITEMS, "the summary table still lists the same eight items");
  for (const s of sec.split("\n")) assert.equal(count(s, "`") % 2, 0, `no code span is broken across a line: ${s.slice(0, 60)}`);
});

test("S2 — The lane protocol states it for batch lanes: the batch-lane stop bullet ends with lp.rebaseline; the subsection's opening paragraph holds lp.override", () => {
  // WHY: the batch-lane subsection is the only rule source for batch lanes; it must both carry the exception at the
  // stop bullet and name, in its override list, the §2 file-boundary rule the exception now overrides (five, not four).
  const lane = read("docs/lane-protocol.md");
  const ls = lane.split("\n");
  assert.equal(ls.filter((l) => l === "### 批次 lane").length, 1, "one ### 批次 lane heading");
  const h = ls.indexOf("### 批次 lane");
  const para = ls.slice(h + 1).find((l) => l.trim() !== "");
  const wantPara = LP_PARA_BEFORE.replace("它指名覆寫四處", "它指名覆寫五處").replace("其餘 lane 照舊：本節第一條的", `其餘 lane 照舊：${LP_OVERRIDE_CLAUSE}本節第一條的`);
  assert.notEqual(wantPara, LP_PARA_BEFORE, "frozen guard: both lp.override anchors exist in the cut-base paragraph");
  assert.equal(para, wantPara, "the opening paragraph is the cut-base paragraph with 覆寫四處 -> 覆寫五處 and the §2 clause inserted right before 本節第一條的");
  assert.ok(!lane.includes("它指名覆寫四處"), "the old count 覆寫四處 is gone");
  const stop = onlyLine(lane, "- **只在兩種情況停票**", "batch-lane stop bullet");
  assert.ok(LP_STOP_BEFORE.endsWith("不停。"), "frozen guard: the cut-base bullet ends with 不停。");
  assert.equal(stop, LP_STOP_BEFORE + LP_REBASELINE, "the stop bullet is the cut-base bullet with lp.rebaseline appended right after 不停。");
  assert.equal(count(lane, LP_REBASELINE), 1, "lp.rebaseline appears once");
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
