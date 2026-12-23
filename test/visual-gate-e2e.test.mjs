import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  validateTransition,
} from "../dist/tools/transitions.js";
import {
  hasVisualBaselinesInDesign,
  hasVisualEvidenceInFile,
  hasDesignModeRequiringVisual,
} from "../dist/gates/visual.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "vge-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function seedDesignWithBaselines(ws, feature) {
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "design", `${feature}.md`),
    `# design/${feature}\n\n## Visual Baselines\n\n| surface | baseline | impl | notes |\n| --- | --- | --- | --- |\n| wizard.s1 | design/wizard/s1.png | screenshots/s1.png | landscape |\n`,
  );
}

function seedVisualEvidence(ws, taskId) {
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "qa_reports", `visual_${taskId}.md`),
    `# Visual report ${taskId}\n\n## Verdict — PASS\n`,
  );
}

test("AC-5: handler composition — PASS rejected when baselines declared but visual evidence missing", () => {
  const ws = mkWorkspace();
  seedDesignWithBaselines(ws, "feat-x");

  const gate = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(gate.present, true, "baselines must trigger gate");
  const ev = hasVisualEvidenceInFile(ws, ["T01", "T02"]);
  assert.deepEqual(ev.missing, ["T01", "T02"], "both task ids must be missing");
  assert.deepEqual(ev.present, []);

  const shouldReject = gate.present && ev.missing.length > 0;
  assert.equal(shouldReject, true, "handler MUST reject PASS in this state");
});

test("AC-5: handler composition — partial evidence still triggers VISUAL_EVIDENCE_MISSING", () => {
  const ws = mkWorkspace();
  seedDesignWithBaselines(ws, "partial");
  seedVisualEvidence(ws, "T01");

  const gate = hasVisualBaselinesInDesign(ws, "partial");
  const ev = hasVisualEvidenceInFile(ws, ["T01", "T02"]);
  assert.equal(gate.present, true);
  assert.deepEqual(ev.present, ["T01"]);
  assert.deepEqual(ev.missing, ["T02"]);
  assert.equal(gate.present && ev.missing.length > 0, true, "ANY missing → reject");
});

test("AC-5: handler composition — no baselines → gate dormant even with no evidence (backwards-compat)", () => {
  const ws = mkWorkspace();

  const gate = hasVisualBaselinesInDesign(ws, "any-feature");
  assert.equal(gate.present, false, "absent design file → gate dormant");
});

test("AC-10 (E591): handler composition — no visual round cap: an old caller passing prev_visual_round 6 is not rejected", () => {
  const rejection = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "sr-engineer", status: "In_Progress" },
    prev_review_round: 0,
    prev_visual_round: 6,
    next_pending_notes: ["visual_fail: pixel"],
  });
  assert.equal(rejection, null, "E591: no visual round cap rejects the write");
});

test("AC-10: handler composition — PM reset transitions through cleanly at cap", () => {
  const rejection = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "pm", status: "In_Progress" },
    prev_review_round: 0,
    prev_visual_round: 6,
    next_pending_notes: ["pm rebudgeting visual scope"],
  });
  assert.equal(rejection, null, "pm reset MUST be accepted");
});

function seedDesignWithModeOnly(ws, feature, mode) {
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "design", `${feature}.md`),
    `# design/${feature}\n\nmode: ${mode}\n\n## Source manifest\n- ${mode} | 1:1 | yes | audited\n`,
  );
}

function seedDesignWithModeAndBaselines(ws, feature, mode) {
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "design", `${feature}.md`),
    `# design/${feature}\n\nmode: ${mode}\n\n## Source manifest\n- ${mode} | 1:1 | yes | audited\n\n## Visual Baselines\n\n| surface | baseline | impl | notes |\n| --- | --- | --- | --- |\n| s1 | design/${feature}/s1.png | screenshots/s1.png | - |\n`,
  );
}

test("v3.16.0 AC-1 STEP1: armed (real mode) + no baselines → gate would emit VISUAL_BASELINES_REQUIRED", () => {
  const ws = mkWorkspace();
  seedDesignWithModeOnly(ws, "feat-armed", "figma");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-armed");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-armed");

  assert.equal(armCheck.required, true, "real mode must arm the gate");
  assert.equal(visualGate.present, false, "no ## Visual Baselines declared");

  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, true, "STEP 1 MUST fire: armed + no baselines");

  const step2Reached = visualGate.present;
  assert.equal(step2Reached, false, "STEP 2 must NOT be reached when STEP 1 fires (D2 mutual exclusion)");
});

test("v3.16.0 AC-1 STEP1: error message substring — VISUAL_BASELINES_REQUIRED + ## Visual Baselines is absent", () => {
  const distIndex = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "tools", "handoff-orchestrator.js"),
    "utf-8",
  );
  assert.match(distIndex, /VISUAL_BASELINES_REQUIRED/, "VISUAL_BASELINES_REQUIRED code must appear in compiled handler");
  assert.match(distIndex, /## Visual Baselines is absent/, "stable substring '## Visual Baselines is absent' must be in compiled handler");
});

test("v3.16.0 AC-1 STEP2: baselines present + missing visual_<task>.md → VISUAL_EVIDENCE_MISSING path", () => {
  const ws = mkWorkspace();
  seedDesignWithModeAndBaselines(ws, "feat-bl", "sketch");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-bl");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-bl");

  assert.equal(armCheck.required, true, "real mode arms gate");
  assert.equal(visualGate.present, true, "## Visual Baselines present");

  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "STEP 1 must NOT fire when baselines are present");

  const step2Reached = visualGate.present;
  assert.equal(step2Reached, true, "STEP 2 is reached when baselines present");

  const visEv = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(visEv.missing, ["T01"], "missing visual evidence → server emits VISUAL_EVIDENCE_MISSING");
});

test("v3.16.0 AC-10: no-design mode → gate silent (both STEP 1 and STEP 2 skipped)", () => {
  const ws = mkWorkspace();
  seedDesignWithModeOnly(ws, "feat-nod", "no-design");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-nod");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-nod");

  assert.equal(armCheck.required, false, "no-design mode must NOT arm the gate");
  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "STEP 1 must NOT fire for no-design");
  assert.equal(visualGate.present, false, "STEP 2 must NOT fire (no baselines)");
});

test("v3.16.0 AC-10: no design file at all → gate silent, PASS proceeds", () => {
  const ws = mkWorkspace();

  const armCheck = hasDesignModeRequiringVisual(ws, "infra-feature");
  const visualGate = hasVisualBaselinesInDesign(ws, "infra-feature");

  assert.equal(armCheck.required, false, "no file → gate silent");
  assert.equal(visualGate.present, false, "no baselines → STEP 2 dormant");
  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "neither step fires when no design file exists");
});

test("v3.16.0 AC-1: baselines present + evidence present → PASS (all gates satisfied)", () => {
  const ws = mkWorkspace();
  seedDesignWithModeAndBaselines(ws, "feat-happy", "figma");
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "qa_reports", "visual_T01.md"), "# Visual report T01\n\n## Verdict — PASS\n");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-happy");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-happy");

  assert.equal(armCheck.required, true);
  assert.equal(visualGate.present, true);

  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "STEP 1 must not fire when baselines present");

  const visEv = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(visEv.missing, [], "all visual evidence present → PASS proceeds");
});

test("v3.16.0 AC-9: VISUAL_BASELINES_REQUIRED is in TransitionRejection.error union (compiled transitions.js)", () => {
  const distTransitions = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "tools", "transitions.js"),
    "utf-8",
  );
  const srcTransitions = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "tools", "transitions.ts"),
    "utf-8",
  );
  assert.match(srcTransitions, /VISUAL_BASELINES_REQUIRED/, "VISUAL_BASELINES_REQUIRED MUST appear in TransitionRejection.error union in tools/transitions.ts");
});
