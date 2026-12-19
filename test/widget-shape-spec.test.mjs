// Coded by @qa-engineer
// Tests for specs/pixel-perfect-fixes-v3.14.md — the Visual Widgets schema and extraction contract (AC-1, AC-2).
// Asserts the SOP markdown for skill-pm carries the Visual Widgets schema contract (the skill-design-auditor
// half is deleted with that SOP, E612). Server enforcement of widget content
// is deferred to v3.15.0 (architecture §A); these tests lint the SOPs.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const SKILL_PM = path.join(PROJECT_ROOT, "content", "skill-pm.md");
// Deleted by E612; kept so the AC-2 re-pin can assert the file is gone.
const SKILL_DESIGN_AUDITOR = path.join(PROJECT_ROOT, "content", "skill-design-auditor.md");
// E434 re-pin: path only — the visual sub-skill is now code-reviewer's skill-reviewer-visual.md.
const SKILL_QA_VISUAL = path.join(PROJECT_ROOT, "content", "skill-reviewer-visual.md");
// compose-not-strip (ticket A9, DR-6): content/constitution.md is retired (AC8);
// composeConstitution({chain:true,design:true}) reproduces it byte-for-byte
// (Option R, architecture DR-1). CONSTITUTION is now the composed TEXT itself
// (was a path) — both `fs.readFileSync(CONSTITUTION, ...)` call sites below are
// updated to use the text directly.
const { composeConstitution, stripOriginTags } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"));
const CONSTITUTION = composeConstitution({ chain: true, design: true });

// ---------- skill-pm declares the Visual Widgets schema (AC-1) ----------

test("AC-1: skill-pm.md declares Visual Widgets as a required H2 section", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  // The required section list lives under "Spec Schema". Visual Widgets
  // must appear as a bullet AND carry the v3.14.0 tag for grep-stability.
  assert.match(body, /-\s+\*\*Visual Widgets\*\*<!-- origin:start --> \(v3\.14\.0\)<!-- origin:end -->/, "skill-pm must list Visual Widgets as a schema bullet, v3.14.0 tag kept in an origin fence (E438)");
});

test("AC-1: Visual Widgets schema names the 3-column table format", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /3-column table.*widget id.*description.*source-node/is, "schema must specify 3-column widget id | description | source-node");
});

test("AC-1: skill-pm explicitly enumerates primitive-vs-widget examples", () => {
  // Why: the section's purpose is to prevent sr-engineer from rationalising
  // an HTML primitive over a widget. The spec must give concrete examples
  // covering the false-PASS class of failure (DateTime picker → input).
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /column-scroller.*<input type="date">/i, "must enumerate column-scroller vs input[type=date]");
  assert.match(body, /virtual.*keyboard/i, "must enumerate virtual on-screen keyboard");
  assert.match(body, /segmented.*<select>/i, "must enumerate custom segmented vs select");
});

test("AC-1: Visual Widgets section requires N/A row for no-widget features (NOT omission)", () => {
  // Why: explicit absence — making the section mandatory prevents teams
  // from quietly forgetting it. The N/A row is the "I deliberately have
  // no widgets" signal.
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /N\/A.*feature has no non-primitive widgets/, "N/A row must be specified for absence");
});

test("AC-1: skill-pm cross-references Constitution §1 Visual Widgets exception", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /Constitution\s*§1/, "must cross-ref Constitution §1 for the MVP exception");
  assert.match(body, /scope violation/i, "must declare primitive substitution = scope violation");
});

// ---------- design-auditor declared its extraction contract (AC-2) — deleted by E612 ----------
// E612 re-pin (docs/tickets/E612.md change 1): content/skill-design-auditor.md is deleted; spec-workshop writes the
// design file and PM still copies its Visual Widgets table into the spec.

test("AC-2: PM copies Visual Widgets verbatim from design-auditor output", () => {
  // Round-trip: the design file carries the table, PM consumes it. The copy-verbatim instruction lives in skill-pm;
  // the auditor side that declared it is gone with its SOP.
  assert.ok(!fs.existsSync(SKILL_DESIGN_AUDITOR), "content/skill-design-auditor.md is deleted");
  const pmBody = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(pmBody, /design\/<feature>\.md.*Visual Widgets/i, "PM must reference design/<feature>.md Visual Widgets");
});

// ---------- skill-reviewer-visual (was skill-qa-visual) carries widget shape verification, enforced at SOP level (R6) ----------

test("R6: skill-reviewer-visual carries the Widget Shape Verification checklist", () => {
  const body = fs.readFileSync(SKILL_QA_VISUAL, "utf-8");
  assert.match(body, /Widget Shape Verification/, "Step A H2 must exist");
  assert.match(body, /Step A.*Widget Shape Checklist/is, "Step A heading must declare Widget Shape Checklist");
});

test("R6: checklist rule — shape miss precedes pixel diff (gates Step B)", () => {
  const body = fs.readFileSync(SKILL_QA_VISUAL, "utf-8");
  assert.match(body, /shape FAIL precedes pixel diff/i, "rule must declare shape > pixel priority");
  assert.match(body, /do NOT proceed to Step B/i, "shape miss must short-circuit Step B");
});

// ---------- Constitution §1 carries the MVP exception for Visual Widgets (R5) ----------

test("R5: Constitution §1 carries the Visual Widgets exception clause", () => {
  const body = CONSTITUTION;
  // The exception MUST be a sub-bullet of **MVP strict** (per arch),
  // and MUST name "scope violation" explicitly.
  assert.match(body, /Visual Widgets exception<!-- origin:start --> \(v3\.14\.0\)<!-- origin:end -->\*\*/, "exception clause keeps its v3.14.0 tag, origin-fenced (E438)");
  // the name an agent reads (origin pass applied) is the bare heading that skill-sr-engineer cites
  assert.match(stripOriginTags(body), /\*\*Visual Widgets exception\*\*:/, "stripped heading is exactly 'Visual Widgets exception'");
  assert.match(body, /scope violation, NOT MVP compliance/i, "must declare primitive substitution = scope violation");
});

test("R5: exception clause is nested under MVP strict (not a top-level rule)", () => {
  // Why: keeping the exception adjacent to the rule it modifies is what
  // makes the contract readable. A floating top-level clause would be lost.
  const body = CONSTITUTION;
  const mvpIdx = body.indexOf("**MVP strict**");
  const exceptionIdx = body.indexOf("Visual Widgets exception");
  const surgicalIdx = body.indexOf("**Surgical changes**");
  assert.ok(mvpIdx < exceptionIdx, "exception must come AFTER MVP strict");
  assert.ok(exceptionIdx < surgicalIdx, "exception must come BEFORE next top-level rule (Surgical changes)");
});
