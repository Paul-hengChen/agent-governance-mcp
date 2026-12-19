// Coded by @qa-engineer
// Tests for the per-gate fire-count report: computeGateStats() (tools/gate-stats.ts) reads
// `.current/telemetry.jsonl` and `.current/metrics.jsonl`; tools/registry.ts exposes it as
// `tw_gate_stats` (E26, T-E26-01..03). Invariants: every GATE_REGISTRY code lands in exactly
// one of `fired` / `zero_fire`; prose-only rules carry `fires: null`, never `0`; malformed
// input and missing sidecars never throw. Test ids: R registry, F bucketing, U/P/M/D/DE/T.
// Rationale: specs/e260f-comment-rationale.md (test/e26-gate-stats.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeGateStats,
  handleGateStats,
  PROSE_BEHAVIORAL_RULES,
} from "../dist/tools/gate-stats.js";
import { GATE_REGISTRY } from "../dist/gates/registry.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";

const __filename26 = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename26), "..");

function mkWorkspace(prefix = "e26-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function telemetryPath(ws) {
  return path.join(ws, ".current", "telemetry.jsonl");
}

function metricsPath(ws) {
  return path.join(ws, ".current", "metrics.jsonl");
}

// Each entry may be a plain object (JSON.stringify'd) or a raw string (for
// injecting malformed lines verbatim).
function writeLines(filePath, entries) {
  const lines = entries.map((e) => (typeof e === "string" ? e : JSON.stringify(e)));
  fs.writeFileSync(filePath, lines.join("\n") + "\n", "utf-8");
}

function telemetryEvent({ ts, gate = "orchestrator", error_code, agent_id = "sr-engineer", feature = "f1" }) {
  return { ts, gate, error_code, agent_id, feature };
}

function metricRecord({
  ts = "2026-07-16T00:00:00.000Z",
  feature,
  tickets = 3,
  qa_rounds, // E435: new records carry no qa_rounds; pass it only to model a historical record
  review_rounds = 0,
  visual_rounds = 0,
  hops = 4,
  one_pass = true,
  version = "3.88.0",
  released_version, // E615: new records carry `version`; pass this only to model a pre-E615 record
}) {
  const rec = { ts, feature, tickets, review_rounds, visual_rounds, hops, one_pass };
  if (released_version !== undefined) rec.released_version = released_version;
  else rec.version = version;
  return qa_rounds === undefined ? rec : { ...rec, qa_rounds };
}

// ============================================================================
// R1-R3 — every GATE_REGISTRY code is covered by the report (T-E26-01)
// ============================================================================

// The hardcoded "27" below is the current size of GATE_REGISTRY. The report
// sums to the registry length by construction (tools/gate-stats.ts iterates
// GATE_REGISTRY, not a fixed list), so when a gate is added this number
// moves with it; the coverage contract itself does not change. The last
// change was E612 (30 -> 27): SOURCE_CREDIBILITY_UNVERIFIED, BASELINE_MANIFEST_MISSING and
// BASELINE_PROVENANCE_INCOMPLETE removed with design-auditor. Before it, E592 (32 -> 30): LEASE_OVERRIDE_AUDIT_MISSING and SCOPE_DECISION_REQUIRED folded into
// FEATURE_LEASE_HELD and CUT_APPROVAL_REQUIRED. Before it, E591 (33 -> 32): VISUAL_ROUND_EXCEEDED removed. Before that, E435 (35 -> 33):
// QA_ROUND_EXCEEDED, REVIEWER_COMPLETED_TASKS_REJECTED and NON_QA_COMPLETED_TASKS_REJECTED removed,
// NON_JUDGE_COMPLETED_TASKS_REJECTED added.
test("R1: with zero telemetry, EVERY GATE_REGISTRY code lands in zero_fire, fired is empty, count is 27", () => {
  const ws = mkWorkspace();
  const report = computeGateStats(ws);
  assert.equal(GATE_REGISTRY.length, 27, "sanity: registry is 27 entries as of E612");
  assert.equal(report.fired.length, 0);
  assert.equal(report.zero_fire.length, 27);
});

test("R2: fired.length + zero_fire.length === 27 always, and the two sets are disjoint (no code counted twice)", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "FEATURE_LEASE_HELD" }),
    telemetryEvent({ ts: "2026-07-16T01:00:02.000Z", error_code: "FEATURE_LEASE_HELD" }),
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.fired.length + report.zero_fire.length, 27, "coverage must sum to the full registry every time");
  const firedCodes = new Set(report.fired.map((f) => f.error_code));
  const zeroCodes = new Set(report.zero_fire);
  assert.equal(firedCodes.size, report.fired.length, "no duplicate codes within fired");
  assert.equal(zeroCodes.size, report.zero_fire.length, "no duplicate codes within zero_fire");
  for (const code of firedCodes) {
    assert.ok(!zeroCodes.has(code), `${code} must not appear in both fired and zero_fire`);
  }
  const allRegistryCodes = new Set(GATE_REGISTRY.map((g) => g.errorCode));
  const unionCodes = new Set([...firedCodes, ...zeroCodes]);
  assert.deepEqual([...unionCodes].sort(), [...allRegistryCodes].sort(), "fired ∪ zero_fire must equal exactly GATE_REGISTRY's code set");
});

test("R3: zero_fire enumerates codes in GATE_REGISTRY catalog order (not sorted alphabetically or by any other key)", () => {
  const ws = mkWorkspace();
  // Fire only the LAST catalog code so every other code stays zero-fire in order.
  const lastCode = GATE_REGISTRY[GATE_REGISTRY.length - 1].errorCode;
  writeLines(telemetryPath(ws), [telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: lastCode })]);
  const report = computeGateStats(ws);
  const expectedZeroOrder = GATE_REGISTRY.map((g) => g.errorCode).filter((c) => c !== lastCode);
  assert.deepEqual(report.zero_fire, expectedZeroOrder, "zero_fire order must mirror GATE_REGISTRY's array order with the fired code removed");
});

// ============================================================================
// F1-F5 — fired bucketing, sort order, and per-fire accumulation
// ============================================================================

test("F1: fired/zero_fire bucketing is exact — fired codes have real counts, zero_fire codes are absent from fired entirely", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:02.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:03.000Z", error_code: "MISSING_EVIDENCE" }),
  ]);
  const report = computeGateStats(ws);
  const rejected = report.fired.find((f) => f.error_code === "TRANSITION_REJECTED");
  const evidence = report.fired.find((f) => f.error_code === "MISSING_EVIDENCE");
  assert.equal(rejected.fires, 3);
  assert.equal(evidence.fires, 1);
  assert.ok(!report.zero_fire.includes("TRANSITION_REJECTED"));
  assert.ok(!report.zero_fire.includes("MISSING_EVIDENCE"));
  assert.ok(report.zero_fire.includes("HOP_CAP_EXCEEDED"), "codes never fired must still be enumerated in zero_fire");
});

test("F2: fired is sorted by fires descending (retro step 3 'rank by fire count')", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "HOP_CAP_EXCEEDED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:02.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:03.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:04.000Z", error_code: "FEATURE_LEASE_HELD" }),
    telemetryEvent({ ts: "2026-07-16T01:00:05.000Z", error_code: "FEATURE_LEASE_HELD" }),
  ]);
  const report = computeGateStats(ws);
  const codesInOrder = report.fired.map((f) => f.error_code);
  assert.deepEqual(codesInOrder, ["TRANSITION_REJECTED", "FEATURE_LEASE_HELD", "HOP_CAP_EXCEEDED"], "must be strictly descending by fire count: 3, 2, 1");
});

test("F3: ties in fire count preserve GATE_REGISTRY catalog order (stable sort, not insertion/alphabetical order)", () => {
  const ws = mkWorkspace();
  // AGENT_ID_REQUIRED (index 0) and TRANSITION_REJECTED (index 1) both get
  // exactly 1 fire; TRANSITION_REJECTED's event is written FIRST so an
  // unstable or insertion-order sort would misplace it ahead of
  // AGENT_ID_REQUIRED. Catalog order must win regardless of write order.
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "AGENT_ID_REQUIRED" }),
  ]);
  const report = computeGateStats(ws);
  const tiedCodes = report.fired.filter((f) => f.error_code === "AGENT_ID_REQUIRED" || f.error_code === "TRANSITION_REJECTED").map((f) => f.error_code);
  assert.deepEqual(tiedCodes, ["AGENT_ID_REQUIRED", "TRANSITION_REJECTED"], "tied fire counts must resolve to catalog order, not telemetry write order");
});

test("F4: fired entries carry the registry `producer` field from GATE_REGISTRY, not from the telemetry line's own `gate` field", () => {
  const ws = mkWorkspace();
  const def = GATE_REGISTRY.find((g) => g.errorCode === "TRANSITION_REJECTED");
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED", gate: "totally-different-string" }),
  ]);
  const report = computeGateStats(ws);
  const entry = report.fired.find((f) => f.error_code === "TRANSITION_REJECTED");
  assert.equal(entry.producer, def.producer, "producer must be sourced from GATE_REGISTRY, the authoritative catalog");
  assert.equal(entry.category, "gate-backed");
});

test("F5: by_feature / by_agent / first_ts / last_ts accumulate correctly across multiple fires of the same code", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED", agent_id: "sr-engineer", feature: "f1" }),
    telemetryEvent({ ts: "2026-07-16T03:00:00.000Z", error_code: "TRANSITION_REJECTED", agent_id: "sr-engineer", feature: "f2" }),
    telemetryEvent({ ts: "2026-07-16T02:00:00.000Z", error_code: "TRANSITION_REJECTED", agent_id: "qa-engineer", feature: "f1" }),
  ]);
  const report = computeGateStats(ws);
  const entry = report.fired.find((f) => f.error_code === "TRANSITION_REJECTED");
  assert.equal(entry.fires, 3);
  assert.deepEqual(entry.by_feature, { f1: 2, f2: 1 });
  assert.deepEqual(entry.by_agent, { "sr-engineer": 2, "qa-engineer": 1 });
  assert.equal(entry.first_ts, "2026-07-16T01:00:00.000Z", "first_ts must be the lexicographically-earliest ISO timestamp, not write order");
  assert.equal(entry.last_ts, "2026-07-16T03:00:00.000Z", "last_ts must be the lexicographically-latest ISO timestamp, not write order");
  assert.equal(report.telemetry.total_fires, 3);
  assert.equal(report.telemetry.first_ts, "2026-07-16T01:00:00.000Z");
  assert.equal(report.telemetry.last_ts, "2026-07-16T03:00:00.000Z");
});

// ============================================================================
// U1 — unregistered-code bucket
// ============================================================================

test("U1: an error_code absent from today's GATE_REGISTRY lands in `unregistered`, never in fired/zero_fire, and never breaks 27/27 coverage", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "SOME_RETIRED_CODE_NO_LONGER_IN_REGISTRY", feature: "old-feat" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "SOME_RETIRED_CODE_NO_LONGER_IN_REGISTRY", feature: "old-feat" }),
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.unregistered.length, 1);
  assert.equal(report.unregistered[0].error_code, "SOME_RETIRED_CODE_NO_LONGER_IN_REGISTRY");
  assert.equal(report.unregistered[0].fires, 2);
  assert.equal(report.unregistered[0].category, "unregistered");
  assert.ok(!report.zero_fire.includes("SOME_RETIRED_CODE_NO_LONGER_IN_REGISTRY"));
  assert.ok(!report.fired.some((f) => f.error_code === "SOME_RETIRED_CODE_NO_LONGER_IN_REGISTRY"));
  assert.equal(report.fired.length + report.zero_fire.length, 27, "an unregistered code must not perturb full-registry coverage");
});

test("U2 (E591): historical telemetry naming the three retired codes lands in `unregistered`; the pre-E435 name NON_QA_COMPLETED_TASKS_REJECTED counts under NON_JUDGE_COMPLETED_TASKS_REJECTED", () => {
  const ws = mkWorkspace();
  // E591: VISUAL_ROUND_EXCEEDED joins the retired codes; NON_QA_COMPLETED_TASKS_REJECTED was renamed (E435),
  // not retired, so the rename table in tools/gate-stats.ts counts it under its successor.
  const removed = ["QA_ROUND_EXCEEDED", "REVIEWER_COMPLETED_TASKS_REJECTED", "VISUAL_ROUND_EXCEEDED"];
  writeLines(telemetryPath(ws), [
    ...removed.map((c, i) => telemetryEvent({ ts: `2026-07-16T01:00:0${i}.000Z`, error_code: c })),
    telemetryEvent({ ts: "2026-07-16T01:00:04.000Z", error_code: "NON_QA_COMPLETED_TASKS_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:05.000Z", error_code: "NON_JUDGE_COMPLETED_TASKS_REJECTED" }),
  ]);
  const report = computeGateStats(ws);
  assert.deepEqual(report.unregistered.map((u) => u.error_code).sort(), [...removed].sort());
  assert.deepEqual(report.fired.map((f) => f.error_code), ["NON_JUDGE_COMPLETED_TASKS_REJECTED"]);
  assert.equal(report.fired[0].fires, 2, "the old-name fire counts under the new name");
  assert.equal(report.fired.length + report.zero_fire.length, 27);
});

// ============================================================================
// P1-P2 — prose_behavioral structural fires:null invariant
// ============================================================================

test("P1: every prose_behavioral rule has fires strictly null (never 0, never a number) — the structural category boundary", () => {
  const ws = mkWorkspace();
  const report = computeGateStats(ws);
  assert.ok(report.prose_behavioral.length >= 1, "at least one prose-behavioral rule must be catalogued");
  for (const rule of report.prose_behavioral) {
    assert.equal(rule.fires, null, `rule "${rule.rule}" must have fires===null`);
    assert.notEqual(rule.fires, 0, `rule "${rule.rule}" fires must never be coerced to 0`);
    assert.equal(rule.category, "prose-behavioral");
    assert.ok(typeof rule.where === "string" && rule.where.length > 0);
    assert.ok(typeof rule.adjudication === "string" && rule.adjudication.length > 0);
  }
});

test("P2: prose_behavioral output is identical regardless of telemetry content — no amount of gate-backed fires can populate it", () => {
  const wsEmpty = mkWorkspace();
  const wsBusy = mkWorkspace();
  writeLines(telemetryPath(wsBusy), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "FEATURE_LEASE_HELD" }),
  ]);
  const emptyReport = computeGateStats(wsEmpty);
  const busyReport = computeGateStats(wsBusy);
  assert.deepEqual(emptyReport.prose_behavioral, busyReport.prose_behavioral);
  assert.deepEqual(emptyReport.prose_behavioral, PROSE_BEHAVIORAL_RULES);
});

// ============================================================================
// M1-M4 — malformed-line handling (never throws, loud counting)
// ============================================================================

test("M1: bad JSON, non-object roots (array/string/number/null), and blank lines are handled without throwing; malformed count is exact", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    "{ this is not valid json",
    "[]",
    '"just a string"',
    "42",
    "null",
    "", // blank line — NOT malformed, simply skipped
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" }),
  ]);
  let report;
  assert.doesNotThrow(() => {
    report = computeGateStats(ws);
  }, "computeGateStats must never throw on malformed telemetry lines");
  assert.equal(report.telemetry.lines_malformed, 5, "the 5 non-object/bad-JSON lines must all count as malformed; the blank line must not");
  assert.equal(report.telemetry.lines_total, 6, "lines_total counts non-blank lines only (5 malformed + 1 well-formed)");
  assert.equal(report.telemetry.total_fires, 1, "only the one well-formed fire event counts toward total_fires");
});

test("M2: a well-formed JSON object lacking error_code is NOT counted as malformed and NOT counted as a fire (silently skipped as a non-fire event)", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    { ts: "2026-07-16T01:00:00.000Z", gate: "orchestrator", agent_id: "sr-engineer", feature: "f1" }, // no error_code
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.telemetry.lines_malformed, 0, "a well-formed object without error_code is not malformed JSON");
  assert.equal(report.telemetry.total_fires, 0, "an object with no error_code is not a fire event");
  assert.equal(report.telemetry.lines_total, 1);
});

test("M3: malformed metrics.jsonl lines are handled without throwing and counted separately from telemetry's malformed count", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), ["not json at all", "[1,2,3]", metricRecord({ feature: "good-feat" })]);
  let report;
  assert.doesNotThrow(() => {
    report = computeGateStats(ws);
  });
  assert.equal(report.metrics.lines_malformed, 2);
  assert.equal(report.metrics.lines_total, 3);
  assert.equal(report.metrics.features, 1);
});

test("M4: an unreadable (permission-denied) sidecar never throws — degrades to the same posture as a malformed/missing file", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" })]);
  fs.chmodSync(telemetryPath(ws), 0o200); // write-only: readFileSync should fail EACCES (root may bypass)
  let report;
  try {
    assert.doesNotThrow(() => {
      report = computeGateStats(ws);
    }, "computeGateStats must never throw, even on an unreadable sidecar");
  } finally {
    fs.chmodSync(telemetryPath(ws), 0o644); // restore for cleanup
  }
  assert.ok(report, "computeGateStats must always return a value");
  // Sandbox-agnostic: whichever branch actually ran must be internally
  // consistent (root may bypass the permission bit and read through cleanly).
  if (!report.telemetry.exists) {
    assert.equal(report.telemetry.total_fires, 0);
  } else {
    assert.equal(report.telemetry.total_fires, 1, "if permission enforcement was bypassed, the underlying valid line must still parse");
  }
});

// ============================================================================
// D1-D2 — missing-sidecar degradation
// ============================================================================

test("D1: both sidecars absent -> never throws, full 27-code zero_fire coverage, zero counts, honest exists:false + caveats naming both paths", () => {
  const ws = mkWorkspace();
  let report;
  assert.doesNotThrow(() => {
    report = computeGateStats(ws);
  });
  assert.equal(report.telemetry.exists, false);
  assert.equal(report.metrics.exists, false);
  assert.equal(report.fired.length, 0);
  assert.equal(report.zero_fire.length, 27, "coverage must hold even with zero telemetry data — a young workspace is not an error");
  assert.equal(report.metrics.features, 0);
  assert.equal(report.metrics.one_pass_rate, null, "no fake 0% when there is no data");
  assert.ok(report.caveats.some((c) => c.includes("No telemetry yet") && c.includes(telemetryPath(ws))));
  assert.ok(report.caveats.some((c) => c.includes("No metrics yet") && c.includes(metricsPath(ws))));
});

test("D2: only metrics.jsonl present (telemetry absent) -> telemetry side degrades independently, metrics side still fully populated", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), [metricRecord({ feature: "solo-feat" })]);
  const report = computeGateStats(ws);
  assert.equal(report.telemetry.exists, false);
  assert.equal(report.metrics.exists, true);
  assert.equal(report.metrics.features, 1);
  assert.equal(report.zero_fire.length, 27);
  assert.ok(report.caveats.some((c) => c.includes("No telemetry yet")));
  assert.ok(!report.caveats.some((c) => c.includes("No metrics yet")), "metrics caveat must not fire when the sidecar is present");
});

// ============================================================================
// DE1-DE5 — metrics dedupe + coercion + null-safe aggregates
// ============================================================================

test("DE1 (E615): an exact duplicate (feature, version) pair is deduped at read time; duplicates_skipped counts it", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), [
    metricRecord({ feature: "e8-dup", version: "3.50.0" }),
    metricRecord({ feature: "e8-dup", version: "3.50.0" }), // exact duplicate key
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.metrics.features, 1, "the duplicate pair must collapse to one feature outcome");
  assert.equal(report.metrics.duplicates_skipped, 1);
});

test("DE2 (E615): version:null is a distinct, stable key value (not a wildcard) — a second null-version emit for the same feature also dedupes", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), [
    metricRecord({ feature: "unreleased-feat", version: null }),
    metricRecord({ feature: "unreleased-feat", version: null }),
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.metrics.features, 1);
  assert.equal(report.metrics.duplicates_skipped, 1);
  assert.equal(report.metrics.per_feature[0].version, null);
  assert.ok(!("released_version" in report.metrics.per_feature[0]), "the outcome carries version, not released_version (E615)");
});

test("DE3: the dedupe key is collision-safe — JSON.stringify([feature,version]) must not conflate a raw string-join collision (\"a|b\"+null vs \"a\"+\"b|null\")", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), [
    metricRecord({ feature: "a|b", version: null }),
    metricRecord({ feature: "a", version: "b|null" }),
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.metrics.features, 2, "a raw '|'-joined key would collide these two distinct (feature, version) pairs; the tuple-safe key must not");
  assert.equal(report.metrics.duplicates_skipped, 0);
});

test("DE3b (E615): an older line's released_version is read as its version — it dedupes against a new line with the same (feature, version) and is listed with that version", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), [
    metricRecord({ feature: "old-feat", released_version: "1.0.0" }),
    metricRecord({ feature: "old-feat", version: "1.0.0" }),
    metricRecord({ feature: "other-old-feat", released_version: "0.9.0" }),
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.metrics.features, 2, "the old and new line for (old-feat, 1.0.0) collapse to one outcome");
  assert.equal(report.metrics.duplicates_skipped, 1);
  const byFeature = Object.fromEntries(report.metrics.per_feature.map((p) => [p.feature, p]));
  assert.equal(byFeature["old-feat"].version, "1.0.0");
  assert.equal(byFeature["other-old-feat"].version, "0.9.0", "an older line alone is listed with its released_version as version");
});

test("DE4: one_pass is strict-boolean-true only — a truthy non-boolean value (e.g. the string \"true\") must read as false, no truthy coercion", () => {
  const ws = mkWorkspace();
  writeLines(metricsPath(ws), ['{"feature":"str-onepass","tickets":1,"qa_rounds":0,"review_rounds":0,"visual_rounds":0,"hops":1,"one_pass":"true","released_version":"1.0.0"}']);
  const report = computeGateStats(ws);
  assert.equal(report.metrics.per_feature[0].one_pass, false, "the string \"true\" must not be coerced to boolean true");
  assert.equal(report.metrics.one_pass_count, 0);
  assert.equal(report.metrics.one_pass_rate, 0);
});

test("DE5 (E591): mean_* and one_pass_rate are null (not 0 or NaN) when zero features exist; populated correctly otherwise; mean_qa_rounds and mean_visual_rounds are gone and a historical record's qa_rounds / visual_rounds is ignored", () => {
  const wsEmpty = mkWorkspace();
  const emptyReport = computeGateStats(wsEmpty);
  assert.equal(emptyReport.metrics.one_pass_rate, null);
  assert.ok(!("mean_qa_rounds" in emptyReport.metrics), "mean_qa_rounds dropped (ruling (a))");
  assert.equal(emptyReport.metrics.mean_review_rounds, null);
  assert.ok(!("mean_visual_rounds" in emptyReport.metrics), "mean_visual_rounds dropped (E591)");
  assert.equal(emptyReport.metrics.mean_hops, null);

  const ws = mkWorkspace();
  writeLines(metricsPath(ws), [
    metricRecord({ feature: "f1", review_rounds: 0, visual_rounds: 0, hops: 4, one_pass: true, version: "1.0.0" }),
    // a pre-E435 record still carrying qa_rounds: read, but the field is ignored
    metricRecord({ feature: "f2", qa_rounds: 2, review_rounds: 1, visual_rounds: 0, hops: 8, one_pass: false, released_version: "1.0.1" }),
  ]);
  const report = computeGateStats(ws);
  assert.equal(report.metrics.features, 2);
  assert.equal(report.metrics.one_pass_count, 1);
  assert.equal(report.metrics.one_pass_rate, 0.5);
  assert.ok(!("mean_qa_rounds" in report.metrics), "mean_qa_rounds dropped (ruling (a))");
  assert.ok(!JSON.stringify(report.metrics).includes("qa_rounds"), "no qa_rounds key anywhere in the metrics output");
  assert.equal(report.metrics.mean_review_rounds, 0.5);
  assert.ok(!("mean_visual_rounds" in report.metrics), "mean_visual_rounds dropped (E591)");
  assert.ok(!JSON.stringify(report.metrics).includes("visual_rounds"), "no visual_rounds key anywhere in the metrics output; a historical record's visual_rounds is ignored (E591)");
  assert.equal(report.metrics.mean_hops, 6);
});

// AC1-AC5b: the report aggregates sidecars across lanes. tools/gate-stats.ts reads EVERY
// copy of telemetry.jsonl/metrics.jsonl under this workspace's .current/ tree (live lanes,
// closed history lanes, a flat file) via tools/lane-paths.ts's enumerateLaneSidecarSources
// and deduplicates by CONTENT, never file name, so a copy mid-move is not counted twice.
// Fixtures build the raw `.current/` tree directly; AC1 adds one explicit assertion that a
// flat-only workspace's `sources` names only the flat file. (E123 F2,
// specs/e123c-cross-lane-aggregation.md)

function liveTelemetryPath(ws, lane) {
  return path.join(ws, ".current", lane, "telemetry.jsonl");
}

function historyTelemetryPath(ws, bucket, lane) {
  return path.join(ws, ".current", "history", bucket, lane, "telemetry.jsonl");
}

test("AC1: flat-only workspace (no .current/<lane> dirs at all — the pre-F2 shape): every count is exactly what reading the flat file alone produces; `sources` names only the flat path", () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:01.000Z", error_code: "TRANSITION_REJECTED" }),
    telemetryEvent({ ts: "2026-07-16T01:00:02.000Z", error_code: "FEATURE_LEASE_HELD" }),
    "not valid json",
  ]);
  writeLines(metricsPath(ws), [metricRecord({ feature: "f1" }), metricRecord({ feature: "f2" })]);

  const report = computeGateStats(ws);
  assert.deepEqual(report.telemetry.sources, [telemetryPath(ws)], "flat-only: the ONLY counted source is the flat file itself");
  assert.deepEqual(report.metrics.sources, [metricsPath(ws)], "flat-only: the ONLY counted metrics source is the flat file itself");
  assert.equal(report.telemetry.total_fires, 3, "byte-identical to the pre-F2 single-flat-file count: 2 TRANSITION_REJECTED + 1 FEATURE_LEASE_HELD");
  assert.equal(report.telemetry.lines_malformed, 1);
  assert.equal(report.metrics.features, 2);
  assert.ok(
    !report.caveats.some((c) => c.includes("Skipped")),
    "flat-only: no skip caveat can ever fire — there is no lane copy to compare the flat file against",
  );
});

test("AC2: two live lanes: total_fires sums both, and by_feature/by_agent carry both lanes' values", () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, ".current", "lane-a"), { recursive: true });
  fs.mkdirSync(path.join(ws, ".current", "lane-b"), { recursive: true });
  writeLines(liveTelemetryPath(ws, "lane-a"), [
    telemetryEvent({ ts: "2026-08-01T00:00:00.000Z", error_code: "TRANSITION_REJECTED", feature: "lane-a-feat", agent_id: "sr-engineer" }),
    telemetryEvent({ ts: "2026-08-01T00:00:01.000Z", error_code: "TRANSITION_REJECTED", feature: "lane-a-feat", agent_id: "sr-engineer" }),
    telemetryEvent({ ts: "2026-08-01T00:00:02.000Z", error_code: "TRANSITION_REJECTED", feature: "lane-a-feat", agent_id: "sr-engineer" }),
  ]);
  writeLines(liveTelemetryPath(ws, "lane-b"), [
    telemetryEvent({ ts: "2026-08-02T00:00:00.000Z", error_code: "TRANSITION_REJECTED", feature: "lane-b-feat", agent_id: "qa-engineer" }),
    telemetryEvent({ ts: "2026-08-02T00:00:01.000Z", error_code: "TRANSITION_REJECTED", feature: "lane-b-feat", agent_id: "qa-engineer" }),
  ]);

  const report = computeGateStats(ws);
  assert.equal(report.telemetry.total_fires, 5, "3 from lane-a + 2 from lane-b");
  assert.equal(report.telemetry.sources.length, 2);
  const entry = report.fired.find((f) => f.error_code === "TRANSITION_REJECTED");
  assert.equal(entry.fires, 5);
  assert.deepEqual(entry.by_feature, { "lane-a-feat": 3, "lane-b-feat": 2 }, "both lanes' feature values must appear");
  assert.deepEqual(entry.by_agent, { "sr-engineer": 3, "qa-engineer": 2 }, "both lanes' agent values must appear");
});

test("AC3: one live lane + one closed-history lane with a DISTINCT lane name: both counted, nothing skipped", () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, ".current", "lane-live"), { recursive: true });
  fs.mkdirSync(path.join(ws, ".current", "history", "2026-09", "lane-c"), { recursive: true });
  writeLines(liveTelemetryPath(ws, "lane-live"), [
    telemetryEvent({ ts: "2026-09-05T00:00:00.000Z", error_code: "MISSING_EVIDENCE" }),
  ]);
  writeLines(historyTelemetryPath(ws, "2026-09", "lane-c"), [
    telemetryEvent({ ts: "2026-08-01T00:00:00.000Z", error_code: "MISSING_EVIDENCE" }),
    telemetryEvent({ ts: "2026-08-01T00:00:01.000Z", error_code: "MISSING_EVIDENCE" }),
    telemetryEvent({ ts: "2026-08-01T00:00:02.000Z", error_code: "MISSING_EVIDENCE" }),
    telemetryEvent({ ts: "2026-08-01T00:00:03.000Z", error_code: "MISSING_EVIDENCE" }),
  ]);

  const report = computeGateStats(ws);
  assert.equal(report.telemetry.total_fires, 5, "1 live + 4 closed-history, a distinct lane name — both counted");
  assert.equal(report.telemetry.sources.length, 2);
});

test("AC4(a): same lane name live AND history, history bytes a PREFIX of live: history is skipped, a caveat names the skipped path", () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, ".current", "lane-x"), { recursive: true });
  fs.mkdirSync(path.join(ws, ".current", "history", "2026-09", "lane-x"), { recursive: true });
  const historyEntries = [telemetryEvent({ ts: "2026-08-01T00:00:00.000Z", error_code: "HOP_CAP_EXCEEDED" })];
  // liveEntries STARTS WITH historyEntries verbatim — writeLines(a) then
  // writeLines(a-then-more) makes the history text a literal byte-prefix of
  // the live text, exactly the mid-move shape AC4 describes.
  const liveEntries = [...historyEntries, telemetryEvent({ ts: "2026-09-01T00:00:00.000Z", error_code: "HOP_CAP_EXCEEDED" })];
  writeLines(historyTelemetryPath(ws, "2026-09", "lane-x"), historyEntries);
  writeLines(liveTelemetryPath(ws, "lane-x"), liveEntries);

  const report = computeGateStats(ws);
  assert.equal(report.telemetry.total_fires, 2, "history's 1 record is a byte-prefix of live's 2 — must not be double-counted");
  const histPath = historyTelemetryPath(ws, "2026-09", "lane-x");
  assert.ok(!report.telemetry.sources.includes(histPath), "the skipped history copy must not appear in sources");
  assert.ok(report.caveats.some((c) => c.includes(histPath)), "a caveat must name the skipped history path");
});

test('AC4(b): "_primary" live + different-content history (NOT a prefix): both counted, a long-lived lane keeps its whole history, no caveat', () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, ".current", "_primary"), { recursive: true });
  fs.mkdirSync(path.join(ws, ".current", "history", "2026-09", "_primary"), { recursive: true });
  writeLines(liveTelemetryPath(ws, "_primary"), [
    telemetryEvent({ ts: "2026-09-10T00:00:00.000Z", error_code: "TRANSITION_REJECTED", feature: "current-feat" }),
    telemetryEvent({ ts: "2026-09-10T00:00:01.000Z", error_code: "TRANSITION_REJECTED", feature: "current-feat" }),
  ]);
  writeLines(historyTelemetryPath(ws, "2026-09", "_primary"), [
    telemetryEvent({ ts: "2026-07-01T00:00:00.000Z", error_code: "TRANSITION_REJECTED", feature: "earlier-feat" }),
    telemetryEvent({ ts: "2026-07-01T00:00:01.000Z", error_code: "TRANSITION_REJECTED", feature: "earlier-feat" }),
    telemetryEvent({ ts: "2026-07-01T00:00:02.000Z", error_code: "TRANSITION_REJECTED", feature: "earlier-feat" }),
  ]);

  const report = computeGateStats(ws);
  assert.equal(report.telemetry.total_fires, 5, "content is NOT a prefix relationship — both counted; name alone (both '_primary') is never grounds to skip");
  assert.equal(report.telemetry.sources.length, 2);
  assert.ok(!report.caveats.some((c) => c.includes("Skipped")), "no skip caveat: a long-lived lane's history is never dropped by name");
});

test("AC5: flat + live lane coexist with DISJOINT content (flat bytes NOT a prefix of the lane bytes): both summed", () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, ".current", "e123c"), { recursive: true });
  writeLines(telemetryPath(ws), [
    telemetryEvent({ ts: "2026-07-01T00:00:00.000Z", error_code: "MISSING_EVIDENCE", feature: "older-feat" }),
    telemetryEvent({ ts: "2026-07-01T00:00:01.000Z", error_code: "MISSING_EVIDENCE", feature: "older-feat" }),
  ]);
  writeLines(liveTelemetryPath(ws, "e123c"), [
    telemetryEvent({ ts: "2026-09-01T00:00:00.000Z", error_code: "MISSING_EVIDENCE", feature: "e123c" }),
    telemetryEvent({ ts: "2026-09-01T00:00:01.000Z", error_code: "MISSING_EVIDENCE", feature: "e123c" }),
    telemetryEvent({ ts: "2026-09-01T00:00:02.000Z", error_code: "MISSING_EVIDENCE", feature: "e123c" }),
  ]);

  const report = computeGateStats(ws);
  assert.equal(report.telemetry.total_fires, 5, "2 older flat fires + 3 newer lane fires — disjoint content, neither is a prefix of the other");
  assert.equal(report.telemetry.sources.length, 2);
});

test("AC5b: flat bytes are a PREFIX of the lane file (interrupted flat->lane merge): flat is skipped, a caveat names it as a half-merged sidecar", () => {
  const ws = mkWorkspace();
  fs.mkdirSync(path.join(ws, ".current", "e123c"), { recursive: true });
  const flatEntries = [
    telemetryEvent({ ts: "2026-07-01T00:00:00.000Z", error_code: "AGENT_ID_REQUIRED" }),
    telemetryEvent({ ts: "2026-07-01T00:00:01.000Z", error_code: "AGENT_ID_REQUIRED" }),
  ];
  // laneEntries STARTS WITH flatEntries verbatim — mergeSidecar publishes
  // flat++lane at the lane path and only THEN unlinks the flat file; an
  // interruption between the two leaves exactly this shape.
  const laneEntries = [
    ...flatEntries,
    telemetryEvent({ ts: "2026-09-01T00:00:00.000Z", error_code: "AGENT_ID_REQUIRED" }),
    telemetryEvent({ ts: "2026-09-01T00:00:01.000Z", error_code: "AGENT_ID_REQUIRED" }),
    telemetryEvent({ ts: "2026-09-01T00:00:02.000Z", error_code: "AGENT_ID_REQUIRED" }),
  ];
  writeLines(telemetryPath(ws), flatEntries);
  writeLines(liveTelemetryPath(ws, "e123c"), laneEntries);

  const report = computeGateStats(ws);
  assert.equal(report.telemetry.total_fires, 5, "2 (flat) + 3 (lane-only) = 5; flat's 2 records live inside the lane copy's bytes, counted once");
  assert.ok(!report.telemetry.sources.includes(telemetryPath(ws)), "the skipped flat path must not double-appear in sources");
  assert.ok(
    report.caveats.some((c) => c.includes(telemetryPath(ws)) && c.includes("half-merged")),
    "a caveat must name the skipped flat path as a half-merged sidecar",
  );
});

test('AC10: tw_gate_stats\'s tool description no longer states or implies a single flat sidecar path (L1-NEW-1)', () => {
  const src = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "registry.ts"), "utf-8");
  assert.ok(
    !src.includes("Aggregate .current/telemetry.jsonl"),
    "the literal flat-path description string must be gone from tools/registry.ts",
  );
  assert.match(src, /lane-aware|lane|caveats/i, "the replacement description must describe lane-aware, aggregated-across-sources behavior");
});

// ============================================================================
// T1-T3 — tw_gate_stats is registered as a single TOOL_REGISTRY entry (T-E26-02)
// ============================================================================

test("T1: TOOL_REGISTRY contains tw_gate_stats, wired to run the same aggregation as handleGateStats, with a WorkspaceOnly-shaped input schema", async () => {
  const entry = TOOL_REGISTRY.find((e) => e.name === "tw_gate_stats");
  assert.ok(entry, "tw_gate_stats must be registered in TOOL_REGISTRY");
  assert.deepEqual(entry.inputSchema.required, ["workspace_path"]);
  assert.ok("workspace_path" in entry.inputSchema.properties);
  // defineTool() erases the concrete handler reference behind a `run`
  // closure (spec.handler is not re-exposed on the entry) — so identity
  // can't be asserted directly. Behavioral equivalence is the honest check:
  // entry.run() must dispatch to the exact same computeGateStats() report
  // handleGateStats() itself would produce for the same workspace.
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "MISSING_EVIDENCE" })]);
  const viaRegistry = await entry.run({ workspace_path: ws });
  const viaHandler = await handleGateStats({ workspace_path: ws });
  assert.deepEqual(JSON.parse(viaRegistry.content[0].text), JSON.parse(viaHandler.content[0].text));
});

test("T2: TOOL_REGISTRY has exactly 13 entries (11 pre-E26 + tw_gate_stats + tw_void_task) — the A1/E117 registrations must not duplicate or drop any prior tool", () => {
  assert.equal(TOOL_REGISTRY.length, 13);
  const names = TOOL_REGISTRY.map((e) => e.name);
  assert.equal(new Set(names).size, 13, "no duplicate tool names");
  assert.ok(names.includes("tw_gate_stats"));
  assert.ok(names.includes("tw_void_task"));
  // The 11 pre-existing tools must all still be present (no accidental drop).
  for (const priorName of [
    "tw_get_state",
    "tw_update_state",
    "tw_get_next_task",
    "tw_complete_task",
    "tw_add_task",
    "tw_rollback_task",
    "tw_detect_drift",
    "tw_sync",
    "tw_switch_role",
    "tw_index_prd",
    "tw_clear_prd_chunks",
  ]) {
    assert.ok(names.includes(priorName), `pre-existing tool ${priorName} must remain registered`);
  }
});

test("T3: handleGateStats returns a ToolResult whose text is valid JSON matching computeGateStats's own output for the same workspace", async () => {
  const ws = mkWorkspace();
  writeLines(telemetryPath(ws), [telemetryEvent({ ts: "2026-07-16T01:00:00.000Z", error_code: "TRANSITION_REJECTED" })]);
  const result = await handleGateStats({ workspace_path: ws });
  assert.ok(Array.isArray(result.content));
  assert.equal(result.content[0].type, "text");
  const parsed = JSON.parse(result.content[0].text);
  const direct = computeGateStats(ws);
  assert.deepEqual(parsed, direct, "the MCP handler must not alter or subset computeGateStats's report");
});

test("T3b: handleGateStats never throws even against a workspace with no .current directory at all", async () => {
  const bareWs = fs.mkdtempSync(path.join(os.tmpdir(), "e26-bare-"));
  let result;
  await assert.doesNotReject(async () => {
    result = await handleGateStats({ workspace_path: bareWs });
  });
  const parsed = JSON.parse(result.content[0].text);
  assert.equal(parsed.zero_fire.length, 27);
});
