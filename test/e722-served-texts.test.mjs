import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { TOOL_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));

const UPDATE_STATE = TOOL_REGISTRY.find((entry) => entry.name === "tw_update_state");
const FIELDS = UPDATE_STATE.inputSchema.properties;
const SERVED_CAP = 13431;

const REJECTING_CODES = {
  agent_id: ["AGENT_ID_REQUIRED"],
  completed_tasks: ["NON_JUDGE_COMPLETED_TASKS_REJECTED"],
  qa_suite_result: ["MISSING_EVIDENCE", "REVIEW_VERDICT_STATUS_MISMATCH"],
  expected_red_diff: ["EXPECTED_RED_DIFF_MISSING", "REVIEW_VERDICT_STATUS_MISMATCH"],
  ac_execution_log: ["AC_EXECUTION_LOG_MISSING"],
  review_task_ids: ["QA_REVIEW_TARGET_REQUIRED"],
  review_verdict: ["REVIEW_VERDICT_STATUS_MISMATCH"],
  cut_approved: ["CUT_APPROVAL_REQUIRED"],
  scope_decision: ["CUT_APPROVAL_REQUIRED"],
  external_refs: ["EXTERNAL_REFS_UNRESOLVED"],
  dispatch_pins: ["DISPATCH_PIN_TIER_REJECTED"],
  dispatch_mode: ["REPRO_MANIFEST_MISSING"],
  lease_override: ["FEATURE_LEASE_HELD"],
};

const MOVED_OUT = [
  ["the handoff schema version that brought a field", /handoff schema v\d/i],
  ["what a field replaced", /legacy/i],
  ["the line the server writes at the head of a judge report", /suite-result:/],
  ["the heading the server writes into a judge report", /## (Expected-Red Diff|AC Execution Log)/],
  ["what tw_get_state reports about a stored pin", /dispatch_pins_advisory/],
];

test("E722 S1: the name, description and schema of tw_update_state, as the server sends them, are at most 13431 characters", () => {
  const served = JSON.stringify({ name: UPDATE_STATE.name, description: UPDATE_STATE.description, inputSchema: UPDATE_STATE.inputSchema });
  assert.ok(served.length <= SERVED_CAP, `tw_update_state is ${served.length} characters as served, above ${SERVED_CAP}`);
});

test("E722 S2: every field description that named the code rejecting a wrong value still names it", () => {
  for (const [field, codes] of Object.entries(REJECTING_CODES)) {
    assert.ok(Object.hasOwn(FIELDS, field), `tw_update_state has the field ${field}`);
    for (const code of codes) assert.ok(FIELDS[field].description.includes(code), `the description of ${field} names ${code}`);
  }
});

test("E722 S3: no field description says what the server does with a field after the write is accepted, beyond whether the field is kept", () => {
  for (const [field, { description = "" }] of Object.entries(FIELDS)) {
    for (const [what, pattern] of MOVED_OUT) assert.ok(!pattern.test(description), `the description of ${field} holds ${what}: ${description}`);
  }
});

const ADAPTER_TEMPLATES = ["claude.md", "codex.md", "antigravity.md"];

test("E722 S6: each adapter template asks for the watermark once the session acts in an agc role and for none without a role", () => {
  for (const file of ADAPTER_TEMPLATES) {
    const lines = fs.readFileSync(path.join(ROOT, "templates", "agent-adapters", file), "utf-8").split(/\r?\n/).filter((line) => line.startsWith("- Watermark:"));
    assert.equal(lines.length, 1, `${file}: one watermark line`);
    assert.match(lines[0], /^- Watermark: required (on every reply )?once you act in an agc role[,.] /, `${file}: the rule starts with an agc role`);
    assert.ok(lines[0].endsWith(" With no agc role, write none."), `${file}: without a role no watermark is written`);
    assert.ok(lines[0].includes("in the format of Constitution §1's watermark table"), `${file}: the format is still the constitution's`);
  }
});

function runHook(prepare = () => {}, env = {}) {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "e722-hook-"));
  fs.mkdirSync(path.join(workspace, ".current"), { recursive: true });
  try {
    prepare(workspace);
    const out = execFileSync("node", [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: workspace, AGC_SERVER_ROOT: ROOT, ...env },
      encoding: "utf-8",
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

const hintLines = (context) => context.split("\n").filter((line) => line.startsWith("Recommended model"));

test("E722 S7: the SessionStart hook names the recommended model in the sentence of the role prompts, with no tier label, for each of the four model names", () => {
  for (const [label, env] of [["lite", { AGC_DEFAULT_SKILL: "lite" }], ["full", { AGC_DEFAULT_SKILL: "full" }]]) {
    assert.deepEqual(hintLines(runHook(undefined, env)), ["Recommended model for this role: sonnet."], `${label}: the model of the SOP as shipped`);
  }
  for (const model of ["opus", "sonnet", "haiku", "fable"]) {
    const context = runHook((workspace) => {
      fs.writeFileSync(path.join(workspace, ".current", "skill-coordinator-lite.md"), `---\nrecommended_model: ${model}\n---\n# Skill: coordinator-lite\n\nA workspace's own SOP.\n`);
    }, { AGC_DEFAULT_SKILL: "lite" });
    assert.deepEqual(hintLines(context), [`Recommended model for this role: ${model}.`], `an SOP of the workspace that recommends ${model}`);
  }
});
