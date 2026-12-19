// Coded by @qa-engineer
// Tests for specs/e453-served-text-v5.md AC1-AC3, AC5-AC12, AC16-AC27 (tickets E453, E454, E456, E458).
// WHY: the v5 chain (qa-engineer writes the tests, sr-engineer builds, code-reviewer judges) shipped
// with served rule text, tool descriptions and docs that still describe the old chain or disagree with
// the server: a rejection step that starts with a call that always fails, a resume check that STOPs a
// resumed review, Limits rows that misstate the caps
// and their scope. These tests pin the rewritten text (spec `## Copy / Strings`, verbatim).
// Each title starts with its AC id: `--test-name-pattern "AC<n>:"` runs one AC. Text checks normalise
// runs of whitespace to one space. Base values are frozen literals in this file,
// never read through git.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");
const imp = (...p) => import(pathToFileURL(path.join(ROOT, ...p)).href);

const { validateTransition, REVIEW_ROUND_CAP_EXPORTED } = await imp("dist", "tools", "transitions.js");
const { TOOL_REGISTRY } = await imp("dist", "tools", "registry.js");

// Served text always loses the origin markers (stripOriginTags runs in every mode), so checks read
// content with them removed.
const stripOrigin = (t) => t.replace(/<!-- origin:start -->[\s\S]*?<!-- origin:end -->/g, "");
const served = (f) => stripOrigin(read("content", f));
const norm = (s) => s.replace(/\s+/g, " ");
const has = (hay, needle) => norm(hay).includes(norm(needle));
const lines = (t) => t.split("\n");
const lineStarting = (t, prefix) => {
  const hits = lines(t).filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one line starts with: ${prefix}`);
  return hits[0];
};
const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
const CONTENT_FILES = () => fs.readdirSync(path.join(ROOT, "content")).filter((f) => f.endsWith(".md")).sort();

// ------------------------------------------------------------------ Copy / Strings (spec, verbatim)

const COPY = {
  "cr.step1": "1. `tw_get_state` → `tw_detect_drift`. Confirm the previous tuple is `(sr-engineer, In_Progress)`, a pm write whose `resume_of` names you, `(code-reviewer, Blocked)`, or your own `(code-reviewer, In_Progress)` claim or checkpoint (a resumed review: re-read the inputs and continue from the step its note names). If not, STOP — coordinator routed wrong.",
  // E556 re-pin: the FAIL write also carries expected_red_diff and ac_execution_log (spec Copy e556.sop.reject-row).
  "cr.reject_head": "- **Rejection rows**: `tw_update_state(status=FAIL, agent_id=\"code-reviewer\", review_verdict=\"CHANGES_REQUESTED\", review_task_ids=[<ids>], qa_review=\"<findings>\", qa_suite_result, expected_red_diff, ac_execution_log, blocking_reason=\"<one line>\")` with `next_role` by cause and no `completed_tasks`;",
  "cr.reject_rollback": "A task is marked `[x]` only after PASS, so a rejected id normally has nothing to roll back; only for a rejected id the task list already shows `[x]`, run `tw_rollback_task(<task-id>, <reason>)` first.",
  // E606 re-pin (docs/tickets/E606.md change 11, R35 / finding R14): the visual sub-skill records each finding in
  // the visual report and writes no state; code-reviewer step 9 writes the rejection.
  "rv.row_widget": "Implementation defect: record the missing widgets in the visual report; code-reviewer step 9 writes the rejection with `next_role=\"sr-engineer\"`.",
  "rv.row_drift": "Implementation defect: record the difference in the visual report; code-reviewer step 9 writes the rejection with `next_role=\"sr-engineer\"`.",
  "rv.row_check": "Check defect: record the check and its defect in the visual report; code-reviewer step 9 writes the rejection with `next_role=\"qa-engineer\"`.",
  "limits.review_round.value": "4",
  "limits.review_round.meaning": "After the 4th code-reviewer CHANGES_REQUESTED, only pm may take the feature.",
  "limits.sr_return.meaning": "Max sr-engineer returns to qa-engineer between two `(pm, In_Progress)` writes; past it only that return is rejected. File mode only: SQLite/HTTP mode counts no returns.",
  "limits.hop.meaning": "Max auto-routing role transitions per feature; only an `active_feature` change resets the count (lite mode exempt).",
  "c15.hop": "- **Auto-routing hop cap**: per feature, across `/teamwork` sessions, role transitions are capped at the `hop` cap. Stop conditions: `skill-coordinator` §Escalation Routes. Lite mode is exempt (no auto-routing).",
  "c06.sr_return": "- Each code-reviewer rejection counts once in `review_round`, whichever role it routes to; each `(sr-engineer, In_Progress) → (qa-engineer, In_Progress)` return counts toward the `sr_return` cap, past which that return is rejected until the next `(pm, In_Progress)` write resets the count (file mode only).",
  "c12.sr_return": "Each sr-engineer return to qa-engineer counts toward the `sr_return` cap, past which that return is rejected until pm re-enters (file mode only); a scenario that cannot be built stops to pm (Blocked), never to qa-engineer.",
  "sr.read_count": "DO first read `sr_return_count` from `tw_get_state` (absent means 0; SQLite/HTTP mode never counts returns, so there the cap is not enforced) and compare it with the `sr_return` cap",
  "sr.cap_tail": "The server checks the cap on qa-engineer's claim of the return edge, not on your write: past it, that claim is rejected with `SR_RETURN_CAP_EXCEEDED` until a `(pm, In_Progress)` write resets the count.",
  "sr.repro_escape": "escalate `status=Blocked` to pm per *Escalation Routes: scenario cannot be built* (the Blocked edge is never gated)",
  // E591 re-pin: the "symmetric to REVIEW_ROUND_CAP=4" comment line belonged to the visual-round cap comment,
  // which E591 removes with the cap; the review cap's own declaration is what transitions.ts keeps.
  "tr.review_cap_decl": "const REVIEW_ROUND_CAP = 4;",
  "coord01.row_impl": "`sr-engineer`, reached through a pm-stamped opening write and `qa-engineer` (*Cheapest-Compliant-Path Intake* mini-chain)",
  "coord01.row_review": "`code-reviewer`, after `sr-engineer` or alone through the single-role judge dispatch (Constitution §3.1)",
  "coord01.row_test": "`qa-engineer`, reached through a pm-stamped opening write (*Cheapest-Compliant-Path Intake* mini-chain)",
  "integ.builder": "- **a builder** — no feature code, no tests (§2 *Test ownership*: test files belong to qa-engineer, apart from that rule's two narrow carve-outs).",
  "coord05.dispatch": "When dispatching `reviewer-visual` (subagent-dispatch tool only; `tw_switch_role` has no `reviewer-visual` role, so that fallback switches to `code-reviewer`, whose SOP loads the visual rules) — picked over",
  "coord05.void": "  authored accept-policy is void: the judge ignores it, and no server check detects it (no prose inspection).",
  "reg.cut_approved": "to clear the CUT_APPROVAL_REQUIRED gate before routing to architect/qa-engineer.",
  "reg.external_refs": "blocks the pm:In_Progress → {architect,qa-engineer}:In_Progress build-entry hop (EXTERNAL_REFS_UNRESOLVED).",
  "reg.dispatch_mode": "and code-reviewer's Expected-Red Diff becomes load-bearing for PASS (every manifest entry green, no red off the manifest).",
  "c05.builder_judge": "- **Builder ≠ judge (role-collapse guard)**: the actor that built or edited a change MUST NOT author its code-review verdict (visual verdict included) or its PASS. With no independent judge context available, the work stops at `status=Blocked` (\"awaiting an independent judge\") — never a builder-signed verdict.",
  "coord03.row39_note": "\"awaiting an independent judge\" — the builder of a surface MUST NOT author its visual verdict or PASS (builder ≠ judge, §3)",
  "rat.builder_judge": "§3, generalized to every code-review verdict and every PASS, because the same collapse",
  "da.edge": "blocks the `pm:In_Progress → {architect,qa-engineer}:In_Progress` transition",
};

// ------------------------------------------------------------------ frozen base values (commit 70d34c6)

// Check-only sites (spec D6): correct once the Limits row says 4, so they must not move.
const BASE_C08_LINE10 = "- After the `review_round` cap of code-reviewer FAILs is exhausted, only `(pm, In_Progress)` is accepted.";
const BASE_C12_LINE17 =
  "qa-engineer writes one test per ticket scenario, sr-engineer builds to those tests, and code-reviewer, the chain's judge, reviews both and writes PASS. Each code-reviewer rejection (`(code-reviewer, FAIL)`) counts once in `review_round`, whichever role it routes to; past the `review_round` cap only pm may take the feature.";
const BASE_CR_REVIEW_ROUND_SENTENCE =
  "Each rejection counts once in `review_round`, whichever role it routes to; after the `review_round` cap of FAILs only `(pm, In_Progress)` is accepted (else `REVIEW_ROUND_EXCEEDED`).";

// The 33 GateErrorCode names (gates/registry.ts `GateErrorCode` union at base).
const BASE_GATE_CODES = [
  "AGENT_ID_REQUIRED", "TRANSITION_REJECTED", "REVIEW_ROUND_EXCEEDED", "VISUAL_ROUND_EXCEEDED", "HOP_CAP_EXCEEDED",
  "SR_RETURN_CAP_EXCEEDED", "SCOPE_DECISION_REQUIRED", "CUT_APPROVAL_REQUIRED", "EXTERNAL_REFS_UNRESOLVED",
  "SOURCE_CREDIBILITY_UNVERIFIED", "FEATURE_LEASE_HELD", "LEASE_OVERRIDE_AUDIT_MISSING", "MISSING_EVIDENCE",
  "QA_COMPLETION_EVIDENCE_MISSING", "MISSING_REVIEW_EVIDENCE", "EXPECTED_RED_DIFF_MISSING", "REPRO_MANIFEST_MISSING",
  "VISUAL_BASELINES_REQUIRED", "VISUAL_EVIDENCE_MISSING", "VISUAL_WIDGETS_UNVERIFIED", "VISUAL_ASSERTIONS_REQUIRED",
  "VISUAL_REPORT_INCOMPLETE", "VISUAL_PROVENANCE_MISSING", "BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE",
  "PIXEL_GATE_ATTESTATION_MISSING", "REVIEW_VERDICT_STATUS_MISMATCH", "NON_JUDGE_COMPLETED_TASKS_REJECTED",
  "NON_REVIEWER_VERDICT_REJECTED", "QA_REVIEW_TARGET_REQUIRED", "AC_EXECUTION_LOG_MISSING", "PASS_TASKS_INCOMPLETE",
  "DISPATCH_PIN_TIER_REJECTED",
];

// The 37 content/*.md files at base; files not listed in BASE_CODE_SETS quote no gate code in backticks.
const BASE_CONTENT_FILES = [
  "const-01-core-head.md", "const-02-design-mvp.md", "const-03-core-surgical.md", "const-04-design-surgical.md",
  "const-05-core-standards.md", "const-06-chain-31-head.md", "const-07-design-chain-gates.md", "const-08-chain-31-mid.md",
  "const-09-design-chain-vround.md", "const-10-chain-31-tail.md", "const-11-design-chain-32.md", "const-12-chain-r10-s4.md",
  "const-13-design-chain-s4.md", "const-14-chain-end.md", "const-15-core-tail.md", "constitution-rationale.md",
  "coord-01-core-head.md", "coord-02-host-dispatch.md", "coord-03-core-fallback.md", "coord-04-host-watermark.md",
  "coord-05-core-visual-drift.md", "coord-06-host-token.md", "coord-07-core-sop.md", "partial-step1-preflight.md",
  "skill-architect.md", "skill-code-reviewer.md", "skill-coordinator-lite.md", "skill-design-auditor.md",
  "skill-doc-writer.md", "skill-integrator.md", "skill-pm.md", "skill-qa-engineer.md", "skill-release-engineer.md",
  "skill-researcher.md", "skill-reviewer-visual.md", "skill-spec-workshop.md", "skill-sr-engineer.md",
];

const BASE_CODE_SETS = {
  "const-05-core-standards.md": ["REVIEW_VERDICT_STATUS_MISMATCH"],
  "const-07-design-chain-gates.md": ["BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE", "VISUAL_ASSERTIONS_REQUIRED", "VISUAL_BASELINES_REQUIRED", "VISUAL_EVIDENCE_MISSING", "VISUAL_REPORT_INCOMPLETE"],
  "const-08-chain-31-mid.md": ["CUT_APPROVAL_REQUIRED", "FEATURE_LEASE_HELD", "LEASE_OVERRIDE_AUDIT_MISSING", "NON_JUDGE_COMPLETED_TASKS_REJECTED", "NON_REVIEWER_VERDICT_REJECTED", "QA_COMPLETION_EVIDENCE_MISSING", "REVIEW_VERDICT_STATUS_MISMATCH", "SCOPE_DECISION_REQUIRED"],
  "const-13-design-chain-s4.md": ["VISUAL_ASSERTIONS_REQUIRED", "VISUAL_BASELINES_REQUIRED", "VISUAL_REPORT_INCOMPLETE"],
  "const-15-core-tail.md": ["EXTERNAL_REFS_UNRESOLVED"],
  "constitution-rationale.md": ["SCOPE_DECISION_REQUIRED", "VISUAL_ASSERTIONS_REQUIRED", "VISUAL_BASELINES_REQUIRED", "VISUAL_REPORT_INCOMPLETE"],
  "coord-01-core-head.md": ["HOP_CAP_EXCEEDED"],
  "coord-02-host-dispatch.md": ["DISPATCH_PIN_TIER_REJECTED", "TRANSITION_REJECTED"],
  "coord-03-core-fallback.md": ["CUT_APPROVAL_REQUIRED", "EXTERNAL_REFS_UNRESOLVED", "FEATURE_LEASE_HELD", "HOP_CAP_EXCEEDED", "SOURCE_CREDIBILITY_UNVERIFIED"],
  "skill-code-reviewer.md": ["AC_EXECUTION_LOG_MISSING", "EXPECTED_RED_DIFF_MISSING", "MISSING_EVIDENCE", "MISSING_REVIEW_EVIDENCE", "PASS_TASKS_INCOMPLETE", "QA_COMPLETION_EVIDENCE_MISSING", "QA_REVIEW_TARGET_REQUIRED", "REVIEW_ROUND_EXCEEDED", "REVIEW_VERDICT_STATUS_MISMATCH"],
  "skill-coordinator-lite.md": ["CUT_APPROVAL_REQUIRED"],
  "skill-design-auditor.md": ["BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE", "SOURCE_CREDIBILITY_UNVERIFIED", "VISUAL_BASELINES_REQUIRED"],
  "skill-pm.md": ["EXTERNAL_REFS_UNRESOLVED", "SCOPE_DECISION_REQUIRED", "SOURCE_CREDIBILITY_UNVERIFIED"],
  "skill-qa-engineer.md": ["AGENT_ID_REQUIRED", "REPRO_MANIFEST_MISSING", "SR_RETURN_CAP_EXCEEDED", "TRANSITION_REJECTED"],
  "skill-release-engineer.md": ["FEATURE_LEASE_HELD"],
  "skill-reviewer-visual.md": ["BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE", "PIXEL_GATE_ATTESTATION_MISSING", "VISUAL_EVIDENCE_MISSING", "VISUAL_PROVENANCE_MISSING", "VISUAL_REPORT_INCOMPLETE", "VISUAL_WIDGETS_UNVERIFIED"],
  "skill-sr-engineer.md": ["REPRO_MANIFEST_MISSING", "SR_RETURN_CAP_EXCEEDED"],
};

// TOOL_REGISTRY shape at base: names, input-schema property keys, and every enum (nested path).
const DISPATCH_TIERS = ["opus", "sonnet", "haiku", "fable"];
const BASE_TOOL_SHAPE = [
  { name: "tw_get_state", keys: ["workspace_path"] },
  {
    name: "tw_update_state",
    keys: ["workspace_path", "active_feature", "status", "completed_tasks", "pending_notes", "blocking_reason", "agent_id", "qa_review", "qa_suite_result", "review_task_ids", "prd_path", "scope_decision", "scope_decision_why", "cut_approved", "external_refs", "next_role", "resume_of", "review_verdict", "dispatch_pins", "dispatch_mode", "cut_approved_source", "dispatch_mechanism", "dispatch_mechanism_tier", "lease_override"],
    enums: {
      status: ["In_Progress", "PASS", "FAIL", "Blocked"],
      scope_decision: ["single-feature"],
      "external_refs[].state": ["fetched", "indexed", "user-confirmed-ignorable", "unresolved"],
      next_role: ["pm", "researcher", "design-auditor", "architect", "sr-engineer", "code-reviewer", "qa-engineer", "release-engineer"],
      resume_of: ["code-reviewer"],
      review_verdict: ["APPROVED", "CHANGES_REQUESTED"],
      "dispatch_pins.pm": DISPATCH_TIERS,
      "dispatch_pins.researcher": DISPATCH_TIERS,
      "dispatch_pins.design-auditor": DISPATCH_TIERS,
      "dispatch_pins.architect": DISPATCH_TIERS,
      "dispatch_pins.sr-engineer": DISPATCH_TIERS,
      "dispatch_pins.code-reviewer": DISPATCH_TIERS,
      "dispatch_pins.qa-engineer": DISPATCH_TIERS,
      "dispatch_pins.release-engineer": DISPATCH_TIERS,
      dispatch_mode: ["feature", "bugfix"],
      dispatch_mechanism: ["task", "switch_role", "inline"],
    },
  },
  { name: "tw_get_next_task", keys: ["workspace_path"] },
  { name: "tw_complete_task", keys: ["workspace_path", "task_id", "note", "agent_id"] },
  { name: "tw_add_task", keys: ["workspace_path", "task_id", "description", "section"] },
  { name: "tw_rollback_task", keys: ["workspace_path", "task_id", "reason"] },
  { name: "tw_void_task", keys: ["workspace_path", "task_id", "reason"] },
  { name: "tw_detect_drift", keys: ["workspace_path"] },
  { name: "tw_sync", keys: ["workspace_path"] },
  // Re-pinned by E481 (specs/e480-e481-ticket-reviewer.md S2): the tw_switch_role role enum gains "ticket-reviewer" last.
  { name: "tw_switch_role", keys: ["workspace_path", "role"], enums: { role: ["pm", "researcher", "design-auditor", "sr-engineer", "code-reviewer", "qa-engineer", "architect", "doc-writer", "release-engineer", "coordinator", "ticket-reviewer"] } },
  { name: "tw_index_prd", keys: ["workspace_path", "prd_path", "embedding_model"] },
  { name: "tw_clear_prd_chunks", keys: ["workspace_path"] },
  { name: "tw_gate_stats", keys: ["workspace_path"] },
];

const tmpDirs = [];
after(() => {
  for (const d of tmpDirs) {
    try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* best effort */ }
  }
});

// ================================================================== E453 — code-reviewer rejection and resume

test("AC1: code-reviewer Rejection rows bullet starts with the FAIL write and rolls back only an id the task list already shows [x]", () => {
  // WHY: a task is marked [x] only after PASS, so an unconditional tw_rollback_task as the first action of a
  // rejection fails on every not-yet-passed id; the rollback must be limited to ids that really are [x].
  const cr = served("skill-code-reviewer.md");
  const bullet = lineStarting(cr, "- **Rejection rows**:");
  assert.ok(bullet.startsWith(COPY["cr.reject_head"]), "the bullet opens with cr.reject_head (the FAIL write first)");
  assert.ok(!bullet.includes("`tw_rollback_task(<task-id>, <reason>)` per rejected id"), "no unconditional per-id rollback");
  assert.ok(bullet.includes(COPY["cr.reject_rollback"]), "cr.reject_rollback present");
  const target = bullet.indexOf("`QA_REVIEW_TARGET_REQUIRED`");
  const rollback = bullet.indexOf(COPY["cr.reject_rollback"]);
  const counts = bullet.indexOf("Each rejection counts once");
  assert.ok(target >= 0 && target < rollback, "cr.reject_rollback follows the QA_REVIEW_TARGET_REQUIRED sentence");
  assert.ok(counts > rollback, "cr.reject_rollback precedes 'Each rejection counts once'");
  for (const code of ["`QA_REVIEW_TARGET_REQUIRED`", "`REVIEW_ROUND_EXCEEDED`"]) {
    assert.ok(bullet.includes(code), `the bullet keeps ${code}`);
  }
});

test("AC2: code-reviewer step 1 accepts sr-engineer In_Progress, the pm resume_of write, its own Blocked, claim and checkpoint, and STOPs otherwise", () => {
  // WHY: a crash-resumed review finds its own (code-reviewer, In_Progress) claim/checkpoint or a Blocked write
  // as the previous tuple; a step 1 that STOPs on those strands every resumed review.
  const cr = served("skill-code-reviewer.md");
  const step1 = lineStarting(cr, "1. `tw_get_state` → `tw_detect_drift`.");
  assert.equal(step1, COPY["cr.step1"], "step 1 is cr.step1 verbatim");
  for (const t of ["`(sr-engineer, In_Progress)`", "`resume_of` names you", "`(code-reviewer, Blocked)`", "`(code-reviewer, In_Progress)` claim or checkpoint"]) {
    assert.ok(step1.includes(t), `step 1 accepts ${t}`);
  }
  assert.ok(step1.includes("If not, STOP — coordinator routed wrong."), "anything else still STOPs");
});

test("AC3: reviewer-visual rejection rows carry no tw_rollback_task; widget, drift and check-defect rows are the FAIL write alone", () => {
  // WHY: the visual sub-skill copied the same always-failing rollback prefix into its STOP actions.
  const rv = served("skill-reviewer-visual.md");
  assert.ok(!rv.includes("tw_rollback_task"), "no tw_rollback_task anywhere in the visual sub-skill");
  const row = (prefix) => cells(lineStarting(rv, prefix));
  const widget = row("| Widget shape miss");
  assert.equal(widget[2], COPY["rv.row_widget"], "widget-shape row STOP action is rv.row_widget");
  assert.equal(widget[1], "`VISUAL_WIDGETS_UNVERIFIED`", "the widget row keeps its error code");
  assert.equal(row("| Material drift")[2], COPY["rv.row_drift"], "material-drift row STOP action is rv.row_drift");
  assert.equal(row("| Check defect")[2], COPY["rv.row_check"], "check-defect row STOP action is rv.row_check");
});

// ================================================================== E454 — re-stamp and sr-engineer transitions

test("AC5: following the re-stamp steps on a 4.0.0-stamped workspace ends with agc check exit 0", () => {
  // WHY: `agc init` refreshes only the CLAUDE.md block; AGENTS.md and .antigravityrules are skip-if-exists, so a
  // guide that says init re-stamps all three leaves the adopter failing `agc check`. Run the steps for real.
  const installed = JSON.parse(read("package.json")).version;
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e453-ac5-"));
  tmpDirs.push(ws);
  const agc = (...args) => spawnSync(process.execPath, [path.join(ROOT, "bin", "agc-init.mjs"), ...args], { cwd: ws, encoding: "utf-8" });
  fs.writeFileSync(path.join(ws, "CLAUDE.md"), "<!-- BEGIN agc-adapter -->\n<!-- agc-version: 4.0.0 -->\nold block\n<!-- END agc-adapter -->\n");
  fs.writeFileSync(path.join(ws, "AGENTS.md"), "# agc-version: 4.0.0\n# a local edit\n");
  fs.writeFileSync(path.join(ws, ".antigravityrules"), "# agc-version: 4.0.0\n# a local edit\n");

  const init = agc("init");
  assert.equal(init.status, 0, `agc init exits 0 (stderr=${init.stderr})`);
  assert.ok(init.stdout.includes("Skipped (already exists): AGENTS.md, .antigravityrules"), `init skips the two files: ${init.stdout}`);
  assert.equal(agc("check").status, 1, "check exits 1 while AGENTS.md / .antigravityrules still carry 4.0.0");
  for (const f of ["AGENTS.md", ".antigravityrules"]) {
    const p = path.join(ws, f);
    fs.writeFileSync(p, fs.readFileSync(p, "utf-8").replace("agc-version: 4.0.0", `agc-version: ${installed}`));
  }
  const check = agc("check");
  assert.equal(check.status, 0, `check exits 0 after the hand bump (stderr=${check.stderr})`);
});

test("AC6: validateTransition rejects sr-engineer:Blocked → code-reviewer:In_Progress and accepts sr-engineer:Blocked → sr-engineer:In_Progress and sr-engineer:In_Progress → code-reviewer:In_Progress", () => {
  // WHY: `sr-engineer:Blocked → code-reviewer:In_Progress` is not an edge; a single `sr-engineer:*` row offers it.
  const req = (pa, ps, na, ns) => validateTransition({ prev: { agent: pa, status: ps }, next: { agent: na, status: ns }, prev_review_round: 0 });
  assert.notEqual(req("sr-engineer", "Blocked", "code-reviewer", "In_Progress"), null, "sr-engineer:Blocked → code-reviewer:In_Progress is rejected");
  assert.equal(req("sr-engineer", "Blocked", "sr-engineer", "In_Progress"), null, "sr-engineer:Blocked → sr-engineer:In_Progress is accepted");
  assert.equal(req("sr-engineer", "In_Progress", "code-reviewer", "In_Progress"), null, "sr-engineer:In_Progress → code-reviewer:In_Progress is accepted");
});

// ================================================================== E456 — limits and their scope

test("AC9: review_round cap row says 4 (equal to the server cap) with limits.review_round.meaning; transitions comment agrees; check-only sites unchanged", () => {
  // WHY: the server allows 4 code-reviewer FAILs before only pm may write (human ruling 2026-11-25); the table said 3.
  const c01 = served("const-01-core-head.md");
  const row = cells(lineStarting(c01, "| `review_round` cap"));
  assert.equal(row[1], COPY["limits.review_round.value"], "value 4");
  assert.equal(Number(row[1]), REVIEW_ROUND_CAP_EXPORTED, "the Limits value equals REVIEW_ROUND_CAP_EXPORTED");
  assert.equal(row[2], COPY["limits.review_round.meaning"], "meaning is limits.review_round.meaning");
  // transitions.ts agrees: it declares the cap with the Limits value, and no line there states a different review cap.
  const trLines = lines(read("tools", "transitions.ts"));
  assert.ok(trLines.some((l) => l.trim() === COPY["tr.review_cap_decl"]), "transitions.ts declares tr.review_cap_decl");
  assert.equal(COPY["tr.review_cap_decl"], `const REVIEW_ROUND_CAP = ${COPY["limits.review_round.value"]};`, "the declaration carries the Limits value");
  for (const l of trLines) {
    const m = /REVIEW_ROUND_CAP\s*=\s*(\d+)/.exec(l);
    if (m) assert.equal(m[1], COPY["limits.review_round.value"], `transitions.ts line states a different review cap: ${l.trim()}`);
  }
  // D6 check-only sites
  assert.ok(lines(served("const-08-chain-31-mid.md")).includes(BASE_C08_LINE10), "const-08 cap line unchanged");
  assert.ok(lines(served("const-12-chain-r10-s4.md")).includes(BASE_C12_LINE17), "const-12 review_round line unchanged");
  assert.ok(lineStarting(served("skill-code-reviewer.md"), "- **Rejection rows**:").includes(BASE_CR_REVIEW_ROUND_SENTENCE), "code-reviewer review_round sentence unchanged");
});

test("AC10: hop cap is stated per feature (reset only by an active_feature change) in Limits and const-15", () => {
  // WHY: the server counts hop_count per feature across sessions; "per /teamwork session" tells roles it resets.
  for (const f of CONTENT_FILES()) {
    assert.ok(!has(served(f), "per `/teamwork` session"), `${f} does not say per \`/teamwork\` session`);
  }
  const row = cells(lineStarting(served("const-01-core-head.md"), "| `hop` cap"));
  assert.equal(row[2], COPY["limits.hop.meaning"], "hop row meaning is limits.hop.meaning");
  assert.equal(lineStarting(served("const-15-core-tail.md"), "- **Auto-routing hop cap**"), COPY["c15.hop"], "const-15 hop line is c15.hop");
});

test("AC11: sr_return cap is stated as closing only the sr-engineer → qa-engineer return until the next pm In_Progress write, at every site", () => {
  // WHY: past the sr_return cap the server rejects only the return edge; sr-engineer can still hand to code-reviewer
  // or stop to pm, and a (pm, In_Progress) write resets the count. "routing locks to pm" overstates it.
  const c01 = served("const-01-core-head.md");
  const sites = [
    ["const-01 Limits row", cells(lineStarting(c01, "| `sr_return` cap"))[2], COPY["limits.sr_return.meaning"], "equal"],
    ["const-06", served("const-06-chain-31-head.md"), COPY["c06.sr_return"], "line"],
    ["const-12", served("const-12-chain-r10-s4.md"), COPY["c12.sr_return"], "line"],
    ["sr SOP step 4c", served("skill-sr-engineer.md"), COPY["sr.cap_tail"], "line"],
  ];
  for (const [name, text, copy, mode] of sites) {
    let site;
    if (mode === "equal") {
      assert.equal(text, copy, `${name} is the Copy text`);
      site = text;
    } else {
      site = lines(text).find((l) => l.includes(copy));
      assert.ok(site, `${name} carries: ${copy}`);
    }
    assert.ok(!site.includes("routing locks to pm"), `${name}: no 'routing locks to pm'`);
    assert.ok(!/only (pm|`\(pm, In_Progress\)`) may take the feature/.test(site), `${name}: sr_return does not hand the feature to pm only`);
  }
  for (const f of CONTENT_FILES()) assert.ok(!served(f).includes("routing locks to pm"), `${f}: no 'routing locks to pm'`);
  assert.ok(served("const-12-chain-r10-s4.md").includes("past the `review_round` cap only pm may take the feature"), "const-12 review_round sentence keeps its pm-only wording");
});

test("AC12: the sr_return Limits row and sr-engineer step 4c say SQLite/HTTP mode counts no returns", () => {
  // WHY: SQLite never persists sr_return_count, so the cap is not enforced there; served text must not imply it is.
  const row = cells(lineStarting(served("const-01-core-head.md"), "| `sr_return` cap"));
  assert.equal(row[2], COPY["limits.sr_return.meaning"], "sr_return row meaning is limits.sr_return.meaning");
  assert.ok(row[2].includes("SQLite/HTTP mode counts no returns"), "the row names the SQLite/HTTP rule");
  const step4c = lineStarting(served("skill-sr-engineer.md"), "4c. **Return routes**");
  assert.ok(step4c.includes(COPY["sr.read_count"]), "step 4c carries sr.read_count");
});

// ================================================================== E458 — leftover old-chain wording

test("AC16: coordinator routing-table rows for implement / review / test name the pm-stamped entry and the judge dispatch", () => {
  // WHY: on the v5 chain implement and test are reached through a pm-stamped opening write; review is code-reviewer
  // after sr-engineer or alone through the single-role judge dispatch. A bare role cell invites a direct dispatch.
  const c01 = served("coord-01-core-head.md");
  assert.equal(cells(lineStarting(c01, "| implement, fix, refactor, add feature |"))[1], COPY["coord01.row_impl"], "implement row");
  assert.equal(cells(lineStarting(c01, "| review, code review, judge diff, verify, validate, rollback |"))[1], COPY["coord01.row_review"], "review row");
  assert.equal(cells(lineStarting(c01, "| test, write tests, test authoring |"))[1], COPY["coord01.row_test"], "test row");
});

test("AC17: integrator 'a builder' item is integ.builder (both §2 carve-outs by reference)", () => {
  // WHY: "only qa-engineer touches test/" contradicts §2's two carve-outs (import path, bugfix repro).
  const integ = served("skill-integrator.md");
  assert.equal(lineStarting(integ, "- **a builder**"), COPY["integ.builder"], "the item is integ.builder");
  assert.ok(!integ.includes("only qa-engineer touches `test/`"), "old wording gone");
});

test("AC18: coord-05 dispatch parenthetical is coord05.dispatch and the void sentence is coord05.void", () => {
  // WHY: tw_switch_role has no reviewer-visual role, and no server check reads a coordinator brief's prose.
  const c05 = served("coord-05-core-visual-drift.md");
  const dl = lineStarting(c05, "- **No accept-policy injection.**");
  assert.ok(dl.startsWith(`- **No accept-policy injection.** ${COPY["coord05.dispatch"]} \`code-reviewer\` for the judge hop`), "dispatch line opens with coord05.dispatch, rest unchanged");
  assert.ok(!c05.includes("(subagent-dispatch tool or `tw_switch_role`)"), "old parenthetical gone");
  assert.ok(lines(c05).includes(COPY["coord05.void"]), "void line is coord05.void");
  assert.ok(!has(c05, "the server will reject the resulting PASS"), "no server-rejects claim");
});

test("AC19: sr-engineer step 3b infeasible-repro escape routes per Escalation Routes: scenario cannot be built", () => {
  // WHY: there is no "awaiting clarification" route in the sr SOP; the escape must name a row that exists.
  const sr = served("skill-sr-engineer.md");
  const step3b = lineStarting(sr, "3b. **Repro-First (bugfix mode)**");
  assert.ok(step3b.includes(COPY["sr.repro_escape"]), "step 3b carries sr.repro_escape");
  assert.ok(!step3b.includes("*Escalation Routes: awaiting clarification*"), "no awaiting-clarification route");
  const routes = sr.slice(sr.indexOf("## Escalation Routes"));
  assert.ok(routes.includes("scenario cannot be built"), "the named route exists in Escalation Routes");
});

test("AC20: tw_update_state descriptions of cut_approved, external_refs and dispatch_mode name the v5 build entry and the judge; no tw_* description names the old entry or Phase 0.5", () => {
  // WHY: tool descriptions are read by every client; the build entry is pm → {architect, qa-engineer} and the
  // bugfix proof is code-reviewer's Expected-Red Diff, not a qa Phase 0.5.
  const upd = TOOL_REGISTRY.find((t) => t.name === "tw_update_state");
  const props = upd.inputSchema.properties;
  assert.ok(props.cut_approved.description.includes(COPY["reg.cut_approved"]), "cut_approved carries reg.cut_approved");
  assert.ok(props.external_refs.description.includes(COPY["reg.external_refs"]), "external_refs carries reg.external_refs");
  assert.ok(props.dispatch_mode.description.includes(COPY["reg.dispatch_mode"]), "dispatch_mode carries reg.dispatch_mode");
  const descs = [];
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      if (k === "description" && typeof v === "string") descs.push(v);
      else walk(v);
    }
  };
  for (const t of TOOL_REGISTRY) {
    descs.push(t.description);
    walk(t.inputSchema);
  }
  for (const d of descs) {
    for (const bad of ["architect/sr-engineer", "{architect,sr-engineer}", "Phase 0.5"]) {
      assert.ok(!d.includes(bad), `a tw_* description contains ${bad}: ${d.slice(0, 120)}`);
    }
  }
});

test("AC23: served content names no qa verdict and no awaiting independent QA; Builder ≠ judge bullet, coord-03 row 39 note and rationale line are rewritten", () => {
  // WHY: qa-engineer is not a judge on the v5 chain; the role-collapse guard names the code-review verdict and PASS.
  for (const f of CONTENT_FILES()) {
    const t = served(f);
    assert.ok(!t.includes("qa verdict"), `${f}: no qa verdict`);
    assert.ok(!t.includes("awaiting independent QA"), `${f}: no awaiting independent QA`);
  }
  assert.equal(lineStarting(served("const-05-core-standards.md"), "- **Builder ≠ judge (role-collapse guard)**"), COPY["c05.builder_judge"], "const-05 bullet is c05.builder_judge");
  const row39 = cells(lineStarting(served("coord-03-core-fallback.md"), "| visual work complete but no independent judge context"));
  assert.equal(row39[2], COPY["coord03.row39_note"], "coord-03 row 39 note is coord03.row39_note");
  assert.ok(lines(served("constitution-rationale.md")).includes(COPY["rat.builder_judge"]), "rationale line is rat.builder_judge");
});

test("AC24: design-auditor build-entry edge reads pm:In_Progress → {architect,qa-engineer}:In_Progress; no served file names {architect,sr-engineer}", () => {
  // E612 re-pin (docs/tickets/E612.md change 1): the design-auditor SOP that carried da.edge is deleted.
  assert.ok(!fs.existsSync(path.join(ROOT, "content", "skill-design-auditor.md")), "content/skill-design-auditor.md is deleted");
  for (const f of CONTENT_FILES()) assert.ok(!served(f).includes("{architect,sr-engineer}"), `${f}: no {architect,sr-engineer}`);
});

// ================================================================== cross-cutting

// E592 re-baseline: SCOPE_DECISION_REQUIRED and LEASE_OVERRIDE_AUDIT_MISSING leave the registry and every content
// file (docs/tickets/E592.md S6). The three files E592 rewrites may name CUT_APPROVAL_REQUIRED where the folded
// scope check now rejects; skill-pm.md's Scope Decision Gate row must (spec Copy skillpm.scope-row).
const E592_GONE = ["SCOPE_DECISION_REQUIRED", "LEASE_OVERRIDE_AUDIT_MISSING"];
const E592_CODE_SETS = Object.fromEntries(
  Object.entries(BASE_CODE_SETS).map(([f, codes]) => [f, codes.filter((c) => !E592_GONE.includes(c))]),
);
E592_CODE_SETS["skill-pm.md"] = [...E592_CODE_SETS["skill-pm.md"], "CUT_APPROVAL_REQUIRED"];
// E606 re-baseline (docs/tickets/E606.md change 9, R32): code-reviewer step 2 backtick-quotes REPRO_MANIFEST_MISSING
// (the claim rejection on a bug ticket with no manifest); the reviewer-visual set is unchanged.
E592_CODE_SETS["skill-code-reviewer.md"] = [...E592_CODE_SETS["skill-code-reviewer.md"], "REPRO_MANIFEST_MISSING"];
// E612 re-baseline (docs/tickets/E612.md changes 1, 4-6): content/skill-design-auditor.md is deleted, and the three
// deleted gate codes leave every content file that quoted them (const-07 baseline manifest gate, coord-03 row, pm
// Source-Credibility row, the three reviewer-visual error-table rows).
const E612_GONE_CODES = ["SOURCE_CREDIBILITY_UNVERIFIED", "BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE"];
// E613 re-baseline (docs/tickets/E613.md change 1): content/skill-researcher.md is deleted (it quoted no gate code).
// E615 (docs/tickets/E615.md change 1): skill-release-engineer.md is deleted too.
// E616 (docs/tickets/E616.md change 1): skill-doc-writer.md is deleted too.
const E612_GONE_FILES = ["skill-design-auditor.md", "skill-researcher.md", "skill-release-engineer.md", "skill-doc-writer.md"];
for (const f of Object.keys(E592_CODE_SETS)) E592_CODE_SETS[f] = E592_CODE_SETS[f].filter((c) => !E612_GONE_CODES.includes(c));
for (const f of E612_GONE_FILES) delete E592_CODE_SETS[f];

test("AC25: each content/*.md quotes the same set of GateErrorCode names in backticks as at base", () => {
  // WHY: gates/registry.ts maps each error code to the content files that quote it (checked by the error-code
  // contract tests); a text rewrite must neither add nor drop a quoted code. E592 re-baseline: the base sets
  // minus the two folded codes; CUT_APPROVAL_REQUIRED is free in the rewritten rationale (see E592_CODE_SETS).
  for (const f of BASE_CONTENT_FILES) {
    const p = path.join(ROOT, "content", f);
    if (E612_GONE_FILES.includes(f)) {
      assert.ok(!fs.existsSync(p), `content/${f} is deleted (E612, E613, E615, E616)`);
      continue;
    }
    if (!fs.existsSync(p)) assert.fail(`content/${f} existed at base and is gone`);
    const t = fs.readFileSync(p, "utf-8");
    let live = BASE_GATE_CODES.filter((c) => t.includes(`\`${c}\``)).sort();
    let want = [...(E592_CODE_SETS[f] ?? [])].sort();
    if (f === "constitution-rationale.md") {
      live = live.filter((c) => c !== "CUT_APPROVAL_REQUIRED");
      want = want.filter((c) => c !== "CUT_APPROVAL_REQUIRED");
    }
    assert.deepEqual(live, want, `${f}: backtick-quoted gate codes changed`);
  }
});

test("AC26: the content lines this feature changes cite no repo-only path and no bare ticket id", () => {
  // WHY: content/** ships to every adopter; a path that exists only in the agc repo or a bare `E123` is a dead
  // lead for the agent reading it.
  const SITES = [
    ["skill-code-reviewer.md", "cr.step1"], ["skill-code-reviewer.md", "cr.reject_head"], ["skill-code-reviewer.md", "cr.reject_rollback"],
    ["skill-reviewer-visual.md", "rv.row_widget"], ["skill-reviewer-visual.md", "rv.row_drift"], ["skill-reviewer-visual.md", "rv.row_check"],
    ["const-01-core-head.md", "limits.review_round.meaning"], ["const-01-core-head.md", "limits.sr_return.meaning"], ["const-01-core-head.md", "limits.hop.meaning"],
    ["const-15-core-tail.md", "c15.hop"], ["const-06-chain-31-head.md", "c06.sr_return"], ["const-12-chain-r10-s4.md", "c12.sr_return"],
    ["skill-sr-engineer.md", "sr.read_count"], ["skill-sr-engineer.md", "sr.cap_tail"], ["skill-sr-engineer.md", "sr.repro_escape"],
    ["coord-01-core-head.md", "coord01.row_impl"], ["coord-01-core-head.md", "coord01.row_review"], ["coord-01-core-head.md", "coord01.row_test"],
    ["skill-integrator.md", "integ.builder"], ["coord-05-core-visual-drift.md", "coord05.dispatch"], ["coord-05-core-visual-drift.md", "coord05.void"],
    ["const-05-core-standards.md", "c05.builder_judge"], ["coord-03-core-fallback.md", "coord03.row39_note"],
    ["constitution-rationale.md", "rat.builder_judge"],
    // ["skill-design-auditor.md", "da.edge"] — deleted with the file by E612.
  ];
  const REPO_ONLY = /(?<![\w/.<>-])(?:specs|research|tools|gates|test|docs|scripts|prompts|schema|bin|dist|templates|lib)\/[\w.<>*-]*/;
  const TICKET = /\bE\d+\b/;
  for (const [f, id] of SITES) {
    const hits = lines(served(f)).filter((l) => l.includes(COPY[id]));
    assert.equal(hits.length, 1, `content/${f}: ${id} lands on exactly one line`);
    const l = hits[0];
    assert.doesNotMatch(l, REPO_ONLY, `content/${f} (${id}): changed line cites a repo-only path`);
    assert.doesNotMatch(l, TICKET, `content/${f} (${id}): changed line cites a bare ticket id`);
  }
});

test("AC27: TOOL_REGISTRY names, input-schema property keys and enums equal base (descriptions are the only registry change)", () => {
  // WHY: the feature rewrites description strings only; a changed name, key or enum is a server behaviour change.
  const shape = TOOL_REGISTRY.map((t) => {
    const props = t.inputSchema.properties ?? {};
    const o = { name: t.name, keys: Object.keys(props) };
    const enums = {};
    const walk = (p, s) => {
      if (!s || typeof s !== "object") return;
      if (Array.isArray(s.enum)) enums[p] = s.enum;
      if (s.properties) for (const [k, v] of Object.entries(s.properties)) walk(`${p}.${k}`, v);
      if (s.items) walk(`${p}[]`, s.items);
    };
    for (const [k, v] of Object.entries(props)) walk(k, v);
    if (Object.keys(enums).length) o.enums = enums;
    return o;
  });
  // E556 re-pin: tw_update_state gains expected_red_diff and ac_execution_log (and exit_code / failed inside
  // qa_suite_result, which carry no enum). Every base key, its order and every base enum are unchanged; the two
  // new keys are present, and ac_execution_log's result enum, wherever the schema exposes it, is the ticket's.
  const E556_KEYS = ["expected_red_diff", "ac_execution_log"];
  const upd = shape.find((t) => t.name === "tw_update_state");
  for (const k of E556_KEYS) assert.ok(upd.keys.includes(k), `tw_update_state declares ${k}`);
  upd.keys = upd.keys.filter((k) => !E556_KEYS.includes(k));
  const isNew = (p) => E556_KEYS.some((k) => p === k || p.startsWith(`${k}.`) || p.startsWith(`${k}[]`));
  for (const [p, e] of Object.entries(upd.enums ?? {})) {
    if (!isNew(p)) continue;
    if (p === "ac_execution_log[].result") assert.deepEqual([...e].sort(), ["fail", "manual", "pass"]);
    delete upd.enums[p];
  }
  // E612 re-pin (docs/tickets/E612.md change 2): design-auditor leaves the next_role enum, the dispatch_pins
  // properties and the tw_switch_role role enum; every other name, key, order and enum value is the base's.
  const e612Shape = structuredClone(BASE_TOOL_SHAPE);
  const e612Upd = e612Shape.find((t) => t.name === "tw_update_state");
  e612Upd.enums.next_role = e612Upd.enums.next_role.filter((r) => r !== "design-auditor");
  delete e612Upd.enums["dispatch_pins.design-auditor"];
  const e612Sw = e612Shape.find((t) => t.name === "tw_switch_role");
  e612Sw.enums.role = e612Sw.enums.role.filter((r) => r !== "design-auditor");
  // E613 re-pin (docs/tickets/E613.md change 3): researcher leaves the same three places.
  e612Upd.enums.next_role = e612Upd.enums.next_role.filter((r) => r !== "researcher");
  delete e612Upd.enums["dispatch_pins.researcher"];
  e612Sw.enums.role = e612Sw.enums.role.filter((r) => r !== "researcher");
  // E615 re-pin (docs/tickets/E615.md change 2): release-engineer leaves the same three places.
  e612Upd.enums.next_role = e612Upd.enums.next_role.filter((r) => r !== "release-engineer");
  delete e612Upd.enums["dispatch_pins.release-engineer"];
  e612Sw.enums.role = e612Sw.enums.role.filter((r) => r !== "release-engineer");
  // E616 re-pin (docs/tickets/E616.md change 2): doc-writer leaves the tw_switch_role role enum (it was never a
  // next_role value or a dispatch_pins key).
  e612Sw.enums.role = e612Sw.enums.role.filter((r) => r !== "doc-writer");
  assert.deepEqual(shape, e612Shape);
});
