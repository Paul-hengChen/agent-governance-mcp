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
  const ws = mkWorkspace();
  const result = hasVisualBaselinesInDesign(ws, "evil/feature/name");
  assert.ok(result.designPath.includes(path.join(ws, "design")), "designPath must remain inside workspace/design/");
  assert.ok(!result.designPath.includes("/evil/"), "slashes in feature name must be sanitised");
});

test("v3.14.1 AC-3: sanitiser collapses `..` literal in active_feature", () => {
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
  const ws = mkWorkspace();
  const result = hasVisualBaselinesInDesign(ws, "feat.v2");
  assert.ok(result.designPath.endsWith("feat.v2.md"), "single dots must survive");
});

test("v3.14.1 AC-9: hasVisualBaselinesInDesign silently returns { present: false } on read error", () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  const filePath = path.join(ws, "design", "broken.md");
  fs.writeFileSync(filePath, Buffer.from([0xff, 0xfe, 0xfd, 0x00]));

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
  const ws = mkWorkspace();
  const result = hasVisualEvidenceInFile(ws, ["../../etc/passwd"]);
  assert.deepEqual(result.present, []);
  assert.equal(result.missing.length, 1);
});

test("AC-10: empty task id list returns empty present and missing arrays", () => {
  const ws = mkWorkspace();
  const result = hasVisualEvidenceInFile(ws, []);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, []);
});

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
  const gate = hasVisualBaselinesInDesign(ws, "feat-x");
  assert.equal(gate.present, true);
  const evidence = hasVisualEvidenceInFile(ws, ["T01"]);
  assert.deepEqual(evidence.missing, ["T01"], "evidence missing → server would return VISUAL_EVIDENCE_MISSING");
});

function writeDesignWithMode(ws, feature, modeText) {
  const dir = path.join(ws, "design");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${feature}.md`), modeText);
}

test("v3.16.0 AC-1: ## Mode H2 section style — figma → required:true", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n## Mode\n\nfigma\n\n## Source manifest\n- figma | 1:1 | yes | audited\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "H2-style figma mode must arm the gate");
  assert.equal(r.mode, "figma");
});

test("v3.16.0 AC-1: **Mode** bullet (em-dash) style — sketch → required:true", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n- **Mode** — sketch\n\n## Source manifest\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "**Mode** bullet em-dash style must arm the gate");
  assert.equal(r.mode, "sketch");
});

test("v3.16.0 AC-1: mode: inline key style — no-design → required:false", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\nmode: no-design\n\nReason: server-only feature.\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, false, "mode: no-design MUST NOT arm the gate");
  assert.equal(r.mode, "no-design");
});

test("v3.16.0 AC-1: real mode (figma) → required:true (via inline bullet form)", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "- **Mode** — figma\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "figma mode must arm the gate");
});

test("v3.16.0 AC-10: no design file → required:false (non-UI workspace)", () => {
  const ws = mkWorkspace();
  const r = hasDesignModeRequiringVisual(ws, "server-feature");
  assert.equal(r.required, false, "absent design file must not arm the gate");
  assert.equal(r.mode, null, "mode must be null when no file exists");
  assert.ok(r.designPath.endsWith("design/server-feature.md"), "designPath must surface resolved path");
});

test("v3.16.0 AC-1 D6: missing Mode line in existing design file → required:false (fail-open)", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "# design/feat\n\n## Source manifest\n- figma | 1:1 | yes | audited\n\n## Visual Baselines\n\n| surface | baseline | impl | notes |\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, false, "no Mode line → fail-open, gate stays silent");
  assert.equal(r.mode, null, "mode must be null when no Mode line found");
});

test("v3.16.0 AC-1: read error (bad bytes) → required:false (fail-open, never throws)", () => {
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

test("v3.16.0 AC-1: backtick-wrapped mode value in bullet — `figma` → required:true", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "- **Mode** — `figma`\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "backtick-wrapped figma must arm the gate");
  assert.equal(r.mode, "figma");
});

test("v3.16.0 AC-1: uppercase MODE in inline key — MODE: SKETCH → required:true", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "MODE: SKETCH\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "case-insensitive key+value must arm the gate");
  assert.equal(r.mode, "sketch");
});

test("v3.16.0 AC-1: em-dash separator is handled — **Mode** — xd", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "feat", "- **Mode** — xd\n");
  const r = hasDesignModeRequiringVisual(ws, "feat");
  assert.equal(r.required, true, "em-dash separator must be parsed");
  assert.equal(r.mode, "xd");
});

test("v3.16.0 D3: paper mode arms the gate (no raster-only exemption list)", () => {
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

test("v3.16.0 AC-1: empty active_feature → required:false (defensive)", () => {
  const ws = mkWorkspace();
  const r = hasDesignModeRequiringVisual(ws, "");
  assert.equal(r.required, false, "empty feature name must not arm the gate");
  assert.equal(r.mode, null);
});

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
  writeDesignWithMode(ws, feature, `# design/${feature}\n\nmode: figma\n`);
}

function seedFeatureSplit(ws) {
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", "feature-split.md"), "# split decision\n\n- feat A\n- feat B\n");
}

test("AC-3: hasScopeDecision true when handoff scope_decision === 'single-feature'", () => {
  const ws = mkWorkspace();
  assert.equal(hasScopeDecision(ws, { scope_decision: "single-feature" }), true);
});

test("AC-2: hasScopeDecision true when .current/feature-split.md exists (existence only)", () => {
  const ws = mkWorkspace();
  seedFeatureSplit(ws);
  assert.equal(hasScopeDecision(ws, { scope_decision: undefined }), true);
});

test("AC-1: hasScopeDecision false when neither artifact present", () => {
  const ws = mkWorkspace();
  assert.equal(hasScopeDecision(ws, { scope_decision: undefined }), false);
});

test("hasScopeDecision: only the literal 'single-feature' clears — wrong value rejected", () => {
  const ws = mkWorkspace();
  assert.equal(hasScopeDecision(ws, { scope_decision: "multi-feature" }), false);
  assert.equal(hasScopeDecision(ws, { scope_decision: "" }), false);
});

test("hasScopeDecision: null / undefined handoffState never throws → false", () => {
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

test("AC-1 (E435): gate FIRES — design armed + pm→qa-engineer build entry + no scope decision", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), true);
});

test("AC-1: gate FIRES on the architect build-entry edge too (pm→architect)", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "architect", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), true);
});

test("AC-3: gate CLEARED by scope_decision: single-feature in handoff (attestation)", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: "single-feature" };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

test("AC-2: gate CLEARED by .current/feature-split.md existence (multi-feature)", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  seedFeatureSplit(ws);
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

test("AC-5: gate SILENT when no design file (non-UI workspace) — transition allowed", () => {
  const ws = mkWorkspace();
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "no-design-feat", prev, next), false);
});

test("AC-5: gate SILENT when design mode === no-design — transition allowed", () => {
  const ws = mkWorkspace();
  writeDesignWithMode(ws, "server-feat", "# design/server-feat\n\nmode: no-design\n\nReason: server-only.\n");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "server-feat", prev, next), false);
});

test("AC-6 (E435): gate SILENT for non-build transition target even when design armed", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  assert.equal(gateWouldFire(ws, "feat-x", prev, { agent: "sr-engineer", status: "In_Progress" }), false);
  assert.equal(gateWouldFire(ws, "feat-x", prev, { agent: "pm", status: "In_Progress" }), false);
});

test("AC-6: gate SILENT when build target status is not In_Progress (e.g. PASS/FAIL)", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "pm", status: "In_Progress", scope_decision: undefined };
  assert.equal(gateWouldFire(ws, "feat-x", prev, { agent: "qa-engineer", status: "Blocked" }), false);
});

test("Edge (E435): re-entry architect→qa-engineer NOT blocked (non-pm predecessor)", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "architect", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "qa-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

test("Edge: sr-engineer self-loop NOT blocked (non-pm predecessor)", () => {
  const ws = mkWorkspace();
  seedArmedDesign(ws, "feat-x");
  const prev = { last_agent: "sr-engineer", status: "In_Progress", scope_decision: undefined };
  const next = { agent: "sr-engineer", status: "In_Progress" };
  assert.equal(gateWouldFire(ws, "feat-x", prev, next), false);
});

test("AC-4 (E592): no SCOPE_DECISION_REQUIRED hint is left in gates/registry.ts or tools/handoff-orchestrator.ts, and no repo-only spec path", () => {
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

test("AC-8 (E592): SCOPE_DECISION_REQUIRED is no longer in the TransitionRejection.error union (transitions.ts), which stays pure", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const transitionsTs = fs.readFileSync(path.join(root, "tools", "transitions.ts"), "utf-8");
  assert.doesNotMatch(transitionsTs, /\|\s*"SCOPE_DECISION_REQUIRED"/, "the union no longer includes the token");
  assert.doesNotMatch(
    transitionsTs,
    /from\s+["']node:fs["']|from\s+["']fs["']|require\(["']fs["']\)/,
    "transitions.ts must stay pure (no fs import) — gate reads fs handler-side only",
  );
});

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
