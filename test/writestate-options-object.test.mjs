// Coded by @qa-engineer
// Tests for the options-object call form of writeHandoffState (specs/v3.15.0.md, AC-6..AC-10).
// Asserts the writeHandoffState dual API:
//   - options-object overload produces identical handoff state as positional
//   - positional signature still works (backwards-compat)
//   - default values for omitted fields match historical behaviour
//   - @deprecated JSDoc tag present on the positional overload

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

// Reads handoff.md raw and blanks the last_updated timestamp (the ONE field
// that legitimately differs call-to-call — everything else, including field
// ORDER in the YAML frontmatter, must match byte-for-byte if the positional
// adapter packs args in the exact same order as the options-object caller).
function readNormalized(ws) {
  const p = resolveCurrentLanePaths(ws).handoffPath;
  const raw = fs.readFileSync(p, "utf-8");
  return raw.replace(/last_updated: "[^"]*"/, 'last_updated: "<TS>"');
}

// ---------- the options-object overload works (AC-6) ----------

test("AC-6: writeHandoffState({...options}) writes equivalent state to positional call", async () => {
  // Why: dual API requires that both call shapes produce the SAME on-disk
  // result. A divergence would make migration unsafe.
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
  // Both writes must produce semantically identical state (modulo last_updated timestamp).
  assert.equal(s1.active_feature, s2.active_feature);
  assert.equal(s1.status, s2.status);
  assert.deepEqual(s1.completed_tasks, s2.completed_tasks);
  assert.deepEqual(s1.pending_notes, s2.pending_notes);
  assert.equal(s1.last_agent, s2.last_agent);
  // Schema 17 (E435) has no qa_round: the positional slot (0 above) is kept and ignored.
  assert.equal(s1.qa_round, undefined);
  assert.equal(s2.qa_round, undefined);
  assert.equal(s1.review_round, s2.review_round);
  // Schema 18 (E591) has no visual_round: the visualRound option / slot is accepted and ignored.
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

// ---------- the storage interface supports both call shapes (AC-7) ----------
// (Indirectly tested via FileHandoffStorage / SqliteHandoffStorage integration
// in the existing storage tests; the storage.ts interface compiles cleanly
// is asserted by `npm run build`.)

// ---------- the server handler uses the options-object form (AC-8) ----------

test("AC-8: dist/tools/handoff-orchestrator.js source contains the options-object call site (no positional regression)", () => {
  // Why: the handler MUST use the new form per AC-8. A regression to the
  // positional 11-arg form would mean the dual API isn't being dogfooded.
  // Relocated by the registry-pattern refactor: the tw_update_state gate-orchestration
  // body (including this storage.writeState call site) compiles into
  // dist/tools/handoff-orchestrator.js, not dist/index.js.
  const compiledIndex = fs.readFileSync(path.join(PROJECT_ROOT, "dist", "tools", "handoff-orchestrator.js"), "utf-8");
  // The new call site sets the `workspacePath:` named key.
  assert.match(
    compiledIndex,
    /storage\.writeState\(\s*\{[\s\S]*?workspacePath:/,
    "compiled dist/tools/handoff-orchestrator.js must call storage.writeState with an options object",
  );
});

// ---------- the positional signature carries a @deprecated JSDoc (AC-9) ----------

test("AC-9: @deprecated JSDoc present on positional writeHandoffState signature", () => {
  // Why: the deprecation tag is the only mechanism by which a caller learns
  // of the migration. If it's missing or the body is wrong, users won't know
  // to migrate before v4.0.0.
  const handoffTs = fs.readFileSync(
    path.join(PROJECT_ROOT, "tools", "handoff.ts"),
    "utf-8",
  );
  assert.match(handoffTs, /@deprecated v3\.15\.0:/, "JSDoc @deprecated tag must reference v3.15.0");
  assert.match(handoffTs, /options-object overload/i, "deprecation hint must point to options-object");
  assert.match(handoffTs, /removal in v4\.0\.0/i, "deprecation hint must announce v4.0.0 removal");
});

test("AC-9: @deprecated tag also present on HandoffStorage interface positional overload", () => {
  const storageTs = fs.readFileSync(
    path.join(PROJECT_ROOT, "tools", "storage.ts"),
    "utf-8",
  );
  assert.match(storageTs, /@deprecated v3\.15\.0:/, "interface @deprecated tag must reference v3.15.0");
});

// ---------- older positional callers still get backwards-compatible defaults (AC-10) ----------

test("AC-10: positional writeHandoffState with 8 args (pre-v3.9.0 baseline) defaults round counters to 0; the qaRound slot is ignored (E435)", async () => {
  // Why: a caller from the pre-v3.9.0 era passing only the first 8 args
  // (workspace, feat, status, completed, pending, blockingReason, lastAgent,
  // qaRound) must still produce a valid handoff with review_round=0,
  // visual_round=0 stamped by defaults. Since E435 the qaRound slot stays in
  // the signature (no silent argument shift) but writes nothing.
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
  // Empty pending_notes → file emits "- (none)" sentinel; parser drops it
  assert.deepEqual(state.pending_notes, []);
});

// ---------- the thin positional adapter matches the options-object call (handoff-write.ts, E36) ----------
// The positional overload of writeHandoffState packs its 12 args into the
// options object. The full positional call must be byte-identical to the
// options call; the round counters sit in adjacent, easily swapped slots, and
// tests that compare parsed fields cannot catch an argument-position mix-up.

test("E36: positional writeHandoffState (full 12-arg form; qaRound slot kept and ignored, E435) is byte-identical to the equivalent options-object call", async () => {
  const wsPositional = mkWorkspace();
  const wsOptions = mkWorkspace();
  // prd_path is now relativized against ITS OWN workspacePath on write
  // (the in-bounds guard applies even to this direct, non-zod call). wsPositional and wsOptions are two distinct temp dirs, so
  // a single shared absolute literal can no longer be used — each call gets
  // its own in-bounds absolute path built from the SAME relative suffix, so
  // both writes relativize to the identical on-disk string and the
  // byte-identical comparison below still holds.
  const prdRelative = path.join("specs", "prd.md");
  const prdPathPositional = path.join(wsPositional, prdRelative);
  const prdPathOptions = path.join(wsOptions, prdRelative);

  resetSession();
  parseHandoff(wsPositional);
  await writeHandoffState(
    wsPositional,                    // workspacePath
    "feat-e36-adapter",              // activeFeature
    "In_Progress",                   // status
    ["T01", "T02"],                  // completedTasks
    ["note-one", "note-two"],        // pendingNotes
    "blocked for review",            // blockingReason
    "sr-engineer",                   // lastAgent
    2,                                // qaRound
    prdPathPositional,               // prdPath
    3,                                // reviewRound
    4,                                // visualRound
    5,                                // hopCount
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

  // Belt-and-suspenders: confirm the three round counters landed in their
  // OWN distinct slots (not silently swapped with each other in a way that
  // happened to also match between both calls, e.g. if BOTH call sites were
  // wrong identically — the whole-file byte-compare above only proves the
  // two call shapes AGREE, not that either is correct against the historical
  // positional signature order).
  // E435: the qaRound slot is kept so later slots do not shift, and ignored.
  assert.doesNotMatch(readNormalized(wsPositional), /^qa_round:/m, "the ignored qaRound slot writes no qa_round");
  const state = parseHandoff(wsPositional);
  assert.equal(state.qa_round, undefined);
  assert.equal(state.review_round, 3);
  // E591: the visualRound slot is kept so hopCount does not shift, and ignored.
  assert.equal(state.visual_round, undefined, "the ignored visualRound slot writes no visual_round");
  assert.equal(state.hop_count, 5, "hopCount still lands in its own slot after the ignored visualRound slot");
  assert.equal(state.blocking_reason, "blocked for review");
  assert.equal(state.prd_path, prdPathPositional);
});

// ---------- FileHandoffStorage's own positional packing matches the options-object call (storage.ts, E36) ----------
// FileHandoffStorage.writeState packs its own options object, a second place an
// arg-order regression could hide. Its positional overload stops at visualRound
// (11 args, no hopCount), matching the older HandoffStorage interface.

test("E36: FileHandoffStorage.writeState positional (full 11-arg form; qaRound slot kept and ignored, E435) is byte-identical to the equivalent options-object call", async () => {
  const wsPositional = mkWorkspace();
  const wsOptions = mkWorkspace();
  const storage = new FileHandoffStorage();
  // Same repoint as the writeHandoffState positional test above (e235a) — each workspace gets its own in-bounds absolute prd_path built
  // from the SAME relative suffix so both writes still relativize to an
  // identical on-disk string.
  const prdRelative = path.join("specs", "other-prd.md");
  const prdPathPositional = path.join(wsPositional, prdRelative);
  const prdPathOptions = path.join(wsOptions, prdRelative);

  resetSession();
  parseHandoff(wsPositional);
  await storage.writeState(
    wsPositional,                    // workspacePath
    "feat-e36-storage-adapter",      // activeFeature
    "FAIL",                          // status
    ["T03"],                         // completedTasks
    ["note-three"],                  // pendingNotes
    "storage-level blocking reason", // blockingReason
    "qa-engineer",                   // lastAgent
    6,                                // qaRound
    prdPathPositional,               // prdPath
    7,                                // reviewRound
    8,                                // visualRound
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
