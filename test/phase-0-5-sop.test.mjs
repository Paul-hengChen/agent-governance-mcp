import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const SKILL_SR = path.join(PROJECT_ROOT, "content", "skill-sr-engineer.md");
const SKILL_ARCHITECT = path.join(PROJECT_ROOT, "content", "skill-architect.md");
const SR_GUIDE = path.join(PROJECT_ROOT, "test", "fixtures", "e603", "role-guide-body.txt");

test("AC-4: skill-sr-engineer SOP contains a Phase 0.5 Design-Aware Pre-Flight step", () => {
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  assert.match(body, /3a\.\s+\*\*Design-Aware Pre-Flight\*\*/, "step 3a must exist and be labelled Design-Aware Pre-Flight");
  assert.match(body, /Design-Aware Pre-Flight.*v3\.14\.0/i, "v3.14.0 tag must be present for grep-stability");
});

test("AC-4: Phase 0.5 mandates reading design/<active_feature>.md BEFORE any file edit", () => {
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
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  assert.match(body, /3a\. \*\*Design-Aware Pre-Flight\*\*.*: if `design\/<active_feature>\.md` exists, BEFORE any file edit you MUST:/, "core 3a runs only when the design file exists");
  const guide = fs.readFileSync(SR_GUIDE, "utf-8");
  assert.match(guide, /Skip silently when no `?design\/<active_feature>\.md`?/i, "the role guide declares silent skip on absent design");
});

test("AC-4: Phase 0.5 references the Constitution §1 Visual Widgets exception", () => {
  const body = fs.readFileSync(SR_GUIDE, "utf-8");
  assert.ok(!fs.readFileSync(SKILL_SR, "utf-8").includes("Visual Widgets exception"), "the paragraph left the sr core");
  assert.match(body, /Constitution\s*§1\s*Visual Widgets\s*exception/i, "must reference the §1 Visual Widgets exception by name (E438 renamed the id-as-name form)");
  assert.match(body, /scope violation/i, "must restate the scope-violation framing");
});

test("AC-4: Phase 0.5 wires the pixel-progress rule (shrinking difference = progress; fix_try cap hands the surface to the judge)", () => {
  assert.ok(!fs.readFileSync(SKILL_SR, "utf-8").includes("fix_try"), "the pixel-progress rule left the sr core");
  const body = fs.readFileSync(SR_GUIDE, "utf-8");
  assert.ok(
    body.includes("A pixel difference that shrinks on every try is progress, not the same failure; only tries that do not shrink it count toward the `fix_try` cap. At that cap, stop fixing that surface and hand off with it named in your hand-off note; `reviewer-visual` judges it (Constitution §3.1)."),
    "sr.progress verbatim",
  );
});

test("AC-4: SOP step ordering — Task-Size Check (3) BEFORE Phase 0.5 (3a) BEFORE Implement (4)", () => {
  const body = fs.readFileSync(SKILL_SR, "utf-8");
  const taskSizeIdx = body.indexOf("**Task-Size Check**");
  const phase05Idx = body.indexOf("**Design-Aware Pre-Flight**");
  const implementIdx = body.search(/4\.\s+Read the relevant/);
  assert.ok(taskSizeIdx > 0, "Task-Size Check must exist");
  assert.ok(phase05Idx > taskSizeIdx, "Phase 0.5 must come AFTER Task-Size Check");
  assert.ok(implementIdx > phase05Idx, "Implement (step 4) must come AFTER Phase 0.5 (3a)");
});

test("AC-3: skill-architect declares the Baseline Reachability Matrix as a conditional MANDATORY schema bullet", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /\*\*Baseline Reachability Matrix\*\* \(MANDATORY when architect runs and `design\/<feature>\.md` has a `## Visual Baselines` H2/, "the Matrix must be conditional-mandatory");
  assert.match(body, /OMIT entirely otherwise/, "non-UI features must omit the section entirely");
  assert.doesNotMatch(body, /\*\*Visual Harness\*\*/, "the Visual Harness section has left the architect core (E609 R6)");
});

test("AC-3: skill-architect no longer carries the Visual Harness sub-fields or the Task ordering rule", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  for (const field of [
    /\*\*Test runner\*\*/,
    /\*\*Viewport list\*\*/,
    /\*\*Diff library \+ threshold\*\*/,
    /\*\*Per-region structural numbers/,
    /\*\*CI command\*\*/,
    /\*\*Font \/ rendering pinning\*\*/,
    /\*\*Task ordering rule\*\*/,
  ]) {
    assert.doesNotMatch(body, field, `the architect core must not declare ${field}`);
  }
});

test("AC-3: skill-architect has no Visual Harness Gate (4a) and no visual harness task missing route", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.doesNotMatch(body, /4a\.\s+\*\*Visual Harness Gate\*\*/, "step 4a Visual Harness Gate is deleted");
  assert.doesNotMatch(body, /visual harness task missing/i, "the visual harness task missing route is deleted");
});

test("ORM AC-01: skill-architect contains a Baseline Reachability Matrix block declared MANDATORY", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /Baseline Reachability Matrix/i, "Baseline Reachability Matrix heading must exist");
  assert.match(body, /MANDATORY/i, "block must be declared MANDATORY");
});

test("ORM AC-01: Baseline Reachability Matrix requires exactly the 4 specified columns", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /baseline id/, "column 1 (baseline id) must be present");
  assert.match(body, /canonical state description/, "column 2 (canonical state description) must be present");
  assert.match(body, /reach mechanism \(URL param \/ store seed \/ prop \+ exact value\)/, "column 3 with exact wording must be present");
  assert.match(body, /paper-verifiable \(yes\/no\)/, "column 4 (paper-verifiable yes/no) must be present");
});

test("ORM AC-01: Baseline Reachability Matrix is stated as precondition to the hand-off to qa-engineer", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(
    body,
    /hand-off to qa-engineer may not pass until every row has `paper-verifiable: yes`/i,
    "precondition wording must state the hand-off blocks on paper-verifiable: yes"
  );
  assert.match(body, /design the reach mechanism yourself/, "architect designs a missing reach mechanism itself");
  assert.match(body, /\*Escalation Routes: baseline unreachable\*/, "an unreachable baseline escalates per its own route");
});

test("ORM AC-02: reach-hook co-location rule mandates shipping hooks in the SAME task as the surface", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.match(body, /Reach-hook co-location rule/i, "co-location rule heading must exist");
  assert.match(
    body,
    /so it ships in the same task as the surface it reaches/i,
    "co-location rule must require hooks in the same task as the surface"
  );
  assert.match(
    body,
    /NOT as a reactive second task/i,
    "rule must explicitly forbid the reactive second-task pattern"
  );
});

test("ORM AC-03: the pre-build reachability self-check has left the architect core", () => {
  const body = fs.readFileSync(SKILL_ARCHITECT, "utf-8");
  assert.doesNotMatch(body, /Pre-build reachability self-check/i, "pre-build self-check is not in the architect core");
  assert.doesNotMatch(body, /BEFORE the full visual build/i, "its wording is not in the architect core");
});
