// Coded by @qa-engineer
// Tests for spec: specs/c14-dispatch-pins.md (T-C14-09, T-C14-10). dispatch_pins is a durable,
// feature-scoped directive using the external_refs REPLACE + preserve algorithm; both polarities are
// pinned so it cannot collapse onto the cut_approved or next_role patterns.
// Spec-to-Test map and WHY: specs/e260e-comment-rationale.md (dispatch-pins.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  parseHandoff,
  readHandoffState,
  writeHandoffState,
} from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import {
  _clearRegistryForTests,
  runMigrations,
  registerMigration,
  CURRENT_VERSIONS,
} from "../dist/schema/versions.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

// SQLite storage relies on `better-sqlite3`, an optionalDependency. Skip S1
// gracefully (same guard as test/visual-round-sqlite.test.mjs) if absent.
let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  // eslint-disable-next-line no-console
  console.log("[skip] better-sqlite3 not installed — S1 SQLite-ignore test skipped");
}

// ---- helpers ---------------------------------------------------------------

function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "agc-dpin-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// writeRaw always seeds a RAW pre-migration fixture (flat, deliberately).
function writeRaw(ws, body) {
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), body, "utf-8");
}

// readRaw is always called AFTER a real writer call (writeHandoffState/
// readHandoffState), which now writes to the lane-scoped path (e123b9 J2,
// spec AC1) — these fixture workspaces carry no `.git`, so that's `_primary`.
function readRaw(ws) {
  return fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath, "utf-8");
}

// ============================================================================
// AC-1: schema bump v7→v8, stamp-only migration
// ============================================================================

test("M1 (E435): v7 handoff (no dispatch_pins) migrates to v8 on read — field stays undefined, other fields preserved, qa_round dropped at 17", () => {
  // WHY: the no-seed contract. A legacy v7 file (pre-dates the field) must
  // climb to v8 WITHOUT gaining a synthetic dispatch_pins value — absence
  // stays absence ("no pins recorded"). Sibling v7 fields and round counters
  // must survive untouched (lossless, mirrors the v5→v6/v6→v7 precedent).
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 7
active_feature: "legacy-v7-feat"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 1
review_round: 0
visual_round: 0
next_role: "sr-engineer"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- next_role: sr-engineer
`,
  );
  // parseHandoff is intentionally read-only on disk (avoids recursion with
  // writeHandoffState's own preserve-read) — the in-memory migrated shape is
  // what we assert on-disk healing separately via readHandoffState below.
  const state = parseHandoff(ws);
  assert.equal(state.dispatch_pins, undefined, "v7→v8 must NOT seed dispatch_pins (absence is meaningful, AC-1)");
  // Pre-existing fields preserved.
  assert.equal(state.active_feature, "legacy-v7-feat");
  assert.equal(state.last_agent, "pm");
  assert.equal(state.qa_round, undefined, "qa_round survives v7→v8 but v16→v17 drops it (E435 ruling (a))");
  assert.equal(state.review_round, 0, "sibling counter review_round preserved");
  assert.equal(state.next_role, "sr-engineer", "sibling v7 field preserved across v7→v8");
});

test("M1b (E591): readHandoffState's fire-and-forget write-back heals the v7 file to CURRENT (18) on disk", async () => {
  // Re-baselined for the lane-layout migration (e123a, qa-owned): CURRENT_VERSIONS.handoff
  // is now 15 (v14→v15 added dispatch_mechanism/dispatch_mechanism_tier,
  // stamp-only, seeds nothing). A v7 file heals all the way to v16 in one
  // fire-and-forget write-back, seeding hop_count: 0 (DR-3, from the earlier
  // v8→v9 step) AND the three v12 totals: 0 along the way; v9→v10, v10→v11,
  // v12→v13, v13→v14, and v14→v15 add no field default of their own.
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 7
active_feature: "legacy-v7-heal"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
qa_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  readHandoffState(ws);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const healed = readRaw(ws);
  assert.match(healed, /schema_version:\s*18/, "fire-and-forget heal lands the file at CURRENT (v18)");
  assert.match(healed, /hop_count:\s*0/, "the v8→v9 step's seeded hop_count: 0 survives the heal write");
  assert.doesNotMatch(healed, /^qa_round(s_total)?:/m, "v16→v17 drops qa_round and the v11→v12-seeded qa_rounds_total (E435 ruling (a))");
  assert.match(healed, /review_rounds_total:\s*0/, "the v11→v12 step's seeded review_rounds_total: 0 survives the heal write");
  assert.doesNotMatch(healed, /^visual_round(s_total)?:/m, "v17→v18 drops the v11→v12-seeded visual_rounds_total (E591)");
});

test("M2 (E591): future v19 handoff refuses-loud against a v18 server (no silent downgrade)", () => {
  // WHY: forward-compat safety, mirroring the AC-10(g) protocol-fields (c9)
  // precedent (v7 file against a v6 server; here v17 against v16 — re-baselined
  // for E431 (chain_path/sr_return_count moved CURRENT 15 -> 16), since v16 is now CURRENT and no
  // longer "the future"; was v16-vs-v15 under the lane-layout migration (e123a), v15-vs-v14 under e114.
  // A handoff written by a newer server must never be silently parsed.
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 19
active_feature: "from-the-future"
status: "In_Progress"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  assert.throws(
    () => readHandoffState(ws),
    /handoff on-disk version 19 > server max 18/,
    "v19 file must refuse-loud against a v18 server",
  );
  assert.throws(
    () => parseHandoff(ws),
    /on-disk version 19 > server max 18/,
  );
});

test("M3 (E435): registry-level v7→v8→v9→v10 steps are pure, stamp-only/seed-only, and seed nothing extra (isolated from the full chain)", () => {
  // WHY: pins the migration steps themselves (schema/migrations-handoff.ts), not just their effect through
  // parseHandoff. Re-baselined for the lane-layout migration (e123a): the chain must reach the current
  // version (16) or later reads hit a missing migration step. More: specs/e260e-comment-rationale.md (dispatch-pins.test.mjs).
  _clearRegistryForTests();
  registerMigration({ kind: "handoff", from: 0, to: 1, up: (i) => ({ ...i, schema_version: 1 }) });
  registerMigration({ kind: "handoff", from: 1, to: 2, up: (i) => ({ ...i, schema_version: 2 }) });
  registerMigration({ kind: "handoff", from: 2, to: 3, up: (i) => ({ ...i, schema_version: 3 }) });
  registerMigration({ kind: "handoff", from: 3, to: 4, up: (i) => ({ ...i, schema_version: 4 }) });
  registerMigration({ kind: "handoff", from: 4, to: 5, up: (i) => ({ ...i, schema_version: 5 }) });
  registerMigration({ kind: "handoff", from: 5, to: 6, up: (i) => ({ ...i, schema_version: 6 }) });
  registerMigration({ kind: "handoff", from: 6, to: 7, up: (i) => ({ ...i, schema_version: 7 }) });
  registerMigration({ kind: "handoff", from: 7, to: 8, up: (i) => ({ ...i, schema_version: 8 }) });
  registerMigration({ kind: "handoff", from: 8, to: 9, up: (i) => ({ ...i, schema_version: 9, hop_count: 0 }) });
  registerMigration({ kind: "handoff", from: 9, to: 10, up: (i) => ({ ...i, schema_version: 10 }) });
  registerMigration({ kind: "handoff", from: 10, to: 11, up: (i) => ({ ...i, schema_version: 11 }) });
  registerMigration({ kind: "handoff", from: 11, to: 12, up: (i) => ({ ...i, schema_version: 12, qa_rounds_total: 0, review_rounds_total: 0, visual_rounds_total: 0 }) });
  registerMigration({ kind: "handoff", from: 12, to: 13, up: (i) => ({ ...i, schema_version: 13 }) });
  registerMigration({ kind: "handoff", from: 13, to: 14, up: (i) => ({ ...i, schema_version: 14 }) });
  registerMigration({ kind: "handoff", from: 14, to: 15, up: (i) => ({ ...i, schema_version: 15 }) });
  registerMigration({ kind: "handoff", from: 15, to: 16, up: (i) => ({ ...i, schema_version: 16 }) });
  registerMigration({ kind: "handoff", from: 16, to: 17, up: ({ chain_path: _c, qa_round: _q, qa_rounds_total: _t, ...i }) => ({ ...i, schema_version: 17 }) });
  // E591: v17 -> v18 drops the visual round counters (mirrors schema/migrations-handoff.ts).
  registerMigration({ kind: "handoff", from: 17, to: 18, up: ({ visual_round: _vr, visual_rounds_total: _vt, ...i }) => ({ ...i, schema_version: 18 }) });

  const v7Payload = {
    schema_version: 7,
    active_feature: "step-isolated",
    status: "In_Progress",
    next_role: "qa-engineer",
  };
  const result = runMigrations("handoff", v7Payload);
  assert.deepEqual(result.applied, [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18], "every step from v7→v8 through v17→v18 runs when on-disk version is eleven behind CURRENT");
  assert.equal(result.payload.schema_version, 18, "schema_version bumped to CURRENT (18)");
  assert.equal(result.payload.dispatch_pins, undefined, "v7→v8 seeds no dispatch_pins default (AC-1)");
  assert.equal(result.payload.hop_count, 0, "v8→v9 seeds hop_count: 0 (DR-3)");
  assert.equal(result.payload.dispatched_at, undefined, "v9→v10 seeds no dispatched_at default (d5 DR-7 — absence-is-signal, not hop_count's seed-0)");
  assert.equal(result.payload.dispatch_mode, undefined, "v10→v11 seeds no dispatch_mode default (e2-bugfix-repro-gate — absence-is-signal, same posture as dispatched_at)");
  assert.equal("qa_rounds_total" in result.payload, false, "v11→v12 seeds qa_rounds_total: 0, v16→v17 drops it (E435 ruling (a))");
  assert.equal(result.payload.review_rounds_total, 0, "v11→v12 seeds review_rounds_total: 0 (e8-success-telemetry)");
  assert.equal("visual_rounds_total" in result.payload, false, "v11→v12 seeds visual_rounds_total: 0, v17→v18 drops it (E591)");
  assert.equal(result.payload.evidence_schema, undefined, "v12→v13 seeds no evidence_schema default (e23-evidence-schema-versioning D1 — absence-is-signal, same posture as dispatched_at/dispatch_mode)");
  assert.equal(result.payload.cut_approved_source, undefined, "v13→v14 seeds no cut_approved_source default (e114-cut-approval-inheritance — absence-is-signal, same posture as dispatched_at/dispatch_mode/evidence_schema)");
  assert.equal(result.payload.dispatch_mechanism, undefined, "v14→v15 seeds no dispatch_mechanism default (e123a-lane-layout-migration — absence-is-signal, same posture as dispatched_at/dispatch_mode/evidence_schema/cut_approved_source)");
  assert.equal(result.payload.dispatch_mechanism_tier, undefined, "v14→v15 seeds no dispatch_mechanism_tier default");
  assert.equal(result.payload.next_role, "qa-engineer", "sibling v7 field survives all eight stamp-only/seed-only steps verbatim");

  // Re-running against the already-current payload is a no-op.
  const reread = runMigrations("handoff", result.payload);
  assert.deepEqual(reread.applied, [], "second pass against the now-current payload applies nothing");
});

// ============================================================================
// AC-8: legacy pending_notes `dispatch_pins: <role>=<model>` line stays inert
// ============================================================================

test("M4/AC-8: v7 handoff with a legacy 'dispatch_pins: sr-engineer=fable' pending_notes line migrates to v8 with the line byte-verbatim and the new field absent", () => {
  // WHY: DR on AC-8 — the pre-c14 C8-era convention wrote the pin as a plain
  // pending_notes string. The v7→v8 migration must NOT parse/extract that
  // line into the new structured field (no semantic promotion on migrate);
  // it becomes inert prose until a writer explicitly sets the field.
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 7
active_feature: "legacy-pin-feat"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "coordinator"
qa_round: 0
review_round: 0
visual_round: 0
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- dispatch_pins: sr-engineer=fable
- coordinator: dispatching sr-engineer now
`,
  );
  // parseHandoff is read-only on disk (see M1b for the on-disk heal check);
  // assert on the in-memory migrated shape here.
  const state = parseHandoff(ws);
  assert.equal(state.dispatch_pins, undefined, "legacy pending_notes line must NOT be extracted into the new field (AC-8)");
  assert.deepEqual(
    state.pending_notes,
    ["dispatch_pins: sr-engineer=fable", "coordinator: dispatching sr-engineer now"],
    "legacy pending_notes lines survive byte-verbatim, inert prose",
  );
});

// ============================================================================
// AC-2: defensive read-time parser — unknown keys / malformed values dropped
// ============================================================================

test("P1: parseHandoff drops an unknown dispatch_pins role key from hand-edited YAML, keeps well-formed siblings", () => {
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 8
active_feature: "malformed-pins"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins:
  sr-engineer: "fable"
  reviewer: "opus"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "sr-engineer": "fable" },
    "unknown role key 'reviewer' (not one of the 8 AgentName values) must be dropped; the well-formed entry survives");
});

test("P2: parseHandoff drops an empty-string dispatch_pins value", () => {
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 8
active_feature: "malformed-pins-2"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins:
  pm: ""
  architect: "opus"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { architect: "opus" },
    "empty-string value must still be dropped on read (non-empty is a parse-side invariant, independent of the E300 enum)");
});

test("P3: parseHandoff drops an oversize (>100 char) dispatch_pins value", () => {
  const ws = mkWs();
  resetSession();
  const longValue = "x".repeat(101);
  writeRaw(
    ws,
    `---
schema_version: 8
active_feature: "malformed-pins-3"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins:
  qa-engineer: "${longValue}"
  code-reviewer: "sonnet"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "code-reviewer": "sonnet" },
    "a value over DISPATCH_PIN_VALUE_MAX (100 chars) must be dropped, mirroring the zod ≤100 bound");
});

test("P4: parseHandoff collapses dispatch_pins to undefined when raw is an array or a scalar (non-object shapes)", () => {
  const wsArray = mkWs();
  resetSession();
  writeRaw(
    wsArray,
    `---
schema_version: 8
active_feature: "array-shape"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins:
  - "sr-engineer"
  - "fable"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  assert.equal(parseHandoff(wsArray).dispatch_pins, undefined, "an array-shaped dispatch_pins must collapse to undefined");

  const wsScalar = mkWs();
  resetSession();
  writeRaw(
    wsScalar,
    `---
schema_version: 8
active_feature: "scalar-shape"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins: "sr-engineer=fable"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  assert.equal(parseHandoff(wsScalar).dispatch_pins, undefined, "a scalar-string dispatch_pins (the old convention's exact shape) must collapse to undefined, not be parsed");
});

test("P5: parseHandoff collapses an all-malformed dispatch_pins map to undefined (never a phantom empty object)", () => {
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 8
active_feature: "all-malformed"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins:
  reviewer: "opus"
  pm: ""
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  const state = parseHandoff(ws);
  assert.equal(state.dispatch_pins, undefined,
    "when every entry is malformed the result must collapse to undefined (single 'no pins' sentinel), never {}");
});

// ============================================================================
// AC-3: REPLACE wholesale (not merged), including {} clears
// ============================================================================

test("W1: writeHandoffState emits dispatch_pins as a YAML map and parses it back verbatim", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "pin-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: { "sr-engineer": "fable", pm: "opus" },
  });
  const raw = readRaw(ws);
  assert.match(raw, /dispatch_pins:/, "dispatch_pins key must be emitted");
  assert.match(raw, /sr-engineer:\s*["']?fable["']?/, "sr-engineer pin must round-trip verbatim");
  assert.match(raw, /pm:\s*["']?opus["']?/, "pm pin must round-trip verbatim");

  resetSession();
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "sr-engineer": "fable", pm: "opus" },
    "dispatch_pins map must round-trip losslessly");
});

test("W2: passing dispatch_pins REPLACES the map wholesale, including clearing a prior map with {}", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "replace-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: { "sr-engineer": "fable", architect: "opus" },
  });
  // A write dropping architect and adding a new role entirely — REPLACE, not merge.
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "replace-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: { "qa-engineer": "sonnet" },
  });
  resetSession();
  let state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "qa-engineer": "sonnet" },
    "write must REPLACE the whole map, not merge — sr-engineer/architect pins must be gone");

  // Clearing with {} must also work (REPLACE semantics apply to the empty case too).
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "replace-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: {},
  });
  const rawAfterClear = readRaw(ws);
  assert.doesNotMatch(rawAfterClear, /dispatch_pins:/, "an empty {} map must NOT be serialized into YAML (AC-4 empty === absence)");
  resetSession();
  state = parseHandoff(ws);
  assert.equal(state.dispatch_pins, undefined, "REPLACE with {} must clear the map entirely");
});

// ============================================================================
// AC-4: feature-scoped carry-forward when omitted; NO PM-re-entry re-arm
// ============================================================================

test("W3: a write omitting dispatch_pins on the SAME active_feature carries the map forward unchanged", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "carry-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: { "sr-engineer": "fable" },
  });
  // Downstream role write omits dispatchPins entirely.
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "carry-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["sr-engineer: implementing"],
    lastAgent: "sr-engineer",
    // dispatchPins intentionally omitted.
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "sr-engineer": "fable" },
    "an omitting write on the same feature must preserve the pin map verbatim");
});

test("W4: active_feature change drops dispatch_pins (feature-scoped reset)", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feature-a",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: { "sr-engineer": "fable" },
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feature-b",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.dispatch_pins, undefined, "a stale pin from feature-a must never leak into feature-b");
});

test("W5: PM re-entry WITHOUT dispatch_pins preserves the map — NO re-arm (contrast with cut_approved)", async () => {
  // WHY (the load-bearing contrast, AC-4 Decision Record): cut_approved RE-ARMS
  // to undefined on every PM In_Progress re-entry that omits it. dispatch_pins
  // must NOT follow that pattern — a PM bouncing a QA FAIL back to In_Progress
  // must not silently un-pin a role mid-feature. It follows external_refs'
  // polarity instead (feature-scoped preserve, no PM-re-entry re-arm).
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "resume-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins: { "sr-engineer": "fable" },
  });
  // PM re-enters (e.g. after a QA-FAIL bounce) WITHOUT passing dispatchPins.
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "resume-feat",
    status: "In_Progress",
    lastAgent: "pm",
    completedTasks: [],
    pendingNotes: ["pm: re-evaluating after QA FAIL"],
    // dispatchPins intentionally omitted — must NOT re-arm/drop.
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "sr-engineer": "fable" },
    "PM re-entry omitting dispatch_pins must PRESERVE the existing map (no re-arm, unlike cut_approved)");
});

// ============================================================================
// AC-5: file-mode only — SqliteHandoffStorage.writeState ignores the field
// ============================================================================

function mkSqliteWs() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dpin-sql-"));
  return { dir, dbPath: path.join(dir, "agc.db") };
}

const sqliteDescribe = (name, fn) =>
  SqliteHandoffStorage ? fn() : test(name + " (skipped — no better-sqlite3)", () => {});

sqliteDescribe("S1: SQLite storage ignores dispatch_pins", () => {
  test("S1: SqliteHandoffStorage.writeState(dispatchPins=...) does not persist or surface the field (AC-5, no DDL)", async () => {
    const { dir, dbPath } = mkSqliteWs();
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "sqlite-pin-feat",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: [],
        lastAgent: "coordinator",
        dispatchPins: { "sr-engineer": "fable" },
      });
      const state = storage.parse(dir);
      assert.ok(state, "state row must exist");
      assert.equal(state.dispatch_pins, undefined, "dispatch_pins must never surface from SQLite-mode storage (file-mode only, AC-5)");
      assert.equal(state.active_feature, "sqlite-pin-feat", "other fields persist normally");
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});

// ============================================================================
// T-C14-10: zod boundary rejection (tools/registry.ts UpdateStateArgs)
// ============================================================================

const UPDATE_STATE_ENTRY = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const GET_STATE_ENTRY = TOOL_REGISTRY.find((e) => e.name === "tw_get_state");

// Drives the registry entry's zod parse. run() throws SYNCHRONOUSLY on a zod
// failure, before any handler/gate/IO, so the issues are returned; on accept
// the handler starts against an un-read workspace (pre-flight guard blocks the
// write) and its eventual rejection is swallowed — we only assert the parse.
function zodIssuesFor(dispatch_pins) {
  try {
    const pending = UPDATE_STATE_ENTRY.run({
      workspace_path: mkWs(),
      active_feature: "x",
      status: "In_Progress",
      agent_id: "pm",
      dispatch_pins,
    });
    Promise.resolve(pending).catch(() => {});
    return null;
  } catch (err) {
    return err.issues ?? [err];
  }
}

test("Z1: tw_update_state rejects an unknown dispatch_pins role key at the zod boundary", async () => {
  assert.ok(UPDATE_STATE_ENTRY, "tw_update_state must be registered in TOOL_REGISTRY");
  // NOTE: ToolRegistryEntry.run throws SYNCHRONOUSLY on a zod parse failure
  // (spec.zodSchema.parse(rawArgs) runs before spec.handler). Wrap in an
  // async arrow so assert.rejects can convert the throw into an awaitable
  // rejection (same idiom as the T-C9-10 next_role/resume_of tests).
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        dispatch_pins: { reviewer: "fable" }, // not one of the 8 AgentName keys
      });
    },
    /ZodError|unrecognized_keys|Unrecognized key/i,
    "an unknown dispatch_pins role key must be rejected by zod's .strict() before any gate/handler logic runs",
  );
});

test("Z2: tw_update_state rejects an empty-string dispatch_pins value at the zod boundary", async () => {
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        dispatch_pins: { "sr-engineer": "" }, // min(1) violated
      });
    },
    /DISPATCH_PIN_TIER_REJECTED/,
    "an empty-string value is outside the tier enum and must be rejected by zod (E300: min(1) superseded by the enum)",
  );
});

test("Z3: tw_update_state rejects a >100-char dispatch_pins value at the zod boundary", async () => {
  const oversized = "x".repeat(101);
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        dispatch_pins: { pm: oversized }, // max(100) violated
      });
    },
    /DISPATCH_PIN_TIER_REJECTED/,
    "a value over 100 chars is outside the tier enum and must be rejected by zod (E300: max(100) superseded by the enum)",
  );
});

test("Z4: tw_update_state rejects a non-object (array) dispatch_pins shape at the zod boundary", async () => {
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        dispatch_pins: ["sr-engineer", "fable"], // array, not object
      });
    },
    /ZodError|invalid_type/i,
    "an array-shaped dispatch_pins must be rejected by zod (expected object)",
  );
});

test("Z5: tw_update_state rejects a non-object (string) dispatch_pins shape — the old convention's exact shape", async () => {
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        dispatch_pins: "sr-engineer=fable", // scalar string, the legacy C8-era shape
      });
    },
    /ZodError|invalid_type/i,
    "a scalar-string dispatch_pins (the pre-c14 pending_notes convention's exact shape) must be rejected by zod",
  );
});

// E612 re-pin (docs/tickets/E612.md change 2): design-auditor leaves the dispatch_pins enum, so 7 keys.
// E613 re-pin (docs/tickets/E613.md change 3): researcher leaves it too, so 6 keys.
// E615 re-pin (docs/tickets/E615.md change 2): release-engineer leaves it too, so 5 keys.
test("Z6: tw_update_state ACCEPTS a valid dispatch_pins map for all 5 pinnable role keys (positive control)", async () => {
  // Positive control for Z1-Z5 above — proves the schema isn't accidentally
  // rejecting everything. Exercises a real self-loop write
  // (pm:In_Progress -> pm:In_Progress) so no build-entry gate interferes.
  const { setActiveStorage, FileHandoffStorage } = await import("../dist/tools/storage.js");
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs();
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "z6-ok",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["seed"],
    lastAgent: "pm",
  });
  // Force the seed's last_updated off the wall clock so it cannot trip the
  // stamp-provenance check (E148, docs/backlog.md) — see test/e148-seed-stamp.mjs.
  forceSeedStamp(ws);
  resetSession();
  markStateRead(ws);
  const result = await UPDATE_STATE_ENTRY.run({
    workspace_path: ws,
    active_feature: "z6-ok",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["pm: pinning every role"],
    dispatch_pins: {
      pm: "opus",
      architect: "opus",
      "sr-engineer": "fable",
      "code-reviewer": "opus",
      "qa-engineer": "sonnet",
    },
  });
  assert.ok(!result.isError, `a valid 5-key dispatch_pins map must not be rejected; got: ${result.content?.[0]?.text}`);
});

test("Z7: tw_update_state ACCEPTS an empty dispatch_pins object ({} clears, per AC-3/AC-4)", async () => {
  const { setActiveStorage, FileHandoffStorage } = await import("../dist/tools/storage.js");
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs();
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "z7-ok",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["seed"],
    lastAgent: "pm",
    dispatchPins: { pm: "opus" },
  });
  // Force the seed's last_updated off the wall clock so it cannot trip the
  // stamp-provenance check (E148, docs/backlog.md) — see test/e148-seed-stamp.mjs.
  forceSeedStamp(ws);
  resetSession();
  markStateRead(ws);
  const result = await UPDATE_STATE_ENTRY.run({
    workspace_path: ws,
    active_feature: "z7-ok",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["pm: clearing all pins"],
    dispatch_pins: {},
  });
  assert.ok(!result.isError, `an empty {} dispatch_pins must not be rejected by zod; got: ${result.content?.[0]?.text}`);
});

// Sanity: CURRENT_VERSIONS.handoff really is 16 in this build (guards every
// test above against silently testing the wrong target version).
// Re-baselined for the lane-layout migration (e123a, qa-owned): bumped 14 -> 15
// (dispatch_mechanism/dispatch_mechanism_tier, stamp-only, seeds nothing);
// was 13 -> 14 under the cut-approval inheritance change, e114 (cut_approved_source,
// stamp-only, seeds nothing).
test("sanity (E591): CURRENT_VERSIONS.handoff is 18 (E435 drops chain_path/qa_round/qa_rounds_total, E591 visual_round/visual_rounds_total)", () => {
  assert.equal(CURRENT_VERSIONS.handoff, 18);
});

// ============================================================================
// E300: dispatch_pins value enum (opus | sonnet | haiku | fable) at the boundary
// ============================================================================

test("E300-Z8: every one of the four tiers is accepted at the zod boundary, for every role key (positive control)", () => {
  for (const tier of ["opus", "sonnet", "haiku", "fable"]) {
    const pins = Object.fromEntries(
      // E612 re-pin: design-auditor is no longer a dispatch_pins key. E613 re-pin: nor is researcher. E615: nor release-engineer.
      ["pm", "architect", "sr-engineer", "qa-engineer", "code-reviewer"]
        .map((r) => [r, tier]),
    );
    assert.equal(zodIssuesFor(pins), null, `tier ${tier} must be accepted for all 5 roles`);
  }
});

test("E300-Z9: an out-of-enum value (dated model id) is rejected; issue path names the role, message names value + code", () => {
  const bad = "claude-opus-4-1-20250805";
  const issues = zodIssuesFor({ "sr-engineer": bad });
  assert.ok(issues, "a fully-qualified dated model id is not a tier and must be rejected");
  assert.equal(issues.length, 1);
  assert.deepEqual(issues[0].path, ["dispatch_pins", "sr-engineer"]);
  assert.match(issues[0].message, /^DISPATCH_PIN_TIER_REJECTED:/);
  assert.ok(issues[0].message.includes(bad), "the message must echo the offending value");
  assert.match(issues[0].message, /opus, sonnet, haiku, fable/, "the message must list the allowed tiers");
});

test("E300-Z10: several bad pins yield one issue per offending role; good siblings are not flagged", () => {
  const issues = zodIssuesFor({ pm: "gpt-4", architect: "opus", "qa-engineer": "Sonnet" });
  assert.ok(issues);
  assert.deepEqual(issues.map((i) => i.path.join(".")).sort(), ["dispatch_pins.pm", "dispatch_pins.qa-engineer"]);
  for (const i of issues) assert.match(i.message, /^DISPATCH_PIN_TIER_REJECTED:/);
});

test("E300-Z11: the enum is case-sensitive and exact (no trimming/aliasing) — 'Opus' and ' opus' are rejected", () => {
  assert.ok(zodIssuesFor({ pm: "Opus" }));
  assert.ok(zodIssuesFor({ pm: " opus" }));
});

test("E300-Z12: an unknown role key is still rejected by .strict() even when its value is a valid tier", () => {
  const issues = zodIssuesFor({ reviewer: "fable" });
  assert.ok(issues);
  assert.equal(issues[0].code, "unrecognized_keys");
});

test("E300-P6: parseHandoff KEEPS an out-of-enum on-disk value (tolerant read; boundary rejects, reader does not)", () => {
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 15
active_feature: "legacy-pins"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
dispatch_pins:
  sr-engineer: "claude-opus-4-1-20250805"
  pm: "fable"
---
## ✅ Completed
- 無

## ⚠️ Pending & Handoff Notes
- 無
`,
  );
  const state = parseHandoff(ws);
  assert.deepEqual(state.dispatch_pins, { "sr-engineer": "claude-opus-4-1-20250805", pm: "fable" },
    "out-of-enum values carry forward unchanged so a pre-enum pin is never silently destroyed");
});

async function seedPins(ws, dispatchPins) {
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "pin-read-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "coordinator",
    dispatchPins,
  });
  resetSession();
}

test("E300-R1: tw_get_state surfaces dispatch_pins_advisory for an out-of-enum pin; dispatch_pins stays raw", async () => {
  assert.ok(GET_STATE_ENTRY, "tw_get_state must be registered");
  const ws = mkWs();
  await seedPins(ws, { "sr-engineer": "claude-opus-4-1-20250805", pm: "fable" });
  const out = await GET_STATE_ENTRY.run({ workspace_path: ws });
  const body = JSON.parse(out.content[0].text);
  assert.deepEqual(body.dispatch_pins, { "sr-engineer": "claude-opus-4-1-20250805", pm: "fable" }, "dispatch_pins is not rewritten");
  assert.ok(body.dispatch_pins_advisory, "advisory must be present");
  assert.deepEqual(body.dispatch_pins_advisory.pins, { "sr-engineer": "claude-opus-4-1-20250805" }, "only the offending pins are listed");
  assert.deepEqual(body.dispatch_pins_advisory.allowed, ["opus", "sonnet", "haiku", "fable"]);
  assert.match(body.dispatch_pins_advisory.hint, /DISPATCH_PIN_TIER_REJECTED/);
});

test("E300-R2: tw_get_state with only in-enum pins emits NO advisory and text identical to the storage read", async () => {
  const ws = mkWs();
  await seedPins(ws, { "sr-engineer": "fable", pm: "opus" });
  const { getActiveStorage } = await import("../dist/tools/storage.js");
  const expected = getActiveStorage().readState(ws);
  resetSession();
  const out = await GET_STATE_ENTRY.run({ workspace_path: ws });
  assert.ok(!("dispatch_pins_advisory" in JSON.parse(out.content[0].text)));
  assert.ok(out.content[0].text === expected, "clean pins: byte-identical to storage text");
});

test("E300-R3: tw_get_state with no pins emits NO advisory and text identical to the storage read", async () => {
  const ws = mkWs();
  await seedPins(ws, undefined);
  const { getActiveStorage } = await import("../dist/tools/storage.js");
  const expected = getActiveStorage().readState(ws);
  resetSession();
  const out = await GET_STATE_ENTRY.run({ workspace_path: ws });
  assert.ok(!("dispatch_pins_advisory" in JSON.parse(out.content[0].text)));
  assert.ok(out.content[0].text === expected, "no pins: byte-identical to storage text");
});

// ============================================================================
// E308: single-source tier enum — the eight inputSchema enums are generated
// ============================================================================

// E612 re-pin (docs/tickets/E612.md change 2): design-auditor leaves the dispatch_pins properties, eight -> seven.
// E613 re-pin (docs/tickets/E613.md change 3): researcher leaves them, seven -> six.
// E615 re-pin (docs/tickets/E615.md change 2): release-engineer leaves them, six -> five.
test("E308-S1: the five dispatch_pins inputSchema enums deep-equal MODEL_TIERS and are five distinct array objects (no shared mutable reference)", async () => {
  // WHY: the tier list is one constant; a hand-copied literal in one role entry
  // would let the tool description drift from the zod enum. Distinct arrays
  // stop a client mutation of one role's enum from leaking into the others.
  const { MODEL_TIERS } = await import("../dist/tools/skill-frontmatter.js");
  const entry = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
  const props = entry.inputSchema.properties.dispatch_pins.properties;
  const roles = ["pm", "architect", "sr-engineer", "code-reviewer", "qa-engineer"];
  assert.deepEqual(Object.keys(props).sort(), [...roles].sort());
  const arrays = roles.map((r) => props[r].enum);
  for (const [i, arr] of arrays.entries()) {
    assert.deepEqual(arr, [...MODEL_TIERS], `${roles[i]} enum must deep-equal MODEL_TIERS`);
  }
  assert.equal(arrays.length, 5);
  assert.equal(new Set(arrays).size, 5, "five distinct array objects");
  for (const arr of arrays) assert.notEqual(arr, MODEL_TIERS, "must be a copy, not the constant itself");
});
