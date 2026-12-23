import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { featureLaneLedger, listOpenFeatureTasks } from "../dist/gates/open-tasks.js";
import { gate } from "../dist/gates/registry.js";
import { FileHandoffStorage, setActiveStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { writeHandoffState, readHandoffState } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

const FEATURE = "e900-e902-fix";
const LEDGER_REL = path.join(".current", "e900", "tasks.md");

const PINNED_HINT =
  "A code-reviewer PASS must account for every open task in the feature's lane ledger: add each listed id to completed_tasks with its QA evidence (a covers: line counts), or void a dropped task with tw_void_task, then retry the PASS.";

const workspaces = [];
after(() => {
  for (const ws of workspaces) fs.rmSync(ws, { recursive: true, force: true });
});

function mkWs(ledgerRows) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e510-"));
  workspaces.push(ws);
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e900-e902-fix\n");
  const p = path.join(ws, LEDGER_REL);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, `<!-- schema_version: 2 -->\n# Tasks\n\n## Active\n\n${ledgerRows.join("\n")}\n`, "utf-8");
  assert.equal(featureLaneLedger(ws, FEATURE).armed, true, "control: the e900 lane ledger arms for e900-e902-fix");
  return ws;
}

async function seed(ws) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: FEATURE,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["code-reviewer: claiming review"],
    lastAgent: "code-reviewer",
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}

async function pass(ws, completed) {
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  for (const id of completed) {
    fs.writeFileSync(path.join(ws, "review_reports", `review_${id}.md`), "# Code review\n\nVerdict: APPROVED\n");
  }
  resetSession(ws);
  markStateRead(ws);
  const args = {
    workspace_path: ws,
    active_feature: FEATURE,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: completed,
    pending_notes: ["code-reviewer: PASS"],
  };
  if (completed.length > 0) args.qa_review = "ok";
  const r = await handleUpdateState(args);
  return { text: r.content[0].text, isError: !!r.isError };
}

function listedIds(text) {
  const m = /⛔ PASS_TASKS_INCOMPLETE: ([^.]*)\. /.exec(text);
  assert.ok(m, `expected a PASS_TASKS_INCOMPLETE rejection, got: ${text}`);
  return m[1].split(", ");
}

test("S1 — a stopped sibling's rows do not block the PASS", async () => {
  const ws = mkWs([
    "- [ ] T-E901-01 [P0] qa-engineer: sibling ticket, stopped",
    "- [ ] T-E902-01 [P0] sr-engineer: the passed ticket",
  ]);
  await seed(ws);
  const r = await pass(ws, ["T-E902-01"]);
  assert.ok(!r.isError, `the sibling's open row T-E901-01 must not block the e900-e902-fix PASS: ${r.text}`);
  const st = JSON.parse(readHandoffState(ws));
  assert.equal(st.status, "PASS", "the PASS is written");
});

test("S2 — the passed ticket's own open row still blocks", async () => {
  const ws = mkWs([
    "- [ ] T-E901-01 [P0] qa-engineer: sibling ticket, stopped",
    "- [ ] T-E902-01 [P0] qa-engineer: the passed ticket",
    "- [ ] T-E902-02 [P0] sr-engineer: the passed ticket, still open",
  ]);
  await seed(ws);
  const r = await pass(ws, ["T-E902-01"]);
  assert.ok(r.isError, r.text);
  assert.deepEqual(listedIds(r.text), ["T-E902-02"], "names the own open row only, never the sibling's T-E901-01");
  assert.match(r.text, /\. Lane ledger \S+ has open task\(s\) not in completed_tasks\. /, r.text);
  assert.ok(r.text.includes(LEDGER_REL), "message names the lane ledger");
  assert.ok(r.text.endsWith(PINNED_HINT), "the rejection ends with the pinned hint, byte for byte");
  const st = JSON.parse(readHandoffState(ws));
  assert.notEqual(st.status, "PASS", "handoff must not be written on rejection");
});

test("S3 — ids without a ticket part still count", async () => {
  const ws = mkWs([
    "- [ ] T-1 [P0] qa-engineer: a row with no ticket part",
    "- [ ] T-E901-01 [P0] qa-engineer: sibling ticket, stopped",
  ]);
  await seed(ws);
  const r = await pass(ws, []);
  assert.ok(r.isError, r.text);
  assert.deepEqual(listedIds(r.text), ["T-1"], "T-1 has no ticket part and blocks; the sibling's T-E901-01 is skipped");
});

test("S4 — the lane's own first ticket counts", async () => {
  const ws = mkWs(["- [ ] T-E900-01 [P0] qa-engineer: the lane's first ticket"]);
  await seed(ws);
  const r = await pass(ws, []);
  assert.ok(r.isError, r.text);
  assert.deepEqual(listedIds(r.text), ["T-E900-01"], "e900 is a whole part of e900-e902-fix, so its row blocks");
});

test("S5 — the ticket part matches whole parts only", async () => {
  const ws = mkWs(["- [ ] T-E90-01 [P0] qa-engineer: a prefix of e900, not a part"]);
  await seed(ws);
  const r = await pass(ws, []);
  assert.ok(!r.isError, `e90 is not a whole part of e900-e902-fix (only a prefix of e900), so T-E90-01 is skipped: ${r.text}`);
});

test("E510 context — the two-argument listOpenFeatureTasks call returns what it returns today (e247; E615, E616: role rows listed)", () => {
  const rows = [
    { id: "T-1", completed: false, description: "[P0] qa (first)" },
    { id: "T-E901-01", completed: false, description: "[P0] qa (sibling)" },
    { id: "T-E90-01", completed: false, description: "[P0] qa (prefix)" },
    { id: "T-E901-01", completed: false, description: "[P0] qa (dup)" },
    { id: "T-E902-01", completed: true, description: "[P0] qa (ticked)" },
    { id: "T-E902-02", completed: false, description: "release-engineer (bump)" },
    { id: "A", completed: false, description: "[P2] doc-writer: docs" },
    { id: "C", completed: false, description: "qa (x)" },
  ];
  assert.deepEqual(listOpenFeatureTasks(rows, new Set()), ["T-1", "T-E901-01", "T-E90-01", "T-E902-02", "A", "C"]);
  assert.deepEqual(listOpenFeatureTasks(rows, new Set(["C"])), ["T-1", "T-E901-01", "T-E90-01", "T-E902-02", "A"]);
});

test("E510 context — the PASS_TASKS_INCOMPLETE hint stays byte for byte as pinned (e448)", () => {
  assert.equal(gate("PASS_TASKS_INCOMPLETE").hintStatic, PINNED_HINT);
});
