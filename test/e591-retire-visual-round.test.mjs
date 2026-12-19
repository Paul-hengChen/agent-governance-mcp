// Coded by @qa-engineer
// Scenario tests for E591 (docs/tickets/E591.md, S1-S7; S8 is the `npm run check:agent-map` command scenario).
// Contract: since E435 nothing can tick the visual round, so the dead counter goes everywhere a client can see it:
// the VISUAL_ROUND_EXCEEDED gate and VISUAL_ROUND_CAP(_EXPORTED) leave the registry and the build (33 -> 32 gates);
// the handoff loses visual_round / visual_rounds_total (schema 17 -> 18, a drop-only migration); computeNewRound keeps
// the positional prev_visual_round slot but ignores it and returns no visual key; metrics and the summarizer drop the
// visual term; SQLite keeps its column unread at schema 2. Separately, tw_gate_stats counts fires recorded under the
// pre-E435 name NON_QA_COMPLETED_TASKS_REJECTED under its successor instead of as `unregistered`.
// Tests drive public surfaces only: dist exports, the TOOL_REGISTRY tools a client calls, on-disk files and the
// scripts/summarize-metrics.mjs command.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { GATE_REGISTRY, ALL_GATE_CODES, TRANSITION_GATE_CODES } from "../dist/gates/registry.js";
// Namespace import: VISUAL_ROUND_CAP_EXPORTED must be absent after the change, and a named import of a missing
// export would fail the whole file at link time.
import * as T from "../dist/tools/transitions.js";
import { CURRENT_VERSIONS, runMigrations } from "../dist/schema/versions.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { readHandoffState } from "../dist/tools/handoff-parse.js";
import { emitFeatureMetrics } from "../dist/tools/metrics.js";
import { computeGateStats } from "../dist/tools/gate-stats.js";

const SqliteHandoffStorage = (await import("../dist/tools/storage-sqlite.js").catch(() => ({}))).SqliteHandoffStorage;

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const GET = TOOL_REGISTRY.find((e) => e.name === "tw_get_state");
const STATS = TOOL_REGISTRY.find((e) => e.name === "tw_gate_stats");
const VISUAL_KEYS = ["visual_round", "visual_rounds_total"];
const text = (r) => r?.content?.[0]?.text ?? "";

function scratch(t, prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const hpath = (ws) => resolveCurrentLanePaths(ws).handoffPath;

function fresh(ws) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
}

// ---------------------------------------------------------------- S1

/** Every compiled file under dist/ plus every TypeScript source outside test/ and node_modules/. */
function sourceFiles() {
  const out = [];
  const walk = (dir, keep) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (["node_modules", "test", ".git", ".current"].includes(ent.name)) continue;
        walk(p, keep);
      } else if (keep(ent.name)) {
        out.push(p);
      }
    }
  };
  walk(path.join(ROOT, "dist"), (n) => n.endsWith(".js") || n.endsWith(".d.ts"));
  for (const dir of ["gates", "tools", "schema", "guards", "lib", "prompts", "transport"]) {
    if (fs.existsSync(path.join(ROOT, dir))) walk(path.join(ROOT, dir), (n) => n.endsWith(".ts"));
  }
  out.push(path.join(ROOT, "index.ts"));
  return out;
}

test("S1 — The code and the cap are gone", () => {
  // Why: a gate nothing can fire is a false promise in the registry, the retro tooling and the docs that read it.
  const codes = GATE_REGISTRY.map((g) => g.errorCode);
  assert.ok(!codes.includes("VISUAL_ROUND_EXCEEDED"), "no GATE_REGISTRY entry for VISUAL_ROUND_EXCEEDED");
  assert.ok(!ALL_GATE_CODES.includes("VISUAL_ROUND_EXCEEDED"), "not in ALL_GATE_CODES");
  assert.ok(!TRANSITION_GATE_CODES.includes("VISUAL_ROUND_EXCEEDED"), "not in TRANSITION_GATE_CODES");
  // E592 re-baseline (docs/tickets/E592.md S8): two more codes folded into their neighbours, 32 -> 30.
  // E612 re-baseline (docs/tickets/E612.md change 4): three codes leave with design-auditor, 30 -> 27.
  assert.equal(GATE_REGISTRY.length, 27, "GATE_REGISTRY goes from 33 to 32 entries (E591), then to 30 (E592), then to 27 (E612)");
  assert.equal("VISUAL_ROUND_CAP_EXPORTED" in T, false, "transitions no longer exports VISUAL_ROUND_CAP_EXPORTED");

  // The transition rejection union (tools/transitions.ts, TransitionRejection["error"]) has no such member.
  const transitionsSrc = fs.readFileSync(path.join(ROOT, "tools", "transitions.ts"), "utf-8");
  const union = transitionsSrc.match(/export interface TransitionRejection \{\s*error:\s*([\s\S]*?);\s*\n\s*attempted:/);
  assert.ok(union, "TransitionRejection error union located");
  assert.ok(!union[1].includes("VISUAL_ROUND_EXCEEDED"), "no union member VISUAL_ROUND_EXCEEDED");

  const hits = [];
  for (const f of sourceFiles()) {
    const src = fs.readFileSync(f, "utf-8");
    for (const token of ["VISUAL_ROUND_EXCEEDED", "VISUAL_ROUND_CAP"]) {
      if (src.includes(token)) hits.push(`${path.relative(ROOT, f)}: ${token}`);
    }
  }
  assert.deepEqual(hits, [], "no source or compiled file names the retired code or cap");
});

// ---------------------------------------------------------------- S2

// A schema 17 handoff as the pre-E591 writer emits it, both visual counters non-zero.
function v17Handoff() {
  return [
    "---", "schema_version: 17", 'active_feature: "e591-feat"', 'status: "In_Progress"',
    'last_updated: "2026-01-01T00:00:00.123Z"', 'last_agent: "sr-engineer"', "cut_approved: true",
    'scope_decision: "single-feature"', "sr_return_count: 1", "review_round: 1", "visual_round: 2", "hop_count: 3",
    "review_rounds_total: 2", "visual_rounds_total: 4", "---", "# Handoff State", "", "## Completed", "- (none)", "",
    "## Pending & Handoff Notes", "- seed", "", "---",
    "> System Note: Auto-generated by agent-governance-mcp. Do NOT edit manually.", "",
  ].join("\n");
}

test("S2 — A version-17 handoff migrates to 18 without the visual fields", async (t) => {
  // Why: a feature in flight when the server upgrades must keep every live counter; only the dead ones go.
  assert.equal(CURRENT_VERSIONS.handoff, 18, "the handoff schema is 18");

  // The v17 -> v18 step through the public runner: both keys dropped, nothing seeded, every other field kept.
  const v17 = {
    schema_version: 17, active_feature: "e591-feat", status: "In_Progress", last_updated: "2026-01-01T00:00:00.123Z",
    last_agent: "sr-engineer", cut_approved: true, scope_decision: "single-feature", sr_return_count: 1,
    review_round: 1, visual_round: 2, hop_count: 3, review_rounds_total: 2, visual_rounds_total: 4,
  };
  const m = runMigrations("handoff", v17);
  assert.deepEqual(m.applied, [18], "exactly the v17 -> v18 step runs");
  const { visual_round: _v, visual_rounds_total: _vt, ...kept } = v17;
  assert.deepEqual(m.payload, { ...kept, schema_version: 18 }, "only the two visual keys go; nothing is seeded");

  // The file read path: parsed state without the visual keys, other fields unchanged, the heal lands at 18.
  const ws = scratch(t, "e591-s2-");
  fs.mkdirSync(path.dirname(hpath(ws)), { recursive: true });
  fs.writeFileSync(hpath(ws), v17Handoff());
  fresh(ws);
  const s = new FileHandoffStorage().parse(ws);
  for (const k of VISUAL_KEYS) assert.ok(!(k in s), `${k} is absent from the parsed state`);
  assert.equal(s.active_feature, "e591-feat");
  assert.equal(s.status, "In_Progress");
  assert.equal(s.last_agent, "sr-engineer");
  assert.equal(s.cut_approved, true);
  assert.equal(s.scope_decision, "single-feature");
  assert.equal(s.sr_return_count, 1);
  assert.equal(s.review_round, 1);
  assert.equal(s.hop_count, 3);
  assert.equal(s.review_rounds_total, 2);
  assert.deepEqual(s.pending_notes, ["seed"]);

  const read = JSON.parse(readHandoffState(ws));
  for (const k of VISUAL_KEYS) assert.ok(!(k in read), `${k} is absent from the tw_get_state read`);
  let disk = "";
  for (let i = 0; i < 100; i++) {
    disk = fs.readFileSync(hpath(ws), "utf-8");
    if (/^schema_version: 18$/m.test(disk)) break;
    await new Promise((res) => setTimeout(res, 10));
  }
  assert.match(disk, /^schema_version: 18$/m, "the heal write lands the file at 18");
  assert.doesNotMatch(disk, /^visual_rounds?(_total)?:/m, "the healed file carries no visual key");
  assert.match(disk, /^review_rounds_total: 2$/m, "kept counters survive the heal");
});

// ---------------------------------------------------------------- S3

test("S3 — New writes and reads carry no visual fields", async (t) => {
  // Why: a new write must not reintroduce the dead fields, or the schema bump means nothing.
  const ws = scratch(t, "e591-s3-");
  fresh(ws);
  const w = await UPD.run({
    workspace_path: ws, active_feature: "e591-s3", status: "In_Progress", agent_id: "pm",
    completed_tasks: [], pending_notes: ["seed"],
  });
  assert.ok(!text(w).startsWith("⛔"), `write accepted: ${text(w)}`);
  const raw = fs.readFileSync(hpath(ws), "utf-8");
  assert.match(raw, /^schema_version: 18$/m, "the file is stamped schema_version: 18");
  assert.doesNotMatch(raw, /visual_round/, "the file has no visual_round or visual_rounds_total");

  fresh(ws);
  const r = await GET.run({ workspace_path: ws });
  const state = JSON.parse(text(r));
  assert.equal(state.exists, true);
  for (const k of VISUAL_KEYS) assert.ok(!(k in state), `tw_get_state returns no ${k}`);
});

// ---------------------------------------------------------------- S4

test("S4 — The ignored positional slot keeps the other counters right", () => {
  // Why: R16 keeps the prev_visual_round slot so no positional caller shifts; it must be ignored, and the counters
  // after it must come out exactly as before. The trailing ninth argument (the deleted prev_visual_rounds_total) is
  // still passed, as an old caller would; JavaScript ignores it.
  const cases = [
    // code-reviewer FAIL after sr-engineer: review ticks, hop ticks, total ticks.
    [[1, 5, { agent: "code-reviewer", status: "FAIL" }, { agent: "sr-engineer", status: "In_Progress" }, [], 3, false, 2, 7],
      { review_round: 2, hop_count: 4, review_rounds_total: 3 }],
    // pm re-entry resets review_round; totals carry.
    [[3, 6, { agent: "pm", status: "In_Progress" }, { agent: "code-reviewer", status: "FAIL" }, [], 9, false, 3, 2],
      { review_round: 0, hop_count: 10, review_rounds_total: 3 }],
    // a note that once ticked the visual round changes nothing now; same agent, no hop.
    [[2, 4, { agent: "sr-engineer", status: "In_Progress" }, { agent: "sr-engineer", status: "In_Progress" }, ["visual_fail: pixel"], 5, false, 1, 4],
      { review_round: 2, hop_count: 5, review_rounds_total: 1 }],
    // feature change resets hop and total bases.
    // E615: the prior writer is the judge's PASS (release-engineer is no longer a writer).
    [[0, 2, { agent: "pm", status: "In_Progress" }, { agent: "code-reviewer", status: "PASS" }, [], 12, true, 4, 1],
      { review_round: 0, hop_count: 1, review_rounds_total: 0 }],
  ];
  for (const [args, want] of cases) {
    const got = T.computeNewRound(...args);
    assert.deepEqual(got, want, `computeNewRound(${JSON.stringify(args)})`);
    for (const k of VISUAL_KEYS) assert.ok(!(k in got), `no ${k} in the result`);
  }
});

// ---------------------------------------------------------------- S5

test("S5 — Metrics drop the visual term", (t) => {
  // Why: one_pass must mean "no rework" from the counters that can still move; an old record's visual_rounds is
  // history, read without error and without a visual mean.
  const ws = scratch(t, "e591-s5-");
  fs.writeFileSync(path.join(ws, "tasks.md"), "# Tasks\n\n- [x] T-E591X-01 done\n");
  fs.writeFileSync(path.join(ws, "package.json"), JSON.stringify({ name: "x", version: "9.9.9" }));
  const file = resolveCurrentLanePaths(ws).metricsPath;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const old = { ts: "2026-01-01T00:00:00.000Z", feature: "e590x-old", tickets: 1, review_rounds: 1, visual_rounds: 3, hops: 4, one_pass: false, released_version: "1.0.0" };
  fs.writeFileSync(file, JSON.stringify(old) + "\n");

  emitFeatureMetrics({ workspacePath: ws, feature: "e591x-new", reviewRoundsTotal: 0, hops: 5 });
  const lines = fs.readFileSync(file, "utf-8").split("\n").filter((l) => l.trim() !== "");
  assert.equal(lines.length, 2, "the new record is appended beside the old one");
  const rec = JSON.parse(lines[1]);
  assert.equal(rec.feature, "e591x-new");
  assert.ok(!("visual_rounds" in rec), "the new record has no visual_rounds key");
  assert.equal(rec.review_rounds, 0);
  assert.equal(rec.one_pass, true, "zero review rework is one pass");
  assert.equal(rec.version, "9.9.9", "E615: the record carries version");
  assert.ok(!("released_version" in rec), "E615: the record carries no released_version");

  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "summarize-metrics.mjs"), file], { encoding: "utf-8" });
  assert.equal(r.status, 0, `summarize-metrics exits 0: ${r.stderr}`);
  assert.match(r.stdout, /aggregate — features: 2/, "both records are summarized");
  assert.match(r.stdout, /mean rounds: review 0\.50/, "the review mean is still printed");
  assert.doesNotMatch(r.stdout, /visual/i, "no visual column, legend term or mean is printed");
});

// ---------------------------------------------------------------- S6

test("S6 — The old name counts under the new name", async (t) => {
  // Why: a renamed live gate must not look dead (or unknown) to the gate retro; a retired code still is unknown.
  const ws = scratch(t, "e591-s6-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const ev = (ts, error_code) => JSON.stringify({ ts, gate: "orchestrator", error_code, agent_id: "qa-engineer", feature: "f1" });
  fs.writeFileSync(path.join(ws, ".current", "telemetry.jsonl"), [
    ev("2026-07-16T01:00:00.000Z", "NON_QA_COMPLETED_TASKS_REJECTED"),
    ev("2026-07-16T01:00:01.000Z", "NON_QA_COMPLETED_TASKS_REJECTED"),
    ev("2026-07-16T01:00:02.000Z", "NON_JUDGE_COMPLETED_TASKS_REJECTED"),
    ev("2026-07-16T01:00:03.000Z", "VISUAL_ROUND_EXCEEDED"),
  ].join("\n") + "\n");

  const viaTool = JSON.parse(text(await STATS.run({ workspace_path: ws })));
  for (const report of [viaTool, computeGateStats(ws)]) {
    const nj = report.fired.find((f) => f.error_code === "NON_JUDGE_COMPLETED_TASKS_REJECTED");
    assert.ok(nj, "NON_JUDGE_COMPLETED_TASKS_REJECTED is a fired registry code");
    assert.equal(nj.fires, 3, "two old-name fires plus one new-name fire");
    const unreg = report.unregistered.map((u) => u.error_code);
    assert.ok(!unreg.includes("NON_QA_COMPLETED_TASKS_REJECTED"), "the old name is not unregistered");
    assert.deepEqual(unreg, ["VISUAL_ROUND_EXCEEDED"], "the retired visual code stays unregistered");
    assert.equal(report.fired.length + report.zero_fire.length, GATE_REGISTRY.length, "full-registry coverage holds");
  }
});

// ---------------------------------------------------------------- S7

test("S7 — SQLite mode is unaffected", async (t) => {
  // Why: R17 keeps the SQLite column (dropping it would need a SQLite schema bump); it is simply never read.
  if (!SqliteHandoffStorage) return t.skip("better-sqlite3 not installed");
  assert.equal(CURRENT_VERSIONS.sqlite, 2, "the SQLite schema stays 2");
  const dir = scratch(t, "e591-s7-");
  const dbPath = path.join(dir, "agc.db");
  const storage = new SqliteHandoffStorage(dbPath);
  try {
    // The positional form with a non-zero value in the visualRound slot (kept, ignored).
    await storage.writeState(dir, "e591-sql", "In_Progress", [], ["seed"], undefined, "pm", 0, undefined, 1, 4);
    const s = storage.parse(dir);
    assert.ok(s, "the round trip returns a state");
    assert.equal(s.active_feature, "e591-sql");
    assert.equal(s.review_round, 1);
    for (const k of VISUAL_KEYS) assert.ok(!(k in s), `the returned state has no ${k}`);
  } finally {
    try { storage.close(); } catch {}
  }
  const Database = (await import("better-sqlite3")).default;
  const db = new Database(dbPath, { readonly: true });
  try {
    const cols = db.prepare("PRAGMA table_info(handoff_state)").all().map((c) => c.name);
    assert.ok(cols.includes("visual_round"), "the visual_round column is still in the table");
  } finally {
    db.close();
  }
});
