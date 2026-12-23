import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  console.log("[skip] better-sqlite3 not installed — SQLite-mode e18-write-provenance tests skipped");
}

function mkWs(prefix = "e18-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedFileState(ws, feature, agent, status) {
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status,
    completedTasks: [],
    pendingNotes: ["seed"],
    lastAgent: agent,
  });
  forceSeedStamp(ws);
}

function writeQaEvidence(ws, taskId) {
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `review_${taskId}.md`), `# QA review — ${taskId}\n\nPASS.\n`, "utf-8");
}

function writeCodeReviewEvidence(ws, taskId) {
  const dir = path.join(ws, "review_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `review_${taskId}.md`), `# Code review — ${taskId}\n\nAPPROVED.\n`, "utf-8");
}

const sqliteDescribe = (name, fn) =>
  SqliteHandoffStorage ? fn() : test(name + " (skipped — no better-sqlite3)", () => {});

function mkSqliteWorkspace(prefix = "e18-sql-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const dbPath = path.join(dir, "agc.db");
  return { dir, dbPath };
}

test("QAEV-1 (E435): a code-reviewer self-loop write adding a NEW completed_tasks id with NO evidence on disk is rejected, naming the missing id", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e18-qaev1-");
  await seedFileState(ws, "e18-qaev1-feat", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e18-qaev1-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-QAEV1-01"],
    pending_notes: ["code-reviewer: claiming completion with no evidence yet"],
  });
  assert.ok(result.isError, "an unevidenced new completed_tasks id must be rejected");
  assert.match(result.content[0].text, /QA_COMPLETION_EVIDENCE_MISSING/);
  assert.match(result.content[0].text, /T-QAEV1-01/, "the rejection must name the missing id");
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "the incumbent completed_tasks list must remain untouched after rejection");
});

test("QAEV-2 (E435): the SAME code-reviewer write, once per-id evidence exists on disk, is ACCEPTED", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e18-qaev2-");
  await seedFileState(ws, "e18-qaev2-feat", "code-reviewer", "In_Progress");
  writeQaEvidence(ws, "T-QAEV2-01");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e18-qaev2-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-QAEV2-01"],
    pending_notes: ["code-reviewer: completion backed by evidence"],
  });
  assert.ok(!result.isError, `a completed_tasks id with per-id evidence present must be accepted: ${result.content?.[0]?.text}`);
  assert.deepEqual(parseHandoff(ws).completed_tasks, ["T-QAEV2-01"]);
});

test("QAEV-3 (E435): a code-reviewer cumulative list-back (only ids ALREADY on disk, no new ones) is NOT gated even with zero evidence", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e18-qaev3-");
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "e18-qaev3-feat",
    status: "In_Progress",
    completedTasks: ["T-QAEV3-01"],
    pendingNotes: ["seed — already completed"],
    lastAgent: "code-reviewer",
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e18-qaev3-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-QAEV3-01"],
    pending_notes: ["code-reviewer: cumulative list-back, nothing new"],
  });
  assert.ok(!result.isError, `passing back the same (already-on-disk) id list must never gate: ${result.content?.[0]?.text}`);
});

test("QAEV-4a (E32 amendment, E435): a code-reviewer APPROVED write with a completed_tasks manifest backed only by review_reports (NO qa_reports) is REJECTED", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e18-qaev4a-");
  await seedFileState(ws, "e18-qaev4a-feat", "code-reviewer", "In_Progress");
  writeCodeReviewEvidence(ws, "T-QAEV4-01");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e18-qaev4a-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-QAEV4-01"],
    review_verdict: "APPROVED",
    pending_notes: ["code-reviewer: APPROVED, ledger prefill without a report"],
  });
  assert.ok(
    result.isError,
    `no APPROVED-row exemption: review_reports evidence alone must be REJECTED: ${result.content?.[0]?.text}`,
  );
  assert.match(result.content[0].text, /QA_COMPLETION_EVIDENCE_MISSING/);
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "the ledger must stay unpolluted — the manifest write never lands");
});

test("QAEV-4b (E32 amendment, E435): the judge's APPROVED self-loop — review_task_ids manifest, completed_tasks EMPTY — is ACCEPTED, ledger stays []", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e18-qaev4b-");
  await seedFileState(ws, "e18-qaev4b-feat", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e18-qaev4b-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    review_task_ids: ["T-QAEV4-02"],
    review_verdict: "APPROVED",
    pending_notes: ["code-reviewer: APPROVED, scope in review_task_ids"],
  });
  assert.ok(
    !result.isError,
    `the compliant shape (review_task_ids + empty completed_tasks) must be ACCEPTED: ${result.content?.[0]?.text}`,
  );
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "review scope must NOT persist into completed_tasks");
});

test("QAEV-INCIDENT (E435): after the judge's APPROVED write, the qa-engineer-stamped swap is TRANSITION_REJECTED and the judge's zero-evidence pre-fill is QA_COMPLETION_EVIDENCE_MISSING", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e18-qaev-incident-");
  await seedFileState(ws, "e5-replay-feat", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const ids = ["T-E5-01", "T-E5-02", "T-E5-03"];

  const approved = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e5-replay-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    review_task_ids: ids,
    review_verdict: "APPROVED",
    pending_notes: ["code-reviewer: APPROVED T-E5-01/02/03"],
  });
  assert.ok(!approved.isError, `sanity: the legitimate APPROVED write must succeed: ${approved.content?.[0]?.text}`);

  const swap = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e5-replay-feat",
    status: "In_Progress",
    agent_id: "qa-engineer",
    completed_tasks: ids,
    pending_notes: ["qa-engineer: pre-filling completion (the incident shape)"],
  });
  assert.ok(swap.isError, `the qa-engineer-stamped swap must be rejected: ${swap.content?.[0]?.text}`);
  assert.match(swap.content[0].text, /TRANSITION_REJECTED/);

  const prefill = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e5-replay-feat",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ids,
    pending_notes: ["code-reviewer: pre-filling completion with no report"],
  });
  assert.ok(prefill.isError, `the zero-evidence judge pre-fill must be rejected: ${prefill.content?.[0]?.text}`);
  assert.match(prefill.content[0].text, /QA_COMPLETION_EVIDENCE_MISSING/);
  for (const id of ids) {
    assert.match(prefill.content[0].text, new RegExp(id), `rejection must name ${id} among the missing ids`);
  }
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "the pre-filled ids must NOT land in completed_tasks");
});

sqliteDescribe("QAEV-SQL (E435): SQLite mode — an unevidenced judge self-loop completion add is NOT gated (file-mode-only gate)", () => {
  test("QAEV-SQL (E435): SQLite-mode code-reviewer self-loop add with zero reports rows is accepted", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("e18-qaevsql-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "e18-sql-qa-feat",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "code-reviewer",
      });
      resetSession(dir);
      storage.readState(dir);

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "e18-sql-qa-feat",
        status: "In_Progress",
        agent_id: "code-reviewer",
        completed_tasks: ["T-E18-SQL-01"],
        pending_notes: ["code-reviewer: SQLite mode, no reports row exists yet"],
      });
      assert.ok(!result.isError, `SQLite mode must ignore QA_COMPLETION_EVIDENCE_MISSING entirely: ${result.content?.[0]?.text}`);
      assert.doesNotMatch(result.content?.[0]?.text ?? "", /QA_COMPLETION_EVIDENCE_MISSING/);
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});

function readContentFile(f) {
  return fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
}

const CONST08 = readContentFile("const-08-chain-31-mid.md");

test("CONTENT-2: const-08 QA Completion-Evidence bullet carries the (v3.86.0, E18) origin tag and the QA_COMPLETION_EVIDENCE_MISSING code", () => {
  assert.match(
    CONST08,
    /\*\*QA Completion-Evidence<!-- origin:start --> \(v3\.86\.0, E18\)<!-- origin:end -->\*\*/,
    "must locate the QA Completion-Evidence bullet heading with its (v3.86.0, E18) origin tag",
  );
  assert.match(
    CONST08,
    /\*\*QA Completion-Evidence[\s\S]*?`QA_COMPLETION_EVIDENCE_MISSING`/,
    "the QA Completion-Evidence bullet must backtick-quote its own error code",
  );
});
