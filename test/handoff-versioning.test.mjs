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
import { resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twver-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeRaw(ws, body) {
  const p = path.join(ws, ".current", "handoff.md");
  fs.writeFileSync(p, body);
  return p;
}

function currentHandoffPath(ws) {
  const lane = resolveCurrentLanePaths(ws).handoffPath;
  return fs.existsSync(lane) ? lane : path.join(ws, ".current", "handoff.md");
}

function read(ws) {
  return fs.readFileSync(currentHandoffPath(ws), "utf-8");
}

function yieldMacrotask() {
  return new Promise((resolve) => setTimeout(resolve, 30));
}

test("AC-1: writeHandoffState stamps schema_version: 18 in YAML and writes no chain_path, qa_round, qa_rounds_total, visual_round or visual_rounds_total (E435, E591)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "feat-x", "In_Progress", [], ["next"], undefined, "pm", 0);
  const content = read(ws);
  assert.match(content, /schema_version:\s*18/);
  assert.doesNotMatch(content, /^(chain_path|qa_round|qa_rounds_total|visual_round|visual_rounds_total):/m, "v18 writes none of the dropped fields");
});

test("AC-1: schema_version appears as the first frontmatter key (grep-stable)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "feat-y", "PASS", ["T1"], [], undefined, "code-reviewer", 0);
  const content = read(ws);
  const match = content.match(/^---\r?\n([^\r\n]+)/);
  assert.ok(match, "frontmatter opener present");
  assert.match(match[1], /^schema_version:/);
});

test("AC-2: readHandoffState heals v0 handoff to CURRENT (v18) on disk (fire-and-forget)", async () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
active_feature: "legacy"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
qa_round: 0
---
# 📍 任務交接狀態 (Handoff State)

## ✅ 已完成 (Completed)
- 無

## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );

  const json = readHandoffState(ws);
  const parsed = JSON.parse(json);
  assert.equal(parsed.exists, true);
  assert.equal(parsed.active_feature, "legacy");

  await yieldMacrotask();

  const healed = read(ws);
  assert.match(healed, /schema_version:\s*18/);
  assert.doesNotMatch(healed, /^qa_round:/m);
});

test("AC-2 fast path: v1 file triggers no write-back", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "ready", "In_Progress", [], [], undefined, "pm", 0);
  const before = read(ws);
  const mtimeBefore = fs.statSync(currentHandoffPath(ws)).mtimeMs;

  resetSession();
  readHandoffState(ws);
  await yieldMacrotask();

  const after = read(ws);
  const mtimeAfter = fs.statSync(currentHandoffPath(ws)).mtimeMs;
  assert.equal(after, before, "content unchanged");
  assert.equal(mtimeAfter, mtimeBefore, "mtime unchanged — no write happened");
});

test("AC-2 boundary: parseHandoff returns v1 state in-memory but does NOT write back", async () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
active_feature: "legacy"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- 無

## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );
  const before = read(ws);

  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "legacy");

  await yieldMacrotask();
  const after = read(ws);
  assert.equal(after, before, "parseHandoff is read-only on disk");
});

test("AC-2 regression: existing handoff missing schema_version round-trips to CURRENT (v18)", async () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
active_feature: "round-trip"
status: "PASS"
last_updated: "2026-05-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- [x] T01

## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- next_role: pm
`,
  );

  readHandoffState(ws);
  await yieldMacrotask();

  const parsed = parseHandoff(ws);
  assert.equal(parsed.active_feature, "round-trip");
  assert.deepEqual(parsed.completed_tasks, ["T01"]);
  assert.deepEqual(parsed.pending_notes, ["next_role: pm"]);
  assert.match(read(ws), /schema_version:\s*18/);
});

const V16_MARKED = `---
schema_version: 16
active_feature: "v16-feat"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.123Z"
last_agent: "qa-engineer"
cut_approved: true
scope_decision: "single-feature"
chain_path: "test-first"
qa_round: 2
review_round: 1
visual_round: 0
hop_count: 4
qa_rounds_total: 3
review_rounds_total: 1
visual_rounds_total: 0
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- seed
`;

test("E435 AC4 (E591): readHandoffState heals a schema 16 handoff to CURRENT (18) on disk, dropping chain_path, qa_round and qa_rounds_total (and, at v18, visual_round / visual_rounds_total) and keeping every other field", async () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(ws, V16_MARKED);

  const parsed = JSON.parse(readHandoffState(ws));
  for (const k of ["chain_path", "qa_round", "qa_rounds_total"]) assert.equal(parsed[k], undefined, k);
  await yieldMacrotask();

  const healed = read(ws);
  assert.match(healed, /schema_version:\s*18/);
  assert.doesNotMatch(healed, /^(chain_path|qa_round|qa_rounds_total|visual_round|visual_rounds_total):/m);
  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "v16-feat");
  assert.equal(state.last_agent, "qa-engineer");
  assert.equal(state.cut_approved, true);
  assert.deepEqual([state.review_round, state.hop_count, state.review_rounds_total], [1, 4, 1]);
  assert.deepEqual(state.pending_notes, ["seed"]);
});

test("AC-4: readHandoffState refuses-loud when on-disk schema_version > CURRENT", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 99
active_feature: "from-the-future"
status: "In_Progress"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- 無

## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );

  assert.throws(
    () => readHandoffState(ws),
    /handoff on-disk version 99 > server max 18/,
  );
});

test("AC-4: parseHandoff refuses-loud on future schema_version", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
schema_version: 42
active_feature: "newer"
status: "PASS"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- 無

## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );
  assert.throws(
    () => parseHandoff(ws),
    /on-disk version 42 > server max 18/,
  );
});

test("AC-5: sequential second-write swallows freshness error after a healing write (healed to v18)", async () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
active_feature: "concurrent"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- 無

## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );

  const json1 = readHandoffState(ws);
  const json2 = readHandoffState(ws);
  await yieldMacrotask();

  assert.equal(JSON.parse(json1).active_feature, "concurrent");
  assert.equal(JSON.parse(json2).active_feature, "concurrent");
  assert.match(read(ws), /schema_version:\s*18/);
});

test("regression: readHandoffState returns exists:false when handoff.md missing", () => {
  const ws = mkWorkspace();
  resetSession();
  const parsed = JSON.parse(readHandoffState(ws));
  assert.equal(parsed.exists, false);
});

test("regression: malformed YAML still throws with descriptive error", () => {
  const ws = mkWorkspace();
  resetSession();
  writeRaw(
    ws,
    `---
this: is: not: valid: yaml: [unclosed
---
body
`,
  );
  assert.throws(
    () => readHandoffState(ws),
    /Failed to parse handoff.md frontmatter/,
  );
});
