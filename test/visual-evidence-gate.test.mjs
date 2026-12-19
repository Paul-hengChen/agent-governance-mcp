// Coded by @qa-engineer
// Tests for specs/pixel-perfect-fixes-v3.14.md — AC-5, AC-6, AC-10.
// Asserts the Constitution §3.1 visual evidence gate: when
// design/<active_feature>.md contains `## Visual Baselines`, server
// rejects PASS unless qa_reports/visual_<task-id>.md exists for every
// task id in the round.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  hasVisualBaselinesInDesign,
  hasVisualEvidenceInFile,
  hasDesignModeRequiringVisual,
} from "../dist/gates/visual.js";
import { hasScopeDecision } from "../dist/gates/scope-decision.js";

function mkWorkspace() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "visgate-"));
}

function writeDesignWithBaselines(ws, feature, hasH2) {
  const dir = path.join(ws, "design");
  fs.mkdirSync(dir, { recursive: true });
  const body = hasH2
    ? `# design/${feature}\n\n## Source manifest\n- figma | 1:1 | yes | audited | -\n\n## Visual Baselines\n\n| surface | baseline | impl | notes |\n| --- | --- | --- | --- |\n| wizard.step1 | design/wizard/step1.png | screenshots/step1.png | landscape |\n`
    : `# design/${feature}\n\n## Source manifest\n- figma | 1:1 | yes | audited | -\n`;
  fs.writeFileSync(path.join(dir, `${feature}.md`), body);
}

function writeVisualEvidence(ws, taskId) {
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `visual_${taskId}.md`), `# Visual report ${taskId}\n\n## Verdict — PASS\n`);
}

// ---------- hasVisualBaselinesInDesign ----------

test("AC-5: gate dormant when design file is absent (non-UI workspace)", () => {
  const ws = mkWorkspace();
  const result = hasVisualBaselinesInDesign(ws, "anything");
  assert.equal(result.present, false, "no design file → gate stays silent");
  assert.ok(result.designPath.endsWith("design/anything.md"), "designPath surfaces resolved path for callers");
});

test("AC-5: gate dormant when design file has no ## Visual Baselines H2 (v3.13.0-style audit)", () => {
  const ws = mkWorkspace();
  writeDesignWithBaselines(ws, "feat-x", false);
  const result = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(result.present, false, "no baselines declared → gate stays silent");
});

test("AC-5: gate triggers when design file declares ## Visual Baselines", () => {
  const ws = mkWorkspace();
  writeDesignWithBaselines(ws, "feat-x", true);
  const result = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(result.present, true, "## Visual Baselines H2 → gate fires");
});

test("AC-5: empty active_feature collapses to dormant gate (defensive)", () => {
  const ws = mkWorkspace();
  const result = hasVisualBaselinesInDesign(ws, "");
  assert.equal(result.present, false, "empty feature name must not trigger gate");
});

test("AC-5: active_feature with path-unsafe characters is sanitised (slashes collapsed)", () => {
  // Why: a hostile feature name with `/` characters must not escape the
  // workspace/design/ directory. The sanitiser replaces [^A-Za-z0-9._-]
  // with underscore — so any path-segment characters collapse to `_`,
  // keeping the resolved path inside design/.
  const ws = mkWorkspace();
  const result = hasVisualBaselinesInDesign(ws, "evil/feature/name");
  assert.ok(result.designPath.includes(path.join(ws, "design")), "designPath must remain inside workspace/design/");
  assert.ok(!result.designPath.includes("/evil/"), "slashes in feature name must be sanitised");
});

// ---------- sanitiser collapses the `..` literal (AC-3, v3.14.1) ----------

test("v3.14.1 AC-3: sanitiser collapses `..` literal in active_feature", () => {
  // Why: v3.14.0 sanitiser replaced `/` with `_` so `../etc/passwd` could
  // not traverse — BUT the `..` literal itself survived as a filename
  // component. v3.14.1 adds a `\\.\\.+` → `_` collapse so hostile names
  // like `..feat` or `pp..pp` produce safe filenames without surprising
  // `..` segments. This test pins the new behaviour.
  const ws = mkWorkspace();
  const r1 = hasVisualBaselinesInDesign(ws, "..feat");
  assert.ok(!r1.designPath.includes(".."), "leading `..` MUST be collapsed");
  assert.ok(r1.designPath.endsWith("_feat.md"), "expected sanitised filename _feat.md");

  const r2 = hasVisualBaselinesInDesign(ws, "f..oo");
  assert.ok(!r2.designPath.includes(".."), "middle `..` MUST be collapsed");
  assert.ok(r2.designPath.endsWith("f_oo.md"));

  const r3 = hasVisualBaselinesInDesign(ws, "...");
  assert.ok(!r3.designPath.includes(".."), "`...` MUST collapse to `_`");
  assert.ok(r3.designPath.endsWith("_.md"));
});

test("v3.14.1 AC-3: single `.` survives (legitimate filename character)", () => {
  // Why: the sanitiser must NOT clobber single dots — `feat.v2` is a valid
  // feature name. Only 2+ consecutive dots are collapsed.
  const ws = mkWorkspace();
  const result = hasVisualBaselinesInDesign(ws, "feat.v2");
  assert.ok(result.designPath.endsWith("feat.v2.md"), "single dots must survive");
});

// ---------- a read error is silently swallowed, intentionally (AC-9, v3.14.1) ----------

test("v3.14.1 AC-9: hasVisualBaselinesInDesign silently returns { present: false } on read error", () => {
  // Why: the silent-swallow is confirmed intentional (AC-9; matches
  // hasEvidenceInFile convention — existence-check rather than error
  // propagation). A future fail-loud variant would be a v3.15.0 API change.
  // This test pins the current contract so a refactor doesn't accidentally
  // start throwing.
  const ws = mkWorkspace();
  // Create design file then delete dir between mkdir and read — simulates
  // a race / permission issue. The function MUST NOT throw.
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  const filePath = path.join(ws, "design", "broken.md");
  // Make a file that exists but is empty + immediately remove it after the
  // existsSync check. The simpler route: just confirm the catch-block
  // handles bad UTF-8.
  fs.writeFileSync(filePath, Buffer.from([0xff, 0xfe, 0xfd, 0x00]));  // invalid UTF-8

  let threw = false;
  let result;
  try {
    result = hasVisualBaselinesInDesign(ws, "broken");
  } catch (e) {
    threw = true;
  }
  assert.equal(threw, false, "MUST NOT throw on bad-encoding read");
  assert.ok(result, "MUST return a result object even on read failure");
  assert.equal(result.present, false, "MUST default to `present: false` on swallow");
});

test("AC-5: ## Visual Baselines match is case-insensitive (multiline)", () => {
  const ws = mkWorkspace();
  const dir = path.join(ws, "design");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "feat.md"), "# x\n\n## visual baselines\n\n(lowercase variant)\n");
  const result = hasVisualBaselinesInDesign(ws, "feat");
  assert.equal(result.present, true, "case-insensitive match required");
});

// ---------- hasVisualEvidenceInFile ----------

test("AC-10: visual evidence absent → all task ids reported missing", () => {
  const ws = mkWorkspace();
  const result = hasVisualEvidenceInFile(ws, ["T01", "T02", "T03"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T01", "T02", "T03"]);
});

test("AC-10: visual evidence present for some tasks → partial split", () => {
  const ws = mkWorkspace();
  writeVisualEvidence(ws, "T01");
  writeVisualEvidence(ws, "T03");
  const result = hasVisualEvidenceInFile(ws, ["T01", "T02", "T03"]);
  assert.deepEqual(result.present, ["T01", "T03"]);
  assert.deepEqual(result.missing, ["T02"]);
});

test("AC-10: task ids are sanitised before path resolution (no traversal)", () => {
  // Why: same defense as hasEvidenceInFile / hasCodeReviewEvidenceInFile.
  // A task id like "../../etc/passwd" must collapse to a safe filename.
  const ws = mkWorkspace();
  const result = hasVisualEvidenceInFile(ws, ["../../etc/passwd"]);
  // The sanitised name will look like "______etc_passwd"; we don't assert
  // the exact transform, only that the lookup remained inside the workspace.
  assert.deepEqual(result.present, []);
  assert.equal(result.missing.length, 1);
});

test("AC-10: empty task id list returns empty present and missing arrays", () => {
  const ws = mkWorkspace();
  const result = hasVisualEvidenceInFile(ws, []);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, []);
});

// ---------- Integration: gate + evidence ----------

test("AC-5 + AC-10: complete gate flow — design declares baselines AND evidence present", () => {
  const ws = mkWorkspace();
  writeDesignWithBaselines(ws, "feat-x", true);
  writeVisualEvidence(ws, "T01");
  const gate = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(gate.present, true);
  const evidence = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(evidence.missing, [], "evidence present → gate would accept PASS");
});

test("AC-5 + AC-10: gate fires but evidence missing — PASS would be rejected", () => {
  const ws = mkWorkspace();
  writeDesignWithBaselines(ws, "feat-x", true);
  // Intentionally no visual_<id>.md
  const gate = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(gate.present, true);
  const evidence = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(evidence.missing, ["T01"], "evidence missing → server would return VISUAL_EVIDENCE_MISSING");
});

// ============================================================================
// v3.16.0 — hasDesignModeRequiringVisual (visual-fidelity-gate-hardening, AC-1, AC-10)
// Tests for the new self-arming signal helper (tools/evidence-file.ts).
// parseDesignMode is private; all branches are exercised indirectly via
// hasDesignModeRequiringVisual, which is the exported gate contract.
// ============================================================================

// ---------- Helpers ----------

function writeDesignWithMode(ws, feature, modeText) {
  // modeText is the full file body; caller controls Mode line shape.
  const dir = path.join(ws, "design");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${feature}.md`), modeText);
}

// ---------- hasDesignModeRequiringVisual recognises all three Mode shapes (AC-1) ----------

test("v3.16.0 AC-1: ## Mode H2 section style — figma → required:true", () => {
  // Why: the design-auditor template may emit a `## Mode` H2 heading with the
  // mode value on the next content line. The parser MUST accept this shape
  // (the parser is deliberately permissive so both real-world forms work; D4).
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n## Mode\n\nfigma\n\n## Source manifest\n- figma | 1:1 | yes | audited\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "H2-style figma mode must arm the gate");
  assert.equal(r.mode, "figma");
});

test("v3.16.0 AC-1: **Mode** bullet (em-dash) style — sketch → required:true", () => {
  // Why: the design-auditor template bullet emits `**Mode** — <value>`.
  // The em-dash separator must be tolerated (D4).
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n- **Mode** — sketch\n\n## Source manifest\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "**Mode** bullet em-dash style must arm the gate");
  assert.equal(r.mode, "sketch");
});

test("v3.16.0 AC-1: mode: inline key style — no-design → required:false", () => {
  // Why: the no-design fast-path (design-auditor L14) writes `mode: no-design`.
  // This is the colon-inline form. The parser MUST detect it AND return
  // required:false, so these workspaces remain silent pass-through (AC-10).
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\nmode: no-design\n\nReason: server-only feature.\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, false, "mode: no-design MUST NOT arm the gate");
  assert.equal(r.mode, "no-design");
});

// ---------- real design modes arm the visual gate (AC-1) ----------

test("v3.16.0 AC-1: real mode (figma) → required:true (via inline bullet form)", () => {
  // Why: asserts the core AC-1 invariant — any real mode other than no-design
  // MUST set required:true. Contrast with the no-design fast-path above.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "- **Mode** — figma\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "figma mode must arm the gate");
});

// ---------- no design file means the gate stays silent (AC-10) ----------

test("v3.16.0 AC-10: no design file → required:false (non-UI workspace)", () => {
  // Why: the most common non-UI case. No design/<feature>.md means the gate
  // must be completely silent — required:false, mode:null.
  const ws = mkWorkspace();
  const r = hasDesignModeRequiringVisual(ws, "server-feature");
  assert.equal(r.required, false, "absent design file must not arm the gate");
  assert.equal(r.mode, null, "mode must be null when no file exists");
  assert.ok(r.designPath.endsWith("design/server-feature.md"), "designPath must surface resolved path");
});

// ---------- Fail-open: malformed / absent Mode line ----------

test("v3.16.0 AC-1 D6: missing Mode line in existing design file → required:false (fail-open)", () => {
  // Why: a malformed design doc must NOT arm the gate (D6 — fail-open).
  // A positive non-`no-design` mode is required to arm; absence of any Mode
  // line defaults to {required:false}, not fail-closed.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n## Source manifest\n- figma | 1:1 | yes | audited\n\n## Visual Baselines\n\n| surface | baseline | impl | notes |\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, false, "no Mode line → fail-open, gate stays silent");
  assert.equal(r.mode, null, "mode must be null when no Mode line found");
});

test("v3.16.0 AC-1: read error (bad bytes) → required:false (fail-open, never throws)", () => {
  // Why: mirrors hasVisualBaselinesInDesign's silent-swallow contract (AC-9).
  // The helper must never throw on I/O or parse failure.
  const ws = mkWorkspace();
  const dir = path.join(ws, "design");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "broken.md"), Buffer.from([0xff, 0xfe, 0xfd]));
  let threw = false;
  let r;
  try { r = hasDesignModeRequiringVisual(ws, "broken"); } catch { threw = true; }
  assert.equal(threw, false, "MUST NOT throw on bad-encoding read");
  assert.ok(r, "must return a result object");
  assert.equal(r.required, false, "fail-open on read error");
  assert.equal(r.mode, null);
});

// ---------- Parser tolerance: case / backtick / em-dash ----------

test("v3.16.0 AC-1: backtick-wrapped mode value in bullet — `figma` → required:true", () => {
  // Why: the design-auditor template may emit backtick-wrapped mode names
  // like `figma`. The parser must strip markdown markup to find the token.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "- **Mode** — `figma`\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "backtick-wrapped figma must arm the gate");
  assert.equal(r.mode, "figma");
});

test("v3.16.0 AC-1: uppercase MODE in inline key — MODE: SKETCH → required:true", () => {
  // Why: the parser uses case-insensitive matching on the key. Even if an
  // operator typos `MODE: sketch` the mode value must still be parsed.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "MODE: SKETCH\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "case-insensitive key+value must arm the gate");
  assert.equal(r.mode, "sketch");
});

test("v3.16.0 AC-1: em-dash separator is handled — **Mode** — xd", () => {
  // Why: em-dash (U+2014) vs en-dash vs ASCII dash must all parse. The
  // architecture regex includes [—:-] to tolerate all three.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "- **Mode** — xd\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "em-dash separator must be parsed");
  assert.equal(r.mode, "xd");
});

// ---------- exclusion encoding: no-design is the only exempt mode (D3) ----------

test("v3.16.0 D3: paper mode arms the gate (no raster-only exemption list)", () => {
  // Why: locked Q-OQ1 decided ALL modes except no-design arm the gate.
  // paper/image/pdf are NOT exempt — they arm exactly like figma/sketch/xd.
  // This test encodes the locked human decision so it cannot be quietly
  // reverted by adding an exemption list later.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "mode: paper\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "paper mode must arm the gate (no exemption list)");
  assert.equal(r.mode, "paper");
});

test("v3.16.0 D3: image mode arms the gate (no raster-only exemption list)", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "mode: image\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "image mode must arm the gate");
  assert.equal(r.mode, "image");
});

// ---------- empty active_feature safety ----------

test("v3.16.0 AC-1: empty active_feature → required:false (defensive)", () => {
  // Mirrors the existing empty-feature test for hasVisualBaselinesInDesign.
  const ws = mkWorkspace();
  const r = hasDesignModeRequiringVisual(ws, "");
  assert.equal(r.required, false, "empty feature name must not arm the gate");
  assert.equal(r.mode, null);
});

// ============================================================================
// v3.30.0 — Scope Decision Gate (specs/server-scope-decision-gate.md)
// The scope check fires on pm -> {architect, qa-engineer} when
// hasDesignModeRequiringVisual arms it and hasScopeDecision finds no artifact.
// E592: it rejects as CUT_APPROVAL_REQUIRED (folded into the cut-approval step);
// the SCOPE_DECISION_REQUIRED code is gone.
// E435: the build entry is pm -> {architect, qa-engineer} on every feature (no
// chain_path marker); pm -> sr-engineer is a removed edge, so sr-engineer is
// no longer a gated target.
// These test hasScopeDecision directly and replicate the handler's predicate,
// so a reorder of its conditions fails here (as in visual-gate-e2e.test.mjs).
// ============================================================================

// Mirrors the index.ts:741-748 guard predicate verbatim. Returns true iff the
// handler WOULD reject the missing scope decision (CUT_APPROVAL_REQUIRED since E592) for this (prev,next,ws,feature).
// WHY a local copy: the handler block is not separately exported; encoding the
// contract here pins it so a re-order/short-circuit change in index.ts must be
// reflected (or it breaks these tests), exactly as visual-gate-e2e mirrors the
// visual-evidence decision.
function gateWouldFire(ws, feature, prevState, nextTuple) {
  const isBuildEntry =
    (nextTuple.agent === "architect" || nextTuple.agent === "qa-engineer") &&
    nextTuple.status === "In_Progress" &&
    prevState?.last_agent === "pm" &&
    prevState?.status === "In_Progress";
  if (!isBuildEntry) return false;
  const arm = hasDesignModeRequiringVisual(ws, feature);
  if (!arm.required) return false;
  return !hasScopeDecision(ws, prevState);
}

function seedArmedDesign(ws, feature) {
  // mode: figma (≠ no-design) → arms the gate, identical signal to visual gate.
  writeDesignWithMode(ws, feature, `# design/${feature}\n\nmode: figma\n`);
}

function seedFeatureSplit(ws) {
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", "feature-split.md"), "# split decision\n\n- feat A\n- feat B\n");
}

// ---------- hasScopeDecision primitive (Decision 2 contract) ----------

test("AC-3: hasScopeDecision true when handoff scope_decision === 'single-feature'", () => {
  // Why: the PM attestation path. The field is read off prevState (the
  // preceding pm:In_Progress write), so equality on that one value clears the gate.
  const ws = mkWorkspace();
  assert.equal(hasScopeDecision(ws, { scope_decision: "single-feature" }), true);
});

test("AC-2: hasScopeDecision true when .current/feature-split.md exists (existence only)", () => {
  // Why: the multi-feature split path. Existence is sufficient — the helper
  // never parses content (mirrors hasEvidenceInFile). Even with NO handoff
  // attestation, the split file alone clears the gate.
  const ws = mkWorkspace();
  seedFeatureSplit(ws);
  assert.equal(hasScopeDecision(ws, { scope_decision: undefined }), true);
});

test("AC-1: hasScopeDecision false when neither artifact present", () => {
  // Why: the gate-fires precondition. No split file + no attestation ⇒ the
  // handler rejects (CUT_APPROVAL_REQUIRED naming the scope decision, E592).
  const ws = mkWorkspace();
  assert.equal(hasScopeDecision(ws, { scope_decision: undefined }), false);
});

test("hasScopeDecision: only the literal 'single-feature' clears — wrong value rejected", () => {
  // Why: zod constrains the write to z.enum(["single-feature"]) but the helper
  // must independently reject any other value so a hand-edited handoff carrying
  // scope_decision: multi-feature does NOT silently satisfy the gate.
  const ws = mkWorkspace();
  assert.equal(hasScopeDecision(ws, { scope_decision: "multi-feature" }), false);
  assert.equal(hasScopeDecision(ws, { scope_decision: "" }), false);
});

test("hasScopeDecision: null / undefined handoffState never throws → false", () => {
  // Why: the handler may call this with a missing prevState (fresh workspace).
  // Optional chaining must default to false, not throw (Decision 2: never throws).
  const ws = mkWorkspace();
  let threw = false;
  try {
    assert.equal(hasScopeDecision(ws, null), false);
    assert.equal(hasScopeDecision(ws, undefined), false);
  } catch {
    threw = true;
  }
  assert.equal(threw, false, "MUST NOT throw on null/undefined handoffState");
});

// ---------- Gate FIRES: armed + build-entry + no decision (AC-1) ----------

test("AC-1 (E435): gate FIRES — design armed + pm→qa-engineer build entry + no scope decision", () => {
  // Why: the core enforcement edge from the scope-creep finding (A0). A design-backed
  // feature entering build via qa-engineer (the test author, E435) with no recorded
  // decision must be rejected so an oversized un-split feature cannot slip into
  // build silently.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), true);
});

test("AC-1: gate FIRES on the architect build-entry edge too (pm→architect)", () => {
  // Why: AC-1 lists BOTH architect and qa-engineer (E435) as gated build-entry targets;
  // architect-first routing (this feature's own routing) must also be gated.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "architect", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), true);
});

// ---------- Gate CLEARED by attestation / split file (AC-2, AC-3) ----------

test("AC-3: gate CLEARED by scope_decision: single-feature in handoff (attestation)", () => {
  // Why: the small-feature path. PM attests on its pm:In_Progress write; that
  // value persists and is read off prevState at build entry, clearing the gate
  // without creating a split file.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: "single-feature" };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

test("AC-2: gate CLEARED by .current/feature-split.md existence (multi-feature)", () => {
  // Why: the multi-feature path. The split artifact's existence clears the gate
  // even when no handoff attestation is set.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  seedFeatureSplit(ws);
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

// ---------- Gate SILENT for non-design workspaces (AC-5) ----------

test("AC-5: gate SILENT when no design file (non-UI workspace) — transition allowed", () => {
  // Why: the most common server-feature case. No design/<feature>.md means
  // arm.required is false, short-circuiting before hasScopeDecision is consulted.
  const ws = mkWorkspace();
  // NO design file written.
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "no-design-feat", prev, next), false);
});

test("AC-5: gate SILENT when design mode === no-design — transition allowed", () => {
  // Why: a design file that explicitly declares mode: no-design (e.g. this very
  // feature's design) must NOT arm the gate. Identical exemption to the visual gate.
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "server-feat", "# design/server-feat\n\nmode: no-design\n\nReason: server-only.\n");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "server-feat", prev, next), false);
});

// ---------- Gate SILENT for non-build transition targets (AC-6) ----------

test("AC-6 (E435): gate SILENT for non-build transition target even when design armed", () => {
  // Why: condition 1 of the arm check fails for any next-agent outside
  // {architect,qa-engineer} — e.g. pm→sr-engineer (a removed edge since E435,
  // rejected by the transition table first) or pm→pm (E613: was pm→researcher, a deleted role) — so the whole
  // guard block is skipped regardless of design presence + missing decision.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  assert.equal(gateWouldFire(ws, "feat-x", prev, { agent: "sr-engineer", status: "In_Progress" }), false);
  assert.equal(gateWouldFire(ws, "feat-x", prev, { agent: "pm", status: "In_Progress" }), false);
});

test("AC-6: gate SILENT when build target status is not In_Progress (e.g. PASS/FAIL)", () => {
  // Why: condition 1 also requires next.status === In_Progress. A qa-engineer
  // write at any non-In_Progress status is not a build-ENTRY and must not gate.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  assert.equal(gateWouldFire(ws, "feat-x", prev, { agent: "qa-engineer", status: "Blocked" }), false);
});

// ---------- Re-entry / resume safety (arch Edge Case row 1) ----------

test("Edge (E435): re-entry architect→qa-engineer NOT blocked (non-pm predecessor)", () => {
  // Why: pinning prev=pm is what makes resume safe. Once build has begun, the
  // architect→qa-engineer hop has a non-pm predecessor, so condition 2 is false
  // and the gate is structurally skipped — even with armed design + no decision.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "architect", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

test("Edge: sr-engineer self-loop NOT blocked (non-pm predecessor)", () => {
  // Why: the sr-engineer:In_Progress → sr-engineer:In_Progress self-loop (a
  // mid-build state refresh) must never re-trigger the gate.
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "sr-engineer", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "sr-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

// ---------- rejection envelope + hint (Copy Audit Gate, AC-4) ----------
// E592 re-pin (docs/tickets/E592.md change point 2, rulings R7/R20): SCOPE_DECISION_REQUIRED is folded into
// CUT_APPROVAL_REQUIRED. The scope check is now part of the cut-approval step, so the code, its registry entry
// and its union member are gone; a missing scope decision is a CUT_APPROVAL_REQUIRED rejection whose hint names
// it. The hint wording is the builder's; it must still tell the PM both ways to clear it, and must not point an
// adopter at a repo-only spec path.

test("AC-4 (E592): no SCOPE_DECISION_REQUIRED hint is left in gates/registry.ts or tools/handoff-orchestrator.ts, and no repo-only spec path", () => {
  // Why: a hint for a code that cannot fire is dead copy; the folded hint is the cut-approval rejection's.
  const root = path.resolve(import.meta.dirname, "..");
  for (const rel of [["gates", "registry.ts"], ["tools", "handoff-orchestrator.ts"]]) {
    const src = fs.readFileSync(path.join(root, ...rel), "utf-8");
    assert.ok(!src.includes("SCOPE_DECISION_REQUIRED"), `${rel.join("/")} no longer names SCOPE_DECISION_REQUIRED`);
    assert.ok(
      !src.includes("See specs/server-scope-decision-gate.md"),
      `${rel.join("/")}: the hint does not point adopters at a repo-only spec path (E458 item 8)`,
    );
  }
});

test("AC-4 (E592): an armed, approved build entry with no scope decision gets the { error, attempted, allowed, hint } envelope as CUT_APPROVAL_REQUIRED, hint naming both ways to clear it", async () => {
  // Why: AC-4 fixes the envelope to { error, attempted, allowed, hint } with isError:true; the folded scope
  // check keeps that shape under the cut-approval code, and the hint keeps both clearing artifacts.
  const { writeHandoffState } = await import("../dist/tools/handoff.js");
  const { handleUpdateState } = await import("../dist/tools/handoff-orchestrator.js");
  const { resetSession, markStateRead } = await import("../dist/guards/session.js");
  const { setActiveStorage, FileHandoffStorage } = await import("../dist/tools/storage.js");
  const { forceSeedStamp } = await import("./e148-seed-stamp.mjs");
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  const feature = "e592-ac4";
  seedArmedDesign(ws, feature);
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status: "In_Progress", completedTasks: [],
    pendingNotes: ["seed"], lastAgent: "pm", cutApproved: true,
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
  const r = await handleUpdateState({
    workspace_path: ws, active_feature: feature, status: "In_Progress", agent_id: "qa-engineer",
    completed_tasks: [], pending_notes: ["qa-engineer: writing tests"],
  });
  const text = r.content[0].text;
  assert.equal(r.isError, true, `rejected: ${text}`);
  assert.ok(text.startsWith("⛔ CUT_APPROVAL_REQUIRED\n"), `CUT_APPROVAL_REQUIRED envelope: ${text}`);
  const env = JSON.parse(text.slice(text.indexOf("{")));
  assert.equal(env.error, "CUT_APPROVAL_REQUIRED");
  assert.deepEqual(env.attempted, { prev_agent: "pm", prev_status: "In_Progress", new_agent: "qa-engineer", new_status: "In_Progress" });
  assert.ok(Array.isArray(env.allowed) && env.allowed.some((a) => a.new_agent === "qa-engineer"), "allowed echoes pm:In_Progress edges");
  assert.ok(env.hint.includes(".current/feature-split.md"), `hint names the split file: ${env.hint}`);
  assert.ok(env.hint.includes("scope_decision: single-feature"), `hint names the single-feature attestation: ${env.hint}`);
  fs.rmSync(ws, { recursive: true, force: true });
});

// ---------- the folded code left the TransitionRejection.error union (AC-8) ----------

test("AC-8 (E592): SCOPE_DECISION_REQUIRED is no longer in the TransitionRejection.error union (transitions.ts), which stays pure", () => {
  // Why: E592 removes the code; a union member nothing emits misleads every narrowing site. transitions.ts
  // must stay pure — assert no fs import crept in.
  const root = path.resolve(import.meta.dirname, "..");
  const transitionsTs = fs.readFileSync(path.join(root, "tools", "transitions.ts"), "utf-8");
  assert.doesNotMatch(transitionsTs, /\|\s*"SCOPE_DECISION_REQUIRED"/, "the union no longer includes the token");
  assert.doesNotMatch(
    transitionsTs,
    /from\s+["']node:fs["']|from\s+["']fs["']|require\(["']fs["']\)/,
    "transitions.ts must stay pure (no fs import) — gate reads fs handler-side only",
  );
});

// ---------- E319: the declared (leftmost) mode wins over negation prose ----------

test("E319 AC-E319-3: `image (no Figma)` -> mode image, required:true (was mis-parsed as figma)", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n- **Mode** — image (no Figma)\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.mode, "image");
  assert.equal(r.required, true);
});

test("E319 AC-E319-2: `mode: no-design (no Figma)` -> mode no-design, required:false", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\nmode: no-design (no Figma)\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.mode, "no-design");
  assert.equal(r.required, false);
});

test("E319 AC-E319-4: multi-mode line `mode: paper / figma` -> leftmost wins (paper)", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\nmode: paper / figma\n");
  assert.equal(hasDesignModeRequiringVisual(ws, "feat").mode, "paper");
});

test("E319 AC-E319-5: backtick-wrapped value with trailing prose (`pdf` — exported from Figma) -> pdf", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\nmode: `pdf` — exported from Figma\n");
  assert.equal(hasDesignModeRequiringVisual(ws, "feat").mode, "pdf");
});

test("E319 AC-E319-5: a Mode line naming no known mode returns that token and arms the checks", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\nmode: freehand\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.mode, "freehand");
  assert.equal(r.required, true);
});
