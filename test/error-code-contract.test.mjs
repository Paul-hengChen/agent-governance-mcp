import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const { GATE_REGISTRY, ALL_GATE_CODES } = await import(
  path.join(PROJECT_ROOT, "dist", "gates", "registry.js")
);

const { REVIEW_ROUND_CAP_EXPORTED, HOP_CAP_EXPORTED } = await import(
  path.join(PROJECT_ROOT, "dist", "tools", "transitions.js")
);

const TOKEN_RE = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*\b/g;
const SUFFIX_RE = /_(REQUIRED|MISSING|INCOMPLETE|EXCEEDED|UNVERIFIED|REJECTED|UNRESOLVED|MISMATCH|HELD|CHANGE|SUSPECT)$/;
const PREFIX_RE = /^MISSING_/;

function isGateErrorCode(token) {
  return SUFFIX_RE.test(token) || PREFIX_RE.test(token);
}

function listFiles(dir, ext) {
  return fs
    .readdirSync(path.join(PROJECT_ROOT, dir))
    .filter((f) => f.endsWith(ext))
    .map((f) => path.join(dir, f));
}

const CODE_SOURCE_FILES = [
  "index.ts",
  ...listFiles("tools", ".ts"),
  ...listFiles("schema", ".ts"),
  ...listFiles("guards", ".ts"),
  ...listFiles("gates", ".ts"),
];

const DOC_SOURCE_FILES = listFiles("content", ".md");

function readSource(rel) {
  return fs.readFileSync(path.join(PROJECT_ROOT, rel), "utf-8");
}

function extractCodeCodes() {
  const codes = new Map();
  for (const rel of CODE_SOURCE_FILES) {
    const text = readSource(rel);
    const matches = text.match(TOKEN_RE) || [];
    for (const token of matches) {
      if (!isGateErrorCode(token)) continue;
      if (!codes.has(token)) codes.set(token, new Set());
      codes.get(token).add(rel);
    }
  }
  return codes;
}

const BACKTICK_TOKEN_RE = /`([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*)`/g;

function extractDocCodes() {
  const codes = new Map();
  for (const rel of DOC_SOURCE_FILES) {
    const text = readSource(rel);
    let m;
    while ((m = BACKTICK_TOKEN_RE.exec(text))) {
      const inner = m[1];
      if (!isGateErrorCode(inner)) continue;
      if (!codes.has(inner)) codes.set(inner, new Set());
      codes.get(inner).add(rel);
    }
  }
  return codes;
}

function fmt(codeMap, codes) {
  return codes
    .map((c) => `${c} (${[...codeMap.get(c)].join(", ")})`)
    .join("; ");
}

test("AC-1/AC-5 (E612): GATE_REGISTRY has exactly 27 entries (35 - QA_ROUND_EXCEEDED - REVIEWER_COMPLETED_TASKS_REJECTED - NON_QA_COMPLETED_TASKS_REJECTED + NON_JUDGE_COMPLETED_TASKS_REJECTED, in REVIEWER_COMPLETED_TASKS_REJECTED's slot, - VISUAL_ROUND_EXCEEDED - SCOPE_DECISION_REQUIRED - LEASE_OVERRIDE_AUDIT_MISSING - SOURCE_CREDIBILITY_UNVERIFIED - BASELINE_MANIFEST_MISSING - BASELINE_PROVENANCE_INCOMPLETE)", () => {
  assert.equal(
    GATE_REGISTRY.length,
    27,
    `expected exactly 27 GateDefinition entries, got ${GATE_REGISTRY.length}: ${GATE_REGISTRY.map((g) => g.errorCode).join(", ")}`,
  );
  for (const gone of ["QA_ROUND_EXCEEDED", "REVIEWER_COMPLETED_TASKS_REJECTED", "NON_QA_COMPLETED_TASKS_REJECTED", "VISUAL_ROUND_EXCEEDED", "SCOPE_DECISION_REQUIRED", "LEASE_OVERRIDE_AUDIT_MISSING", "SOURCE_CREDIBILITY_UNVERIFIED", "BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE"]) {
    assert.ok(!ALL_GATE_CODES.includes(gone), `${gone} is removed (E435, E591, E592, E612)`);
  }
  const nj = GATE_REGISTRY.findIndex((g) => g.errorCode === "NON_JUDGE_COMPLETED_TASKS_REJECTED");
  assert.equal(GATE_REGISTRY[nj - 1]?.errorCode, "REVIEW_VERDICT_STATUS_MISMATCH", "NON_JUDGE sits where REVIEWER_COMPLETED_TASKS_REJECTED was");
  assert.equal(GATE_REGISTRY[nj].producer, "orchestrator");
  assert.equal(GATE_REGISTRY[nj].envelope, "plain-text");
  assert.equal(GATE_REGISTRY[nj].documentedInProse, true);
  assert.equal(
    ALL_GATE_CODES.length,
    27,
    "ALL_GATE_CODES must be GATE_REGISTRY.map(g => g.errorCode) — same length",
  );
  assert.deepEqual(
    [...ALL_GATE_CODES],
    GATE_REGISTRY.map((g) => g.errorCode),
    "ALL_GATE_CODES must preserve GATE_REGISTRY's catalog order",
  );
});

const RENAME_TABLE_OLD_NAMES = [
  { code: "NON_QA_COMPLETED_TASKS_REJECTED", renamedTo: "NON_JUDGE_COMPLETED_TASKS_REJECTED", file: "tools/gate-stats.ts", reason: "E435 rename; E591 gate-stats rename table key" },
];

test("AC-5: ALL_GATE_CODES === code-side shape-rule harvest (registry <-> code source parity)", () => {
  const codeCodes = extractCodeCodes();
  const registrySet = new Set(ALL_GATE_CODES);
  const codeSet = new Set(codeCodes.keys());

  for (const e of RENAME_TABLE_OLD_NAMES) {
    assert.ok(!registrySet.has(e.code), `rename-table old name ${e.code} must not be a registered code`);
    assert.ok(registrySet.has(e.renamedTo), `rename-table new name ${e.renamedTo} must be a registered code`);
    const files = codeCodes.get(e.code);
    assert.ok(files, `stale RENAME_TABLE_OLD_NAMES entry: ${e.code} is no longer in code source`);
    assert.deepEqual([...files], [e.file], `${e.code} may appear only in ${e.file} (found in: ${[...files].join(", ")})`);
    assert.ok(
      readSource(e.file).includes(`["${e.code}", "${e.renamedTo}"]`),
      `${e.code} must appear in ${e.file} as the rename pair ["${e.code}", "${e.renamedTo}"]`,
    );
  }
  const renameOld = new Set(RENAME_TABLE_OLD_NAMES.map((e) => e.code));

  const registryOnly = [...registrySet].filter((c) => !codeSet.has(c));
  const codeOnly = [...codeSet].filter((c) => !registrySet.has(c) && !renameOld.has(c));

  assert.deepEqual(
    registryOnly,
    [],
    `registry entries with no code-side token match: ${registryOnly.join(", ")}`,
  );
  assert.deepEqual(
    codeOnly,
    [],
    `code-side gate-shaped tokens with no registry entry: ${fmt(codeCodes, codeOnly)}`,
  );
});

test("doc ⊆ registry: every doc-mentioned gate error code exists in GATE_REGISTRY", () => {
  const docCodes = extractDocCodes();
  const registrySet = new Set(ALL_GATE_CODES);

  const orphaned = [...docCodes.keys()].filter((c) => !registrySet.has(c));

  assert.deepEqual(
    orphaned,
    [],
    `doc-only codes with no registry entry: ${fmt(docCodes, orphaned)}`,
  );
});

test("registry ⊆ doc: every documentedInProse:true entry is backtick-quoted in >=1 content/*.md", () => {
  const docCodes = extractDocCodes();

  const undocumented = GATE_REGISTRY.filter(
    (g) => g.documentedInProse && !docCodes.has(g.errorCode),
  ).map((g) => g.errorCode);

  assert.deepEqual(
    undocumented,
    [],
    `registry entries marked documentedInProse but not found backtick-quoted in content/*.md: ${undocumented.join(", ")}`,
  );
});

test("internal consistency: every GATE_REGISTRY entry has a non-empty hintStatic", () => {
  const empty = GATE_REGISTRY.filter((g) => !g.hintStatic || g.hintStatic.length === 0).map(
    (g) => g.errorCode,
  );
  assert.deepEqual(empty, [], `entries with empty hintStatic: ${empty.join(", ")}`);
});

test("internal consistency: validateTransition-producer entries' errorCode literally appears in tools/transitions.ts", () => {
  const transitionsSrc = readSource(path.join("tools", "transitions.ts"));
  const missing = GATE_REGISTRY.filter((g) => g.producer === "validateTransition")
    .filter((g) => !transitionsSrc.includes(g.errorCode))
    .map((g) => g.errorCode);
  assert.deepEqual(
    missing,
    [],
    `validateTransition-producer codes not found literally in tools/transitions.ts: ${missing.join(", ")}`,
  );
});

test("internal consistency: orchestrator-producer entries' errorCode literally appears in tools/handoff-orchestrator.ts", () => {
  const orchestratorSrc = readSource(path.join("tools", "handoff-orchestrator.ts"));
  const missing = GATE_REGISTRY.filter((g) => g.producer === "orchestrator")
    .filter((g) => !orchestratorSrc.includes(g.errorCode))
    .map((g) => g.errorCode);
  assert.deepEqual(
    missing,
    [],
    `orchestrator-producer codes not found literally in tools/handoff-orchestrator.ts: ${missing.join(", ")}`,
  );
});

test("DR-8 (E612): TransitionRejection[\"error\"] union stays byte-identical at 13 members, all ⊆ ALL_GATE_CODES", () => {
  const transitionsSrc = readSource(path.join("tools", "transitions.ts"));
  const unionMatch = transitionsSrc.match(
    /export interface TransitionRejection \{\s*error:\s*([\s\S]*?);\s*\n\s*attempted:/,
  );
  assert.ok(
    unionMatch,
    "could not locate the `error:` union inside `export interface TransitionRejection { ... attempted:` in tools/transitions.ts — DR-8 assertion is stale, update the anchor regex",
  );

  const members = [...unionMatch[1].matchAll(/"([A-Z_]+)"/g)].map((m) => m[1]);

  assert.equal(
    members.length,
    13,
    `TransitionRejection["error"] must stay byte-identical at 13 members (DR-8; E435 removed QA_ROUND_EXCEEDED, E591 VISUAL_ROUND_EXCEEDED, E592 SCOPE_DECISION_REQUIRED, E612 SOURCE_CREDIBILITY_UNVERIFIED) — found ${members.length}: ${members.join(", ")}`,
  );
  assert.ok(!members.includes("QA_ROUND_EXCEEDED"), "QA_ROUND_EXCEEDED left the union (E435)");
  assert.ok(!members.includes("VISUAL_ROUND_EXCEEDED"), "VISUAL_ROUND_EXCEEDED left the union (E591)");
  assert.ok(!members.includes("SCOPE_DECISION_REQUIRED"), "SCOPE_DECISION_REQUIRED left the union (E592)");
  assert.ok(!members.includes("SOURCE_CREDIBILITY_UNVERIFIED"), "SOURCE_CREDIBILITY_UNVERIFIED left the union (E612)");
  assert.equal(
    new Set(members).size,
    13,
    "TransitionRejection[\"error\"] union members must be unique",
  );

  const registrySet = new Set(ALL_GATE_CODES);
  const notInRegistry = members.filter((m) => !registrySet.has(m));
  assert.deepEqual(
    notInRegistry,
    [],
    `TransitionRejection["error"] members not present in ALL_GATE_CODES: ${notInRegistry.join(", ")}`,
  );
});

test("AC-6: ALLOWED_TRANSITIONS is not classified as a gate error code (transition-matrix export name)", () => {
  assert.equal(isGateErrorCode("ALLOWED_TRANSITIONS"), false);
});

test("AC-6: REQUIRED_VISUAL_SECTIONS is not classified as a gate error code (constant name referenced in prose, not itself thrown)", () => {
  assert.equal(isGateErrorCode("REQUIRED_VISUAL_SECTIONS"), false);
});

test("AC-6: AGC_AUTO_ROUTE is not classified as a gate error code (routing-convention token never emitted in tools/*.ts or index.ts)", () => {
  assert.equal(isGateErrorCode("AGC_AUTO_ROUTE"), false);
});

test("AC-6: CHANGES_REQUESTED is not classified as a gate error code (code-reviewer verdict label, not a rejection code)", () => {
  assert.equal(isGateErrorCode("CHANGES_REQUESTED"), false);
});

test("c9-protocol-fields: REVIEW_VERDICT_STATUS_MISMATCH is a GATE_REGISTRY entry, backtick-quoted in >=1 content/*.md", () => {
  assert.ok(
    ALL_GATE_CODES.includes("REVIEW_VERDICT_STATUS_MISMATCH"),
    "REVIEW_VERDICT_STATUS_MISMATCH must be registered in GATE_REGISTRY (AC-5)",
  );
  const docCodes = extractDocCodes();
  assert.ok(
    docCodes.has("REVIEW_VERDICT_STATUS_MISMATCH"),
    "REVIEW_VERDICT_STATUS_MISMATCH must be backtick-quoted in >=1 content/*.md (documentedInProse contract)",
  );
});

test("AC-7 (relaxed): this test file intentionally imports dist/gates/registry.js (requires a built tree; npm test's prebuild step guarantees it)", () => {
  const selfText = readSource(path.join("test", "error-code-contract.test.mjs"));
  assert.match(
    selfText,
    /from\s+["'].*dist\/gates\/registry\.js["']|import\(\s*path\.join\([\s\S]*?"dist",\s*"gates",\s*"registry\.js"/,
    "error-code-contract.test.mjs must import the built gates/registry.js — AC-5 requires the generative check to consume the real registry",
  );
});

test("AC1 (c12): every GATE_REGISTRY entry has non-empty triggerEdge/armCondition/clearingArtifact", () => {
  for (const field of ["triggerEdge", "armCondition", "clearingArtifact"]) {
    const empty = GATE_REGISTRY.filter((g) => !g[field] || g[field].length === 0).map((g) => g.errorCode);
    assert.deepEqual(empty, [], `entries with empty ${field}: ${empty.join(", ")}`);
  }
});

const CAMEL_RE = /\b[a-z][a-z0-9]*(?:[A-Z][a-z0-9]*)+\b/g;
function extractPredicateNames(text) {
  return [...new Set(text.match(CAMEL_RE) || [])];
}

const EDGE_RE =
  /\b(pm|architect|sr-engineer|qa-engineer|code-reviewer|release-engineer|doc-writer):(In_Progress|PASS|FAIL|Blocked)\b/g;
function extractEdgePairs(text) {
  return [...new Set([...text.matchAll(EDGE_RE)].map((m) => `${m[1]}:${m[2]}`))];
}

const CAP_BY_CODE = {
  REVIEW_ROUND_EXCEEDED: REVIEW_ROUND_CAP_EXPORTED,
  HOP_CAP_EXCEEDED: HOP_CAP_EXPORTED,
};

test("AC2 (c12): round-cap entries' triggerEdge numeric literal matches the live transitions.ts cap constant", () => {
  for (const [code, cap] of Object.entries(CAP_BY_CODE)) {
    const entry = GATE_REGISTRY.find((g) => g.errorCode === code);
    assert.ok(entry, `${code} missing from GATE_REGISTRY`);
    const m = entry.triggerEdge.match(/>=\s*(\d+)/);
    assert.ok(m, `${code} triggerEdge does not encode a ">= N" cap literal: "${entry.triggerEdge}"`);
    assert.equal(
      Number(m[1]),
      cap,
      `${code} triggerEdge cap literal (${m[1]}) does not match the live transitions.ts cap (${cap})`,
    );
  }
});

test("AC5 (E435): the qa round cap is gone — transitions.js exports no ROUND_CAP_EXPORTED and no triggerEdge names prev_qa_round", async () => {
  const mod = await import(path.join(PROJECT_ROOT, "dist", "tools", "transitions.js"));
  assert.ok(!("ROUND_CAP_EXPORTED" in mod), "ROUND_CAP_EXPORTED removed with the qa round cap");
  assert.deepEqual(GATE_REGISTRY.filter((g) => /\bprev_qa_round\b/.test(g.triggerEdge)).map((g) => g.errorCode), []);
});

test("AC2 (c12): orchestrator-producer armCondition predicate names are literally present in tools/handoff-orchestrator.ts", () => {
  const orchestratorSrc = readSource(path.join("tools", "handoff-orchestrator.ts"));
  let checked = 0;
  for (const g of GATE_REGISTRY) {
    if (g.producer !== "orchestrator") continue;
    for (const predicate of extractPredicateNames(g.armCondition)) {
      checked++;
      assert.ok(
        orchestratorSrc.includes(predicate),
        `${g.errorCode} armCondition references "${predicate}" but it does not appear literally in tools/handoff-orchestrator.ts`,
      );
    }
  }
  assert.ok(
    checked >= 12,
    `expected >=12 predicate-name checks across orchestrator-producer entries, got ${checked}`,
  );
});

test("AC2 (c12): transition-edge-pair literals in triggerEdge appear verbatim in the mapped content/*.md doc file(s)", () => {
  const docCodes = extractDocCodes();
  const EDGE_CHECKED_CODES = ["CUT_APPROVAL_REQUIRED", "EXTERNAL_REFS_UNRESOLVED"];
  let checked = 0;
  for (const code of EDGE_CHECKED_CODES) {
    const entry = GATE_REGISTRY.find((g) => g.errorCode === code);
    assert.ok(entry, `${code} missing from GATE_REGISTRY`);
    const edges = extractEdgePairs(entry.triggerEdge);
    assert.ok(edges.length > 0, `${code} triggerEdge has no role:Status literal to check: "${entry.triggerEdge}"`);
    const files = docCodes.get(code);
    assert.ok(files && files.size > 0, `${code} is not backtick-quoted in any content/*.md (documentedInProse contract)`);
    for (const edge of edges) {
      const foundIn = [...files].filter((f) => readSource(f).includes(edge));
      assert.ok(
        foundIn.length > 0,
        `${code} triggerEdge literal "${edge}" not found verbatim in any of its mapped doc files: ${[...files].join(", ")}`,
      );
      checked++;
    }
  }
  assert.ok(checked >= 2, `expected >=2 edge-literal doc checks, got ${checked}`);
});

test("AC2 (c12): TRANSITION_REJECTED's ALLOWED_TRANSITIONS literal is a real transitions.ts export, verbatim in its mapped doc", () => {
  const entry = GATE_REGISTRY.find((g) => g.errorCode === "TRANSITION_REJECTED");
  assert.ok(entry, "TRANSITION_REJECTED missing from GATE_REGISTRY");
  assert.ok(
    entry.triggerEdge.includes("ALLOWED_TRANSITIONS"),
    "TRANSITION_REJECTED triggerEdge must reference ALLOWED_TRANSITIONS verbatim",
  );
  const transitionsSrc = readSource(path.join("tools", "transitions.ts"));
  assert.ok(
    transitionsSrc.includes("export const ALLOWED_TRANSITIONS"),
    "ALLOWED_TRANSITIONS must be a real export in tools/transitions.ts",
  );
  const docCodes = extractDocCodes();
  const files = docCodes.get("TRANSITION_REJECTED");
  assert.ok(files && files.size > 0, "TRANSITION_REJECTED must be backtick-quoted in >=1 content/*.md");
  const foundIn = [...files].filter((f) => readSource(f).includes("ALLOWED_TRANSITIONS"));
  assert.ok(
    foundIn.length > 0,
    `ALLOWED_TRANSITIONS literal not found verbatim in TRANSITION_REJECTED's mapped doc file(s): ${[...files].join(", ")}`,
  );
});

const FREE_TEXT_ALLOWLIST = [
  { code: "AGENT_ID_REQUIRED", field: "triggerEdge", reason: "free English description of the null/unknown agent condition; no named predicate or edge-pair literal to check" },
  { code: "AGENT_ID_REQUIRED", field: "armCondition", reason: "\"always (validateTransition step 1)\" — generic pointer to the enclosing function, reused verbatim (differing only by step N) across all 5 validateTransition-producer entries; not independently checkable per-entry" },
  { code: "TRANSITION_REJECTED", field: "armCondition", reason: "same generic validateTransition-step pointer as AGENT_ID_REQUIRED" },
  { code: "REVIEW_ROUND_EXCEEDED", field: "armCondition", reason: "same generic validateTransition-step pointer" },
  { code: "HOP_CAP_EXCEEDED", field: "armCondition", reason: "\"opt-in (counter present)\" — free English; the hop_count counter is a handoff field, not a named predicate/function call. triggerEdge is NOT allowlisted — it is mechanically checked via CAP_BY_CODE (d2-server-brake-accounting re-baseline)." },
  { code: "CUT_APPROVAL_REQUIRED", field: "armCondition", reason: "\"unconditional; FileHandoffStorage only\" — names a class, not a predicate/function-call literal; this entry's checkable content is its triggerEdge edge-pair, checked separately" },
  { code: "EXTERNAL_REFS_UNRESOLVED", field: "armCondition", reason: "compound free-English condition over the external_refs ledger; no single named predicate/function-call literal" },
  { code: "MISSING_EVIDENCE", field: "triggerEdge", reason: "\"status=PASS with completed_tasks\" — free English, no role:Status edge pair or named constant" },
  { code: "MISSING_REVIEW_EVIDENCE", field: "triggerEdge", reason: "free English (\"status=PASS write by code-reviewer ... file-mode only\"), no role:Status edge pair or CAP_BY_CODE literal" },
  { code: "PASS_TASKS_INCOMPLETE", field: "triggerEdge", reason: "free English (\"every status=PASS write; file-mode only\") after the edge pair, same shape as QA_COMPLETION_EVIDENCE_MISSING and REPRO_MANIFEST_MISSING; no checkable literal" },
  { code: "EXPECTED_RED_DIFF_MISSING", field: "triggerEdge", reason: "free English precondition list, no role:Status edge pair or named constant" },
  { code: "VISUAL_BASELINES_REQUIRED", field: "triggerEdge", reason: "free English (\"PASS, armed, ... absent\"), no checkable literal" },
  { code: "VISUAL_EVIDENCE_MISSING", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "VISUAL_WIDGETS_UNVERIFIED", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "VISUAL_ASSERTIONS_REQUIRED", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "VISUAL_REPORT_INCOMPLETE", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "VISUAL_PROVENANCE_MISSING", field: "triggerEdge", reason: "references baseline:/diff-metric: prose field names, not a role:Status edge or named constant" },
  { code: "PIXEL_GATE_ATTESTATION_MISSING", field: "triggerEdge", reason: "references the pixel_gate_complete:true prose field name, not a role:Status edge or named constant" },
  { code: "NON_REVIEWER_VERDICT_REJECTED", field: "triggerEdge", reason: "free English — the role:Status-shaped substring (code-reviewer:In_Progress -> qa-engineer:In_Progress) names the single exempt edge, not a rejecting edge; the code is documentedInProse:true and mapped to const-08-chain-31-mid.md, but the exempt-edge literal stays allowlisted" },
  { code: "REVIEW_VERDICT_STATUS_MISMATCH", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "REVIEW_VERDICT_STATUS_MISMATCH", field: "armCondition", reason: "\"agent_id=code-reviewer && review_verdict present\" — snake_case field-name shorthand, not a camelCase predicate/function-call literal" },
  { code: "NON_JUDGE_COMPLETED_TASKS_REJECTED", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "NON_JUDGE_COMPLETED_TASKS_REJECTED", field: "armCondition", reason: "snake_case field-name shorthand, not a camelCase predicate/function-call literal" },
  { code: "QA_REVIEW_TARGET_REQUIRED", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "QA_REVIEW_TARGET_REQUIRED", field: "armCondition", reason: "snake_case field-name shorthand, not a camelCase predicate/function-call literal" },
  { code: "FEATURE_LEASE_HELD", field: "triggerEdge", reason: "free English describing a cross-feature condition (\"any write whose active_feature differs ... while the incumbent is non-terminal and fresh\"), no single role:Status edge pair or CAP_BY_CODE-style numeric literal" },
  { code: "REPRO_MANIFEST_MISSING", field: "triggerEdge", reason: "role:Status edge pair present but not in triggerEdgeCheckable (no CAP_BY_CODE numeric literal, not one of the three pm->build-entry gates); the \"(file-mode only)\" qualifier is free English" },
  { code: "AC_EXECUTION_LOG_MISSING", field: "triggerEdge", reason: "free English precondition list (\"status=PASS with completed_tasks, spec has >=1 proof: AC, ## AC Execution Log absent\"), no CAP_BY_CODE numeric literal or role:Status edge pair" },
  { code: "QA_COMPLETION_EVIDENCE_MISSING", field: "triggerEdge", reason: "role:Status edge pair present (code-reviewer:In_Progress -> qa-engineer:In_Progress) but not in triggerEdgeCheckable (no CAP_BY_CODE numeric literal, not one of the three pm->build-entry gates); the \"(file-mode only)\" qualifier and set-difference precondition are free English" },
  { code: "DISPATCH_PIN_TIER_REJECTED", field: "triggerEdge", reason: "tool-boundary zod rejection, no role:Status edge pair and no cap literal — it fires before any transition is evaluated" },
  { code: "DISPATCH_PIN_TIER_REJECTED", field: "armCondition", reason: "tool-boundary zod rejection: the arm condition is the z.enum on each dispatch_pins value, not a camelCase predicate/function-call literal in the orchestrator" },
  { code: "SR_RETURN_CAP_EXCEEDED", field: "triggerEdge", reason: "free English: a prev_sr_return_count comparison on one edge pair plus file-mode/bypass prose; no checkable cap or camelCase predicate literal" },
  { code: "SR_RETURN_CAP_EXCEEDED", field: "armCondition", reason: "\"opt-in (counter present)\" (E435: no marker clause): free English; the sr_return_count counter is a handoff field, not a named predicate/function call, same reasoning as HOP_CAP_EXCEEDED" },
];

test("AC3 (c12): every (errorCode, field) pair for triggerEdge/armCondition is either mechanically checked above or explicitly allowlisted as free-text — no silent exemptions", () => {
  const triggerEdgeCheckable = new Set([
    ...Object.keys(CAP_BY_CODE),
    "TRANSITION_REJECTED",
    "CUT_APPROVAL_REQUIRED",
    "EXTERNAL_REFS_UNRESOLVED",
  ]);
  const armConditionCheckable = new Set(
    GATE_REGISTRY.filter(
      (g) => g.producer === "orchestrator" && extractPredicateNames(g.armCondition).length > 0,
    ).map((g) => g.errorCode),
  );
  const allowlistKeys = FREE_TEXT_ALLOWLIST.map((e) => `${e.code}:${e.field}`);

  const problems = [];
  for (const g of GATE_REGISTRY) {
    for (const field of ["triggerEdge", "armCondition"]) {
      const key = `${g.errorCode}:${field}`;
      const checkable = field === "triggerEdge" ? triggerEdgeCheckable.has(g.errorCode) : armConditionCheckable.has(g.errorCode);
      const allowlisted = allowlistKeys.includes(key);
      if (checkable && allowlisted) problems.push(`${key}: BOTH mechanically checked and allowlisted (remove from FREE_TEXT_ALLOWLIST)`);
      if (!checkable && !allowlisted) problems.push(`${key}: NEITHER mechanically checked NOR allowlisted — silent exemption`);
    }
  }
  assert.deepEqual(problems, [], problems.join("; "));
  assert.equal(
    new Set(allowlistKeys).size,
    allowlistKeys.length,
    "FREE_TEXT_ALLOWLIST must not contain duplicate (code, field) entries",
  );
  const stale = FREE_TEXT_ALLOWLIST.filter((e) => !ALL_GATE_CODES.includes(e.code)).map((e) => `${e.code}:${e.field}`);
  assert.deepEqual(stale, [], `FREE_TEXT_ALLOWLIST rows naming unregistered codes: ${stale.join(", ")}`);
});

test("E300: tool-boundary-producer entries' errorCode literally appears in tools/registry.ts (the zod boundary that raises it)", () => {
  const registrySrc = readSource(path.join("tools", "registry.ts"));
  const boundary = GATE_REGISTRY.filter((g) => g.producer === "tool-boundary");
  assert.ok(boundary.length >= 1, "at least one tool-boundary entry is expected (DISPATCH_PIN_TIER_REJECTED)");
  const missing = boundary.filter((g) => !registrySrc.includes(g.errorCode)).map((g) => g.errorCode);
  assert.deepEqual(missing, [], `tool-boundary codes not found literally in tools/registry.ts: ${missing.join(", ")}`);
});

test("E300: DISPATCH_PIN_TIER_REJECTED is registered, documentedInProse:true, and backtick-quoted in a content/*.md (coord-02, E295)", () => {
  const g = GATE_REGISTRY.find((e) => e.errorCode === "DISPATCH_PIN_TIER_REJECTED");
  assert.ok(g, "DISPATCH_PIN_TIER_REJECTED must be a GATE_REGISTRY entry");
  assert.equal(g.producer, "tool-boundary");
  assert.equal(g.documentedInProse, true);
  assert.ok(extractDocCodes().has("DISPATCH_PIN_TIER_REJECTED"),
    "documentedInProse:true must be backed by a backtick-quote in content/*.md (coord-02-host-dispatch.md)");
});

test("E300: SUFFIX_RE classifies DISPATCH_PIN_TIER_REJECTED as a gate-shaped code (the _REJECTED suffix keeps it visible to both extractors)", () => {
  assert.ok(SUFFIX_RE.test("DISPATCH_PIN_TIER_REJECTED"));
});

test("E308/AC3: the zod rejection message for a bad dispatch_pins tier equals `DISPATCH_PIN_TIER_REJECTED: \"<echo>\" ` + gate hintStatic byte-for-byte; registry has 27 codes (E612)", async () => {
  const { TOOL_REGISTRY } = await import(path.join(PROJECT_ROOT, "dist", "tools", "registry.js"));
  const entry = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
  const echo = "claude-opus-4-1";
  let err;
  try {
    await entry.run({
      workspace_path: path.join(path.parse(PROJECT_ROOT).root, "e308-nonexistent-ws"),
      active_feature: "f",
      status: "In_Progress",
      dispatch_pins: { "sr-engineer": echo },
    });
  } catch (e) {
    err = e;
  }
  assert.ok(err, "bad tier must reject");
  const issues = err.issues.filter((i) => i.message.startsWith("DISPATCH_PIN_TIER_REJECTED"));
  assert.equal(issues.length, 1);
  const g = GATE_REGISTRY.find((e) => e.errorCode === "DISPATCH_PIN_TIER_REJECTED");
  assert.equal(issues[0].message, `DISPATCH_PIN_TIER_REJECTED: "${echo}" ` + g.hintStatic);
  assert.equal(g.hintStatic, "is not a model tier; allowed: opus, sonnet, haiku, fable");
  assert.equal(GATE_REGISTRY.length, 27);
  assert.equal(ALL_GATE_CODES.length, 27);
});
