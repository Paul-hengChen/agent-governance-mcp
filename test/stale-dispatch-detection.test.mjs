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
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  console.log("[skip] better-sqlite3 not installed — T9 SQLite-scope test skipped");
}

function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "agc-sdd-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeRaw(ws, body) {
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), body, "utf-8");
}

function readRaw(ws) {
  return fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath, "utf-8");
}

function isoMinutesAgo(n) {
  return new Date(Date.now() - n * 60000).toISOString();
}

test("T1: a write that sets next_role stamps dispatched_at === last_updated (AC-1)", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "dispatch-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "code-reviewer",
    nextRole: "qa-engineer",
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.next_role, "qa-engineer", "next_role must be set (test precondition)");
  assert.ok(state.dispatched_at, "dispatched_at must be stamped when next_role is set");
  assert.equal(
    state.dispatched_at,
    state.last_updated,
    "dispatched_at must equal last_updated — both derive from the SAME now() at write time",
  );
});

test("T1b: a write that omits next_role stamps NO dispatched_at (no dispatch in flight)", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "no-dispatch-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["pm: scoping"],
    lastAgent: "pm",
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.next_role, undefined, "test precondition: no next_role set");
  assert.equal(state.dispatched_at, undefined, "dispatched_at must be absent when no dispatch is in flight");
});

test("T3: the dispatched role's own write clears dispatched_at (omits next_role) or re-stamps it (sets a new next_role)", async () => {
  const ws = mkWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "handoff-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "code-reviewer",
    nextRole: "qa-engineer",
  });
  resetSession();
  const afterDispatch = parseHandoff(ws);
  assert.ok(afterDispatch.dispatched_at, "precondition: stamp present after dispatch");
  const firstStamp = afterDispatch.dispatched_at;

  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "handoff-feat",
    status: "PASS",
    completedTasks: ["T-1"],
    pendingNotes: ["QA: PASS"],
    lastAgent: "qa-engineer",
  });
  resetSession();
  const afterOmit = parseHandoff(ws);
  assert.equal(afterOmit.next_role, undefined, "next_role must be gone");
  assert.equal(afterOmit.dispatched_at, undefined, "dispatched_at must be dropped when the write omits next_role (AC-3)");

  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "handoff-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    nextRole: "sr-engineer",
  });
  resetSession();
  const afterRedispatch = parseHandoff(ws);
  assert.equal(afterRedispatch.next_role, "sr-engineer", "the new dispatch target must be recorded");
  assert.ok(afterRedispatch.dispatched_at, "dispatched_at must be re-stamped on the new dispatch");
  assert.notEqual(
    afterRedispatch.dispatched_at,
    firstStamp,
    "the re-stamp must be a fresh now(), not the stale first dispatch's timestamp",
  );
});

test("T4: a next_role stamped >15 min ago surfaces stale_dispatch with the verbatim message and exact shape (AC-2, AC-4)", () => {
  const ws = mkWs();
  resetSession();
  const staleStamp = isoMinutesAgo(16);
  writeRaw(
    ws,
    `---
schema_version: 10
active_feature: "stale-feat"
status: "In_Progress"
last_updated: "${staleStamp}"
last_agent: "coordinator"
qa_round: 0
review_round: 0
visual_round: 0
next_role: "sr-engineer"
dispatched_at: "${staleStamp}"
---
## Completed
- (none)

## Pending & Handoff Notes
- coordinator: dispatching sr-engineer now
`,
  );
  const parsed = JSON.parse(readHandoffState(ws));
  assert.ok(parsed.stale_dispatch, "stale_dispatch advisory must be present for a >15min-old stamp");
  assert.equal(parsed.stale_dispatch.role, "sr-engineer", "role must equal the stamped next_role");
  assert.equal(parsed.stale_dispatch.dispatched_at, staleStamp, "dispatched_at must echo the persisted stamp verbatim");
  assert.equal(parsed.stale_dispatch.threshold_minutes, 15, "threshold_minutes must be the fixed constant (15)");
  assert.ok(parsed.stale_dispatch.elapsed_minutes >= 16, "elapsed_minutes must reflect the actual elapsed time (floored)");
  assert.equal(
    parsed.stale_dispatch.message,
    "stale in-flight dispatch: sr-engineer, no state write for >15 min. " +
      "Crash-Resume: ground-truth before re-dispatch — compare git status/diff " +
      "against handoff claims, honor dispatch_pins, then resume the incumbent " +
      "role (never blind re-dispatch); full protocol: skill-coordinator " +
      "Crash-Resume Protocol.",
    "message must be verbatim to the spec's Copy/Strings row (stale_dispatch.message) plus the E29 Crash-Resume pointer",
  );
});

test("T4b: the same signal fires identically whether the reading session has any prior memory of this workspace or not (AC-4, correct-by-construction)", () => {
  const ws = mkWs();
  const staleStamp = isoMinutesAgo(20);
  writeRaw(
    ws,
    `---
schema_version: 10
active_feature: "fresh-context-feat"
status: "In_Progress"
last_updated: "${staleStamp}"
qa_round: 0
review_round: 0
visual_round: 0
next_role: "architect"
dispatched_at: "${staleStamp}"
---
## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  const parsed = JSON.parse(readHandoffState(ws));
  assert.ok(parsed.stale_dispatch, "a completely untouched workspace must still surface the advisory");
  assert.equal(parsed.stale_dispatch.role, "architect");
  assert.equal(
    parsed.stale_dispatch.message,
    "stale in-flight dispatch: architect, no state write for >15 min. " +
      "Crash-Resume: ground-truth before re-dispatch — compare git status/diff " +
      "against handoff claims, honor dispatch_pins, then resume the incumbent " +
      "role (never blind re-dispatch); full protocol: skill-coordinator " +
      "Crash-Resume Protocol.",
  );
});

test("T5: a next_role stamped 5 min ago (well within the window) surfaces NO stale_dispatch (AC-5)", () => {
  const ws = mkWs();
  resetSession();
  const freshStamp = isoMinutesAgo(5);
  writeRaw(
    ws,
    `---
schema_version: 10
active_feature: "fresh-dispatch-feat"
status: "In_Progress"
last_updated: "${freshStamp}"
qa_round: 0
review_round: 0
visual_round: 0
next_role: "qa-engineer"
dispatched_at: "${freshStamp}"
---
## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  const parsed = JSON.parse(readHandoffState(ws));
  assert.equal(parsed.stale_dispatch, undefined, "a role still legitimately within the window must not be flagged as dead");
});

test("T5b: a next_role stamped EXACTLY 15 min ago surfaces NO stale_dispatch (strict > threshold, not >=)", () => {
  const ws = mkWs();
  resetSession();
  const boundaryStamp = new Date(Date.now() - (15 * 60000 - 2000)).toISOString();
  writeRaw(
    ws,
    `---
schema_version: 10
active_feature: "boundary-feat"
status: "In_Progress"
last_updated: "${boundaryStamp}"
qa_round: 0
review_round: 0
visual_round: 0
next_role: "pm"
dispatched_at: "${boundaryStamp}"
---
## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  const parsed = JSON.parse(readHandoffState(ws));
  assert.equal(parsed.stale_dispatch, undefined, "a stamp at/just under the 15-minute threshold must not fire (strict >, AC-5)");
});

test("T6: a malformed dispatched_at value is inert — no throw, no stale_dispatch signal", () => {
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 10
active_feature: "malformed-stamp-feat"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
qa_round: 0
review_round: 0
visual_round: 0
next_role: "sr-engineer"
dispatched_at: "not-a-date"
---
## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  let parsed;
  assert.doesNotThrow(() => {
    parsed = JSON.parse(readHandoffState(ws));
  }, "an unparsable dispatched_at must never make tw_get_state throw");
  assert.equal(parsed.stale_dispatch, undefined, "an unparsable stamp must not be treated as stale (Number.isFinite guard)");
  assert.equal(parsed.exists, true, "the rest of the read must proceed normally");
});

test("T7: active_feature change drops dispatched_at even though next_role was just stamped on feature A (AC-6)", async () => {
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
    nextRole: "sr-engineer",
  });
  resetSession();
  const onFeatureA = parseHandoff(ws);
  assert.ok(onFeatureA.dispatched_at, "precondition: stamp present on feature-a");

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
  const onFeatureB = parseHandoff(ws);
  assert.equal(onFeatureB.next_role, undefined, "next_role must not bleed across the feature change");
  assert.equal(onFeatureB.dispatched_at, undefined, "a stale dispatch stamp from feature-a must never leak into feature-b");

  const parsed = JSON.parse(readHandoffState(ws));
  assert.equal(parsed.stale_dispatch, undefined, "no stale_dispatch advisory must surface once the feature has changed");
});

test("T8 (E591): a v9 handoff (no dispatched_at) migrates to CURRENT 18 on read — field stays undefined, hop_count/sibling fields preserved, qa_round/qa_rounds_total and visual_round/visual_rounds_total dropped (DR-7)", async () => {
  const ws = mkWs();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 9
active_feature: "legacy-v9-feat"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 1
review_round: 0
visual_round: 0
hop_count: 3
next_role: "sr-engineer"
---
## Completed
- (none)

## Pending & Handoff Notes
- next_role: sr-engineer
`,
  );
  const state = parseHandoff(ws);
  assert.equal(state.dispatched_at, undefined, "v9→v10 must NOT seed dispatched_at (absence-is-signal, not hop_count's seed-0, DR-7)");
  assert.equal(state.dispatch_mode, undefined, "v10→v11 must NOT seed dispatch_mode (absence-is-signal, e2-bugfix-repro-gate)");
  assert.equal(state.active_feature, "legacy-v9-feat");
  assert.equal(state.hop_count, 3, "hop_count preserved across v9→v10→v11→v12");
  assert.equal(state.next_role, "sr-engineer", "sibling v7 field preserved across v9→v10→v11→v12");
  assert.equal(state.qa_rounds_total, undefined, "E435 — v16→v17 drops the qa_rounds_total v11→v12 seeded");
  assert.equal(state.qa_round, undefined, "E435 — v16→v17 drops the legacy qa_round: 1");
  assert.equal(state.review_rounds_total, 0, "v11→v12 seeds review_rounds_total: 0 (e8-success-telemetry)");
  assert.equal(state.visual_rounds_total, undefined, "E591 — v17→v18 drops the visual_rounds_total v11→v12 seeded");
  assert.equal(state.visual_round, undefined, "E591 — v17→v18 drops the legacy visual_round: 0");
  assert.equal(state.evidence_schema, undefined, "v12→v13 must NOT seed evidence_schema (absence-is-signal, e23-evidence-schema-versioning D1)");
  assert.equal(state.cut_approved_source, undefined, "v13→v14 must NOT seed cut_approved_source (absence-is-signal, e114-cut-approval-inheritance)");
  assert.equal(state.dispatch_mechanism, undefined, "v14→v15 must NOT seed dispatch_mechanism (absence-is-signal, e123a-lane-layout-migration)");

  resetSession();
  readHandoffState(ws);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const healed = readRaw(ws);
  assert.match(healed, /schema_version:\s*18/, "fire-and-forget heal lands the file at CURRENT (v18)");
  assert.doesNotMatch(healed, /^qa_round(s_total)?:/m, "E435 — healed file carries no qa_round / qa_rounds_total line");
  assert.doesNotMatch(healed, /^visual_round(s_total)?:/m, "E591 — healed file carries no visual_round / visual_rounds_total line");

  resetSession();
  parseHandoff(ws);
  assert.match(readRaw(ws), /schema_version:\s*18/, "second read stays at CURRENT, no further migration applied");
});

const sqliteDescribe = (name, fn) =>
  SqliteHandoffStorage ? fn() : test(name + " (skipped — no better-sqlite3)", () => {});

sqliteDescribe("T9: SQLite storage never persists or surfaces dispatched_at/stale_dispatch", () => {
  test("T9: SqliteHandoffStorage.writeState(nextRole=...) does not persist dispatched_at, and readState never carries stale_dispatch (AC-9, DR-5)", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sdd-sql-"));
    const dbPath = path.join(dir, "agc.db");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "sqlite-dispatch-feat",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: [],
        lastAgent: "coordinator",
      });
      const state = storage.parse(dir);
      assert.ok(state, "state row must exist");
      assert.equal(state.next_role, undefined, "SqliteHandoffStorage has no next_role plumbing (pre-existing DR-5 scope)");
      assert.equal(state.dispatched_at, undefined, "dispatched_at must never surface from SQLite-mode storage (file-mode only, AC-9/DR-5)");

      const parsed = JSON.parse(storage.readState(dir));
      assert.equal(parsed.stale_dispatch, undefined, "the stale_dispatch advisory must never appear in SQLite-mode tw_get_state output");
      assert.equal(parsed.active_feature, "sqlite-dispatch-feat", "other fields persist normally");
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});
