import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const SKILL_PM = path.join(PROJECT_ROOT, "content", "skill-pm.md");
const SKILL_QA_VISUAL = path.join(PROJECT_ROOT, "content", "skill-reviewer-visual.md");
const { composeConstitution, stripOriginTags } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"));
const CONSTITUTION = composeConstitution({ chain: true, design: true });

test("AC-1: skill-pm.md declares Visual Widgets as a required H2 section", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /-\s+\*\*Visual Widgets\*\*<!-- origin:start --> \(v3\.14\.0\)<!-- origin:end -->/, "skill-pm must list Visual Widgets as a schema bullet, v3.14.0 tag kept in an origin fence (E438)");
});

test("AC-1: Visual Widgets schema names the 3-column table format", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /3-column table.*widget id.*description.*source-node/is, "schema must specify 3-column widget id | description | source-node");
});

test("AC-1: skill-pm explicitly enumerates primitive-vs-widget examples", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /column-scroller.*<input type="date">/i, "must enumerate column-scroller vs input[type=date]");
  assert.match(body, /virtual.*keyboard/i, "must enumerate virtual on-screen keyboard");
  assert.match(body, /segmented.*<select>/i, "must enumerate custom segmented vs select");
});

test("AC-1: Visual Widgets section requires N/A row for no-widget features (NOT omission)", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /N\/A.*feature has no non-primitive widgets/, "N/A row must be specified for absence");
});

test("AC-1: skill-pm cross-references Constitution §1 Visual Widgets exception", () => {
  const body = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(body, /Constitution\s*§1/, "must cross-ref Constitution §1 for the MVP exception");
  assert.match(body, /scope violation/i, "must declare primitive substitution = scope violation");
});

test("AC-2: PM copies Visual Widgets from the design file", () => {
  const pmBody = fs.readFileSync(SKILL_PM, "utf-8");
  assert.match(pmBody, /design\/<feature>\.md.*Visual Widgets/i, "PM must reference design/<feature>.md Visual Widgets");
});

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

test("R5: Constitution §1 carries the Visual Widgets exception clause", () => {
  const body = CONSTITUTION;
  assert.match(body, /Visual Widgets exception<!-- origin:start --> \(v3\.14\.0\)<!-- origin:end -->\*\*/, "exception clause keeps its v3.14.0 tag, origin-fenced (E438)");
  assert.match(stripOriginTags(body), /\*\*Visual Widgets exception\*\*:/, "stripped heading is exactly 'Visual Widgets exception'");
  assert.match(body, /scope violation, NOT MVP compliance/i, "must declare primitive substitution = scope violation");
});

test("R5: exception clause is nested under MVP strict (not a top-level rule)", () => {
  const body = CONSTITUTION;
  const mvpIdx = body.indexOf("**MVP strict**");
  const exceptionIdx = body.indexOf("Visual Widgets exception");
  const surgicalIdx = body.indexOf("**Surgical changes**");
  assert.ok(mvpIdx < exceptionIdx, "exception must come AFTER MVP strict");
  assert.ok(exceptionIdx < surgicalIdx, "exception must come BEFORE next top-level rule (Surgical changes)");
});
