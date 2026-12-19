// Coded by @qa-engineer
// Tests for spec: specs/feature-scope-gate.md (AC1-AC6; test names carry the labels).
// The Feature-Scope Gate lives purely in coordinator prompt text, so the contract is the wording
// that reaches the agent. Pins that the gate exists upstream of design-source detection and stays
// text-only, that the split schema keeps its figma-link and notes columns, and that the always-on
// footprint stays bounded and never leaks into the lite skill.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// content/skill-coordinator.md no longer exists: the coordinator SOP is
// composed from fragments. Rebuild the full text through the real composer
// (taskTool:true reproduces the old file byte-for-byte) instead of reading a
// deleted file. (d6-host-capability-compose-axis, T-D6-04)
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
const COORD = composeSkill(
  "skill-coordinator.md",
  hostCapabilitiesFor("claude-code"),
  (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8"),
);
const LITE = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");

// Extract the gate section body (between its heading and the next H2).
function gateSection() {
  const a = COORD.indexOf("## Feature-Scope Gate");
  assert.ok(a >= 0, "Feature-Scope Gate section must exist");
  const b = COORD.indexOf("## Design-source detection", a);
  assert.ok(b > a, "Design-source detection must follow the gate");
  return COORD.slice(a, b);
}

test("AC1: Feature-Scope Gate section precedes Design-source detection", () => {
  const g = COORD.indexOf("## Feature-Scope Gate");
  const d = COORD.indexOf("## Design-source detection");
  assert.ok(g > 0 && g < d, "gate section must appear before design-source detection");
});

test("AC1: SOP has a Feature-Scope Gate step before the Complexity Scope Gate step", () => {
  const gate = COORD.indexOf("**Feature-Scope Gate**");
  const scope = COORD.indexOf("**Apply Complexity Scope Gate**");
  assert.ok(gate > 0, "SOP must reference the Feature-Scope Gate step");
  assert.ok(gate < scope, "Feature-Scope Gate step must run before the Complexity Scope Gate");
});

test("AC2: gate is text-only and forbids fetching a design", () => {
  const sec = gateSection();
  assert.match(sec, /Text-only/i, "gate must declare text-only assessment");
  assert.match(sec, /never open a design|don't fetch|do not fetch/i, "gate must forbid fetching/opening a design");
  // E612 re-pin (docs/tickets/E612.md change 6): design-auditor is deleted and its `pass_budget` clause leaves the
  // multi-feature branch; the gate names no extraction role.
  assert.doesNotMatch(sec, /design-auditor|pass_budget/, "gate names no deleted role or budget");
});

test("AC3: verdict branches — single→continue, multi→STOP+ask", () => {
  const sec = gateSection();
  assert.match(sec, /single-feature.*continue|continue.*routing/i, "single-feature must continue");
  assert.match(sec, /multi-feature[\s\S]*STOP/i, "multi-feature must STOP");
  assert.match(sec, /\.current\/feature-split\.md/, "multi-feature must write the split-plan artifact");
});

test("AC4: split schema keeps human-owned figma link + notes columns", () => {
  // E618 re-pin (docs/tickets/E618.md change 5): the human-owned column is now `ticket file` (the ticket file a
  // spec-workshop session cut for the row); the frame-scoped Figma link column is gone. The title keeps its wording.
  const sec = gateSection();
  assert.match(sec, /# Feature Split Plan/, "schema must carry its title verbatim");
  assert.match(sec, /\| ticket file \|/, "schema must have a ticket file column");
  assert.doesNotMatch(sec, /figma link/, "schema no longer has a figma link column");
  assert.match(sec, /notes \/ 注意事項/, "schema must have the bilingual notes column verbatim");
  assert.match(sec, /## Assessment[\s\S]*## Split Table[\s\S]*## How to proceed/, "schema must have Assessment + Split Table + How to proceed");
});

test("AC5: gate section footprint stays bounded (always-on budget)", () => {
  // The skill is injected every session; the gate must not re-inflate the bundle
  // the v3.16.2 reduction trimmed. Ceiling raised to ~550 in feature-split-lifecycle
  // (status column + resume/done-marking logic added; section ~496 tok).
  const sec = gateSection();
  const approxTokens = Math.ceil(sec.length / 4);
  assert.ok(approxTokens <= 550, `gate section ~${approxTokens} tok must stay <= ~550 (AC5 footprint)`);
});

test("AC6: the gate does NOT leak into the lite coordinator skill", () => {
  assert.ok(!LITE.includes("Feature-Scope Gate"), "lite skill must remain free of the gate");
  assert.ok(!LITE.includes("feature-split.md"), "lite skill must not reference the split artifact");
});
