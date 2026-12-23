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
import { CURRENT_VERSIONS } from "../dist/schema/versions.js";
import { emitFeatureMetrics, deriveTicketCode } from "../dist/tools/metrics.js";
import { forceSeedStampIfExists } from "./e148-seed-stamp.mjs";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  console.log("[skip] better-sqlite3 not installed — SQLite e8 tests skipped");
}

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

function mkWs(prefix = "e8-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function metricsPath(ws) {
  return resolveCurrentLanePaths(ws).metricsPath;
}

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
  forceSeedStampIfExists(ws);
  resetSession(ws);
  markStateRead(ws);
  return UPDATE_STATE_ENTRY.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
}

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
  assert.equal(state.qa_rounds_total, undefined, "E435 — v0 legacy chain lands with no qa_rounds_total");
  assert.equal(state.review_rounds_total, 0, "v0 legacy chain lands with review_rounds_total seeded 0");
  assert.equal(state.evidence_schema, undefined, "v0 legacy chain lands with evidence_schema NOT seeded (e23-evidence-schema-versioning D1 — absence-is-signal)");
  const raw = fs.readFileSync(currentHandoffPath(ws), "utf-8");
  assert.match(raw, /schema_version:\s*18/, "on-disk heal lands at v18");
  assert.doesNotMatch(raw, /^qa_round(s_total)?:/m, "E435 — healed file carries no qa_round / qa_rounds_total line");
});

test("E8-M4 (E591): the review total is preserved across a same-feature migration-heal write; qa_round / qa_rounds_total are dropped", async () => {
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
  const healed = fs.readFileSync(currentHandoffPath(ws), "utf-8");
  assert.match(healed, /schema_version:\s*18/, "heal lands at CURRENT (v18)");
  assert.doesNotMatch(healed, /^qa_round(s_total)?:/m, "E435 — heal write persists no qa_round / qa_rounds_total");
  assert.match(healed, /review_rounds_total:\s*0/, "heal write persists the seeded review_rounds_total");
  assert.match(healed, /hop_count:\s*4/, "sibling hop_count survives the heal write untouched");
  assert.doesNotMatch(healed, /evidence_schema:/, "heal write does NOT materialize an evidence_schema pin (e23-evidence-schema-versioning D1)");
  assert.doesNotMatch(healed, /cut_approved_source:/, "heal write does NOT materialize a cut_approved_source claim (e114-cut-approval-inheritance)");
  assert.doesNotMatch(healed, /dispatch_mechanism:/, "heal write does NOT materialize a dispatch_mechanism claim (e123a-lane-layout-migration)");
});

test("E8-C1 (E435): a stale (qa-engineer, FAIL) ticks no review total and returns no qa_rounds_total", () => {
  const r = computeNewRound(
    1, 0,
    { agent: "qa-engineer", status: "FAIL" },
    { agent: "sr-engineer", status: "In_Progress" },
    [],
    5, false,
    1, 0,
  );
  assert.equal("qa_rounds_total" in r, false, "no qa_rounds_total in the result");
  assert.equal("qa_round" in r, false, "no qa_round in the result");
  assert.equal(r.review_rounds_total, 1, "review_rounds_total holds");
});

test("E8-C2 (E591): review_rounds_total ticks +1 on (code-reviewer, FAIL)", () => {
  const r = computeNewRound(
    2, 0,
    { agent: "code-reviewer", status: "FAIL" },
    { agent: "sr-engineer", status: "In_Progress" },
    [],
    3, false,
    2, 1,
  );
  assert.equal(r.review_rounds_total, 3, "review_rounds_total ticks 2 -> 3");
});

test("E8-C4 (E435): totals SURVIVE the judge's (code-reviewer) PASS — unlike review_round, which resets", () => {
  const r = computeNewRound(
    2, 0,
    { agent: "code-reviewer", status: "PASS" },
    { agent: "code-reviewer", status: "In_Progress" },
    [],
    6, false,
    1, 0,
  );
  assert.equal(r.review_round, 0, "cycle review_round resets on the judge's PASS");
  assert.equal(r.review_rounds_total, 1, "review_rounds_total does NOT reset on PASS — it's a feature-lifetime total");
});

test("E8-C5 (E591): the review total SURVIVES (pm, In_Progress) re-entry — unlike review_round, which resets", () => {
  const r = computeNewRound(
    3, 2,
    { agent: "pm", status: "In_Progress" },
    { agent: "code-reviewer", status: "FAIL" },
    [],
    10, false,
    4, 3,
  );
  assert.equal(r.review_round, 0, "cycle review_round resets on pm re-entry");
  assert.equal(r.review_rounds_total, 4, "review_rounds_total does NOT reset on pm re-entry");
});

test("E8-C6 (E591): feature_changed=true resets the review total to 0 before applying this write's own increment", () => {
  const r = computeNewRound(
    0, 0,
    { agent: "code-reviewer", status: "FAIL" },
    { agent: "pm", status: "In_Progress" },
    [],
    0, true,
    8, 7,
  );
  assert.equal(r.review_rounds_total, 1, "base resets to 0 on feature change, then this write's own FAIL ticks it to 1");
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
});

test("E8-C8 (E435): legacy computeNewRound callers omitting the prev-total args (and feature_changed/prev_hop_count) default totals to 0", () => {
  const r = computeNewRound(0, 0, { agent: "code-reviewer", status: "FAIL" });
  assert.equal(r.review_rounds_total, 1, "with prev-totals defaulted to 0, a code-reviewer FAIL ticks 0 -> 1");
});

test("E8-H1 (E591): writeHandoffState(reviewRoundsTotal=N) round-trips", async () => {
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
  assert.equal(state.review_rounds_total, 3);
});

test("E8-H2 (E591): writeHandoffState omitting the totals normalises review to 0", async () => {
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
  assert.equal(state.review_rounds_total, 0);
});

test("E8-H3 (E591): parseHandoff sanitises negative/NaN hand-edited totals to 0", () => {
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
  assert.equal(state.review_rounds_total, 0, "NaN sanitises to 0");
});

test("E8-H4 (E591): writeHandoffState ALWAYS serializes the review total into YAML, even when 0", async () => {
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
  assert.match(raw, /review_rounds_total:\s*0/, "review_rounds_total: 0 is emitted, not omitted");
});

function seedTasksAndPackage(ws, { code, checked = 2, unchecked = 1, version = "1.2.3" } = {}) {
  const lines = [];
  for (let i = 1; i <= checked; i++) lines.push(`- [x] T-${code}-0${i} some ticket`);
  for (let i = 0; i < unchecked; i++) lines.push(`- [ ] T-${code}-9${i} not done`);
  fs.writeFileSync(path.join(ws, "tasks.md"), lines.join("\n") + "\n");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "x", version }));
}

async function seedJudge(storage, ws, feature, { hopCount = 1, reviewRoundsTotal = 0 } = {}) {
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "In_Progress",
    completedTasks: [], pendingNotes: ["code-reviewer: claiming review"], lastAgent: "code-reviewer",
    hopCount, reviewRoundsTotal,
  });
}
function judgePass(ws, feature) {
  return dispatch(ws, { active_feature: feature, status: "PASS", agent_id: "code-reviewer", pending_notes: ["code-reviewer: PASS"] });
}

test("E8-E1 (E591, E615): full realistic chain — the judge's PASS emits exactly one record with the correct shape (version, no released_version, no qa_rounds, no visual_rounds)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-e2e-");
  const feature = "e8metrics-full-feat";
  seedTasksAndPackage(ws, { code: "E8METRICS", checked: 2, unchecked: 1, version: "9.9.1" });

  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature, { hopCount: 9, reviewRoundsTotal: 1 });
  assert.deepEqual(readMetricsLines(ws), [], "no record before the PASS");

  const res = await judgePass(ws, feature);
  assert.ok(!res.isError, `the judge's PASS must be accepted: ${res.content?.[0]?.text}`);

  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "exactly one metrics record must be appended");
  const record = lines[0];
  assert.equal(record.feature, feature);
  assert.equal(record.tickets, 2, "tickets counts only the 2 checked T-E8METRICS-* lines");
  assert.equal("qa_rounds" in record, false, "E435 — new records carry no qa_rounds");
  assert.equal(record.review_rounds, 1, "review_rounds read from prevState.review_rounds_total");
  assert.equal(record.hops, 9, "hops read from prevState.hop_count (AC5 — no new field)");
  assert.equal(record.one_pass, false, "one_pass is false — review_rounds was nonzero at some point");
  assert.equal(record.version, "9.9.1", "version read from package.json at emit time (E615)");
  assert.equal("released_version" in record, false, "E615 — new records carry no released_version");
  assert.ok(typeof record.ts === "string" && !Number.isNaN(Date.parse(record.ts)), "ts is a valid ISO-8601 timestamp");
  assert.equal(Object.keys(record).sort().join(","), "feature,hops,one_pass,review_rounds,tickets,ts,version", "record carries exactly the AC1 shape with version (E615), minus visual_rounds (E591), no stray keys");
});

test("E8-E2 (E591, E615): one_pass is true when the review prevState total is 0 (no visual term)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-onepass-");
  const feature = "e8onepass-feat";
  seedTasksAndPackage(ws, { code: "E8ONEPASS", checked: 1, version: "1.0.0" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature, { hopCount: 3, reviewRoundsTotal: 0 });
  await judgePass(ws, feature);
  const [record] = readMetricsLines(ws);
  assert.ok(record, "the judge's PASS emits a record (E615)");
  assert.equal(record.one_pass, true, "review total 0 at emit time -> one_pass true");
  assert.equal("qa_rounds" in record, false, "E435 — no qa_rounds field");
  assert.equal(record.review_rounds, 0);
  assert.equal("visual_rounds" in record, false, "E591 — no visual_rounds field");
});

test("E8-E3 (E615): NO emit on a write that is not the judge's PASS — pm's write after the PASS, even with next_role=\"pm\"", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-noemit-agent-");
  const feature = "e8-noemit-agent-feat";
  seedTasksAndPackage(ws, { code: "E8NOEMITAGENT" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: ws, activeFeature: feature, status: "PASS",
    completedTasks: [], pendingNotes: [], lastAgent: "code-reviewer",
    hopCount: 1, reviewRoundsTotal: 0,
  });
  const res = await dispatch(ws, {
    active_feature: feature, status: "In_Progress", agent_id: "pm",
    next_role: "pm", cut_approved: true,
  });
  assert.ok(!res.isError, `pm write must be accepted: ${res.content?.[0]?.text}`);
  assert.deepEqual(readMetricsLines(ws), [], "only the judge's PASS emits — a pm write never does");
});

test("E8-E4 (E615): NO emit on the judge's non-PASS writes (an In_Progress self-loop and a FAIL)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-noemit-nextrole-");
  const feature = "e8-noemit-nextrole-feat";
  seedTasksAndPackage(ws, { code: "E8NOEMITNEXTROLE" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature, { hopCount: 2 });
  let res = await dispatch(ws, { active_feature: feature, status: "In_Progress", agent_id: "code-reviewer", next_role: "pm" });
  assert.ok(!res.isError, `the judge's In_Progress self-loop must be accepted: ${res.content?.[0]?.text}`);
  res = await dispatch(ws, {
    active_feature: feature, status: "FAIL", agent_id: "code-reviewer",
    blocking_reason: "changes requested", next_role: "sr-engineer",
  });
  assert.deepEqual(readMetricsLines(ws), [], "status must be exactly PASS — any other judge write must not emit");
});

test("E8-E5 (SQLite, E615): the judge's PASS never emits, even though the write itself succeeds identically", async () => {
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
      workspacePath: dir, activeFeature: feature, status: "In_Progress",
      completedTasks: [], pendingNotes: [], lastAgent: "code-reviewer",
      hopCount: 2, reviewRoundsTotal: 0,
    });
    resetSession(dir);
    markStateRead(dir);
    const res = await UPDATE_STATE_ENTRY.run({
      workspace_path: dir, completed_tasks: [], pending_notes: ["code-reviewer: PASS"],
      active_feature: feature, status: "PASS", agent_id: "code-reviewer",
    });
    assert.ok(!res.isError, `SQLite-mode judge PASS must still be accepted: ${res.content?.[0]?.text}`);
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
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "1.0.0" }));
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature, { hopCount: 0 });
  const res = await judgePass(ws, feature);
  assert.ok(!res.isError, `the judge's PASS must succeed even though tasks.md is missing: ${res.content?.[0]?.text}`);
  assert.ok(!fs.existsSync(metricsPath(ws)), "the tickets-count read throws before the record is built — the ENTIRE emit is swallowed, not partially written");
});

test("E8-E7 (AC7/AC2, E615): a missing package.json degrades ONLY version to null — the rest of the record still emits", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-nopkg-");
  const feature = "e8nopkg-feat";
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E8NOPKG-01 done\n");
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature, { hopCount: 0 });
  const res = await judgePass(ws, feature);
  assert.ok(!res.isError, `the judge's PASS must succeed even though package.json is missing: ${res.content?.[0]?.text}`);
  const [record] = readMetricsLines(ws);
  assert.ok(record, "the record must still be emitted (only version degrades, per the inner try/catch)");
  assert.equal(record.version, null, "version is null when package.json is unreadable (AC7)");
  assert.equal("released_version" in record, false, "E615 — no released_version key");
  assert.equal(record.tickets, 1, "tickets still computed correctly from the present tasks.md");
});

test("E8-E8 (AC2): an unwritable metrics.jsonl (path occupied by a directory) never throws into the caller — the state write result is unaffected", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e8-unwritable-");
  const feature = "e8-unwritable-feat";
  seedTasksAndPackage(ws, { code: "E8UNWRITABLE" });
  fs.mkdirSync(metricsPath(ws), { recursive: true });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature, { hopCount: 0 });
  const res = await judgePass(ws, feature);
  assert.ok(!res.isError, `the PASS's ToolResult must be byte-identical whether or not the emit succeeds: ${res.content?.[0]?.text}`);
  assert.ok(fs.statSync(metricsPath(ws)).isDirectory(), "the occupied path is left untouched (the append failure is swallowed, not retried/recovered)");
});

test("E8-E9: emitFeatureMetrics never throws directly, regardless of inputs (defense in depth, unit-level)", () => {
  assert.doesNotThrow(() => emitFeatureMetrics({
    workspacePath: "/nonexistent/path/that/cannot/possibly/exist",
    feature: "whatever",
    reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0,
  }));
});

test("E12-D1 (AC7, E615): two judge PASS writes for the same feature+package.json version append exactly ONE metrics line", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e12-dedupe-samever-");
  const feature = "e12-dedupe-samever-feat";
  seedTasksAndPackage(ws, { code: "E12SAMEVER", checked: 1, version: "5.0.0" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);

  await seedJudge(storage, ws, feature);
  let res = await judgePass(ws, feature);
  assert.ok(!res.isError, `first PASS must be accepted: ${res.content?.[0]?.text}`);
  assert.equal(readMetricsLines(ws).length, 1, "first PASS appends exactly one record");

  await seedJudge(storage, ws, feature);
  res = await judgePass(ws, feature);
  assert.ok(!res.isError, `repeat PASS must still be ACCEPTED as a state write: ${res.content?.[0]?.text}`);
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "AC7 — the repeat PASS must NOT append a second line for the same (feature, version) pair");
  assert.equal(lines[0].version, "5.0.0");
});

test("E12-D2 (AC8, E615): changing package.json's version between two judge PASS writes for the same feature yields TWO lines", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e12-dedupe-newver-");
  const feature = "e12-dedupe-newver-feat";
  seedTasksAndPackage(ws, { code: "E12NEWVER", checked: 1, version: "1.0.0" });
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);

  await seedJudge(storage, ws, feature);
  await judgePass(ws, feature);
  assert.equal(readMetricsLines(ws).length, 1, "first PASS recorded");

  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "x", version: "1.0.1" }));
  await seedJudge(storage, ws, feature);
  const res = await judgePass(ws, feature);
  assert.ok(!res.isError, `second PASS must be accepted: ${res.content?.[0]?.text}`);
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 2, "AC8 — a new version for the same feature is NOT deduped, both lines survive");
  assert.deepEqual(lines.map((l) => l.version).sort(), ["1.0.0", "1.0.1"], "both distinct versions are present");
});

test("E12-D3 (AC10, E615): a pre-existing malformed line in .current/metrics.jsonl does not crash the dedupe read — the judge's PASS still succeeds and appends correctly", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e12-malformed-");
  const feature = "e12-malformed-feat";
  seedTasksAndPackage(ws, { code: "E12MALFORMED", checked: 1, version: "2.0.0" });
  fs.mkdirSync(path.dirname(metricsPath(ws)), { recursive: true });
  fs.writeFileSync(metricsPath(ws), "{not valid json at all\n");
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await seedJudge(storage, ws, feature);
  const res = await judgePass(ws, feature);
  assert.ok(!res.isError, `the PASS must succeed despite the pre-existing malformed line: ${res.content?.[0]?.text}`);
  const raw = fs.readFileSync(metricsPath(ws), "utf-8");
  assert.match(raw, /^\{not valid json at all$/m, "the malformed line is left untouched — append-only, no rewrite/truncate");
  const validLines = raw.split("\n").filter((l) => l.trim() !== "").filter((l) => {
    try { JSON.parse(l); return true; } catch { return false; }
  });
  assert.equal(validLines.length, 1, "AC10 — the malformed line is skipped (not counted as a dedupe match) and exactly one new well-formed record is appended");
  assert.equal(JSON.parse(validLines[0]).feature, feature);
});

test("E12-U1 (AC9, E615): version resolving to null is a REAL dedupe key, not a wildcard — a second null-version emit for the same feature is skipped", () => {
  const ws = mkWs("e12-nullkey-");
  const feature = "e12-nullkey-feat";
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E12NULLKEY-01 done\n");
  emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  let lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "first null-version emit appends");
  assert.ok("version" in lines[0] && lines[0].version === null, "the record carries version: null (E615)");

  emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  lines = readMetricsLines(ws);
  assert.equal(lines.length, 1, "AC9 — a second (feature, null) emit is deduped against the first, NOT treated as always-append");
});

test("E12-U2 (E615): two DIFFERENT features emitted with the SAME version never collide — dedupe key is the (feature, version) pair, not version alone", () => {
  const ws = mkWs("e12-crossfeat-");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "7.7.7" }));
  fs.writeFileSync(
    path.join(ws, "tasks.md"),
    "- [x] T-E12CROSSA-01 done\n- [x] T-E12CROSSB-01 done\n",
  );
  emitFeatureMetrics({ workspacePath: ws, feature: "e12-crossa-feat", reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  emitFeatureMetrics({ workspacePath: ws, feature: "e12-crossb-feat", reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 2, "both features' records are present — same version does not cause cross-feature deduping");
  assert.deepEqual(lines.map((l) => l.feature).sort(), ["e12-crossa-feat", "e12-crossb-feat"]);
  assert.ok(lines.every((l) => l.version === "7.7.7"), "both records carry version 7.7.7");
});

test("E12-U3 (AC10/AC11): metrics.jsonl unreadable mid-read (permissions error) fails OPEN — the dedupe falls back to appending rather than silently dropping a legitimate record", () => {
  const ws = mkWs("e12-failopen-");
  const feature = "e12-failopen-feat";
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "1.0.0" }));
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E12FAILOPEN-01 done\n");
  fs.mkdirSync(path.dirname(metricsPath(ws)), { recursive: true });
  fs.writeFileSync(
    metricsPath(ws),
    JSON.stringify({ feature: "some-other-feature", released_version: "1.0.0" }) + "\n",
  );
  fs.chmodSync(metricsPath(ws), 0o200);
  try {
    emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  } finally {
    fs.chmodSync(metricsPath(ws), 0o644);
  }
  const lines = readMetricsLines(ws);
  const own = lines.filter((l) => l.feature === feature);
  assert.equal(own.length, 1, "AC11 — the new record for this feature is appended, never silently dropped, whether the read failed open or succeeded normally");
});

test("E12-U4 (E615): an older line's released_version counts as its version for the (feature, version) key — no second line for the same pair", () => {
  const ws = mkWs("e12-oldline-");
  const feature = "e12-oldline-feat";
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "4.0.0" }));
  fs.writeFileSync(path.join(ws, "tasks.md"), "- [x] T-E12OLDLINE-01 done\n");
  fs.mkdirSync(path.dirname(metricsPath(ws)), { recursive: true });
  fs.writeFileSync(metricsPath(ws), JSON.stringify({ feature, released_version: "4.0.0" }) + "\n");
  emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  assert.equal(readMetricsLines(ws).length, 1, "the older line's released_version 4.0.0 matches version 4.0.0 — deduped");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ version: "4.0.1" }));
  emitFeatureMetrics({ workspacePath: ws, feature, reviewRoundsTotal: 0, visualRoundsTotal: 0, hops: 0 });
  const lines = readMetricsLines(ws);
  assert.equal(lines.length, 2, "a new version appends");
  assert.equal(lines[1].version, "4.0.1", "the new line carries version (E615)");
});

test("E8-D1: deriveTicketCode derives the leading alnum token before the first hyphen, uppercased", () => {
  assert.equal(deriveTicketCode("e8-success-telemetry"), "E8");
  assert.equal(deriveTicketCode("d10-release-engineer-git-stop-rule"), "D10");
  assert.equal(deriveTicketCode("nohyphenfeature"), "NOHYPHENFEATURE", "no hyphen -> the whole string, uppercased");
  assert.equal(deriveTicketCode(""), "", "empty string never throws, degrades to empty code");
  assert.equal(deriveTicketCode("A1-b-c"), "A1", "mixed-case token is uppercased");
});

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
      "[1,2,3]",
      "42",
    ].join("\n") + "\n",
  );
  const result = runSummarizer(file);
  assert.equal(result.status, 0, `summarizer must exit 0 even with malformed lines; stderr: ${result.stderr}`);
  assert.match(result.stdout, /good-feat/);
  assert.match(result.stdout, /features: 1/, "only the one well-formed record counts");
  assert.match(result.stdout, /skipped 3 malformed line\(s\)/, "3 malformed entries: bad JSON, array, and bare number (blank line is NOT malformed)");
});

test("E8-S5 (E615): summarizer reads version, taking an older line's released_version as its version", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e8-sum-ver-"));
  const file = path.join(dir, "metrics.jsonl");
  const records = [
    { ts: "2026-01-01T00:00:00.000Z", feature: "old-feat", tickets: 1, review_rounds: 0, hops: 2, one_pass: true, released_version: "1.0.0" },
    { ts: "2026-01-02T00:00:00.000Z", feature: "new-feat", tickets: 2, review_rounds: 0, hops: 3, one_pass: true, version: "2.0.0" },
  ];
  fs.writeFileSync(file, records.map((r) => JSON.stringify(r)).join("\n") + "\n");
  const result = runSummarizer(file);
  assert.equal(result.status, 0, `summarizer must exit 0; stderr: ${result.stderr}`);
  assert.match(result.stdout, /\bversion\b/, "the table has a version column");
  assert.doesNotMatch(result.stdout, /released_version/, "no released_version column (E615)");
  const row = (f) => result.stdout.split("\n").find((l) => l.includes(f)) ?? "";
  assert.match(row("old-feat"), /1\.0\.0/, "the older line's released_version shows as its version");
  assert.match(row("new-feat"), /2\.0\.0/, "the new line's version shows");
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
