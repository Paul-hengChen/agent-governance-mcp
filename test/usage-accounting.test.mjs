// Coded by @qa-engineer
// Tests for specs/d2-server-brake-accounting.md: the token-usage sidecar
// (tools/usage-accounting.ts), the brake's second breaker next to hop_count, and
// its SubagentStop writer (bin/agent-governance-usage-hook.mjs). The append is
// best-effort, lock-free and never throws, outside the mutating-tool contract.
// Pins the pure module, the opt-in hook end to end and crash survival.
// Spec-to-test map: specs/e260h-comment-rationale.md (test/usage-accounting.test.mjs).
// E182 — runHook's spawn timeout: default HOOK_TIMEOUT_MS = 20000 (was a fixed 5000 that a
// hook spawn exceeded under concurrent-lane load, killing the child so `status` was null),
// overridable with AGC_USAGE_HOOK_TEST_TIMEOUT_MS (a non-numeric or non-positive value falls
// back to the default). Always finite, so a genuinely hung hook still fails. 20000 matches the
// ceiling test/teamwork-lite.test.mjs's spawnAndAwait uses.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import {
  usagePath,
  appendUsageRecord,
  sumUsageForFeature,
} from "../dist/tools/usage-accounting.js";
// tools/usage-accounting.ts's OWN usagePath() is deliberately UNFLIPPED —
// spec Out of Scope: "tw_gate_stats / tools/usage-accounting.ts cross-lane-
// directory aggregation" is a separate ticket (e123c). But the usage HOOK
// (bin/agent-governance-usage-hook.mjs) reads active_feature FROM handoff.md
// via resolveCurrentLanePaths (a sanctioned L3 caller, spec AC1) — so a raw
// handoff.md fixture the hook is meant to read must be seeded at the LANE
// path, not the flat one.
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const HOOK_SCRIPT = path.join(ROOT, "bin", "agent-governance-usage-hook.mjs");

function mkWs(prefix = "usage-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// appendUsageRecord's write target moved from the flat
// usagePath(ws) to the CURRENT LANE's usage.jsonl (resolveCurrentLanePaths).
// readUsageLines is this file's own test-helper "what did the writer just
// produce" reader, so it must read from the same place the writer now
// targets — never the (now-unwritten) flat path (e123c, AC7).
function currentUsagePath(ws) {
  return resolveCurrentLanePaths(ws).usagePath;
}

function readUsageLines(ws) {
  const p = currentUsagePath(ws);
  if (!fs.existsSync(p)) return [];
  return fs
    .readFileSync(p, "utf-8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

// ============================================================================
// usagePath
// ============================================================================

test("t-usagepath: usagePath resolves to <ws>/.current/usage.jsonl", () => {
  assert.equal(usagePath("/tmp/some-ws"), path.join("/tmp/some-ws", ".current", "usage.jsonl"));
});

// ============================================================================
// appendUsageRecord: durable, best-effort append (AC-5)
// ============================================================================

test("t-append-creates-file: appendUsageRecord creates .current/usage.jsonl and writes one JSON line", () => {
  const ws = mkWs();
  appendUsageRecord(ws, {
    ts: "2026-07-10T00:00:00.000Z",
    feature: "feat-a",
    dispatch: "sr-engineer",
    usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  });
  const lines = readUsageLines(ws);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].feature, "feat-a");
  assert.equal(lines[0].dispatch, "sr-engineer");
  assert.deepEqual(lines[0].usage, { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 });
});

test("t-append-creates-current-dir: appendUsageRecord creates .current/ if missing entirely", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "usage-nodir-"));
  // Note: no .current/ dir created (unlike mkWs).
  assert.equal(fs.existsSync(path.join(ws, ".current")), false);
  appendUsageRecord(ws, {
    ts: "2026-07-10T00:00:00.000Z",
    feature: "feat-b",
    dispatch: "qa-engineer",
    usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  });
  assert.ok(fs.existsSync(currentUsagePath(ws)), "the current lane's usage.jsonl must exist after appendUsageRecord creates the dir");
});

test("t-append-appends-not-truncates: multiple appendUsageRecord calls accumulate lines, never truncate", () => {
  const ws = mkWs();
  for (let i = 0; i < 5; i++) {
    appendUsageRecord(ws, {
      ts: `2026-07-10T00:00:0${i}.000Z`,
      feature: "feat-c",
      dispatch: "sr-engineer",
      usage: { input_tokens: i, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    });
  }
  assert.equal(readUsageLines(ws).length, 5);
});

test("t-append-never-throws: appendUsageRecord swallows a write failure instead of throwing (best-effort, D3 discipline)", () => {
  // Point workspacePath at a location where ".current" cannot be created —
  // a FILE (not a directory) already occupies that path segment.
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "usage-blocked-"));
  fs.writeFileSync(path.join(ws, ".current"), "i am a file, not a directory");
  assert.doesNotThrow(() => {
    appendUsageRecord(ws, {
      ts: "2026-07-10T00:00:00.000Z",
      feature: "feat-d",
      dispatch: "sr-engineer",
      usage: { input_tokens: 1, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    });
  }, "an fs failure inside appendUsageRecord must be swallowed, never thrown");
});

// ============================================================================
// appendUsageRecord's write target is the CURRENT LANE's usage.jsonl —
// never the flat path — even on a workspace whose checked-out branch names
// a real lane (not just the no-.git PRIMARY_LANE fallback every other test
// above exercises) (AC7, e123c).
// ============================================================================

test("AC7: on a workspace checked out to feat/e123c-cross-lane-aggregation, appendUsageRecord writes to .current/e123c/usage.jsonl — never .current/usage.jsonl", () => {
  const ws = mkWs();
  fs.mkdirSync(path.join(ws, ".git"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e123c-cross-lane-aggregation\n");

  appendUsageRecord(ws, {
    ts: "2026-09-24T00:00:00.000Z",
    feature: "e123c-cross-lane-aggregation",
    dispatch: "qa-engineer",
    usage: { input_tokens: 7, output_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  });

  const expectedLanePath = path.join(ws, ".current", "e123c", "usage.jsonl");
  assert.equal(resolveCurrentLanePaths(ws).usagePath, expectedLanePath, "sanity: the branch resolves to lane 'e123c'");
  assert.ok(fs.existsSync(expectedLanePath), "appendUsageRecord must write to the current lane's usage.jsonl");
  assert.equal(fs.existsSync(usagePath(ws)), false, "appendUsageRecord must NEVER write to the flat legacy path (usagePath()) any more");
});

// ============================================================================
// sumUsageForFeature: feature-scoped running total (AC-5, DR-5)
// ============================================================================

test("t-sum-absent-file: sumUsageForFeature returns 0 when usage.jsonl does not exist (hook not wired / no dispatches yet)", () => {
  const ws = mkWs();
  assert.equal(sumUsageForFeature(ws, "any-feature"), 0);
});

test("t-sum-feature-scoped: sumUsageForFeature sums ONLY lines matching the given feature (DR-5)", () => {
  const ws = mkWs();
  appendUsageRecord(ws, { ts: "t1", feature: "feat-x", dispatch: "sr-engineer", usage: { input_tokens: 100, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  appendUsageRecord(ws, { ts: "t2", feature: "feat-y", dispatch: "sr-engineer", usage: { input_tokens: 9999, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  appendUsageRecord(ws, { ts: "t3", feature: "feat-x", dispatch: "qa-engineer", usage: { input_tokens: 50, output_tokens: 25, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  assert.equal(sumUsageForFeature(ws, "feat-x"), 175, "must sum only feat-x lines (100 + 50 + 25), ignoring feat-y's 9999");
  assert.equal(sumUsageForFeature(ws, "feat-y"), 9999, "feat-y's own total must be independent");
  assert.equal(sumUsageForFeature(ws, "feat-z"), 0, "an unrecorded feature sums to 0");
});

test("t-sum-all-four-usage-keys: sumUsageForFeature sums all 4 canonical usage.* fields", () => {
  const ws = mkWs();
  appendUsageRecord(ws, {
    ts: "t1",
    feature: "feat-sum4",
    dispatch: "sr-engineer",
    usage: { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 30, cache_creation_input_tokens: 40 },
  });
  assert.equal(sumUsageForFeature(ws, "feat-sum4"), 100);
});

test("t-sum-skips-malformed-lines: sumUsageForFeature skips torn/unparseable lines without throwing", () => {
  const ws = mkWs();
  appendUsageRecord(ws, { ts: "t1", feature: "feat-torn", dispatch: "sr-engineer", usage: { input_tokens: 10, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  // Simulate a torn concurrent-append line: append a raw, malformed fragment.
  fs.appendFileSync(usagePath(ws), '{"ts":"t2","feature":"feat-to\n', "utf-8");
  appendUsageRecord(ws, { ts: "t3", feature: "feat-torn", dispatch: "sr-engineer", usage: { input_tokens: 5, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  assert.doesNotThrow(() => sumUsageForFeature(ws, "feat-torn"));
  assert.equal(sumUsageForFeature(ws, "feat-torn"), 15, "torn line must be skipped; the two well-formed records still sum");
});

test("t-sum-ignores-non-numeric-usage-values: non-numeric usage.* fields contribute 0, never NaN/throw", () => {
  const ws = mkWs();
  fs.appendFileSync(
    usagePath(ws),
    JSON.stringify({ ts: "t1", feature: "feat-badval", dispatch: "sr-engineer", usage: { input_tokens: "not-a-number", output_tokens: 10, cache_read_input_tokens: null, cache_creation_input_tokens: undefined } }) + "\n",
    "utf-8",
  );
  const total = sumUsageForFeature(ws, "feat-badval");
  assert.equal(total, 10, "only the well-formed numeric field (output_tokens: 10) contributes; malformed fields default to 0");
  assert.ok(Number.isFinite(total), "total must never be NaN");
});

test("t-sum-missing-usage-object: a record with no usage object at all contributes 0, does not throw", () => {
  const ws = mkWs();
  fs.appendFileSync(usagePath(ws), JSON.stringify({ ts: "t1", feature: "feat-nousage", dispatch: "sr-engineer" }) + "\n", "utf-8");
  assert.equal(sumUsageForFeature(ws, "feat-nousage"), 0);
});

test("t-sum-empty-file: sumUsageForFeature returns 0 for a zero-byte usage.jsonl", () => {
  const ws = mkWs();
  fs.writeFileSync(usagePath(ws), "", "utf-8");
  assert.equal(sumUsageForFeature(ws, "anything"), 0);
});

// ============================================================================
// sumUsageForFeature reads live, history and flat sidecars exactly as
// tw_gate_stats does, with the same dedup: a live-vs-history duplicate and a
// half-merged flat file are skipped, a distinct-lane history copy is not.
// ============================================================================

function usageRecordLine(feature, tokens) {
  return JSON.stringify({
    ts: "2026-09-01T00:00:00.000Z",
    feature,
    dispatch: "sr-engineer",
    usage: { input_tokens: tokens, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  });
}

test("AC6: sumUsageForFeature aggregates across live/history/flat with the same content-based dedup rule as tw_gate_stats", () => {
  const ws = mkWs();
  const laneALine1 = usageRecordLine("f1", 100); // also flat's + laneA-history's content
  const laneALine2 = usageRecordLine("f1", 50);
  const laneBHistoryLine = usageRecordLine("f1", 25);
  const otherFeatureLine = usageRecordLine("f2", 9999); // must never contribute to sumUsageForFeature(ws, "f1")

  // Live lane "laneA": two records (150 total for f1).
  fs.mkdirSync(path.join(ws, ".current", "laneA"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", "laneA", "usage.jsonl"), `${laneALine1}\n${laneALine2}\n${otherFeatureLine}\n`);

  // Closed history, SAME lane name "laneA": bytes identical to/a prefix of
  // the live copy above (a mid-move artifact) — must be skipped, not summed.
  fs.mkdirSync(path.join(ws, ".current", "history", "2026-09", "laneA"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", "history", "2026-09", "laneA", "usage.jsonl"), `${laneALine1}\n`);

  // Closed history, DISTINCT lane name "laneB": no live counterpart, so it
  // is never a candidate for the live-vs-history skip — always counted.
  fs.mkdirSync(path.join(ws, ".current", "history", "2026-09", "laneB"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", "history", "2026-09", "laneB", "usage.jsonl"), `${laneBHistoryLine}\n`);

  // Flat: bytes are a PREFIX of the live laneA copy (an interrupted
  // flat->lane merge that died before unlinking the flat source) — skipped.
  fs.writeFileSync(usagePath(ws), `${laneALine1}\n`);

  const total = sumUsageForFeature(ws, "f1");
  assert.equal(
    total,
    175,
    "150 (live laneA, both f1 records) + 25 (history laneB, distinct lane, never skipped) = 175; " +
      "history laneA (identical-to-live) and flat (prefix-of-live) must each be counted exactly once, via their authority copy, never twice, never dropped",
  );
  // laneA's live copy legitimately also carries an f2 record (present to
  // prove sumUsageForFeature filters by feature WITHIN a counted source,
  // not just across sources) — it must count toward f2, not f1.
  assert.equal(sumUsageForFeature(ws, "f2"), 9999, "f2's own record, inside the counted live laneA copy, must be summed under its own feature key");
});

// ============================================================================
// usage.jsonl vs telemetry.jsonl: disjoint key sets (AC-7)
// ============================================================================

test("t-ac7-disjoint-keys: a usage.jsonl record's key set is disjoint from telemetry.jsonl's documented shape", () => {
  const ws = mkWs();
  appendUsageRecord(ws, {
    ts: "2026-07-10T00:00:00.000Z",
    feature: "feat-ac7",
    dispatch: "sr-engineer",
    usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  });
  const [record] = readUsageLines(ws);
  const usageKeys = new Set(Object.keys(record));
  // telemetry.jsonl's documented shape (tools/telemetry.ts / D3 spec):
  // { ts, gate, error_code, agent_id, feature }.
  const telemetryOnlyKeys = ["gate", "error_code", "agent_id"];
  for (const k of telemetryOnlyKeys) {
    assert.ok(!usageKeys.has(k), `usage.jsonl record must not carry telemetry-only key "${k}"`);
  }
  assert.ok(usageKeys.has("dispatch"), "usage.jsonl record must carry its own distinguishing key 'dispatch', absent from telemetry.jsonl");
  assert.deepEqual([...usageKeys].sort(), ["dispatch", "feature", "ts", "usage"].sort());
});

test("t-ac7-separate-files: usage.jsonl and telemetry.jsonl are two distinct files, never conflated", () => {
  const ws = mkWs();
  appendUsageRecord(ws, { ts: "t1", feature: "f", dispatch: "sr-engineer", usage: { input_tokens: 1, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  assert.notEqual(currentUsagePath(ws), path.join(path.dirname(currentUsagePath(ws)), "telemetry.jsonl"));
  assert.ok(fs.existsSync(currentUsagePath(ws)));
  assert.equal(fs.existsSync(path.join(path.dirname(currentUsagePath(ws)), "telemetry.jsonl")), false, "writing a usage record must not create/touch telemetry.jsonl");
  assert.equal(fs.existsSync(path.join(ws, ".current", "telemetry.jsonl")), false, "the flat telemetry.jsonl must also remain untouched");
});

// ============================================================================
// Crash/compaction: a fresh read (no in-memory total) reconstructs the
// feature-scoped token total purely from disk (AC-4)
// ============================================================================

test("t-crash-reconstruct: N independent appendUsageRecord calls (simulating N separate dispatch processes) sum correctly on a completely fresh read", () => {
  const ws = mkWs();
  // Each call here is independent — no shared in-memory accumulator is ever
  // threaded between them, exactly as if each were a separate coordinator
  // dispatch's PostToolUse hook invocation (a fresh node process in reality).
  const perDispatch = [1000, 2500, 750, 4200, 300];
  for (const n of perDispatch) {
    appendUsageRecord(ws, {
      ts: new Date().toISOString(),
      feature: "crash-recon-feat",
      dispatch: "sr-engineer",
      usage: { input_tokens: n, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    });
  }
  const expected = perDispatch.reduce((a, b) => a + b, 0);
  // The "coordinator" reconstructing after a crash/compaction calls
  // sumUsageForFeature fresh — it holds no running total of its own.
  assert.equal(sumUsageForFeature(ws, "crash-recon-feat"), expected);
});

test("t-crash-reconstruct-mixed-features: reconstruction stays feature-scoped even when other features interleave in the same file", () => {
  const ws = mkWs();
  appendUsageRecord(ws, { ts: "t1", feature: "feat-alpha", dispatch: "sr-engineer", usage: { input_tokens: 100, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  appendUsageRecord(ws, { ts: "t2", feature: "feat-beta", dispatch: "qa-engineer", usage: { input_tokens: 200, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  appendUsageRecord(ws, { ts: "t3", feature: "feat-alpha", dispatch: "code-reviewer", usage: { input_tokens: 300, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  appendUsageRecord(ws, { ts: "t4", feature: "feat-beta", dispatch: "sr-engineer", usage: { input_tokens: 400, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } });
  assert.equal(sumUsageForFeature(ws, "feat-alpha"), 400, "feat-alpha's crash-time total must reconstruct to exactly its own lines' sum");
  assert.equal(sumUsageForFeature(ws, "feat-beta"), 600, "feat-beta's crash-time total must reconstruct independently");
});

// ============================================================================
// Opt-in hook contract: bin/agent-governance-usage-hook.mjs (AC-9, E630)
// E630 (R26, R29): the hook records only on hook_event_name "SubagentStop".
// It reads the finished subagent's transcript (agent_transcript_path, JSONL)
// and sums each reply's message.usage once per message.id; a background Agent
// dispatch carries no usage in a PostToolUse tool_response, so PostToolUse
// writes nothing (an old PostToolUse registration must not double-count).
// ============================================================================

const HOOK_TIMEOUT_MS = (() => {
  const n = Number(process.env.AGC_USAGE_HOOK_TEST_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : 20000;
})();

function runHook(payload, { cwd, timeoutMs = HOOK_TIMEOUT_MS } = {}) {
  const result = spawnSync(process.execPath, [HOOK_SCRIPT], {
    input: typeof payload === "string" ? payload : JSON.stringify(payload),
    encoding: "utf-8",
    timeout: timeoutMs,
    env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
  });
  return result;
}

function writeConfig(ws, config) {
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config), "utf-8");
}

function seedLaneHandoff(ws, feature) {
  const laneHandoffPath = resolveCurrentLanePaths(ws).handoffPath;
  fs.mkdirSync(path.dirname(laneHandoffPath), { recursive: true });
  fs.writeFileSync(
    laneHandoffPath,
    `---\nschema_version: 9\nactive_feature: "${feature}"\nstatus: "In_Progress"\nlast_updated: "2026-12-21T00:00:00.000Z"\n---\n# Handoff\n`,
  );
}

// A subagent transcript the way Claude Code writes it today (the hooks
// reference does not document the line format, R26): JSONL, one object per
// line; assistant lines carry message.id and message.usage, and one reply
// spans several lines that repeat the same id and usage. Written OUTSIDE the
// workspace, as Claude Code keeps transcripts under its own projects directory.
function writeTranscript(lines) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "usage-transcript-"));
  const p = path.join(dir, "agent-transcript.jsonl");
  fs.writeFileSync(p, lines.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n") + "\n", "utf-8");
  return p;
}

function assistantLine(id, usage) {
  const message = { role: "assistant", model: "claude-x", content: [{ type: "text", text: "..." }], usage };
  if (id !== undefined) message.id = id;
  return { type: "assistant", message };
}

function subagentStop(ws, transcriptPath, agentType = "sr-engineer", extra = {}) {
  return {
    session_id: "sess-1",
    transcript_path: path.join(os.tmpdir(), "parent-session.jsonl"),
    cwd: ws,
    hook_event_name: "SubagentStop",
    stop_hook_active: false,
    agent_id: "agent-123",
    agent_type: agentType,
    agent_transcript_path: transcriptPath,
    ...extra,
  };
}

const ONE_REPLY_USAGE = { input_tokens: 1234, output_tokens: 567, cache_read_input_tokens: 10, cache_creation_input_tokens: 5 };
function oneReplyTranscript(usage = ONE_REPLY_USAGE) {
  return writeTranscript([
    { type: "user", message: { role: "user", content: "brief" } },
    assistantLine("msg_only", usage),
  ]);
}

function assertNoLine(ws, label) {
  assert.equal(fs.existsSync(currentUsagePath(ws)), false, `${label}: must write nothing to the lane's usage.jsonl`);
  assert.equal(fs.existsSync(usagePath(ws)), false, `${label}: must write nothing to the flat usage.jsonl either`);
}

test("t-hook-noop-no-config-file: no .config.json at all -> hook writes nothing, exits 0 (AC-9)", () => {
  const ws = mkWs();
  const result = runHook(subagentStop(ws, oneReplyTranscript()), { cwd: ws });
  assert.equal(result.status, 0, `hook must always exit 0; stderr: ${result.stderr}`);
  assertNoLine(ws, "no .config.json (absent tokenBudgetPerFeature)");
});

test("t-hook-noop-config-without-budget-key: .config.json present but tokenBudgetPerFeature key absent -> no sidecar write (AC-9)", () => {
  const ws = mkWs();
  writeConfig(ws, { taskPaths: ["tasks.md"] });
  const result = runHook(subagentStop(ws, oneReplyTranscript()), { cwd: ws });
  assert.equal(result.status, 0);
  assertNoLine(ws, "absent tokenBudgetPerFeature key (AC-9)");
});

for (const badBudget of [0, -100, NaN, Infinity, "500000"]) {
  test(`t-hook-noop-invalid-budget-${String(badBudget)}: tokenBudgetPerFeature=${String(badBudget)} (non-positive/non-finite/non-numeric) -> no sidecar write`, () => {
    const ws = mkWs();
    // NaN/Infinity don't survive JSON.stringify as themselves; write raw JSON text directly to exercise the exact on-disk shape.
    const raw = typeof badBudget === "string"
      ? JSON.stringify({ tokenBudgetPerFeature: badBudget })
      : `{"tokenBudgetPerFeature": ${Number.isFinite(badBudget) ? badBudget : (Number.isNaN(badBudget) ? "null" : '"Infinity"')}}`;
    fs.writeFileSync(path.join(ws, ".current", ".config.json"), raw, "utf-8");
    const result = runHook(subagentStop(ws, oneReplyTranscript()), { cwd: ws });
    assert.equal(result.status, 0);
    assertNoLine(ws, `budget=${String(badBudget)} must not arm the sidecar (AC-9)`);
  });
}

test("t-hook-noop-malformed-config-json: malformed .config.json (unparseable) -> no-op, no throw, exit 0", () => {
  const ws = mkWs();
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), "{ this is not valid json", "utf-8");
  const result = runHook(subagentStop(ws, oneReplyTranscript()), { cwd: ws });
  assert.equal(result.status, 0, "malformed config must not crash the hook (best-effort, never-throw discipline)");
  assertNoLine(ws, "malformed config");
});

test("t-hook-noop-wrong-event-name: hook_event_name other than SubagentStop -> no-op even with a valid opt-in config and transcript (R29)", () => {
  // Replaces t-hook-noop-wrong-tool-name: R31 drops the tool matcher, so the
  // event name is now the only selector.
  for (const event of ["Stop", "PreToolUse", "SessionStart", undefined]) {
    const ws = mkWs();
    writeConfig(ws, { tokenBudgetPerFeature: 500000 });
    const payload = subagentStop(ws, oneReplyTranscript(), "sr-engineer", { hook_event_name: event });
    const result = runHook(payload, { cwd: ws });
    assert.equal(result.status, 0, `${String(event)}: hook must exit 0; stderr: ${result.stderr}`);
    assertNoLine(ws, `hook_event_name=${String(event)}`);
  }
});

test("t-hook-noop-no-current-dir: workspace has no .current/ at all -> no-op (unmanaged workspace)", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "usage-unmanaged-"));
  const result = runHook(subagentStop(ws, oneReplyTranscript()), { cwd: ws });
  assert.equal(result.status, 0);
  assert.equal(fs.existsSync(path.join(ws, ".current")), false, "an unmanaged workspace must not gain a .current/ dir just from the hook running");
});

test("t-hook-noop-malformed-stdin: unparseable stdin payload -> no-op, exit 0 (never blocks the real Task result)", () => {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  const result = runHook("{ not json at all", { cwd: ws });
  assert.equal(result.status, 0);
  assertNoLine(ws, "malformed stdin");
});

test("t-hook-writes-record: a SubagentStop with a usable transcript and tokenBudgetPerFeature set DOES append a usage.jsonl record (positive control)", () => {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  seedLaneHandoff(ws, "hook-write-feat");
  const result = runHook(subagentStop(ws, oneReplyTranscript(), "sr-engineer"), { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  const lines = readUsageLines(ws);
  assert.equal(lines.length, 1, "a finished subagent in an opted-in workspace must append exactly one record");
  assert.equal(lines[0].feature, "hook-write-feat", "feature must be read from handoff.md active_feature");
  assert.equal(lines[0].dispatch, "sr-engineer", "dispatch must be read from the input's agent_type");
  assert.deepEqual(lines[0].usage, ONE_REPLY_USAGE);
  assert.equal(typeof lines[0].ts, "string", "the record keeps its ts timestamp");
});

test("t-hook-missing-usage-fields-default-zero: a transcript message.usage with missing/non-numeric fields defaults them to 0", () => {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  const transcript = writeTranscript([
    assistantLine("msg_partial", { input_tokens: 42, output_tokens: "lots", cache_read_input_tokens: null /* cache_creation absent */ }),
  ]);
  const result = runHook(subagentStop(ws, transcript, "qa-engineer"), { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  const lines = readUsageLines(ws);
  assert.equal(lines.length, 1, "one usable field above 0 still yields one record");
  assert.deepEqual(lines[0].usage, { input_tokens: 42, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 });
});

test("t-hook-no-usage-anywhere-all-zeros: a transcript whose usage fields are all 0 -> no record written, exit 0 (R23 kept)", () => {
  // A zero line hides missing counts from the budget brake, which hand-sums
  // the transcripts only when usage.jsonl is absent (E628 S6, kept by R23).
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  const transcript = writeTranscript([
    assistantLine("msg_zero", { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }),
    assistantLine("msg_empty", {}),
  ]);
  const result = runHook(subagentStop(ws, transcript), { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  assertNoLine(ws, "all-zero usage");
});

test("t-hook-feature-null-when-no-handoff: dispatch.feature is null when handoff.md is absent (best-effort, never throws)", () => {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  // No handoff.md written in this workspace.
  const result = runHook(subagentStop(ws, oneReplyTranscript({ input_tokens: 5, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }), "pm"), { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  const lines = readUsageLines(ws);
  assert.equal(lines.length, 1, "a missing handoff.md must not suppress the record");
  assert.equal(lines[0].feature, null);
  assert.equal(lines[0].dispatch, "pm");
});

// ============================================================================
// E630 scenarios (docs/tickets/E630.md). E628 S1/S2 (PostToolUse Agent/Task
// recorded) are reversed by R29 and replaced by E630 S2 (R34); E628 S3 and S6
// stand below — under E630 they hold because PostToolUse writes nothing.
// ============================================================================

function e630OptedInWorkspace(feature) {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  seedLaneHandoff(ws, feature);
  return ws;
}

// A decoy in the workspace root: the deleted agent-*.jsonl fallback read the
// newest such file's usage. Its presence must never produce a line (S3).
function seedRootAgentDecoy(ws) {
  fs.writeFileSync(
    path.join(ws, "agent-decoy.jsonl"),
    JSON.stringify({ usage: { input_tokens: 9999, output_tokens: 9999, cache_read_input_tokens: 9999, cache_creation_input_tokens: 9999 } }) + "\n",
    "utf-8",
  );
}

test("E630 S1: a finished subagent's transcript is summed once per reply", () => {
  const ws = e630OptedInWorkspace("e630-s1-feat");
  const A = { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 1000, cache_creation_input_tokens: 50 };
  const B = { input_tokens: 7, output_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 2 };
  const NO_ID = { input_tokens: 11, output_tokens: 5, cache_read_input_tokens: 13, cache_creation_input_tokens: 17 };
  const transcript = writeTranscript([
    { type: "user", message: { role: "user", content: "the brief" } },
    // Reply A spans three lines repeating the same id and usage: counted once.
    assistantLine("msg_A", A),
    assistantLine("msg_A", A),
    assistantLine("msg_A", A),
    { type: "user", message: { role: "user", content: [{ type: "tool_result", content: "ok" }] } },
    assistantLine("msg_B", B),
    // A line with a usage and no message.id counts once on its own.
    assistantLine(undefined, NO_ID),
  ]);
  const result = runHook(subagentStop(ws, transcript, "code-reviewer"), { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  const lines = readUsageLines(ws);
  assert.equal(lines.length, 1, "one SubagentStop appends exactly one line");
  assert.equal(lines[0].feature, "e630-s1-feat");
  assert.equal(lines[0].dispatch, "code-reviewer", "dispatch is the input's agent_type");
  assert.deepEqual(lines[0].usage, {
    input_tokens: 100 + 7 + 11,
    output_tokens: 20 + 3 + 5,
    cache_read_input_tokens: 1000 + 0 + 13,
    cache_creation_input_tokens: 50 + 2 + 17,
  }, "each message.id is counted once (not three times for msg_A) and the id-less line once on its own");
});

test("E630 S2: PostToolUse writes nothing", () => {
  const usage = { input_tokens: 321, output_tokens: 123, cache_read_input_tokens: 7, cache_creation_input_tokens: 3 };
  for (const toolName of ["Agent", "Task"]) {
    const ws = e630OptedInWorkspace("e630-s2-feat");
    const result = runHook({
      session_id: "sess-1",
      cwd: ws,
      hook_event_name: "PostToolUse",
      tool_name: toolName,
      tool_input: { subagent_type: "sr-engineer", prompt: "x" },
      tool_response: { usage: { ...usage } },
    }, { cwd: ws });
    assert.equal(result.status, 0, `${toolName}: hook must exit 0; stderr: ${result.stderr}`);
    assertNoLine(ws, `PostToolUse ${toolName} (an old registration must not double-count, R29)`);
  }
});

test("E630 S3: no usable transcript means no line", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "usage-s3-"));
  const cases = [
    { label: "transcript absent", transcript: path.join(scratch, "does-not-exist.jsonl") },
    // A directory at the path: reading it as a file fails (unreadable).
    { label: "transcript unreadable (a directory)", transcript: fs.mkdtempSync(path.join(os.tmpdir(), "usage-s3-dir-")) },
    {
      label: "transcript holds no message.usage",
      transcript: writeTranscript([
        { type: "user", message: { role: "user", content: "brief" } },
        { type: "assistant", message: { id: "msg_x", role: "assistant", content: [] } },
        { type: "summary", usage: { input_tokens: 50, output_tokens: 50 } },
        "{ torn line",
        "",
      ]),
    },
    { label: "agent_transcript_path missing from the input", transcript: undefined },
  ];
  for (const c of cases) {
    const ws = e630OptedInWorkspace("e630-s3-feat");
    seedRootAgentDecoy(ws);
    const payload = subagentStop(ws, c.transcript);
    if (c.transcript === undefined) delete payload.agent_transcript_path;
    const result = runHook(payload, { cwd: ws });
    assert.equal(result.status, 0, `${c.label}: hook must exit 0; stderr: ${result.stderr}`);
    assertNoLine(ws, `${c.label} (agent-*.jsonl in the workspace root must not be read)`);
  }
});

test("E630 S4: the opt-in still holds", () => {
  const configs = [
    { label: "no .config.json", config: undefined },
    { label: "no tokenBudgetPerFeature key", config: { taskPaths: ["tasks.md"] } },
    { label: "tokenBudgetPerFeature 0", config: { tokenBudgetPerFeature: 0 } },
    { label: "tokenBudgetPerFeature negative", config: { tokenBudgetPerFeature: -1 } },
    { label: "tokenBudgetPerFeature a string", config: { tokenBudgetPerFeature: "500000" } },
  ];
  for (const c of configs) {
    const ws = mkWs();
    seedLaneHandoff(ws, "e630-s4-feat");
    if (c.config !== undefined) writeConfig(ws, c.config);
    const result = runHook(subagentStop(ws, oneReplyTranscript()), { cwd: ws });
    assert.equal(result.status, 0, `${c.label}: hook must exit 0; stderr: ${result.stderr}`);
    assertNoLine(ws, c.label);
  }
});

test("E630 S9: no test title names the reversed E628 S1 or S2", () => {
  const src = fs.readFileSync(__filename, "utf-8");
  const reversed = ["E628 S1:", "E628 S2:"];
  for (const prefix of reversed) {
    // Built from parts so this assertion's own source does not match itself.
    const needle = 'test("' + prefix;
    assert.equal(src.includes(needle), false, `no test title may start with ${prefix} (R34: replaced by E630 S2)`);
  }
});

// ============================================================================
// E628 S3 and S6 stand (done ticket E628 names them). Under E630 a PostToolUse
// input writes nothing whatever its tool or usage, so both still hold.
// ============================================================================

const E628_USAGE = { input_tokens: 321, output_tokens: 123, cache_read_input_tokens: 7, cache_creation_input_tokens: 3 };

test("E628 S3: any other tool stays a no-op", () => {
  const ws = e630OptedInWorkspace("e628-read-feat");
  const result = runHook({
    tool_name: "Read",
    cwd: ws,
    tool_input: { file_path: "/x" },
    tool_response: { usage: { ...E628_USAGE } },
  }, { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  assert.equal(fs.existsSync(currentUsagePath(ws)), false, "a non-subagent tool must write nothing, even in an opted-in workspace");
});

// E628 S6: a background Agent dispatch returns before the subagent finishes,
// so tool_response carries no token counts. The hook must then write nothing:
// an all-zeros line would make usage.jsonl exist, and the coordinator's
// budget brake falls back to hand-summing transcripts only when it is absent.
test("E628 S6: no usage found means no line", () => {
  const cases = [
    { label: "no usage (async_launched)", tool_response: { status: "async_launched" } },
    { label: "usage {}", tool_response: { usage: {} } },
    { label: "usage all four fields 0", tool_response: { usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } },
  ];
  for (const c of cases) {
    const ws = e630OptedInWorkspace("e628-s6-feat");
    assert.deepEqual(
      fs.readdirSync(ws).filter((f) => /^agent-.*\.jsonl$/.test(f)),
      [],
      `${c.label}: fixture precondition — no agent-*.jsonl in the workspace root`,
    );
    const result = runHook({
      tool_name: "Agent",
      cwd: ws,
      tool_input: { subagent_type: "code-reviewer", run_in_background: true },
      tool_response: c.tool_response,
    }, { cwd: ws });
    assert.equal(result.status, 0, `${c.label}: hook must exit 0; stderr: ${result.stderr}`);
    assert.equal(fs.existsSync(currentUsagePath(ws)), false, `${c.label}: must write nothing to the lane's usage.jsonl`);
  }
});

// ============================================================================
// The hook's readActiveFeature caller falls back to the FLAT handoff.md
// when no lane-scoped copy exists, so an unmigrated workspace records its
// real active_feature instead of null (AC9, e123c, J2-NEW-3).
// ============================================================================

test("AC9: hook records active_feature from the FLAT handoff.md on an unmigrated workspace (no .current/<lane>/ dir at all)", () => {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  // Deliberately FLAT: .current/handoff.md directly, no lane subdirectory —
  // the shape a workspace has before it is ever touched by a lane-aware
  // tw_* call.
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    `---\nschema_version: 9\nactive_feature: "foo"\nstatus: "In_Progress"\nlast_updated: "2026-07-10T00:00:00.000Z"\n---\n# Handoff\n`,
  );
  assert.equal(fs.existsSync(resolveCurrentLanePaths(ws).handoffPath), false, "sanity: no lane-scoped handoff.md must exist for this test to be meaningful");

  const result = runHook(subagentStop(ws, oneReplyTranscript({ input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 })), { cwd: ws });
  assert.equal(result.status, 0, `hook must exit 0; stderr: ${result.stderr}`);
  const lines = readUsageLines(ws);
  assert.equal(lines.length, 1, "an unmigrated workspace still gets its record");
  assert.equal(lines[0].feature, "foo", "the hook must read active_feature from the flat handoff.md, not record null");
});

test("t-hook-empty-stdin: zero-byte stdin -> no-op, exit 0", () => {
  const ws = mkWs();
  writeConfig(ws, { tokenBudgetPerFeature: 500000 });
  const result = runHook("", { cwd: ws });
  assert.equal(result.status, 0);
  assertNoLine(ws, "empty stdin");
});
