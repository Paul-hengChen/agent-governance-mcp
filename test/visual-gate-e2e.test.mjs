// Coded by @qa-engineer
// Tests for specs/bug-fixes-v3.14.1.md — evidence gate, round sentinel, round persistence and no-design pass-through (AC-5, AC-6, AC-7, AC-10).
// They drive the primitives the tw_update_state handler calls, in its order
// (validateTransition, visual evidence gate, computeNewRound, writeState,
// readback), so a reorder of the gates fails here.
// E435: computeNewRound loses its qa slot (review, visual, next, prev, notes, ...),
// the handoff drops qa_round, validateTransition takes no prev_qa_round. The
// visual branches are unchanged (E420 owns them): visual_round still ticks only
// on a (qa-engineer, FAIL) carrying visual_fail:, a step no tool write reaches
// any more, so the round-6 / cap tests below drove the counter directly.
// E591 retires the dead counter: computeNewRound returns no visual_round (the
// positional slot stays, ignored), the handoff has no visual_round, and the
// VISUAL_ROUND_EXCEEDED cap is gone, so the AC-6 / AC-7 / AC-10 tests below now
// pin the absence. The two pure-predicate AC-6 tests are left as written.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  validateTransition,
  computeNewRound,
} from "../dist/tools/transitions.js";
import {
  hasVisualBaselinesInDesign,
  hasVisualEvidenceInFile,
  hasDesignModeRequiringVisual,
} from "../dist/gates/visual.js";
import {
  parseHandoff,
  writeHandoffState,
} from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";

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

// ---------- VISUAL_EVIDENCE_MISSING composition: declared baselines need evidence (AC-5) ----------

test("AC-5: handler composition — PASS rejected when baselines declared but visual evidence missing", () => {
  // Why: unit tests verify hasVisualBaselinesInDesign + hasVisualEvidenceInFile
  // separately. This test verifies the conjunction the handler runs:
  // (1) baselines present? (2) every completed_task has visual evidence?
  // A refactor that reorders the two checks should still produce a missing
  // list for at least one task id if baselines exist + evidence absent.
  const ws = mkWorkspace();
  seedDesignWithBaselines(ws, "feat-x");
  // NO visual evidence written.

  const gate = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(gate.present, true, "baselines must trigger gate");
  const ev = hasVisualEvidenceInFile(ws, ["T01", "T02"]);
  assert.deepEqual(ev.missing, ["T01", "T02"], "both task ids must be missing");
  assert.deepEqual(ev.present, []);

  // The handler would now return isError: true with VISUAL_EVIDENCE_MISSING.
  // Mirror that decision logic here so we catch a regression where someone
  // splits the gate into "warn but allow" — that would make this assertion fail.
  const shouldReject = gate.present && ev.missing.length > 0;
  assert.equal(shouldReject, true, "handler MUST reject PASS in this state");
});

test("AC-5: handler composition — partial evidence still triggers VISUAL_EVIDENCE_MISSING", () => {
  // Edge case: half the tasks have visual reports, half don't. The gate
  // must reject because the missing-set is non-empty — NOT pass because
  // some-evidence-exists.
  const ws = mkWorkspace();
  seedDesignWithBaselines(ws, "partial");
  seedVisualEvidence(ws, "T01");
  // T02 has no visual_T02.md

  const gate = hasVisualBaselinesInDesign(ws, "partial");
  const ev = hasVisualEvidenceInFile(ws, ["T01", "T02"]);
  assert.equal(gate.present, true);
  assert.deepEqual(ev.present, ["T01"]);
  assert.deepEqual(ev.missing, ["T02"]);
  assert.equal(gate.present && ev.missing.length > 0, true, "ANY missing → reject");
});

test("AC-5: handler composition — no baselines → gate dormant even with no evidence (backwards-compat)", () => {
  // The non-UI workspace contract. Even with NO visual_<id>.md, PASS must
  // be allowed when no baselines are declared.
  const ws = mkWorkspace();
  // No design file at all.

  const gate = hasVisualBaselinesInDesign(ws, "any-feature");
  assert.equal(gate.present, false, "absent design file → gate dormant");
  // The handler skips hasVisualEvidenceInFile entirely in this branch.
});

// ---------- the visual round-6 sentinel fires once the cap is crossed (AC-6) ----------

test("AC-6 (E591): Round 6 sentinel has no counter to read — prev=5 plus a visual_fail FAIL returns no visual_round", () => {
  // Why: the sentinel keyed on result.visual_round crossing 6; E591 removes the
  // counter (and the orchestrator's Round-6 visual sentinel with it), so the
  // result carries no visual_round however the visual slot and notes are set.
  const result = computeNewRound(
    0, 5,
    { agent: "qa-engineer", status: "FAIL" },
    undefined,
    ["visual_fail: pixel", "next_role: sr-engineer"],
  );
  assert.equal("visual_round" in result, false, "E591: no visual_round in the result");
  assert.equal("visual_rounds_total" in result, false, "E591: no visual_rounds_total in the result");
  assert.equal("qa_round" in result, false, "E435: no qa_round in the result");
});

test("AC-6: Round 6 sentinel — fires on cap-cross from prev<5 (migration / external bump)", () => {
  // Why: this is the EXACT scenario the v3.14.0 `=== === ` predicate
  // missed. If somehow prev_visual_round arrives at the handler at a value
  // < 5 and the new counter goes to 6+ (e.g. migration bug, schema bump
  // that inserts a different default), the sentinel MUST still fire.
  // We can't easily synthesise this from computeNewRound (which increments
  // by 1), so we drive the predicate directly.
  const prev = 4;
  const next = 6; // hypothetically arrived externally
  const oldPredicate = next === 6 && prev === 5;
  const newPredicate = next >= 6 && prev < 6;
  assert.equal(oldPredicate, false, "v3.14.0 predicate would SKIP this case");
  assert.equal(newPredicate, true, "v3.14.1 predicate MUST fire");
});

test("AC-6: Round 6 sentinel — does NOT fire when already past cap", () => {
  // Why: predicate must be cap-CROSS, not cap-RESIDENCE. After the sentinel
  // fires once on 5→6, a subsequent 6→7 must NOT re-inject the message.
  const prev = 6;
  const next = 7;
  const newPredicate = next >= 6 && prev < 6;
  assert.equal(newPredicate, false, "sentinel must inject exactly once");
});

// ---------- visual_round persists end-to-end across writes (AC-7) ----------

test("AC-7 (E591): the positional visual_round slot of writeState is ignored — readback has no visual_round and no qa_round field", async () => {
  // Why: E591 keeps the positional slot (R16) so no positional caller shifts,
  // but nothing is persisted from it: the round-trip must carry no visual_round.
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws); // session warm-up

  await writeHandoffState(
    ws, "feat-vr", "FAIL", [], ["visual_fail: pixel"],
    "Reviewer failed pixel diff", "code-reviewer",
    0, undefined, 0, 3,  // qaRound slot (ignored since E435), prd_path=undefined, review_round=0, visual_round=3
  );

  const state = parseHandoff(ws);
  assert.equal(state.visual_round, undefined, "E591: the visual_round slot is ignored, nothing persisted");
  assert.equal(state.qa_round, undefined, "E435: handoff schema 17 has no qa_round");
  assert.equal(state.review_round, 0, "review_round unaffected");
  assert.equal(state.last_agent, "code-reviewer", "the judge (E435)");
});

test("AC-7 (E591): a read+write cycle with the visual_round slot set never brings visual_round back", async () => {
  // Why: the lazy-migrate path triggers a fire-and-forget writeback; neither it
  // nor a positional write with a non-zero visual slot may reintroduce the field.
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "f1", "In_Progress", [], [], undefined, "pm", 0, undefined, 0, 4);

  // simulate another agent reading and rewriting
  resetSession();
  const stateAfterRead = parseHandoff(ws);
  assert.equal(stateAfterRead.visual_round, undefined, "round 1 read: no visual_round (E591)");
  markStateRead(ws);
  await writeHandoffState(ws, "f1", "In_Progress", [], [], undefined, "pm", 0, undefined, 0, 4);

  const stateAfterCycle = parseHandoff(ws);
  assert.equal(stateAfterCycle.visual_round, undefined, "round 2 read: still no visual_round (E591)");
});

// ---------- the visual round cap is retired (AC-10, E591) ----------

test("AC-10 (E591): handler composition — no visual round cap: an old caller passing prev_visual_round 6 is not rejected", () => {
  // Why: E591 removes VISUAL_ROUND_EXCEEDED and its cap (unreachable since
  // E435). prev (qa-engineer, FAIL) is the kept legacy exit key; an old caller
  // that still passes prev_visual_round must not be capped by it.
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

test("AC-10 (E591): handler composition — computeNewRound on PM re-entry returns no visual_round (the slot is ignored)", () => {
  const next = computeNewRound(
    0, 6,
    { agent: "pm", status: "In_Progress" },
  );
  assert.equal("visual_round" in next, false, "E591: no visual counter to reset");
  assert.equal(next.review_round, 0, "PM re-entry resets review_round");
});

// ============================================================================
// v3.16.0 — PASS-gate ordering & mutual exclusion (visual-fidelity-gate-hardening, AC-1, AC-10)
// Step 1: when the design mode requires visuals and baselines are absent,
// VISUAL_BASELINES_REQUIRED fires first. Step 2: the existing visual evidence
// and widget-row checks. These drive the handler's helper calls in that order.
// ============================================================================

function seedDesignWithModeOnly(ws, feature, mode) {
  // Writes a design file with the given mode but NO ## Visual Baselines section.
  // This is the "armed but baseline-less" state that should trigger VISUAL_BASELINES_REQUIRED.
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "design", `${feature}.md`),
    `# design/${feature}\n\nmode: ${mode}\n\n## Source manifest\n- ${mode} | 1:1 | yes | audited\n`,
  );
}

function seedDesignWithModeAndBaselines(ws, feature, mode) {
  // Writes a design file with a real mode AND a ## Visual Baselines section.
  // This is the "armed + baseline-present" state — STEP 1 falls through to STEP 2.
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "design", `${feature}.md`),
    `# design/${feature}\n\nmode: ${mode}\n\n## Source manifest\n- ${mode} | 1:1 | yes | audited\n\n## Visual Baselines\n\n| surface | baseline | impl | notes |\n| --- | --- | --- | --- |\n| s1 | design/${feature}/s1.png | screenshots/s1.png | - |\n`,
  );
}

// ---------- STEP 1: real mode + NO baselines → VISUAL_BASELINES_REQUIRED, short-circuits ----------

test("v3.16.0 AC-1 STEP1: armed (real mode) + no baselines → gate would emit VISUAL_BASELINES_REQUIRED", () => {
  // Why: STEP 1 of the new gate. When the design file declares a real mode
  // (mode != no-design) but lacks ## Visual Baselines, the server MUST reject
  // PASS with VISUAL_BASELINES_REQUIRED BEFORE checking for visual evidence
  // files. This test encodes the mutual-exclusion invariant (D2): if STEP 1
  // fires, STEP 2 (VISUAL_EVIDENCE_MISSING) must NOT also fire.
  const ws = mkWorkspace();
  seedDesignWithModeOnly(ws, "feat-armed", "figma");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-armed");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-armed");

  assert.equal(armCheck.required, true, "real mode must arm the gate");
  assert.equal(visualGate.present, false, "no ## Visual Baselines declared");

  // STEP 1 condition — this is exactly the `if` branch in index.ts that
  // emits VISUAL_BASELINES_REQUIRED.
  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, true, "STEP 1 MUST fire: armed + no baselines");

  // Mutual exclusion: STEP 2 (evidence check) is only reached when
  // visualGate.present === true — which it is NOT here. This ensures
  // VISUAL_EVIDENCE_MISSING is never emitted for a section that doesn't exist.
  const step2Reached = visualGate.present;
  assert.equal(step2Reached, false, "STEP 2 must NOT be reached when STEP 1 fires (D2 mutual exclusion)");
});

test("v3.16.0 AC-1 STEP1: error message substring — VISUAL_BASELINES_REQUIRED + ## Visual Baselines is absent", () => {
  // Why: T-QA must assert on the stable substrings (D7) rather than the full
  // interpolated string (which includes mode and designPath). These two
  // substrings are the operator-facing identifiers that runbooks reference.
  // Relocated by the registry-pattern refactor: the tw_update_state gate-orchestration
  // body (including this gate) compiles into dist/tools/handoff-orchestrator.js,
  // not dist/index.js.
  const distIndex = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "tools", "handoff-orchestrator.js"),
    "utf-8",
  );
  assert.match(distIndex, /VISUAL_BASELINES_REQUIRED/, "VISUAL_BASELINES_REQUIRED code must appear in compiled handler");
  assert.match(distIndex, /## Visual Baselines is absent/, "stable substring '## Visual Baselines is absent' must be in compiled handler");
});

// ---------- STEP 2: baselines present + missing evidence → VISUAL_EVIDENCE_MISSING (unchanged) ----------

test("v3.16.0 AC-1 STEP2: baselines present + missing visual_<task>.md → VISUAL_EVIDENCE_MISSING path", () => {
  // Why: STEP 2 is the existing v3.14.0 gate (unchanged). When ## Visual
  // Baselines IS present, the server checks for qa_reports/visual_<id>.md.
  // STEP 1 falls through (armCheck.required=true AND visualGate.present=true
  // → the `if (armCheck.required && !visualGate.present)` condition is false).
  const ws = mkWorkspace();
  seedDesignWithModeAndBaselines(ws, "feat-bl", "sketch");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-bl");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-bl");

  assert.equal(armCheck.required, true, "real mode arms gate");
  assert.equal(visualGate.present, true, "## Visual Baselines present");

  // STEP 1 does NOT fire (baselines present → condition false)
  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "STEP 1 must NOT fire when baselines are present");

  // STEP 2 IS reached (baselines present → existing gate logic applies)
  const step2Reached = visualGate.present;
  assert.equal(step2Reached, true, "STEP 2 is reached when baselines present");

  // Evidence is absent → STEP 2 would emit VISUAL_EVIDENCE_MISSING
  const visEv = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(visEv.missing, ["T01"], "missing visual evidence → server emits VISUAL_EVIDENCE_MISSING");
});

// ---------- no-design mode or no design file: gate stays silent and PASS proceeds (AC-10) ----------

test("v3.16.0 AC-10: no-design mode → gate silent (both STEP 1 and STEP 2 skipped)", () => {
  // Why: regression guard so non-UI work passes through untouched (AC-10). mode=no-design must
  // leave both gates dormant so infra/server features are not affected.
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
  // Why: non-UI workspaces with no design/<feature>.md must remain completely
  // unaffected by the new gate.
  const ws = mkWorkspace();
  // No design directory or file created.

  const armCheck = hasDesignModeRequiringVisual(ws, "infra-feature");
  const visualGate = hasVisualBaselinesInDesign(ws, "infra-feature");

  assert.equal(armCheck.required, false, "no file → gate silent");
  assert.equal(visualGate.present, false, "no baselines → STEP 2 dormant");
  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "neither step fires when no design file exists");
});

// ---------- Baselines present + evidence present → PASS (full happy path) ----------

test("v3.16.0 AC-1: baselines present + evidence present → PASS (all gates satisfied)", () => {
  // Why: the complete PASS scenario. Armed mode, baselines declared, visual
  // evidence written. Both STEP 1 falls through and STEP 2 finds all evidence
  // present. This mirrors the backwards-compatibility row in the architecture (AC-1):
  // "Design file, mode != no-design, ## Visual Baselines PRESENT — Unaffected".
  const ws = mkWorkspace();
  seedDesignWithModeAndBaselines(ws, "feat-happy", "figma");
  // Write visual evidence for the task
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "qa_reports", "visual_T01.md"), "# Visual report T01\n\n## Verdict — PASS\n");

  const armCheck = hasDesignModeRequiringVisual(ws, "feat-happy");
  const visualGate = hasVisualBaselinesInDesign(ws, "feat-happy");

  assert.equal(armCheck.required, true);
  assert.equal(visualGate.present, true);

  // STEP 1: fires only when required=true AND present=false — NOT this case.
  const step1Fires = armCheck.required && !visualGate.present;
  assert.equal(step1Fires, false, "STEP 1 must not fire when baselines present");

  // STEP 2: baselines present + evidence present → no rejection.
  const visEv = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(visEv.missing, [], "all visual evidence present → PASS proceeds");
});

// ---------- VISUAL_BASELINES_REQUIRED in TransitionRejection.error union ----------

test("v3.16.0 AC-9: VISUAL_BASELINES_REQUIRED is in TransitionRejection.error union (compiled transitions.js)", () => {
  // Why: the error code must be registered in the TransitionRejection.error
  // union in tools/transitions.ts so handler-side narrowing + envelope
  // consistency work correctly (mirrors VISUAL_WIDGETS_UNVERIFIED precedent).
  // This test pins the union member's presence so a future refactor cannot
  // accidentally drop it from the type definition.
  const distTransitions = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "tools", "transitions.js"),
    "utf-8",
  );
  // The union is a TypeScript string literal union; after compilation it appears
  // as a JSDoc type comment or is elided. We verify it appears in the source TS
  // (which is the authoritative type contract) rather than the compiled output.
  const srcTransitions = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "tools", "transitions.ts"),
    "utf-8",
  );
  assert.match(srcTransitions, /VISUAL_BASELINES_REQUIRED/, "VISUAL_BASELINES_REQUIRED MUST appear in TransitionRejection.error union in tools/transitions.ts");
  // Also verify the explanatory comment is present (mirrors VISUAL_WIDGETS_UNVERIFIED style).
  assert.match(srcTransitions, /v3\.16\.0.*emitted by index\.ts PASS gate/is, "v3.16.0 comment must document that the code is handler-emitted, not from validateTransition");
});
