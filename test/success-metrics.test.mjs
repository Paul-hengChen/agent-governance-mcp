// Coded by @qa-engineer
// Tests for specs/e8-success-telemetry.md: the v11 to v12 cumulative
// round-counter schema bump, the release-close metrics emit and the summarizer
// CLI. Sections: migration, counter semantics, handoff plumbing, emit hook,
// one_pass, deriveTicketCode, summarizer; the release SOP step 11b is pinned in
// test/feature-lease.test.mjs S8.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import {
  computeNewRound,
  validateTransition,
} from "../dist/tools/transitions.js";
import {
  parseHandoff,
  writeHandoffState,
  readHandoffState,
} from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import {
  CURRENT_VERSIONS,
  runMigrations,
  registerMigration,
  _clearRegistryForTests,
} from "../dist/schema/versions.js";
import { emitFeatureMetrics, deriveTicketCode } from "../dist/tools/metrics.js";
import { forceSeedStampIfExists } from "./e148-seed-stamp.mjs";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  // eslint-disable-next-line no-console
  console.log("[skip] better-sqlite3 not installed — SQLite e8 tests skipped");
}

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

function mkWs(prefix = "e8-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// metrics.jsonl is a per-lane sidecar file, so resolve its path
// through the lane-aware resolver (these fixture workspaces carry no `.git`,
// so this resolves to `.current/_primary/`), matching tools/metrics.ts; ticket e123b9 J2, spec AC1/AC9.
function metricsPath(ws) {
  return resolveCurrentLanePaths(ws).metricsPath;
}

// The current (post-migration, if any) lane-scoped handoff.md path — used
// wherever a test reads the file back AFTER a call that could have migrated
// it (readHandoffState/writeHandoffState). A RAW pre-migration fixture seed
// still writes literally to the flat `.current/handoff.md` path (that's the
// legacy shape being simulated) — only the post-write/post-migration
// read-back needs to follow the resolver.
function currentHandoffPath(ws) {
  return resolveCurrentLanePaths(ws).handoffPath;
}

function readMetricsLines(ws) {
  if (!fs.existsSync(metricsPath(ws))) return [];
  return fs
    .readFileSync(metricsPath(ws), "utf-8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l));
}

const UPDATE_STATE_ENTRY = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");

async function dispatch(ws, args) {
  // Force any already-on-disk last_updated
  // off the wall clock before re-snapshotting freshness (E148) — closes the
  // ~1/60000-per-hop STAMP_PROVENANCE_SUSPECT hazard across the
  // multi-dispatch() chains below in one place. No-op on a brand-new
  // workspace (nothing to force; a first write is never gated anyway). See
  // test/e148-seed-stamp.mjs.
  forceSeedStampIfExists(ws);
  resetSession(ws);
  markStateRead(ws);
  return UPDATE_STATE_ENTRY.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
}

// ============================================================================
// Migration: v11->v12 seed-0; v0 legacy chain lands at v12; v13 refuses-loud;
// totals preserved on same-feature heal (AC8).
// ============================================================================

test("E8-M1 (E591): registered v11->v12 seeds the totals, v16->v17 drops qa_round/qa_rounds_total, v17->v18 drops visual_round/visual_rounds_total; the review total survives", () => {
  // Re-baselined for the lane-layout migration bump (e123a-lane-layout-migration): CURRENT is now 16 (E431), so the
  // manually-registered chain must extend two steps further (v13→v14,
  // cut_approved_source pin, stamp-only, seeds nothing; v14→v15,
  // dispatch_mechanism/dispatch_mechanism_tier pin, stamp-only, seeds
  // nothing) or every subsequent read in this file hits "missing migration
  // step handoff v14→v15" (the registry is a shared module-level singleton
  // across tests in this file/process).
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
  registerMigration({
    kind: "handoff",
    from: 11,
    to: 12,
    up: (i) => ({ ...i, schema_version: 12, qa_rounds_total: 0, review_rounds_total: 0, visual_rounds_total: 0 }),
  });
  registerMigration({ kind: "handoff", from: 12, to: 13, up: (i) => ({ ...i, schema_version: 13 }) });
  registerMigration({ kind: "handoff", from: 13, to: 14, up: (i) => ({ ...i, schema_version: 14 }) });
  registerMigration({ kind: "handoff", from: 14, to: 15, up: (i) => ({ ...i, schema_version: 15 }) });
  registerMigration({ kind: "handoff", from: 15, to: 16, up: (i) => ({ ...i, schema_version: 16 }) });
  // E435: real-shaped v16 -> v17 step (drops chain_path / qa_round / qa_rounds_total).
  registerMigration({
    kind: "handoff",
    from: 16,
    to: 17,
    up: ({ chain_path: _c, qa_round: _q, qa_rounds_total: _t, ...i }) => ({ ...i, schema_version: 17 }),
  });
  // E591: real-shaped v17 -> v18 step (drops visual_round / visual_rounds_total).
  registerMigration({
    kind: "handoff",
    from: 17,
    to: 18,
    up: ({ visual_round: _vr, visual_rounds_total: _vt, ...i }) => ({ ...i, schema_version: 18 }),
  });

  const result = runMigrations("handoff", { schema_version: 11, active_feature: "seed-feat", qa_round: 2, hop_count: 5 });
  assert.deepEqual(result.applied, [12, 13, 14, 15, 16, 17, 18], "every step from v11 up to CURRENT 18 runs");
  assert.equal(result.payload.schema_version, 18);
  assert.equal("qa_rounds_total" in result.payload, false, "E435 — v16->v17 drops the seeded qa_rounds_total");
  assert.equal(result.payload.review_rounds_total, 0, "AC8 — stale rows migrate in with review_rounds_total = 0");
  assert.equal("visual_rounds_total" in result.payload, false, "E591 — v17->v18 drops the seeded visual_rounds_total");
  assert.equal(result.payload.evidence_schema, undefined, "v12->v13 seeds no evidence_schema default (e23-evidence-schema-versioning D1 — migration invents no pin)");
  assert.equal(result.payload.cut_approved_source, undefined, "v13->v14 seeds no cut_approved_source default (e114-cut-approval-inheritance — migration invents no claim)");
  assert.equal(result.payload.dispatch_mechanism, undefined, "v14->v15 seeds no dispatch_mechanism default (e123a-lane-layout-migration — migration invents no attestation)");
  assert.equal(result.payload.active_feature, "seed-feat", "sibling field survives losslessly");
  assert.equal("qa_round" in result.payload, false, "E435 — v16->v17 drops the qa_round cycle counter");
  assert.equal(result.payload.hop_count, 5, "hop_count untouched by this step (sibling, unrelated counter)");
});

test("E8-M2 (E591): a v0 legacy handoff migrates all the way to CURRENT (v18) via readHandoffState/parseHandoff", async () => {
  const ws = mkWs("e8-legacy-");
  resetSession(ws);
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    `# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  const parsed = JSON.parse(readHandoffState(ws));
  assert.equal(parsed.exists, true);
  await new Promise((resolve) => setTimeout(resolve, 30));
  const state = parseHandoff(ws);
  assert.equal(state.schema_version ?? CURRENT_VERSIONS.handoff, CURRENT_VERSIONS.handoff, "sanity: server CURRENT is what we migrate to");
  assert.equal(CURRENT_VERSIONS.handoff, 18, "sanity: CURRENT is 18 (E591 drops visual_round/visual_rounds_total)");
  assert.equal(state.qa_rounds_total, undefined, "E435 — v0 legacy chain lands with no qa_rounds_total");
  assert.equal(state.review_rounds_total, 0, "v0 legacy chain lands with review_rounds_total seeded 0");
  assert.equal(state.visual_rounds_total, undefined, "E591 — v0 legacy chain lands with no visual_rounds_total");
  assert.equal(state.evidence_schema, undefined, "v0 legacy chain lands with evidence_schema NOT seeded (e23-evidence-schema-versioning D1 — absence-is-signal)");
  // readHandoffState above is what triggers the own-workspace migration (AC3) — the
  // flat fixture seeded above has already moved to the lane-scoped path.
  const raw = fs.readFileSync(currentHandoffPath(ws), "utf-8");
  assert.match(raw, /schema_version:\s*18/, "on-disk heal lands at v18");
  assert.doesNotMatch(raw, /^qa_round(s_total)?:/m, "E435 — healed file carries no qa_round / qa_rounds_total line");
  assert.doesNotMatch(raw, /^visual_round(s_total)?:/m, "E591 — healed file carries no visual_round / visual_rounds_total line");
});

test("E8-M3 (E591): a v19 handoff refuses-loud against this v18 server (no silent downgrade)", () => {
  // Re-baselined for the lane-layout migration bump (coupled bump, not a bare
  // constant swap): CURRENT is now 16 (E431), so "the future" this test probes must
  // move to 16 or the payload/assertion pair collapses to the incoherent
  // "17 > server max 16" — it was v15-vs-v14 before the cut-approval-inheritance
  // bump (e123a-lane-layout-migration, e114-cut-approval-inheritance).
  const ws = mkWs("e8-future-");
  resetSession(ws);
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    `---
schema_version: 19
active_feature: "from-the-future"
status: "In_Progress"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  assert.throws(
    () => parseHandoff(ws),
    /on-disk version 19 > server max 18/,
    "a v18 server must refuse-loud, never silently downgrade",
  );
});

test("E8-M4 (E591): the review total is preserved across a same-feature migration-heal write; qa_rounds_total and visual_rounds_total are dropped", async () => {
  // WHY: mirrors the architecture's DR on migration-heal write-back threading
  // (handoff.ts:511-542) — a hand-migrated v11 file that already carries
  // nonzero totals (e.g. hand-edited during a version skip) must not have
  // them clobbered back to 0 by the heal write; the heal write threads
  // state.qa_rounds_total/etc through verbatim.
  const ws = mkWs("e8-heal-");
  resetSession(ws);
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    `---
schema_version: 11
active_feature: "heal-feat"
status: "In_Progress"
last_updated: "2026-07-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
hop_count: 4
---
## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  readHandoffState(ws);
  await new Promise((resolve) => setTimeout(resolve, 30));
  // readHandoffState above is what triggers the own-workspace migration (AC3).
  const healed = fs.readFileSync(currentHandoffPath(ws), "utf-8");
  assert.match(healed, /schema_version:\s*18/, "heal lands at CURRENT (v18)");
  // v11 file had no totals at all (pre-e8 shape) -> migration seeds 0, and the
  // heal write must persist that seeded 0 (not silently drop the fields).
  assert.doesNotMatch(healed, /^qa_round(s_total)?:/m, "E435 — heal write persists no qa_round / qa_rounds_total");
  assert.match(healed, /review_rounds_total:\s*0/, "heal write persists the seeded review_rounds_total");
  assert.doesNotMatch(healed, /^visual_round(s_total)?:/m, "E591 — heal write persists no visual_round / visual_rounds_total");
  assert.match(healed, /hop_count:\s*4/, "sibling hop_count survives the heal write untouched");
  // Re-baselined for the lane-layout migration bump: the v11->v12->v13->v14->v15
  // heal also climbs the new v14->v15 step, which seeds NO
  // dispatch_mechanism/dispatch_mechanism_tier default (absence-is-signal,
  // migration invents no attestation) (e123a-lane-layout-migration).
  assert.doesNotMatch(healed, /evidence_schema:/, "heal write does NOT materialize an evidence_schema pin (e23-evidence-schema-versioning D1)");
  assert.doesNotMatch(healed, /cut_approved_source:/, "heal write does NOT materialize a cut_approved_source claim (e114-cut-approval-inheritance)");
  assert.doesNotMatch(healed, /dispatch_mechanism:/, "heal write does NOT materialize a dispatch_mechanism claim (e123a-lane-layout-migration)");
});

// ============================================================================
// Counter semantics: each *_total ticks on its FAIL predicate (incl.
// visual_fail: token), survives QA PASS and pm re-entry, resets on
// active_feature change; legacy positional computeNewRound callers get
// 0-defaults.
// ============================================================================

// E435: computeNewRound(review, visual, next, prev, notes, hop, featureChanged,
// reviewTot, visualTot) — the qa slots and qa_rounds_total are gone (one judge,
// qa-engineer never writes FAIL). E591: the visual slot stays positional but is
// ignored, the trailing visualTot parameter is deleted (an old caller's ninth
// argument is ignored by JavaScript), and the result carries no visual key.
test("E8-C1 (E435): a stale (qa-engineer, FAIL) ticks no review total and returns no qa_rounds_total", () => {
  const r = computeNewRound(
    1, 0,
    { agent: "qa-engineer", status: "FAIL" },
    { agent: "sr-engineer", status: "In_Progress" },
    [],
    5, false,
    1, 0, // prev totals
  );
  assert.equal("qa_rounds_total" in r, false, "no qa_rounds_total in the result");
  assert.equal("qa_round" in r, false, "no qa_round in the result");
  assert.equal(r.review_rounds_total, 1, "review_rounds_total holds");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

test("E8-C2 (E591): review_rounds_total ticks +1 on (code-reviewer, FAIL); no visual total", () => {
  const r = computeNewRound(
    2, 0,
    { agent: "code-reviewer", status: "FAIL" },
    { agent: "sr-engineer", status: "In_Progress" },
    [],
    3, false,
    2, 1,
  );
  assert.equal(r.review_rounds_total, 3, "review_rounds_total ticks 2 -> 3");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

test("E8-C3 (E591): a visual_fail: token no longer ticks anything — with or without it the result has no visual key and the review total holds", () => {
  const withToken = computeNewRound(
    0, 5,
    { agent: "qa-engineer", status: "FAIL" },
    { agent: "sr-engineer", status: "In_Progress" },
    ["visual_fail: pixel diff at header"],
    2, false,
    0, 5,
  );
  assert.equal("visual_rounds_total" in withToken, false, "E591: the token ticks no visual total; there is none");
  assert.equal("visual_round" in withToken, false, "E591: no visual_round in the result");
  assert.equal(withToken.review_rounds_total, 0, "review_rounds_total holds");
  assert.equal("qa_rounds_total" in withToken, false, "no qa_rounds_total in the result");

  const withoutToken = computeNewRound(
    0, 5,
    { agent: "qa-engineer", status: "FAIL" },
    { agent: "sr-engineer", status: "In_Progress" },
    ["plain FAIL, not a visual issue"],
    2, false,
    0, 5,
  );
  assert.deepEqual(withoutToken, withToken, "E591: the token makes no difference");
});

test("E8-C4 (E435): totals SURVIVE the judge's (code-reviewer) PASS — unlike review_round, which resets", () => {
  const r = computeNewRound(
    2, 0,
    { agent: "code-reviewer", status: "PASS" },
    { agent: "code-reviewer", status: "In_Progress" },
    [],
    6, false,
    1, 0, // prior accumulated totals
  );
  assert.equal(r.review_round, 0, "cycle review_round resets on the judge's PASS");
  assert.equal(r.review_rounds_total, 1, "review_rounds_total does NOT reset on PASS — it's a feature-lifetime total");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

test("E8-C5 (E591): the review total SURVIVES (pm, In_Progress) re-entry — unlike review_round, which resets; no visual keys", () => {
  // WHY: this is the load-bearing asymmetry the architecture calls out
  // explicitly (AC3/AC8) — the whole point of the new counters is to survive
  // exactly the event that already zeros the pre-existing cycle counters.
  const r = computeNewRound(
    3, 2,
    { agent: "pm", status: "In_Progress" },
    { agent: "code-reviewer", status: "FAIL" },
    [],
    10, false,
    4, 3, // prior accumulated totals
  );
  assert.equal(r.review_round, 0, "cycle review_round resets on pm re-entry");
  assert.equal(r.review_rounds_total, 4, "review_rounds_total does NOT reset on pm re-entry");
  assert.equal("visual_round" in r, false, "E591: no visual_round in the result");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

test("E8-C6 (E591): feature_changed=true resets the review total to 0 before applying this write's own increment", () => {
  const r = computeNewRound(
    0, 0,
    { agent: "code-reviewer", status: "FAIL" },
    { agent: "pm", status: "In_Progress" },
    [],
    0, true, // feature_changed
    8, 7, // stale totals from the OLD feature — must not survive
  );
  assert.equal(r.review_rounds_total, 1, "base resets to 0 on feature change, then this write's own FAIL ticks it to 1");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

test("E8-C7 (E591): other writes (non-FAIL, non-feature-change) hold the review total steady", () => {
  const r = computeNewRound(
    1, 0,
    { agent: "sr-engineer", status: "In_Progress" },
    { agent: "code-reviewer", status: "FAIL" },
    [],
    7, false,
    2, 1,
  );
  assert.equal(r.review_rounds_total, 2, "no FAIL predicate matched -> the review total holds at its prior value");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

test("E8-C8 (E435): legacy computeNewRound callers omitting the prev-total args (and feature_changed/prev_hop_count) default totals to 0", () => {
  // Mirrors the earlier pre-v3.14/pre-v9 backwards-compat pins for
  // visual_round/hop_count (AC-10/AC-11) — the same widen-additively-defaulted contract.
  const r = computeNewRound(0, 0, { agent: "code-reviewer", status: "FAIL" });
  assert.equal(r.review_rounds_total, 1, "with prev-totals defaulted to 0, a code-reviewer FAIL ticks 0 -> 1");
  assert.equal("visual_rounds_total" in r, false, "E591: no visual_rounds_total in the result");
});

// ============================================================================
// Handoff plumbing: parse defaults 0 / round-trip / always-serialized
// (mirror the hop_count test patterns in test/hop-count-transitions.test.mjs)
// ============================================================================

test("E8-H1 (E591): writeHandoffState(reviewRoundsTotal=N) round-trips; a passed visualRoundsTotal is ignored; no qa_rounds_total", async () => {
  const ws = mkWs("e8-rt-");
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "rt-totals-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "sr-engineer",
    reviewRoundsTotal: 3,
    visualRoundsTotal: 2,
  });
  const state = parseHandoff(ws);
  assert.equal(state.qa_rounds_total, undefined);
  assert.equal(state.review_rounds_total, 3);
  assert.equal(state.visual_rounds_total, undefined, "E591: the old visualRoundsTotal option is accepted and ignored");
});

test("E8-H2 (E591): writeHandoffState omitting the totals normalises review to 0; no qa_rounds_total or visual_rounds_total", async () => {
  const ws = mkWs("e8-rt2-");
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "rt-totals-feat-2",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
  });
  const state = parseHandoff(ws);
  assert.equal(state.qa_rounds_total, undefined);
  assert.equal(state.review_rounds_total, 0);
  assert.equal(state.visual_rounds_total, undefined, "E591: no visual_rounds_total");
});

test("E8-H3 (E591): parseHandoff sanitises negative/NaN hand-edited totals to 0; a v12 qa_rounds_total / visual_rounds_total is dropped", () => {
  const ws = mkWs("e8-neg-");
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    `---
schema_version: 12
active_feature: "feat"
status: "In_Progress"
last_updated: "2026-07-10T00:00:00.000Z"
qa_round: 0
review_round: 0
visual_round: 0
hop_count: 0
qa_rounds_total: -3
review_rounds_total: NaN
visual_rounds_total: not-a-number
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)
`,
  );
  const state = parseHandoff(ws);
  assert.equal(state.qa_rounds_total, undefined, "E435 — the v16->v17 step drops the hand-edited qa_rounds_total");
  assert.equal(state.review_rounds_total, 0, "NaN sanitises to 0");
  assert.equal(state.visual_rounds_total, undefined, "E591 — the v17->v18 step drops the hand-edited visual_rounds_total");
});

test("E8-H4 (E591): writeHandoffState ALWAYS serializes the review total into YAML, even when 0; never qa_rounds_total or visual_rounds_total", async () => {
  const ws = mkWs("e8-always-");
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "always-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    reviewRoundsTotal: 0,
    visualRoundsTotal: 0,
  });
  const raw = fs.readFileSync(currentHandoffPath(ws), "utf-8");
  assert.doesNotMatch(raw, /^qa_round(s_total)?:/m, "E435 — no qa_round / qa_rounds_total line is emitted");
  assert.match(raw, /review_rounds_total:\s*0/, "review_rounds_total: 0 is emitted, not omitted");
  assert.doesNotMatch(raw, /^visual_round(s_total)?:/m, "E591 — no visual_round / visual_rounds_total line is emitted");
});

// ============================================================================
// Emit hook: fires exactly once on the closing-write signature
// (FileHandoffStorage), record shape correctness, no-emit negative space,
// best-effort/never-throw emit (AC2), one_pass truth table, deriveTicketCode.
// ============================================================================

function seedTasksAndPackage(ws, { code, checked = 2, unchecked = 1, version = "1.2.3" } = {}) {
  const lines = [];
  for (let i = 1; i <= checked; i++) lines.push(`- [x] T-${code}-0${i} some ticket`);
  for (let i = 0; i < unchecked; i++) lines.push(`- [ ] T-${code}-9${i} not done`);
  fs.writeFileSync(path.join(ws, "tasks.md"), lines.join("\n") + "\n");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "x", version }));
}

test("E8-E1 (E591): full realistic chain — release-engineer terminal-marker write emits exactly one record with the correct shape (no qa_rounds, no visual_rounds)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-e2e-");
  const feature = "e8metrics-full-feat";
  seedTasksAndPackage(ws, { code: "E8METRICS", checked: 2, unchecked: 1, version: "9.9.1" });

  // Seed prevState directly with realistic accumulated totals/hop_count — the
  // release-close emit reads exactly this snapshot (DR: emit source is
  // prevState, not the just-computed return).
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws,
    activeFeature: feature,
    status: "PASS",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "qa-engineer",
    hopCount: 9,
    reviewRoundsTotal: 1,
    visualRoundsTotal: 0,
  });

  // Opening write (release-engineer, In_Progress, no next_role) — must NOT emit.
  let res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  assert.ok(!res.isError, `opening write must be accepted: ${res.content?.[0]?.text}`);
  assert.deepEqual(readMetricsLines(ws), [], "opening write must not emit a metrics record");

  // Closing write (release-engineer self-loop, next_role="pm") — the exact
  // the release-closing terminal marker — must emit exactly one record (E1A).
  res = await dispatch(ws, {
    active_feature: feature,
    status: "In_Progress",
    agent_id: "release-engineer",
    next_role: "pm",
    pending_notes: ["Released v9.9.1", "tag: deadbeef"],
  });
  assert.ok(!res.isError, `closing write must be accepted: ${res.content?.[0]?.text}`);

  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "exactly one metrics record must be appended");
  const record = lines[0];
  assert.equal(record.feature, feature);
  assert.equal(record.tickets, 2, "tickets counts only the 2 checked T-E8METRICS-* lines");
  assert.equal("qa_rounds" in record, false, "E435 — new records carry no qa_rounds");
  assert.equal(record.review_rounds, 1, "review_rounds read from prevState.review_rounds_total");
  assert.equal("visual_rounds" in record, false, "E591 — new records carry no visual_rounds");
  // hop_count 9 (seed) -> 10 after the OPENING write (qa-engineer ->
  // release-engineer IS a counted role transition, DR-9); the CLOSING write
  // is a same-agent self-loop (no further bump), so prevState read at the
  // closing write carries hop_count=10.
  assert.equal(record.hops, 10, "hops read from prevState.hop_count (AC5 — no new field)");
  assert.equal(record.one_pass, false, "one_pass is false — review_rounds was nonzero at some point");
  assert.equal(record.released_version, "9.9.1", "released_version read from package.json at emit time");
  assert.ok(typeof record.ts === "string" && !Number.isNaN(Date.parse(record.ts)), "ts is a valid ISO-8601 timestamp");
  assert.equal(Object.keys(record).sort().join(","), "feature,hops,one_pass,released_version,review_rounds,tickets,ts", "record carries exactly the AC1 shape minus visual_rounds (E591), no stray keys");
});

test("E8-E2 (E591): one_pass is true when the review prevState total is 0 (no visual term)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-onepass-");
  const feature = "e8onepass-feat";
  seedTasksAndPackage(ws, { code: "E8ONEPASS", checked: 1, version: "1.0.0" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 3, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  const [record] = readMetricsLines(ws);
  assert.equal(record.one_pass, true, "review total 0 at emit time -> one_pass true");
  assert.equal("qa_rounds" in record, false, "E435 — no qa_rounds field");
  assert.equal(record.review_rounds, 0);
  assert.equal("visual_rounds" in record, false, "E591 — no visual_rounds field");
});

test("E8-E3: NO emit on any write where agent_id !== release-engineer, even with next_role=\"pm\"", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-noemit-agent-");
  const feature = "e8-noemit-agent-feat";
  seedTasksAndPackage(ws, { code: "E8NOEMITAGENT" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 1, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  const res = await dispatch(ws, {
    active_feature: feature, status: "In_Progress", agent_id: "pm",
    next_role: "pm", cut_approved: true,
  });
  assert.ok(!res.isError, `pm write must be accepted: ${res.content?.[0]?.text}`);
  assert.deepEqual(readMetricsLines(ws), [], "next_role=pm alone is not the terminal marker — agent_id must also be release-engineer");
});

test("E8-E4: NO emit on a release-engineer self-loop write whose next_role is anything other than \"pm\" (escalation case)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-noemit-nextrole-");
  const feature = "e8-noemit-nextrole-feat";
  seedTasksAndPackage(ws, { code: "E8NOEMITNEXTROLE" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 2, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  const res = await dispatch(ws, {
    active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "qa-engineer",
  });
  assert.ok(!res.isError, `escalation self-loop write must be accepted: ${res.content?.[0]?.text}`);
  assert.deepEqual(readMetricsLines(ws), [], "next_role must be exactly \"pm\" — any other value must not emit");
});

test("E8-E5 (SQLite): the terminal-marker write never emits, even though the write itself succeeds identically", async () => {
  if (!SqliteHandoffStorage) {
    console.log("[skip] no better-sqlite3 — E8-E5 skipped");
    return;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e8-sql-"));
  const dbPath = path.join(dir, "agc.db");
  try {
    const feature = "e8-sqlite-feat";
    seedTasksAndPackage(dir, { code: "E8SQLITE" });
    const storage = new SqliteHandoffStorage(dbPath);
    setActiveStorage(storage);
    await storage.writeState({
      workspacePath: dir, activeFeature: feature, status: "PASS",
      completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
      hopCount: 2, reviewRoundsTotal: 0, visualRoundsTotal: 0,
    });
    resetSession(dir);
    markStateRead(dir);
    const res = await UPDATE_STATE_ENTRY.run({
      workspace_path: dir, completed_tasks: [], pending_notes: [],
      active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm",
    });
    assert.ok(!res.isError, `SQLite-mode closing write must still be accepted: ${res.content?.[0]?.text}`);
    assert.ok(!fs.existsSync(metricsPath(dir)), "SQLite mode must never create .current/metrics.jsonl — the hook keys on FileHandoffStorage");
  } finally {
    setActiveStorage(new FileHandoffStorage());
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  }
});

test("E8-E6 (AC2): a missing tasks.md degrades the WHOLE emit to a no-op (outer try/catch) — the state write itself still succeeds", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-notasks-");
  const feature = "e8-notasks-feat";
  // Deliberately do NOT write tasks.md.
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "1.0.0" }));
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 0, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  const res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `closing write must succeed even though tasks.md is missing: ${res.content?.[0]?.text}`);
  assert.ok(!fs.existsSync(metricsPath(ws)), "the tickets-count read throws before the record is built — the ENTIRE emit is swallowed, not partially written");
});

test("E8-E7 (AC7/AC2): a missing package.json degrades ONLY released_version to null — the rest of the record still emits", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-nopkg-");
  const feature = "e8nopkg-feat";
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E8NOPKG-01 done\n");
  // Deliberately do NOT write package.json.
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 0, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  const res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `closing write must succeed even though package.json is missing: ${res.content?.[0]?.text}`);
  const [record] = readMetricsLines(ws);
  assert.ok(record, "the record must still be emitted (only released_version degrades, per the inner try/catch)");
  assert.equal(record.released_version, null, "released_version is null when package.json is unreadable (AC7)");
  assert.equal(record.tickets, 1, "tickets still computed correctly from the present tasks.md");
});

test("E8-E8 (AC2): an unwritable metrics.jsonl (path occupied by a directory) never throws into the caller — the state write result is unaffected", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-unwritable-");
  const feature = "e8-unwritable-feat";
  seedTasksAndPackage(ws, { code: "E8UNWRITABLE" });
  // Occupy the target path with a directory so fs.appendFileSync throws EISDIR.
  fs.mkdirSync(metricsPath(ws), { recursive: true });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 0, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  const res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `closing write's ToolResult must be byte-identical whether or not the emit succeeds: ${res.content?.[0]?.text}`);
  assert.ok(fs.statSync(metricsPath(ws)).isDirectory(), "the occupied path is left untouched (the append failure is swallowed, not retried/recovered)");
});

test("E8-E9: emitFeatureMetrics never throws directly, regardless of inputs (defense in depth, unit-level)", () => {
  assert.doesNotThrow(() => emitFeatureMetrics({
    workspacePath: "/nonexistent/path/that/cannot/possibly/exist",
    feature: "whatever",
    reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0,
  }));
});

// ============================================================================
// Dedupe guard for release-close metrics (specs/e11-e12-release-integrity-batch.md
// AC6-AC12). D1-D3 drive it through the real release-engineer closing write
// (the v3.74.0 double fire); U1-U3 call emitFeatureMetrics directly for null
// keys, cross-feature independence and fail-open on an unreadable file.
// Spec-to-test map: specs/e260h-comment-rationale.md (test/success-metrics.test.mjs).
// ============================================================================

test("E12-D1 (AC7): dispatching the release-engineer closing-write signature TWICE for the same feature+package.json version appends exactly ONE metrics line — the v3.74.0 double-fire scenario, closed", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e12-dedupe-samever-");
  const feature = "e12-dedupe-samever-feat";
  seedTasksAndPackage(ws, { code: "E12SAMEVER", checked: 1, version: "5.0.0" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 1, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });

  // First full open+close cycle — record #1.
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  let res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `first closing write must be accepted: ${res.content?.[0]?.text}`);
  assert.equal(readMetricsLines(ws).length, 1, "first closing write appends exactly one record");

  // Second closing-write dispatch for the SAME feature, package.json unchanged
  // (still 5.0.0) — this is the exact double-fire signature from staging.
  res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `repeat closing write must still be ACCEPTED as a state write: ${res.content?.[0]?.text}`);
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "AC7 — the repeat dispatch must NOT append a second line for the same (feature, released_version) pair");
  assert.equal(lines[0].released_version, "5.0.0");
});

test("E12-D2 (AC8): changing package.json's version between two closing-write dispatches for the same feature yields TWO lines — a genuinely new release is never deduped away", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e12-dedupe-newver-");
  const feature = "e12-dedupe-newver-feat";
  seedTasksAndPackage(ws, { code: "E12NEWVER", checked: 1, version: "1.0.0" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 1, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });

  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.equal(readMetricsLines(ws).length, 1, "first release recorded");

  // Bump package.json's version to simulate a genuinely new release of the
  // same feature (e.g. a re-cut after an amendment), then dispatch again.
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "x", version: "1.0.1" }));
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  const res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `second closing write must be accepted: ${res.content?.[0]?.text}`);
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 2, "AC8 — a new released_version for the same feature is NOT deduped, both lines survive");
  assert.deepEqual(lines.map((l) => l.released_version).sort(), ["1.0.0", "1.0.1"], "both distinct versions are present");
});

test("E12-D3 (AC10): a pre-existing malformed line in .current/metrics.jsonl does not crash the dedupe read — the closing write still succeeds and appends correctly", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e12-malformed-");
  const feature = "e12-malformed-feat";
  seedTasksAndPackage(ws, { code: "E12MALFORMED", checked: 1, version: "2.0.0" });
  // Pre-seed a malformed (non-JSON) line ahead of any real record.
  fs.mkdirSync(path.dirname(metricsPath(ws)), { recursive: true });
  fs.writeFileSync(metricsPath(ws), "{not valid json at all\n");
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "qa-engineer",
    hopCount: 1, reviewRoundsTotal: 0, visualRoundsTotal: 0,
  });
  await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer" });
  const res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "release-engineer", next_role: "pm" });
  assert.ok(!res.isError, `closing write must succeed despite the pre-existing malformed line: ${res.content?.[0]?.text}`);
  const raw = fs.readFileSync(metricsPath(ws), "utf-8");
  assert.match(raw, /^\{not valid json at all$/m, "the malformed line is left untouched — append-only, no rewrite/truncate");
  const validLines = raw.split("\n").filter((l) => l.trim() !== "").filter((l) => {
    try { JSON.parse(l); return true; } catch { return false; }
  });
  assert.equal(validLines.length, 1, "AC10 — the malformed line is skipped (not counted as a dedupe match) and exactly one new well-formed record is appended");
  assert.equal(JSON.parse(validLines[0]).feature, feature);
});

test("E12-U1 (AC9): released_version resolving to null is a REAL dedupe key, not a wildcard — a second null-version emit for the same feature is skipped", () => {
  const ws = mkWs("e12-nullkey-");
  const feature = "e12-nullkey-feat";
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E12NULLKEY-01 done\n");
  // Deliberately no package.json -> released_version resolves to null both times.
  emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  let lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "first null-version emit appends");
  assert.equal(lines[0].released_version, null);

  emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "AC9 — a second (feature, null) emit is deduped against the first, NOT treated as always-append");
});

test("E12-U2: two DIFFERENT features emitted with the SAME released_version never collide — dedupe key is the (feature, released_version) pair, not released_version alone", () => {
  const ws = mkWs("e12-crossfeat-");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "7.7.7" }));
  fs.writeFileSync(
    path.join(ws, "tasks.md"),
    "- [x] T-E12CROSSA-01 done\n- [x] T-E12CROSSB-01 done\n",
  );
  emitFeatureMetrics({ workspacePath: ws, feature: "e12-crossa-feat", reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  emitFeatureMetrics({ workspacePath: ws, feature: "e12-crossb-feat", reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 2, "both features' records are present — same released_version does not cause cross-feature deduping");
  assert.deepEqual(lines.map((l) => l.feature).sort(), ["e12-crossa-feat", "e12-crossb-feat"]);
  assert.ok(lines.every((l) => l.released_version === "7.7.7"));
});

test("E12-U3 (AC10/AC11): metrics.jsonl unreadable mid-read (permissions error) fails OPEN — the dedupe falls back to appending rather than silently dropping a legitimate record", () => {
  const ws = mkWs("e12-failopen-");
  const feature = "e12-failopen-feat";
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "1.0.0" }));
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E12FAILOPEN-01 done\n");
  fs.mkdirSync(path.dirname(metricsPath(ws)), { recursive: true });
  // Seed one existing (different) record, then drop read permission while
  // KEEPING write permission (0o200 — write-only) so readFileSync fails
  // EACCES (exercising the fail-open catch) while appendFileSync (opened
  // O_APPEND, needs only write) still succeeds — isolating "read fails" from
  // "file is entirely unwritable" (the latter is the already-covered,
  // record-dropped environment-failure path noted in review_T-E11E12-02.md).
  fs.writeFileSync(
    metricsPath(ws),
    JSON.stringify({ feature: "some-other-feature", released_version: "1.0.0" }) + "\n",
  );
  fs.chmodSync(metricsPath(ws), 0o200);
  try {
    emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  } finally {
    fs.chmodSync(metricsPath(ws), 0o644); // restore so readMetricsLines below can read it back
  }
  const lines = readMetricsLines(ws);
  // Whether or not this sandbox actually enforces 0o000 for the current user
  // (e.g. root bypasses permission bits), the guard must never throw AND the
  // legitimate new record for `feature` must end up present exactly once —
  // that's the AC11 contract, independent of which code path was exercised.
  const own = lines.filter((l) => l.feature === feature);
  assert.equal(own.length, 1, "AC11 — the new record for this feature is appended, never silently dropped, whether the read failed open or succeeded normally");
});

// ---------- deriveTicketCode: ticket code taken from the feature slug (AC4) ----------

test("E8-D1: deriveTicketCode derives the leading alnum token before the first hyphen, uppercased", () => {
  assert.equal(deriveTicketCode("e8-success-telemetry"), "E8");
  assert.equal(deriveTicketCode("d10-release-engineer-git-stop-rule"), "D10");
  assert.equal(deriveTicketCode("nohyphenfeature"), "NOHYPHENFEATURE", "no hyphen -> the whole string, uppercased");
  assert.equal(deriveTicketCode(""), "", "empty string never throws, degrades to empty code");
  assert.equal(deriveTicketCode("A1-b-c"), "A1", "mixed-case token is uppercased");
});

// ============================================================================
// Summarizer CLI (AC9): happy path / malformed-line skip+count / empty +
// missing file exit 0.
// ============================================================================

function runSummarizer(metricsFile) {
  return spawnSync(
    process.execPath,
    [path.join(PROJECT_ROOT, "scripts", "summarize-metrics.mjs"), metricsFile],
    { encoding: "utf-8" },
  );
}

test("E8-S1: summarizer happy path — prints per-feature rows and an aggregate one-pass-rate/mean-rounds line", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e8-sum-"));
  const file = path.join(dir, "metrics.jsonl");
  const records = [
    { ts: "2026-01-01T00:00:00.000Z", feature: "feat-a", tickets: 3, qa_rounds: 0, review_rounds: 0, visual_rounds: 0, hops: 4, one_pass: true, released_version: "1.0.0" },
    { ts: "2026-01-02T00:00:00.000Z", feature: "feat-b", tickets: 5, qa_rounds: 2, review_rounds: 1, visual_rounds: 0, hops: 10, one_pass: false, released_version: "1.1.0" },
  ];
  fs.writeFileSync(file, records.map((r) => JSON.stringify(r)).join("\n") + "\n");
  const result = runSummarizer(file);
  assert.equal(result.status, 0, `summarizer must exit 0 on a healthy file; stderr: ${result.stderr}`);
  assert.match(result.stdout, /feat-a/);
  assert.match(result.stdout, /feat-b/);
  assert.match(result.stdout, /aggregate/);
  assert.match(result.stdout, /features: 2/);
  assert.match(result.stdout, /one-pass rate: 50\.0%/, "1 of 2 records is one_pass -> 50.0%");
});

test("E8-S2: summarizer skips malformed lines, counts them, and still summarizes the valid ones (never throws)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e8-sum-bad-"));
  const file = path.join(dir, "metrics.jsonl");
  const good = { ts: "2026-01-01T00:00:00.000Z", feature: "good-feat", tickets: 1, qa_rounds: 0, review_rounds: 0, visual_rounds: 0, hops: 1, one_pass: true, released_version: "1.0.0" };
  fs.writeFileSync(
    file,
    [
      JSON.stringify(good),
      "{not valid json",
      "",
      "[1,2,3]", // valid JSON but an array, not a record — must count as malformed
      "42",       // valid JSON but not an object
    ].join("\n") + "\n",
  );
  const result = runSummarizer(file);
  assert.equal(result.status, 0, `summarizer must exit 0 even with malformed lines; stderr: ${result.stderr}`);
  assert.match(result.stdout, /good-feat/);
  assert.match(result.stdout, /features: 1/, "only the one well-formed record counts");
  assert.match(result.stdout, /skipped 3 malformed line\(s\)/, "3 malformed entries: bad JSON, array, and bare number (blank line is NOT malformed)");
});

test("E8-S3: summarizer on an empty file exits 0 with a 'no metrics yet' notice", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e8-sum-empty-"));
  const file = path.join(dir, "metrics.jsonl");
  fs.writeFileSync(file, "");
  const result = runSummarizer(file);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /no metrics yet/);
});

test("E8-S4: summarizer on a missing file exits 1 with a 'no metrics file at <path>' stderr (loud failure, never a silent zero)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e8-sum-missing-"));
  const file = path.join(dir, "does-not-exist.jsonl");
  const result = runSummarizer(file);
  assert.equal(result.status, 1, `must exit 1 on a missing file; stderr: ${result.stderr}`);
  assert.match(result.stderr, /^summarize-metrics:/);
  assert.ok(result.stderr.includes(`no metrics file at ${file}`), `stderr must name the path; got: ${result.stderr}`);
  assert.doesNotMatch(result.stdout, /no metrics yet/, "a missing file is not the same as an empty one");
});
