// Coded by @qa-engineer
// Tests for specs/pixel-perfect-fixes-v3.14.md — AC-4.
// Asserts skill-sr-engineer SOP carries the Phase 0.5 Design-Aware
// Pre-Flight directive AND that it sits BETWEEN Task-Size Check and the
// implementation step (so the cap gate fires before reading design files).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const SKILL_SR = path.join(PROJECT_ROOT, "content", "skill-sr-engineer.md");
const SKILL_ARCHITECT = path.join(PROJECT_ROOT, "content", "skill-architect.md");
// E603: the 3a craft items (render self-checks, the Visual Widgets paragraph, the pixel-progress rule) moved from
// the sr-engineer core to this repository's role guide; tests may not read that tracked file, so its expected body
// is the E603 fixture.
const SR_GUIDE = path.join(PROJECT_ROOT, "test", "fixtures", "e603", "role-guide-body.txt");

test("AC-4: skill-sr-engineer SOP contains a Phase 0.5 Design-Aware Pre-Flight step", () => {
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  // Step is numbered 3a (between Task-Size Check at step 3 and Implement at step 4).
  assert.match(body, /3a\.\s+\*\*Design-Aware Pre-Flight\*\*/, "step 3a must exist and be labelled Design-Aware Pre-Flight");
  assert.match(body, /Design-Aware Pre-Flight.*v3\.14\.0/i, "v3.14.0 tag must be present for grep-stability");
});

test("AC-4: Phase 0.5 mandates reading design/<active_feature>.md BEFORE any file edit", () => {
  // Why: the whole point is that sr-engineer reads the design BEFORE
  // touching code (so it can't rationalise a primitive after the fact).
  // The SOP must use "BEFORE" with strong wording.
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  assert.match(body, /BEFORE any file edit/, "must require pre-flight before edits");
  assert.match(body, /design\/<active_feature>\.md/, "must reference the standard design file path");
});

test("AC-4: Phase 0.5 enumerates the 3 things to Read (design file, Visual Widgets row, baseline paths)", () => {
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  assert.match(body, /Read `?design\/<active_feature>\.md`? end-to-end/i, "must Read design file end-to-end");
  assert.match(body, /Visual Widgets.*row/i, "must Read relevant Visual Widgets row");
  assert.match(body, /baseline path/i, "must Read declared baseline paths");
});

test("AC-4: Phase 0.5 skips silently when no design file (non-UI work)", () => {
  // Backwards-compat AC-13: a server/CLI workspace must NOT pay the
  // pre-flight cost. Skip silently when design file is absent.
  // E603 re-pin: the core's 3a opening is conditional on the design file (no design file, no pre-flight); the
  // explicit "Skip silently" sentence moved with the Visual Widgets paragraph to the role guide.
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  assert.match(body, /3a\. \*\*Design-Aware Pre-Flight\*\*.*: if `design\/<active_feature>\.md` exists, BEFORE any file edit you MUST:/, "core 3a runs only when the design file exists");
  const guide = fs.readFileSync(SR_GUIDE, "utf-8");
  assert.match(guide, /Skip silently when no `?design\/<active_feature>\.md`?/i, "the role guide declares silent skip on absent design");
});

test("AC-4: Phase 0.5 references the Constitution §1 Visual Widgets exception", () => {
  // Why: the cross-reference ensures sr-engineer reads the rule, not just
  // the procedural step. Without it the directive is unmoored — operators
  // would not know WHY they have to read the design.
  // E603 re-pin: the cross-reference moved with the Visual Widgets paragraph to the sr-engineer role guide.
  const body = fs.readFileSync(SR_GUIDE, "utf-8");
  assert.ok(!fs.readFileSync(SKILL_SR, "utf-8").includes("Visual Widgets exception"), "the paragraph left the sr core");
  assert.match(body, /Constitution\s*§1\s*Visual Widgets\s*exception/i, "must reference the §1 Visual Widgets exception by name (E438 renamed the id-as-name form)");
  assert.match(body, /scope violation/i, "must restate the scope-violation framing");
});

// E434 re-pin (ruling 7, R1 (a)): the visual split escalation is retired with the visual counter. The
// implementer-side guidance is now the pixel-progress rule (Copy sr.progress): a shrinking difference is
// progress, only non-shrinking tries count toward the `fix_try` cap, and at the cap sr-engineer hands the
// surface to the judge instead of asking pm for a split.
test("AC-4: Phase 0.5 wires the pixel-progress rule (shrinking difference = progress; fix_try cap hands the surface to the judge), no visual split", () => {
  // E603 re-pin: sr.progress moved with the whole-surface loop to the sr-engineer role guide.
  assert.ok(!fs.readFileSync(SKILL_SR, "utf-8").includes("fix_try"), "the pixel-progress rule left the sr core");
  const body = fs.readFileSync(SR_GUIDE, "utf-8");
  assert.ok(
    body.includes("A pixel difference that shrinks on every try is progress, not the same failure; only tries that do not shrink it count toward the `fix_try` cap. At that cap, stop fixing that surface and hand off with it named in your hand-off note; `reviewer-visual` judges it (Constitution §3.1)."),
    "sr.progress verbatim",
  );
  assert.doesNotMatch(body, /`visual_round`\s*≥\s*`visual_split`/, "no visual_split threshold");
  assert.doesNotMatch(body, /visual_split_requested:/, "no split-request token");
});

test("AC-4: SOP step ordering — Task-Size Check (3) BEFORE Phase 0.5 (3a) BEFORE Implement (4)", () => {
  // Why: ordering matters for fail-fast. Task-Size Check first → if the
  // task is too big, STOP without paying the design-read cost. Phase 0.5
  // second → if the task fits the budget AND has a design, read it.
  // Implement last.
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  const taskSizeIdx = body.indexOf("**Task-Size Check**");
  const phase05Idx = body.indexOf("**Design-Aware Pre-Flight**");
  const implementIdx = body.search(/4\.\s+Read the relevant/);
  assert.ok(taskSizeIdx > 0, "Task-Size Check must exist");
  assert.ok(phase05Idx > taskSizeIdx, "Phase 0.5 must come AFTER Task-Size Check");
  assert.ok(implementIdx > phase05Idx, "Implement (step 4) must come AFTER Phase 0.5 (3a)");
});

// ---------- AC-3: skill-architect Visual Harness companion (closely related to Phase 0.5) ----------

test("AC-3: skill-architect declares Visual Harness as conditional MANDATORY schema section", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /\*\*Visual Harness\*\*.*v3\.14\.0.*MANDATORY when.*design\/<feature>\.md/i, "Visual Harness must be conditional-mandatory");
  assert.match(body, /OMIT entirely otherwise/, "non-UI features must omit the section entirely");
});

test("AC-3: skill-architect Visual Harness lists the 6 required sub-fields", () => {
  // Why: the architecture spec enumerates exactly what the harness section
  // must specify. Each sub-field is load-bearing for the qa-engineer
  // Phase 1.5 PASS gate to function.
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  for (const field of [
    /\*\*Test runner\*\*/,
    /\*\*Viewport list\*\*/,
    /\*\*Diff library \+ threshold\*\*/,
    /\*\*CI command\*\*/,
    /\*\*Font \/ rendering pinning\*\*/,
    /\*\*Task ordering rule\*\*/,
  ]) {
    assert.match(body, field, `Visual Harness must declare ${field}`);
  }
});

test("AC-3: skill-architect Visual Harness Gate (4a) blocks back to PM if harness task missing", () => {
  // Why: without this gate, PM could skip enumerating the harness task and
  // sr-engineer would have nothing to build. The architect's job is to
  // *verify* PM did the task-list work, not to add the task itself.
  // The routing back to PM is checked in the first-class `next_role=pm`
  // form, not as a pending_notes token. (c9-protocol-fields, T-C9-14)
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /4a\.\s+\*\*Visual Harness Gate\*\*/, "step 4a Visual Harness Gate must exist");
  assert.match(body, /visual harness task missing/i, "block message must name the missing task");
  assert.match(body, /next_role\s*=\s*["']?pm/, "block must route back to PM via the first-class next_role field");
});

// ---------- orientation-reach-matrix: Baseline Reachability Matrix (AC-01, AC-02, AC-03) ----------

test("ORM AC-01: skill-architect contains a Baseline Reachability Matrix block declared MANDATORY", () => {
  // Why: the matrix is the paper-verifiable deliverable that ensures every
  // frozen baseline has a concrete reach mechanism before any build begins.
  // Without MANDATORY wording, architects can treat it as optional.
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /Baseline Reachability Matrix/i, "Baseline Reachability Matrix heading must exist");
  assert.match(body, /MANDATORY/i, "block must be declared MANDATORY");
});

test("ORM AC-01: Baseline Reachability Matrix requires exactly the 4 specified columns", () => {
  // Why: the 4-column schema is the contract — omitting or reordering columns
  // breaks the paper-verifiability invariant. All four must be stated verbatim.
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /baseline id/, "column 1 (baseline id) must be present");
  assert.match(body, /canonical state description/, "column 2 (canonical state description) must be present");
  assert.match(body, /reach mechanism \(URL param \/ store seed \/ prop \+ exact value\)/, "column 3 with exact wording must be present");
  assert.match(body, /paper-verifiable \(yes\/no\)/, "column 4 (paper-verifiable yes/no) must be present");
});

test("ORM AC-01: Baseline Reachability Matrix is stated as precondition to the Visual Harness Gate", () => {
  // Why: the gate must not open when any baseline lacks a paper-verifiable
  // reach mechanism. The precondition must be explicit so QA and architect
  // know which check gates which deliverable.
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(
    body,
    /Visual Harness Gate may not pass until every row has `paper-verifiable: yes`/i,
    "precondition wording must state the gate blocks on paper-verifiable: yes"
  );
});

test("ORM AC-02: reach-hook co-location rule mandates shipping hooks in the SAME task as the surface", () => {
  // Why: deferred reach-hook tasks are the root cause of the Orientation
  // incident (~529k tokens). The rule must forbid the deferred-task pattern
  // to prevent recurrence.
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /Reach-hook co-location rule/i, "co-location rule heading must exist");
  assert.match(
    body,
    /SAME task as the surface being built/i,
    "co-location rule must require hooks in the same task as the surface"
  );
  assert.match(
    body,
    /NOT a reactive second task/i,
    "rule must explicitly forbid the reactive second-task pattern"
  );
});

test("ORM AC-03: cheap pre-build reachability self-check instruction is present", () => {
  // Why: moving discovery cost from the expensive QA playwright stage to the
  // inexpensive pre-build stage is the concrete saving this governance rule
  // provides. The instruction must name BOTH stages to clarify the tradeoff.
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /Pre-build reachability self-check/i, "pre-build self-check heading must exist");
  assert.match(
    body,
    /BEFORE the full visual build/i,
    "instruction must require the check BEFORE the full visual build"
  );
  assert.match(
    body,
    /QA playwright stage/i,
    "instruction must name the QA playwright stage as the expensive stage to avoid"
  );
});
