import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseHandoff,
  writeHandoffState,
} from "../dist/tools/handoff.js";
import { FileHandoffStorage } from "../dist/tools/storage.js";
import { resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "wsoo-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function readNormalized(ws) {
  const p = resolveCurrentLanePaths(ws).handoffPath;
  const raw = fs.readFileSync(p, "utf-8");
  return raw.replace(/last_updated: "[^"]*"/, 'last_updated: "<TS>"');
}

test("AC-6: writeHandoffState({...options}) writes equivalent state to positional call", async () => {
  const ws1 = mkWorkspace();
  const ws2 = mkWorkspace();
  resetSession();
  parseHandoff(ws1);
  await writeHandoffState({
    workspacePath: ws1,
    activeFeature: "feat-a",
    status: "In_Progress",
    completedTasks: ["T01"],
    pendingNotes: ["next_role: sr-engineer"],
    lastAgent: "pm",
    reviewRound: 0,
    visualRound: 0,
  });

  resetSession();
  parseHandoff(ws2);
  await writeHandoffState(
    ws2, "feat-a", "In_Progress", ["T01"], ["next_role: sr-engineer"],
    undefined, "pm", 0, undefined, 0, 0,
  );

  const s1 = parseHandoff(ws1);
  const s2 = parseHandoff(ws2);
  assert.equal(s1.active_feature, s2.active_feature);
  assert.equal(s1.status, s2.status);
  assert.deepEqual(s1.completed_tasks, s2.completed_tasks);
  assert.deepEqual(s1.pending_notes, s2.pending_notes);
  assert.equal(s1.last_agent, s2.last_agent);
  assert.equal(s1.qa_round, undefined);
  assert.equal(s2.qa_round, undefined);
  assert.equal(s1.review_round, s2.review_round);
  assert.equal(s1.visual_round, undefined);
  assert.equal(s2.visual_round, undefined);
});

test("AC-6: options-object accepts all fields and persists them (no qa_round since E435, no visual_round since E591)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feat-full",
    status: "FAIL",
    completedTasks: ["T01", "T02"],
    pendingNotes: ["visual_fail: pixel", "next_role: sr-engineer"],
    blockingReason: "QA found visual drift",
    lastAgent: "code-reviewer",
    prdPath: undefined,
    reviewRound: 2,
    visualRound: 3,
  });
  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "feat-full");
  assert.equal(state.status, "FAIL");
  assert.equal(state.blocking_reason, "QA found visual drift");
  assert.equal(state.last_agent, "code-reviewer");
  assert.equal(state.qa_round, undefined);
  assert.equal(state.review_round, 2);
  assert.equal(state.visual_round, undefined, "E591: the visualRound option is accepted and ignored");
  assert.deepEqual(state.completed_tasks, ["T01", "T02"]);
});

test("AC-8: dist/tools/handoff-orchestrator.js source contains the options-object call site (no positional regression)", () => {
  const compiledIndex = fs.readFileSync(path.join(PROJECT_ROOT, "dist", "tools", "handoff-orchestrator.js"), "utf-8");
  assert.match(
    compiledIndex,
    /storage\.writeState\(\s*\{[\s\S]*?workspacePath:/,
    "compiled dist/tools/handoff-orchestrator.js must call storage.writeState with an options object",
  );
});

test("AC-10: positional writeHandoffState with 8 args (pre-v3.9.0 baseline) defaults round counters to 0; the qaRound slot is ignored (E435)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(
    ws, "feat-old", "In_Progress", [], [],
    undefined, "pm", 1,
  );
  const state = parseHandoff(ws);
  assert.equal(state.qa_round, undefined, "qaRound slot is ignored");
  assert.equal(state.review_round, 0, "review_round MUST default to 0");
  assert.equal(state.visual_round, undefined, "E591: no visual_round field");
});

test("AC-10: options-object with omitted optional fields defaults to historical defaults (no qa_round, E435)", async () => {
  const ws = mkWorkspace();
  resetSession();
  parseHandoff(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feat-min",
    status: "In_Progress",
  });
  const state = parseHandoff(ws);
  assert.equal(state.qa_round, undefined);
  assert.equal(state.review_round, 0);
  assert.equal(state.visual_round, undefined, "E591: no visual_round field");
  assert.deepEqual(state.completed_tasks, []);
  assert.deepEqual(state.pending_notes, []);
});

test("E36: positional writeHandoffState (full 12-arg form; qaRound slot kept and ignored, E435) is byte-identical to the equivalent options-object call", async () => {
  const wsPositional = mkWorkspace();
  const wsOptions = mkWorkspace();
  const prdRelative = path.join("specs", "prd.md");
  const prdPathPositional = path.join(wsPositional, prdRelative);
  const prdPathOptions = path.join(wsOptions, prdRelative);

  resetSession();
  parseHandoff(wsPositional);
  await writeHandoffState(
    wsPositional,
    "feat-e36-adapter",
    "In_Progress",
    ["T01", "T02"],
    ["note-one", "note-two"],
    "blocked for review",
    "sr-engineer",
    2,
    prdPathPositional,
    3,
    4,
    5,
  );

  resetSession();
  parseHandoff(wsOptions);
  await writeHandoffState({
    workspacePath: wsOptions,
    activeFeature: "feat-e36-adapter",
    status: "In_Progress",
    completedTasks: ["T01", "T02"],
    pendingNotes: ["note-one", "note-two"],
    blockingReason: "blocked for review",
    lastAgent: "sr-engineer",
    prdPath: prdPathOptions,
    reviewRound: 3,
    visualRound: 4,
    hopCount: 5,
  });

  assert.equal(
    readNormalized(wsPositional),
    readNormalized(wsOptions),
    "positional and options-object writeHandoffState calls must produce byte-identical handoff.md (modulo last_updated)",
  );

  assert.doesNotMatch(readNormalized(wsPositional), /^qa_round:/m, "the ignored qaRound slot writes no qa_round");
  const state = parseHandoff(wsPositional);
  assert.equal(state.qa_round, undefined);
  assert.equal(state.review_round, 3);
  assert.equal(state.visual_round, undefined, "the ignored visualRound slot writes no visual_round");
  assert.equal(state.hop_count, 5, "hopCount still lands in its own slot after the ignored visualRound slot");
  assert.equal(state.blocking_reason, "blocked for review");
  assert.equal(state.prd_path, prdPathPositional);
});

test("E36: FileHandoffStorage.writeState positional (full 11-arg form; qaRound slot kept and ignored, E435) is byte-identical to the equivalent options-object call", async () => {
  const wsPositional = mkWorkspace();
  const wsOptions = mkWorkspace();
  const storage = new FileHandoffStorage();
  const prdRelative = path.join("specs", "other-prd.md");
  const prdPathPositional = path.join(wsPositional, prdRelative);
  const prdPathOptions = path.join(wsOptions, prdRelative);

  resetSession();
  parseHandoff(wsPositional);
  await storage.writeState(
    wsPositional,
    "feat-e36-storage-adapter",
    "FAIL",
    ["T03"],
    ["note-three"],
    "storage-level blocking reason",
    "qa-engineer",
    6,
    prdPathPositional,
    7,
    8,
  );

  resetSession();
  parseHandoff(wsOptions);
  await storage.writeState({
    workspacePath: wsOptions,
    activeFeature: "feat-e36-storage-adapter",
    status: "FAIL",
    completedTasks: ["T03"],
    pendingNotes: ["note-three"],
    blockingReason: "storage-level blocking reason",
    lastAgent: "qa-engineer",
    prdPath: prdPathOptions,
    reviewRound: 7,
    visualRound: 8,
  });

  assert.equal(
    readNormalized(wsPositional),
    readNormalized(wsOptions),
    "FileHandoffStorage.writeState positional and options-object calls must produce byte-identical handoff.md (modulo last_updated)",
  );

  assert.doesNotMatch(readNormalized(wsPositional), /^qa_round:/m, "the ignored qaRound slot writes no qa_round");
  const state = parseHandoff(wsPositional);
  assert.equal(state.qa_round, undefined);
  assert.equal(state.review_round, 7);
  assert.equal(state.visual_round, undefined, "E591: the ignored visualRound slot writes no visual_round");
  assert.equal(state.blocking_reason, "storage-level blocking reason");
  assert.equal(state.prd_path, prdPathPositional);
});
