// Coded by @qa-engineer
// Parity test between GATE_REGISTRY (dist/gates/registry.js), the gate error codes emitted by
// source, and the codes named in content/*.md. Registry and source codes must match, doc codes
// must be a subset of the registry, every documentedInProse entry must appear in a doc, and
// each entry must be self-consistent.
// Needs a built tree; npm test's prebuild step guarantees dist/.
// Rationale: specs/e260g-comment-rationale.md (test/error-code-contract.test.mjs).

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

// The round-cap constant, imported so the REVIEW_ROUND_EXCEEDED triggerEdge
// cap literal (">= 4") is checked against the live transitions.ts value rather
// than trusted as hand-copied prose (the qa round cap left with E435, the
// visual round cap with E591).
// HOP_CAP_EXPORTED is imported for the same reason: HOP_CAP_EXCEEDED's
// triggerEdge carries the same ">= N" cap literal. (T-C12-02/03,
// c12-registry-field-consumers, d2-server-brake-accounting)
const { REVIEW_ROUND_CAP_EXPORTED, HOP_CAP_EXPORTED } = await import(
  path.join(PROJECT_ROOT, "dist", "tools", "transitions.js")
);

// ---------------------------------------------------------------------------
// Shape rule (spec: "Shape rule (used identically by both extraction sides)")
// ---------------------------------------------------------------------------

const TOKEN_RE = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*\b/g;
// The suffix list must cover every gate error code's final word; a code with a missing suffix
// is invisible to both extractors and would hide a registry or doc regression. Add a suffix
// here rather than renaming the code. Siblings such as REPRO_MANIFEST_MISSING match _MISSING.
const SUFFIX_RE = /_(REQUIRED|MISSING|INCOMPLETE|EXCEEDED|UNVERIFIED|REJECTED|UNRESOLVED|MISMATCH|HELD|CHANGE|SUSPECT)$/;
const PREFIX_RE = /^MISSING_/;

function isGateErrorCode(token) {
  return SUFFIX_RE.test(token) || PREFIX_RE.test(token);
}

// ---------------------------------------------------------------------------
// Extraction helpers
// ---------------------------------------------------------------------------

function listFiles(dir, ext) {
  return fs
    .readdirSync(path.join(PROJECT_ROOT, dir))
    .filter((f) => f.endsWith(ext))
    .map((f) => path.join(dir, f));
}

// Code-side source set: index.ts, tools/*.ts, schema/*.ts, guards/*.ts, and
// (architecture Test Impact: "the listFiles('tools','.ts') glob does NOT
// reach gates/, so add ...listFiles('gates','.ts')") gates/*.ts — the new
// registry + gate modules this feature introduced.
const CODE_SOURCE_FILES = [
  "index.ts",
  ...listFiles("tools", ".ts"),
  ...listFiles("schema", ".ts"),
  ...listFiles("guards", ".ts"),
  ...listFiles("gates", ".ts"),
];

// Doc-side source set: every file in content/*.md.
const DOC_SOURCE_FILES = listFiles("content", ".md");

function readSource(rel) {
  return fs.readFileSync(path.join(PROJECT_ROOT, rel), "utf-8");
}

function extractCodeCodes() {
  const codes = new Map(); // code -> Set(file)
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

// Doc side: match `TOKEN` directly (backtick, shape-rule token, backtick) instead of capturing
// arbitrary backtick spans. Fenced code blocks in content/*.md contain literal backticks that
// would throw off open/close pairing for the rest of the file.
const BACKTICK_TOKEN_RE = /`([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*)`/g;

function extractDocCodes() {
  const codes = new Map(); // code -> Set(file)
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

// GATE_REGISTRY is the single source of truth. The entry count (27) is pinned so adding or
// dropping a gate is a deliberate, visible change here. (AC-1, AC-5, E40, E435, E591, E592, E612)
// E612 re-pin (docs/tickets/E612.md change 3): SOURCE_CREDIBILITY_UNVERIFIED, BASELINE_MANIFEST_MISSING and
// BASELINE_PROVENANCE_INCOMPLETE leave the registry, 30 -> 27.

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

// ---------------------------------------------------------------------------
// AC-5 (generative core): the registry's code set is BY CONSTRUCTION equal
// to the code-side shape-rule harvest over the real source tree — not a
// hand-maintained allowlist. A gate added to code without a registry entry,
// or vice versa, fails this test.
// ---------------------------------------------------------------------------

// Rename-table old names (E591): tw_gate_stats counts a fire logged under a renamed code's
// old name under the new name, so the old name stays in source as a rename-table key. It is
// not an emitted code, so the parity check skips it — but only in the one named file, only
// as an `["OLD", "NEW"]` pair whose NEW is registered, and only while the harvest still finds
// it there (a stale entry fails). Every other gate-shaped token stays under the strict check.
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

// ---------------------------------------------------------------------------
// AC-3/AC-4 (doc <-> registry, replaces the old doc <-> code regex-scrape):
// doc-mentioned codes must all be real registry entries (no doc naming a
// phantom gate), and every documentedInProse registry entry must be
// backtick-quoted in >=1 content/*.md (no silently-undocumented gate).
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Internal consistency: hintStatic is non-empty, and — for the emit-site
// producers this ticket actually touched — the entry's errorCode string
// literally appears in its producer's source file. Anchors the "code side"
// to the typed registry instead of a blind regex scrape (the qualitative
// upgrade over A5 the architecture calls out).
// ---------------------------------------------------------------------------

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

// TransitionRejection["error"] (tools/transitions.ts) is a hand-written union, not generated from
// the registry: it mixes validateTransition codes with handler-side codes kept for type narrowing.
// Drift is caught by pinning it at 13 members (E612: 5 transition codes + 8 handler-side;
// QA_ROUND_EXCEEDED left with E435, VISUAL_ROUND_EXCEEDED with E591, SCOPE_DECISION_REQUIRED with E592,
// SOURCE_CREDIBILITY_UNVERIFIED with E612) and requiring it to be a subset of ALL_GATE_CODES.
// Plain-text orchestrator codes (for example AC_EXECUTION_LOG_MISSING) stay out of both the union
// and TRANSITION_GATE_CODES. (DR-8, DR-9)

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

// ---------------------------------------------------------------------------
// AC-6: shape-rule precision — known noise tokens must NOT classify as codes.
// Unchanged from the interim A5 guard; still load-bearing (the shape rule is
// reused above for both the code-side and doc-side harvests).
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// An explicit pin on top of the generic parity checks above:
// REVIEW_VERDICT_STATUS_MISMATCH must be a real registry entry AND
// backtick-quoted in at least one content/*.md file. (T-C9-11, DR-7)
// ---------------------------------------------------------------------------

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

// AC-7 (relaxed): this file intentionally depends on a built tree, since it imports the real
// built dist/gates/registry.js (AC-5). The assertion below pins that dependency so reverting to source-text
// scanning would be a deliberate, visible choice.

test("AC-7 (relaxed): this test file intentionally imports dist/gates/registry.js (requires a built tree; npm test's prebuild step guarantees it)", () => {
  const selfText = readSource(path.join("test", "error-code-contract.test.mjs"));
  assert.match(
    selfText,
    /from\s+["'].*dist\/gates\/registry\.js["']|import\(\s*path\.join\([\s\S]*?"dist",\s*"gates",\s*"registry\.js"/,
    "error-code-contract.test.mjs must import the built gates/registry.js — AC-5 requires the generative check to consume the real registry",
  );
});

// ===========================================================================
// triggerEdge/armCondition/clearingArtifact are the three doc-facing
// GateDefinition fields. They get the same parity checks hintStatic has, so
// the prose in the registry cannot drift from the code and docs it
// describes. (T-C12-02/03, specs/c12-registry-field-consumers.md)
// ===========================================================================

// ---------------------------------------------------------------------------
// AC1: non-empty bar on all three fields, all 22 entries — same shape as the
// existing "every GATE_REGISTRY entry has a non-empty hintStatic" test above.
// ---------------------------------------------------------------------------

test("AC1 (c12): every GATE_REGISTRY entry has non-empty triggerEdge/armCondition/clearingArtifact", () => {
  for (const field of ["triggerEdge", "armCondition", "clearingArtifact"]) {
    const empty = GATE_REGISTRY.filter((g) => !g[field] || g[field].length === 0).map((g) => g.errorCode);
    assert.deepEqual(empty, [], `entries with empty ${field}: ${empty.join(", ")}`);
  }
});

// AC2 extraction helpers for three checkable literal shapes: a round cap ("prev_x_round >= N"),
// a camelCase predicate name, and a role:Status edge pair. ALLOWED_TRANSITIONS, a single
// SCREAMING_SNAKE constant, is pinned as its own case below instead of a generic extractor.

const CAMEL_RE = /\b[a-z][a-z0-9]*(?:[A-Z][a-z0-9]*)+\b/g;
function extractPredicateNames(text) {
  return [...new Set(text.match(CAMEL_RE) || [])];
}

const EDGE_RE =
  /\b(pm|architect|sr-engineer|qa-engineer|code-reviewer|release-engineer|doc-writer|researcher):(In_Progress|PASS|FAIL|Blocked)\b/g;
function extractEdgePairs(text) {
  return [...new Set([...text.matchAll(EDGE_RE)].map((m) => `${m[1]}:${m[2]}`))];
}

// ---------------------------------------------------------------------------
// AC2 (cap literals): REVIEW_ROUND_EXCEEDED's triggerEdge encodes the round
// cap as ">= N" — assert N matches the LIVE REVIEW_ROUND_CAP constant in
// tools/transitions.ts (4), not a hand-copied number that can drift silently
// if the cap is ever re-tuned. (QA_ROUND_EXCEEDED and ROUND_CAP left with
// E435, VISUAL_ROUND_EXCEEDED and VISUAL_ROUND_CAP with E591.)
// ---------------------------------------------------------------------------

const CAP_BY_CODE = {
  REVIEW_ROUND_EXCEEDED: REVIEW_ROUND_CAP_EXPORTED,
  // HOP_CAP_EXCEEDED's triggerEdge carries the same ">= N" cap-literal shape
  // as the three round caps above ("prev_hop_count >= 10 on a role
  // transition ..."), so it is checked against the live HOP_CAP_EXPORTED
  // constant the same way. (d2-server-brake-accounting)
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

// AC2: each orchestrator-producer armCondition predicate (camelCase identifier) must appear
// literally in tools/handoff-orchestrator.ts, which catches a typo'd or renamed predicate.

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

// AC2: for the two pm->build entry gates (CUT_APPROVAL_REQUIRED, EXTERNAL_REFS_UNRESOLVED;
// SCOPE_DECISION_REQUIRED folded into CUT_APPROVAL_REQUIRED in E592) the bare "pm:In_Progress" edge literal must appear verbatim in a
// content/*.md file that already quotes the errorCode. The compound
// "{architect,sr-engineer}:In_Progress" half is not extracted: EDGE_RE needs a bare role name.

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

// ---------------------------------------------------------------------------
// AC2 (constant-name literal, pinned case): TRANSITION_REJECTED's triggerEdge
// names the ALLOWED_TRANSITIONS export — assert it really is a live
// tools/transitions.ts export AND appears verbatim in TRANSITION_REJECTED's
// mapped doc file (skill-coordinator.md).
// ---------------------------------------------------------------------------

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

// Doc-file mapping vs actual quote sites: gates/registry.ts carries a prose comment mapping each
// errorCode to the content/*.md files that quote it. Comments do not survive into dist/, so it is
// parsed from source and must list exactly the files extractDocCodes() finds. When a code starts
// being quoted in a new doc, fix the mapping line in gates/registry.ts, not this test. (T-C12-01)

function parseDocFileMappingComment() {
  const src = readSource(path.join("gates", "registry.ts"));
  const map = new Map();
  const LINE_RE = /^\/\/\s{2,}([A-Z][A-Z0-9_]*)\s{2,}(.+)$/gm;
  let m;
  while ((m = LINE_RE.exec(src))) {
    // E300: the exact marker "(none)" means the code is quoted in NO content file yet
    // (documentedInProse: false) — an EMPTY file set, not a file literally named "(none)".
    if (m[2].trim() === "(none)") {
      map.set(m[1], new Set());
      continue;
    }
    map.set(
      m[1],
      new Set(m[2].split(",").map((f) => f.trim()).filter(Boolean)),
    );
  }
  return map;
}

test("doc-file mapping (c12): gates/registry.ts's errorCode→doc-file mapping comment matches the actual backtick-quote sites", () => {
  const mapping = parseDocFileMappingComment();
  assert.equal(
    mapping.size,
    27,
    `expected the mapping comment to list all 27 codes (E612), found ${mapping.size}: ${[...mapping.keys()].join(", ")}`,
  );
  const docCodes = extractDocCodes();
  for (const g of GATE_REGISTRY) {
    const declared = mapping.get(g.errorCode);
    assert.ok(declared, `${g.errorCode} missing from the doc-file mapping comment above GATE_REGISTRY`);
    const actual = new Set([...(docCodes.get(g.errorCode) || [])].map((f) => path.basename(f)));
    assert.deepEqual(
      [...declared].sort(),
      [...actual].sort(),
      `${g.errorCode}: mapping comment declares [${[...declared].join(", ")}] but actual backtick-quote sites are [${[...actual].join(", ")}]`,
    );
  }
});

// E435: the registry's count comments move with the catalog (architecture "Error codes",
// comment texts), so a reader of gates/registry.ts is not told 35 / 7 / 17. E591 moves them
// again (VISUAL_ROUND_EXCEEDED, code 4, leaves): 32 gates, ranges shifted down by one, 5 / 15 / 10.
// E592 moves them once more: SCOPE_DECISION_REQUIRED (code 6) and LEASE_OVERRIDE_AUDIT_MISSING (code 11)
// leave the orchestrator-json section, so 30 gates, orchestrator-json 6-9, plain-text 10-29, tool-boundary 30,
// and the union loses SCOPE_DECISION_REQUIRED: 5 / 14 / 9.
// E612 re-pin (docs/tickets/E612.md change 3): SOURCE_CREDIBILITY_UNVERIFIED (orchestrator-json) and the two
// BASELINE_* codes (plain-text) leave, so 27 gates, orchestrator-json 6-8, plain-text 9-26, tool-boundary 27,
// and the union loses SOURCE_CREDIBILITY_UNVERIFIED: 5 / 13 / 8.
test("E592: gates/registry.ts count comments state the 30-gate catalog, the four section ranges and the 5-code / 14-member / 9 handler-side split", () => {
  const src = readSource(path.join("gates", "registry.ts"));
  for (const s of [
    "The 27-gate catalog",
    "---- transition-json (codes 1-5)",
    "---- orchestrator-json (codes 6-8)",
    "---- plain-text (codes 9-26)",
    "tool-boundary (code 27)",
    "The 5 codes",
    "13-member TransitionRejection[\"error\"] union",
    "8 additional handler-side",
  ]) assert.ok(src.includes(s), `gates/registry.ts comment carries "${s}"`);
  for (const s of ["The 30-gate catalog", "codes 6-9)", "codes 10-29)", "tool-boundary (code 30)", "14-member TransitionRejection", "9 additional handler-side", "The 35-gate catalog", "The 33-gate catalog", "The 32-gate catalog", "The 7 codes", "The 6 codes", "17-member TransitionRejection", "16-member TransitionRejection", "15-member TransitionRejection", "10 additional handler-side", "codes 1-6)", "codes 6-11)", "codes 12-31)", "tool-boundary (code 33)", "tool-boundary (code 32)"]) {
    assert.ok(!src.includes(s), `stale count comment "${s}" is gone`);
  }
});

// AC3: every (errorCode, field) pair with free-form English and no checkable literal is
// allowlisted here with a one-line reason. The closure test below requires each pair to be
// either checked above or listed here, never neither and never both. clearingArtifact is out of
// this classification (AC1's non-empty bar is its only bar).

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
  // E612: the BASELINE_MANIFEST_MISSING and BASELINE_PROVENANCE_INCOMPLETE rows leave with their gates.
  { code: "PIXEL_GATE_ATTESTATION_MISSING", field: "triggerEdge", reason: "references the pixel_gate_complete:true prose field name, not a role:Status edge or named constant" },
  { code: "NON_REVIEWER_VERDICT_REJECTED", field: "triggerEdge", reason: "free English — the role:Status-shaped substring (code-reviewer:In_Progress -> qa-engineer:In_Progress) names the single exempt edge, not a rejecting edge; the code is documentedInProse:true and mapped to const-08-chain-31-mid.md, but the exempt-edge literal stays allowlisted" },
  { code: "REVIEW_VERDICT_STATUS_MISMATCH", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "REVIEW_VERDICT_STATUS_MISMATCH", field: "armCondition", reason: "\"agent_id=code-reviewer && review_verdict present\" — snake_case field-name shorthand, not a camelCase predicate/function-call literal" },
  // E435: NON_JUDGE_COMPLETED_TASKS_REJECTED replaces REVIEWER_COMPLETED_TASKS_REJECTED and
  // NON_QA_COMPLETED_TASKS_REJECTED, whose rows had these same two reasons. Its predicate
  // (agent_id !== JUDGE_ROLE && completed_tasks.length > 0) is field-name shorthand.
  { code: "NON_JUDGE_COMPLETED_TASKS_REJECTED", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "NON_JUDGE_COMPLETED_TASKS_REJECTED", field: "armCondition", reason: "snake_case field-name shorthand, not a camelCase predicate/function-call literal" },
  // Same two reasons and same shape as NON_JUDGE_COMPLETED_TASKS_REJECTED
  // immediately above. (d9-qa-review-scoped-append)
  { code: "QA_REVIEW_TARGET_REQUIRED", field: "triggerEdge", reason: "free English, no checkable literal" },
  { code: "QA_REVIEW_TARGET_REQUIRED", field: "armCondition", reason: "snake_case field-name shorthand, not a camelCase predicate/function-call literal" },
  // FEATURE_LEASE_HELD fires on ANY write whose active_feature differs from
  // prevState's, not on a fixed role:Status edge pair or a CAP_BY_CODE-style
  // numeric literal, so its triggerEdge is free English. armCondition is NOT
  // allowlisted: it names the real isFeatureLeaseHeld(...) predicate call, so
  // it is mechanically checked (armConditionCheckable) like every other
  // orchestrator-producer entry with a camelCase predicate literal.
  // (e1-feature-scoped-state-design)
  { code: "FEATURE_LEASE_HELD", field: "triggerEdge", reason: "free English describing a cross-feature condition (\"any write whose active_feature differs ... while the incumbent is non-terminal and fresh\"), no single role:Status edge pair or CAP_BY_CODE-style numeric literal" },
  // REPRO_MANIFEST_MISSING: triggerEdge has a real edge pair but is not in triggerEdgeCheckable
  // (no cap literal, "(file-mode only)" qualifier). armCondition is checked mechanically via the
  // prevState identifier, so it is not allowlisted. (e2-bugfix-repro-gate)
  { code: "REPRO_MANIFEST_MISSING", field: "triggerEdge", reason: "role:Status edge pair present but not in triggerEdgeCheckable (no CAP_BY_CODE numeric literal, not one of the three pm->build-entry gates); the \"(file-mode only)\" qualifier is free English" },
  // E612: the SOURCE_CREDIBILITY_UNVERIFIED row leaves with its gate.
  // AC_EXECUTION_LOG_MISSING: triggerEdge is free English (no cap literal, no edge pair).
  // armCondition is checked mechanically via hasProofAnnotatedAC(...), so it is not allowlisted.
  // (e3-outcome-shaped-acceptance)
  { code: "AC_EXECUTION_LOG_MISSING", field: "triggerEdge", reason: "free English precondition list (\"status=PASS with completed_tasks, spec has >=1 proof: AC, ## AC Execution Log absent\"), no CAP_BY_CODE numeric literal or role:Status edge pair" },
  // QA_COMPLETION_EVIDENCE_MISSING: triggerEdge has a real edge pair but is not in
  // triggerEdgeCheckable (same case as REPRO_MANIFEST_MISSING). armCondition is checked
  // mechanically via hasEvidenceInFile(...), so it is not allowlisted. (e18-write-provenance)
  { code: "QA_COMPLETION_EVIDENCE_MISSING", field: "triggerEdge", reason: "role:Status edge pair present (code-reviewer:In_Progress -> qa-engineer:In_Progress) but not in triggerEdgeCheckable (no CAP_BY_CODE numeric literal, not one of the three pm->build-entry gates); the \"(file-mode only)\" qualifier and set-difference precondition are free English" },
  // DISPATCH_PIN_TIER_REJECTED (E300): a tool-boundary zod rejection raised in tools/registry.ts before
  // UPDATE_STATE_GATE_PIPELINE — there is no transition edge, and the arm condition is the zod enum itself.
  { code: "DISPATCH_PIN_TIER_REJECTED", field: "triggerEdge", reason: "tool-boundary zod rejection, no role:Status edge pair and no cap literal — it fires before any transition is evaluated" },
  { code: "DISPATCH_PIN_TIER_REJECTED", field: "armCondition", reason: "tool-boundary zod rejection: the arm condition is the z.enum on each dispatch_pins value, not a camelCase predicate/function-call literal in the orchestrator" },
  // SR_RETURN_CAP_EXCEEDED (E431): an opt-in counter cap on one edge. armCondition has the same shape as
  // HOP_CAP_EXCEEDED's (free English over a handoff counter); triggerEdge is prose around a counter comparison.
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
  // E435: a row naming a code no longer in the registry is a stale exemption, not a harmless one.
  const stale = FREE_TEXT_ALLOWLIST.filter((e) => !ALL_GATE_CODES.includes(e.code)).map((e) => `${e.code}:${e.field}`);
  assert.deepEqual(stale, [], `FREE_TEXT_ALLOWLIST rows naming unregistered codes: ${stale.join(", ")}`);
});

// ---------------------------------------------------------------------------
// E300: tool-boundary producer (DISPATCH_PIN_TIER_REJECTED)
// ---------------------------------------------------------------------------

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
  // WHY: tools/registry.ts composes its hint from MODEL_TIERS while gates/registry.ts
  // keeps hintStatic as a literal (import-free leaf). This is the only check that the
  // two renderings cannot drift apart.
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
  assert.equal(GATE_REGISTRY.length, 27); // E612 re-pin: 30 -> 27
  assert.equal(ALL_GATE_CODES.length, 27);
});
