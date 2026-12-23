import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  console.log("[skip] better-sqlite3 not installed — SQLite-mode reviewer-completed-tasks-gate tests skipped");
}

function mkWorkspace(prefix = "rctg-") {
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

const NON_JUDGE_HINT =
  "completed_tasks on a write not stamped agent_id=code-reviewer is ledger pollution: only code-reviewer, the chain's judge, may grow completed_tasks (or complete tasks through tw_complete_task), backed by the QA_COMPLETION_EVIDENCE_MISSING evidence gate. Omit completed_tasks (or pass []) on this write.";

test("FM1 (E435): a code-reviewer write carrying completed_tasks is never NON_JUDGE_COMPLETED_TASKS_REJECTED; no report -> QA_COMPLETION_EVIDENCE_MISSING, report present -> the id lands (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace("rctg-fm1-");
  await seedFileState(ws, "rctg-fm1", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const args = {
    workspace_path: ws,
    active_feature: "rctg-fm1",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-RCTG-01"],
    pending_notes: ["code-reviewer: completing T-RCTG-01"],
  };
  const result = await handleUpdateState(args);
  assert.ok(result.isError, "an unevidenced judge ledger write is still refused, by the evidence gate");
  assert.match(result.content[0].text, /QA_COMPLETION_EVIDENCE_MISSING/);
  assert.doesNotMatch(result.content[0].text, /NON_JUDGE_COMPLETED_TASKS_REJECTED/, "the judge is the ledger writer");
  assert.deepEqual(parseHandoff(ws).completed_tasks, []);

  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "qa_reports", "review_T-RCTG-01.md"), "# QA review — T-RCTG-01\n\nPASS.\n", "utf-8");
  resetSession(ws);
  markStateRead(ws);
  const ok = await handleUpdateState(args);
  assert.ok(!ok.isError, `with the judge report on disk the judge's ledger write lands; got: ${ok.content?.[0]?.text}`);
  assert.deepEqual(parseHandoff(ws).completed_tasks, ["T-RCTG-01"]);
});

test("FM2: code-reviewer claim write (completed_tasks=[]) is ACCEPTED — unaffected (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace("rctg-fm2-");
  await seedFileState(ws, "rctg-fm2", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "rctg-fm2",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: claiming review"],
  });
  assert.ok(!result.isError, `an empty completed_tasks claim write must never be rejected; got: ${result.content?.[0]?.text}`);
});

const UPDATE_STATE_ENTRY = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");

test("FM3: tw_update_state with completed_tasks omitted defaults to [] (zod) and is not rejected — full dispatch path", async () => {
  assert.ok(UPDATE_STATE_ENTRY, "tw_update_state must be registered in TOOL_REGISTRY");
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace("rctg-fm3-");
  await seedFileState(ws, "rctg-fm3", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await UPDATE_STATE_ENTRY.run({
    workspace_path: ws,
    active_feature: "rctg-fm3",
    status: "In_Progress",
    agent_id: "code-reviewer",
    pending_notes: ["code-reviewer: claiming review"],
  });
  assert.ok(!result.isError, `omitted completed_tasks must default to [] without crashing; got: ${result.content?.[0]?.text}`);
});

test("FM4 (E435): a qa-engineer write after code-reviewer:In_Progress is TRANSITION_REJECTED with the judge hint, never a ledger code (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace("rctg-fm4-");
  await seedFileState(ws, "rctg-fm4", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "rctg-fm4",
    status: "In_Progress",
    agent_id: "qa-engineer",
    completed_tasks: [],
    review_task_ids: ["T-RCTG-EV"],
    pending_notes: ["qa-engineer: after review"],
  });
  assert.ok(result.isError, "code-reviewer -> qa-engineer is not an edge");
  assert.match(result.content[0].text, /TRANSITION_REJECTED/);
  assert.ok(
    JSON.parse(result.content[0].text.slice(result.content[0].text.indexOf("\n") + 1)).hint.includes('code-reviewer is the judge and closes the feature: approve with code-reviewer:PASS (review_verdict: "APPROVED"), or reject with code-reviewer:FAIL; qa-engineer does not follow code-reviewer.'),
    `hint names code-reviewer as the closing judge; got: ${result.content[0].text}`,
  );
  assert.doesNotMatch(result.content[0].text, /NON_JUDGE_COMPLETED_TASKS_REJECTED|QA_COMPLETION_EVIDENCE_MISSING/);
});

test("FM5 (E435): the judge's APPROVED write with review_task_ids and its report present is ACCEPTED, completed_tasks stays empty (file mode, positive control)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace("rctg-fm5-");
  await seedFileState(ws, "rctg-fm5", "code-reviewer", "In_Progress");
  const reviewDir = path.join(ws, "qa_reports");
  fs.mkdirSync(reviewDir, { recursive: true });
  fs.writeFileSync(path.join(reviewDir, "review_T-RCTG-EV2.md"), "# QA review — T-RCTG-EV2\n\nAPPROVED.\n", "utf-8");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "rctg-fm5",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    review_task_ids: ["T-RCTG-EV2"],
    review_verdict: "APPROVED",
    pending_notes: ["code-reviewer: APPROVED"],
  });
  assert.ok(!result.isError, `the judge's APPROVED write must be accepted; got: ${result.content?.[0]?.text}`);
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "review scope must NOT persist into completed_tasks");
});

const NON_QA_SELF_LOOP_IDENTITIES = [
  ["sr-engineer", "FM6"],
  ["pm", "FM7"],
  ["architect", "FM8"],
  ["qa-engineer", "FM12"],
];

for (const [role, label] of NON_QA_SELF_LOOP_IDENTITIES) {
  test(`${label} (E435): agent_id="${role}" self-loop carrying non-empty completed_tasks is REJECTED with NON_JUDGE_COMPLETED_TASKS_REJECTED, not an earlier gate (file mode)`, async () => {
    setActiveStorage(new FileHandoffStorage());
    const ws = mkWorkspace(`rctg-${label.toLowerCase()}-`);
    const feature = `rctg-${label.toLowerCase()}`;
    await seedFileState(ws, feature, role, "In_Progress");
    resetSession(ws);
    markStateRead(ws);
    const result = await handleUpdateState({
      workspace_path: ws,
      active_feature: feature,
      status: "In_Progress",
      agent_id: role,
      completed_tasks: ["T-BOGUS-01"],
      pending_notes: [`${role}: self-loop`],
    });
    assert.ok(result.isError, `agent_id="${role}" carrying non-empty completed_tasks must be rejected`);
    assert.ok(
      result.content[0].text.includes(`⛔ NON_JUDGE_COMPLETED_TASKS_REJECTED: completed_tasks=[T-BOGUS-01] on an agent_id=${role} write. ${NON_JUDGE_HINT}`),
      `expected the exact NON_JUDGE_COMPLETED_TASKS_REJECTED emit; got: ${result.content[0].text}`,
    );
    assert.deepEqual(
      parseHandoff(ws).completed_tasks,
      [],
      `the rejected write must NOT poison the on-disk ledger for agent_id="${role}"`,
    );
  });
}

test("BYPASS-FM (E435): a non-judge prefill write is rejected AT THE FIRST WRITE; the downstream code-reviewer write carrying the same id is still caught by QA_COMPLETION_EVIDENCE_MISSING (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace("rctg-bypass-fm-");
  const feature = "rctg-bypass-fm";
  await seedFileState(ws, feature, "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const write1 = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "sr-engineer",
    completed_tasks: ["T-BOGUS-BYPASS"],
    pending_notes: ["sr-engineer: (bypass attempt) prefilling completed_tasks"],
  });
  assert.ok(write1.isError, "WRITE1 (the non-judge prefill) must be rejected — this is the fix's load-bearing site");
  assert.ok(
    write1.content[0].text.includes("NON_JUDGE_COMPLETED_TASKS_REJECTED"),
    `WRITE1 must fail specifically with NON_JUDGE_COMPLETED_TASKS_REJECTED; got: ${write1.content[0].text}`,
  );
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "the on-disk ledger must NOT be poisoned after the rejected WRITE1");

  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
  const advance1 = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: claiming review"],
  });
  assert.ok(!advance1.isError, `legitimate sr-engineer->code-reviewer advance must not be rejected; got: ${advance1.content?.[0]?.text}`);

  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
  const write2 = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: ["T-BOGUS-BYPASS"],
    pending_notes: ["code-reviewer: (bypass attempt) claiming completion with no evidence on disk"],
  });
  assert.ok(write2.isError, "WRITE2 must also be rejected — the downstream evidence gate closes what the first-write gate doesn't need to");
  assert.ok(
    write2.content[0].text.includes("QA_COMPLETION_EVIDENCE_MISSING"),
    `WRITE2 must fail with QA_COMPLETION_EVIDENCE_MISSING (the id is genuinely new); got: ${write2.content[0].text}`,
  );
  assert.deepEqual(parseHandoff(ws).completed_tasks, [], "the ledger must still be [] after both rejected writes — never poisoned at any point");
});

const sqliteDescribe = (name, fn) =>
  SqliteHandoffStorage ? fn() : test(name + " (skipped — no better-sqlite3)", () => {});

function mkSqliteWorkspace(prefix = "rctg-sql-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const dbPath = path.join(dir, "agc.db");
  return { dir, dbPath };
}

sqliteDescribe("SQLite mode: NON_JUDGE_COMPLETED_TASKS_REJECTED gate matrix", () => {
  test("SQ1 (E435): the judge's write carrying non-empty completed_tasks is ACCEPTED and stored as given (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("rctg-sq1-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "rctg-sq1",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "code-reviewer",
      });
      resetSession(dir);
      storage.readState(dir);
      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "rctg-sq1",
        status: "In_Progress",
        agent_id: "code-reviewer",
        completed_tasks: ["T-RCTG-SQL"],
        pending_notes: ["code-reviewer: completing T-RCTG-SQL"],
      });
      assert.ok(!result.isError, `SQLite-mode judge ledger write must be accepted; got: ${result.content?.[0]?.text}`);
      assert.deepEqual(storage.parse(dir).completed_tasks, ["T-RCTG-SQL"]);
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("SQ2: code-reviewer claim write (completed_tasks=[]) is ACCEPTED — unaffected (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("rctg-sq2-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "rctg-sq2",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "sr-engineer",
      });
      resetSession(dir);
      storage.readState(dir);
      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "rctg-sq2",
        status: "In_Progress",
        agent_id: "code-reviewer",
        completed_tasks: [],
        pending_notes: ["code-reviewer: claiming review"],
      });
      assert.ok(!result.isError, `SQLite-mode empty completed_tasks claim write must never be rejected; got: ${result.content?.[0]?.text}`);
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("SQ3 (E435): qa-engineer self-loop carrying non-empty completed_tasks is REJECTED with NON_JUDGE_COMPLETED_TASKS_REJECTED, ledger unpoisoned (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("rctg-sq3-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "rctg-sq3",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "qa-engineer",
      });
      resetSession(dir);
      storage.readState(dir);
      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "rctg-sq3",
        status: "In_Progress",
        agent_id: "qa-engineer",
        completed_tasks: ["T-RCTG-SQL-EV"],
        pending_notes: ["qa-engineer: tests written"],
      });
      assert.ok(result.isError, "qa-engineer is not the judge: its ledger write is rejected in SQLite mode too");
      assert.ok(
        result.content[0].text.includes(`⛔ NON_JUDGE_COMPLETED_TASKS_REJECTED: completed_tasks=[T-RCTG-SQL-EV] on an agent_id=qa-engineer write. ${NON_JUDGE_HINT}`),
        `expected the exact NON_JUDGE_COMPLETED_TASKS_REJECTED emit; got: ${result.content[0].text}`,
      );
      assert.deepEqual(storage.parse(dir).completed_tasks, []);
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("SQ4 (E435): agent_id=\"sr-engineer\" self-loop carrying non-empty completed_tasks is REJECTED with NON_JUDGE_COMPLETED_TASKS_REJECTED (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("rctg-sq4-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "rctg-sq4",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "sr-engineer",
      });
      resetSession(dir);
      storage.readState(dir);
      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "rctg-sq4",
        status: "In_Progress",
        agent_id: "sr-engineer",
        completed_tasks: ["T-BOGUS-SQL-2"],
        pending_notes: ["sr-engineer: self-loop"],
      });
      assert.ok(result.isError, "SQLite-mode sr-engineer write with non-empty completed_tasks must be rejected too");
      assert.ok(
        result.content[0].text.includes("NON_JUDGE_COMPLETED_TASKS_REJECTED"),
        `expected NON_JUDGE_COMPLETED_TASKS_REJECTED; got: ${result.content[0].text}`,
      );
      const readBack = storage.parse(dir);
      assert.deepEqual(readBack.completed_tasks, [], "the SQLite-backed ledger must NOT be poisoned after the rejected write");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("BYPASS-SQL (E435): a non-judge prefill write is rejected AT THE FIRST WRITE, ledger stays unpoisoned (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("rctg-bypass-sql-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "rctg-bypass-sql",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "pm",
      });
      resetSession(dir);
      storage.readState(dir);
      const write1 = await handleUpdateState({
        workspace_path: dir,
        active_feature: "rctg-bypass-sql",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: ["T-BOGUS-BYPASS-SQL"],
        pending_notes: ["pm: (bypass attempt) prefilling completed_tasks"],
      });
      assert.ok(write1.isError, "WRITE1 (the non-judge prefill) must be rejected in SQLite mode too");
      assert.ok(
        write1.content[0].text.includes("NON_JUDGE_COMPLETED_TASKS_REJECTED"),
        `WRITE1 must fail specifically with NON_JUDGE_COMPLETED_TASKS_REJECTED; got: ${write1.content[0].text}`,
      );
      const readBack = storage.parse(dir);
      assert.deepEqual(readBack.completed_tasks, [], "the SQLite-backed ledger must NOT be poisoned after the rejected WRITE1");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});
