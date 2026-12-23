import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { parseHandoff, writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

function mkWorkspace(prefix = "twmig-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeRaw(ws, content) {
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), content, "utf-8");
}

test("AC-12(e): v1 handoff (no review_round) migrates to v2 with review_round=0", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 1
active_feature: "legacy-feat"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 2
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "legacy-feat");
  assert.equal(state.qa_round, undefined, "qa_round is carried to v16 and dropped by the v16→v17 step (E435)");
  assert.equal(state.review_round, 0, "review_round defaults to 0 on v1→v2 migration");
});

test("AC-12(e) (E591): pre-versioning handoff (no schema_version at all) migrates v0→v3 with review_round=0; the v2→v3 visual_round=0 default is dropped again at v17→v18", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
active_feature: "pre-version"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
last_agent: "pm"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.qa_round, undefined, "the v0→v1 qa_round default is dropped again by v16→v17 (E435)");
  assert.equal(state.review_round, 0);
  assert.equal(state.visual_round, undefined, "v3.14.0's v2→v3 visual_round default is dropped again by v17→v18 (E591)");
});

test("AC-12(e) (E591): v2 handoff with explicit review_round=3 migrates to v3 (review_round preserved; the v2→v3 visual_round=0 is dropped at v17→v18)", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 2
active_feature: "current"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
last_agent: "code-reviewer"
qa_round: 0
review_round: 3
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.review_round, 3);
  assert.equal(state.visual_round, undefined, "v3.14.0's v2→v3 visual_round stamp is dropped again by v17→v18 (E591)");
});

test("AC-12(e) / AC-9: v1→v2 migration emits stderr warning for in-flight sr-engineer:In_Progress ticket", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 1
active_feature: "in-flight"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
last_agent: "sr-engineer"
qa_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );

  const captured = [];
  const orig = process.stderr.write.bind(process.stderr);
  process.stderr.write = (chunk, ...rest) => {
    captured.push(typeof chunk === "string" ? chunk : chunk.toString("utf-8"));
    return true;
  };
  try {
    parseHandoff(ws);
  } finally {
    process.stderr.write = orig;
  }

  const joined = captured.join("");
  assert.match(
    joined,
    /\[code-reviewer migration\] In-flight ticket detected at sr-engineer:In_Progress/,
    `expected AC-9 verbatim warning prefix in stderr; got: ${joined}`,
  );
  assert.match(
    joined,
    /Manually re-route to code-reviewer or roll back to pm\./,
    `expected AC-9 instruction tail in stderr; got: ${joined}`,
  );
});

test("AC-12(e) / AC-9: v1→v2 migration is silent when in-flight state is NOT sr-engineer:In_Progress", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 1
active_feature: "not-in-flight"
status: "Blocked"
last_updated: "2026-05-01T00:00:00.000Z"
last_agent: "sr-engineer"
qa_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );

  const captured = [];
  const orig = process.stderr.write.bind(process.stderr);
  process.stderr.write = (chunk, ...rest) => {
    captured.push(typeof chunk === "string" ? chunk : chunk.toString("utf-8"));
    return true;
  };
  try {
    parseHandoff(ws);
  } finally {
    process.stderr.write = orig;
  }

  const joined = captured.join("");
  assert.doesNotMatch(
    joined,
    /\[code-reviewer migration\]/,
    `warning must NOT fire for sr-engineer:Blocked; got: ${joined}`,
  );
});

test("AC-12(e) / AC-9: v2 file (no migration applied) does NOT emit the warning", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 2
active_feature: "already-v2"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
last_agent: "sr-engineer"
qa_round: 0
review_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );

  const captured = [];
  const orig = process.stderr.write.bind(process.stderr);
  process.stderr.write = (chunk, ...rest) => {
    captured.push(typeof chunk === "string" ? chunk : chunk.toString("utf-8"));
    return true;
  };
  try {
    parseHandoff(ws);
  } finally {
    process.stderr.write = orig;
  }

  const joined = captured.join("");
  assert.doesNotMatch(
    joined,
    /\[code-reviewer migration\]/,
    `warning must NOT fire on already-v2 files; got: ${joined}`,
  );
});

function readRaw(ws) {
  return fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath, "utf-8");
}

test("AC-7 / AC-10(f): v3 handoff migrates to v4 on read — scope_decision undefined, other fields preserved", () => {
  const ws = mkWorkspace();
  resetSession();
  const legacyPrdPath = path.join(ws, "specs", "legacy-v3-feat.md");
  writeRaw(
    ws,
    `---
schema_version: 3
active_feature: "legacy-v3-feat"
status: "In_Progress"
last_updated: "2026-06-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 1
review_round: 2
visual_round: 0
prd_path: "${legacyPrdPath}"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.scope_decision, undefined, "v3→v4 must NOT seed a scope_decision (absence is meaningful)");
  assert.equal(state.scope_decision_why, undefined, "v3→v4 must NOT seed scope_decision_why either");
  assert.equal(state.active_feature, "legacy-v3-feat");
  assert.equal(state.last_agent, "pm");
  assert.equal(state.qa_round, undefined, "qa_round preserved across v3→v4, dropped at v16→v17 (E435)");
  assert.equal(state.review_round, 2, "review_round preserved across v3→v4");
  assert.equal(state.prd_path, legacyPrdPath, "prd_path preserved across v3→v4");
});

test("AC-7: v4 file with scope_decision parses the attestation back", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 4
active_feature: "scoped-feat"
status: "In_Progress"
last_updated: "2026-06-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
scope_decision: "single-feature"
scope_decision_why: "one screen, no sub-flows"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.scope_decision, "single-feature");
  assert.equal(state.scope_decision_why, "one screen, no sub-flows");
});

test("AC-7: scope_decision round-trips through writeHandoffState → readback (v18 stamp)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "rt-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["next_role: sr-engineer"],
    lastAgent: "pm",
    scopeDecision: "single-feature",
    scopeDecisionWhy: "small, self-contained",
  });

  const raw = readRaw(ws);
  assert.match(raw, /schema_version:\s*18/, "write stamps current handoff schema v18");
  assert.match(raw, /scope_decision:\s*["']?single-feature["']?/, "scope_decision emitted into YAML");

  const state = parseHandoff(ws);
  assert.equal(state.scope_decision, "single-feature", "scope_decision survives write→read");
  assert.equal(state.scope_decision_why, "small, self-contained", "scope_decision_why survives write→read");
});

test("field preservation: a downstream write omitting scope_decision does NOT drop it (nor prd_path)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  const preservePrdPath = path.join(ws, "specs", "preserve-feat.md");
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "preserve-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["next_role: sr-engineer"],
    lastAgent: "pm",
    prdPath: preservePrdPath,
    scopeDecision: "single-feature",
    scopeDecisionWhy: "tiny feature",
  });

  resetSession();
  parseHandoff(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "preserve-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["building"],
    lastAgent: "sr-engineer",
  });

  const state = parseHandoff(ws);
  assert.equal(state.scope_decision, "single-feature", "omitting write MUST preserve scope_decision");
  assert.equal(state.scope_decision_why, "tiny feature", "omitting write MUST preserve scope_decision_why");
  assert.equal(state.prd_path, preservePrdPath, "omitting write MUST preserve prd_path");
  assert.equal(state.last_agent, "sr-engineer", "the new write's own fields still apply");
});

test("AC-3/c9: a downstream write omitting next_role/resume_of/review_verdict DOES drop them — transient, write-scoped, NOT blindly preserved (contrast with scope_decision/prd_path above)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "transient-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["code-reviewer: approved"],
    lastAgent: "code-reviewer",
    nextRole: "qa-engineer",
    resumeOf: "code-reviewer",
    reviewVerdict: "APPROVED",
  });
  let state = parseHandoff(ws);
  assert.equal(state.next_role, "qa-engineer", "next_role must be present immediately after the write that sets it");
  assert.equal(state.resume_of, "code-reviewer", "resume_of (only \"code-reviewer\" since E435) must be present immediately after the write that sets it");
  assert.equal(state.review_verdict, "APPROVED", "review_verdict must be present immediately after the write that sets it");

  resetSession();
  parseHandoff(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "transient-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["qa-engineer: reviewing"],
    lastAgent: "qa-engineer",
  });
  state = parseHandoff(ws);
  assert.equal(state.next_role, undefined, "next_role must NOT survive an omitting write — transient, not blindly preserved");
  assert.equal(state.resume_of, undefined, "resume_of must NOT survive an omitting write — transient, not blindly preserved");
  assert.equal(state.review_verdict, undefined, "review_verdict must NOT survive an omitting write — transient, not blindly preserved");
  assert.equal(state.last_agent, "qa-engineer", "the new write's own fields still apply");
});

test("AC-7/B8: v5 handoff (no external_refs) migrates to v6 on read — field stays undefined, other fields preserved", () => {
  const ws = mkWorkspace();
  resetSession();
  const legacyPrdPath = path.join(ws, "specs", "legacy-v5-feat.md");
  writeRaw(
    ws,
    `---
schema_version: 5
active_feature: "legacy-v5-feat"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 1
review_round: 2
visual_round: 0
cut_approved: true
prd_path: "${legacyPrdPath}"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: architect
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.external_refs, undefined, "v5→v6 must NOT seed external_refs (absence is meaningful, AC-2/AC-7)");
  assert.equal(state.active_feature, "legacy-v5-feat");
  assert.equal(state.last_agent, "pm");
  assert.equal(state.qa_round, undefined, "qa_round preserved across v5→v6, dropped at v16→v17 (E435)");
  assert.equal(state.review_round, 2, "review_round preserved across v5→v6");
  assert.equal(state.cut_approved, true, "cut_approved (a sibling v5 attestation field) preserved across v5→v6");
  assert.equal(state.prd_path, legacyPrdPath, "prd_path preserved across v5→v6");
});

test("AC-1/C9: v6→v10 migration chain stamps version only — external_refs survives, new protocol fields (incl. dispatch_pins, dispatched_at) stay absent, hop_count seeds 0", async () => {
  const { runMigrations } = await import("../dist/schema/versions.js");
  const v6Payload = {
    schema_version: 6,
    active_feature: "already-v6",
    status: "In_Progress",
    last_agent: "pm",
    external_refs: [{ ref: "JIRA-1", state: "unresolved" }],
  };
  const result = runMigrations("handoff", v6Payload);
  assert.deepEqual(result.applied, [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18], "the v6→…→v18 chain must run when on-disk version is twelve behind CURRENT");
  assert.equal(result.payload.schema_version, 18, "schema_version bumped to CURRENT (18)");
  assert.deepEqual(result.payload.external_refs, [{ ref: "JIRA-1", state: "unresolved" }], "external_refs survives the v6→v7→v8→v9→v10→v11→v12→v13→v14→v15 chain verbatim");
  assert.equal(result.payload.next_role, undefined, "v6→v7 seeds no next_role default (DR-1)");
  assert.equal(result.payload.resume_of, undefined, "v6→v7 seeds no resume_of default (DR-1)");
  assert.equal(result.payload.review_verdict, undefined, "v6→v7 seeds no review_verdict default (DR-1)");
  assert.equal(result.payload.dispatch_pins, undefined, "v7→v8 seeds no dispatch_pins default (c14-dispatch-pins AC-1)");
  assert.equal(result.payload.hop_count, 0, "v8→v9 seeds hop_count: 0 (d2-server-brake-accounting DR-3)");
  assert.equal(result.payload.dispatched_at, undefined, "v9→v10 seeds no dispatched_at default (d5-server-side-stale-dispatch-detection DR-7)");
  assert.equal(result.payload.dispatch_mode, undefined, "v10→v11 seeds no dispatch_mode default (e2-bugfix-repro-gate — absence-is-signal)");
  assert.equal("qa_rounds_total" in result.payload, false, "v11→v12 seeds qa_rounds_total: 0, v16→v17 drops it (E435)");
  assert.equal(result.payload.review_rounds_total, 0, "v11→v12 seeds review_rounds_total: 0 (e8-success-telemetry)");
  assert.equal("visual_rounds_total" in result.payload, false, "v11→v12 seeds visual_rounds_total: 0, v17→v18 drops it (E591)");
  assert.equal(result.payload.evidence_schema, undefined, "v12→v13 seeds no evidence_schema default (e23-evidence-schema-versioning D1 — absence-is-signal, migration invents no pin)");
  assert.equal(result.payload.cut_approved_source, undefined, "v13→v14 seeds no cut_approved_source default (e114-cut-approval-inheritance — absence-is-signal, migration invents no claim)");
  assert.equal(result.payload.dispatch_mechanism, undefined, "v14→v15 seeds no dispatch_mechanism default (e123a-lane-layout-migration — absence-is-signal, migration invents no attestation)");
  assert.equal(result.payload.dispatch_mechanism_tier, undefined, "v14→v15 seeds no dispatch_mechanism_tier default");
});

test("AC-1/C9: round-trip — re-running runMigrations on the now-v10 payload is a no-op (applied === [])", async () => {
  const { runMigrations } = await import("../dist/schema/versions.js");
  const v6Payload = {
    schema_version: 6,
    active_feature: "round-trip-v6",
    status: "In_Progress",
    last_agent: "pm",
  };
  const healed = runMigrations("handoff", v6Payload);
  assert.deepEqual(healed.applied, [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18], "first pass heals v6 to CURRENT (v18)");
  const reread = runMigrations("handoff", healed.payload);
  assert.deepEqual(reread.applied, [], "second pass against the now-current payload applies nothing");
  assert.equal(reread.payload, healed.payload, "no-op path returns the same reference");
});

test("AC-9/C9: v6 handoff (legacy next_role/resume_of/review tokens in pending_notes) migrates to v7 on read — fields stay undefined, pending_notes byte-verbatim, other fields preserved", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 6
active_feature: "legacy-v6-feat"
status: "In_Progress"
last_updated: "2026-07-05T00:00:00.000Z"
last_agent: "pm"
qa_round: 1
review_round: 2
visual_round: 0
external_refs:
  - ref: "JIRA-9"
    state: "user-confirmed-ignorable"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
- resume_of: qa-engineer
- review: APPROVED
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.next_role, undefined, "v6→v7 must NOT extract next_role out of legacy pending_notes prose");
  assert.equal(state.resume_of, undefined, "v6→v7 must NOT extract resume_of out of legacy pending_notes prose");
  assert.equal(state.review_verdict, undefined, "v6→v7 must NOT extract review_verdict out of legacy pending_notes prose");
  assert.deepEqual(
    state.pending_notes,
    ["next_role: sr-engineer", "resume_of: qa-engineer", "review: APPROVED"],
    "legacy pending_notes tokens survive the migration verbatim",
  );
  assert.equal(state.active_feature, "legacy-v6-feat");
  assert.equal(state.qa_round, undefined, "qa_round preserved across v6→v7, dropped at v16→v17 (E435)");
  assert.equal(state.review_round, 2, "review_round preserved across v6→v7");
  assert.deepEqual(
    state.external_refs,
    [{ ref: "JIRA-9", state: "user-confirmed-ignorable" }],
    "external_refs (sibling v6 field) preserved across v6→v7",
  );
});

test("AC-7/B8: v4 file (pre-dates BOTH cut_approved and external_refs) climbs v4→v5→v6 with neither attestation seeded", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 4
active_feature: "double-legacy"
status: "In_Progress"
last_updated: "2026-06-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
scope_decision: "single-feature"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: architect
`,
  );

  const state = parseHandoff(ws);
  assert.equal(state.scope_decision, "single-feature", "v4-era scope_decision survives the double climb");
  assert.equal(state.cut_approved, undefined, "v4→v5 step still seeds nothing for cut_approved");
  assert.equal(state.external_refs, undefined, "v5→v6 step still seeds nothing for external_refs");
});

test("E435 AC4 (E591): the v16→v17 step drops chain_path, qa_round and qa_rounds_total and keeps every other field; v17→v18 then drops only visual_round / visual_rounds_total", async () => {
  const { runMigrations } = await import("../dist/schema/versions.js");
  const kept = {
    active_feature: "v16-feat",
    status: "In_Progress",
    last_agent: "qa-engineer",
    review_round: 1,
    visual_round: 2,
    hop_count: 5,
    review_rounds_total: 3,
    visual_rounds_total: 4,
    sr_return_count: 1,
    dispatch_pins: { "qa-engineer": "opus" },
  };
  const result = runMigrations("handoff", {
    schema_version: 16,
    ...kept,
    chain_path: "test-first",
    qa_round: 2,
    qa_rounds_total: 3,
  });
  assert.deepEqual(result.applied, [17, 18], "a v16 payload takes the v16→v17 and v17→v18 steps");
  const { visual_round: _vr, visual_rounds_total: _vt, ...keptAt18 } = kept;
  assert.deepEqual(result.payload, { ...keptAt18, schema_version: 18 }, "only the three fields and the two visual counters go; nothing is seeded");
});

test("E435 AC4: a v17 handoff carrying a stale resume_of: \"qa-engineer\" parses with resume_of absent", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 17
active_feature: "stale-resume"
status: "In_Progress"
last_updated: "2026-11-01T00:00:00.000Z"
last_agent: "pm"
resume_of: "qa-engineer"
review_round: 0
visual_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "stale-resume");
  assert.equal(state.resume_of, undefined, "resume_of accepts only code-reviewer since E435");
});
