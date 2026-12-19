// Coded by @qa-engineer
// Tests for docs/tickets/E616.md (specs/e616-remove-doc-writer.md): S1 to S3. S4 (the full suite) is a command:
// `node scripts/test-lock.mjs -- npm test`.
//
// WHY: doc-writer is never started by the routed flows, writes no governed state, and nothing reads what it writes;
// doc edits that belong to a change are made inside the chain (ruling R1). So the role leaves agc entirely: nothing
// served may offer it (S1), the open-task check stops exempting its rows so every open ledger row counts at PASS (S2,
// R3), and the shipped content and templates stop naming it (S3, R2, R6).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { forceSeedStamp, forceSeedStampIfExists } from "./e148-seed-stamp.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { TOOL_REGISTRY, PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { ROLE_SKILL_MAP } = await imp("dist/tools/role.js");
const { GATE_REGISTRY } = await imp("dist/gates/registry.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { writeHandoffState } = await imp("dist/tools/handoff.js");
const { markStateRead, resetSession } = await imp("dist/guards/session.js");

const ROLE = "doc-writer";

const tmpDirs = [];
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// ------------------------------------------------------------------ server harness (the real tool entries)

const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const text = (r) => r?.content?.[0]?.text ?? "";
const rejected = (r) => Boolean(r?.isError) || text(r).startsWith("⛔");
const state = (ws) => new FileHandoffStorage().parse(ws);

async function seed(ws, { feature, agent, status, notes = ["seed"] }) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status, completedTasks: [], pendingNotes: notes, lastAgent: agent,
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}
async function upd(ws, args) {
  setActiveStorage(new FileHandoffStorage());
  forceSeedStampIfExists(ws);
  resetSession(ws);
  markStateRead(ws);
  try {
    return await UPD.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
  } catch (err) {
    return { isError: true, content: [{ type: "text", text: `⛔ ${err.message}` }] };
  }
}

// Every file under a directory, relative to the repository root.
function walk(rel) {
  const abs = path.join(ROOT, rel);
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) => {
    const child = path.posix.join(rel, d.name);
    return d.isDirectory() ? walk(child) : [child];
  });
}

// ================================================================== S1

test("S1 — doc-writer is gone from the served surface", async () => {
  // The prompt list: 11 prompts, none of them doc-writer, none loading the deleted SOP.
  const prompts = PROMPT_REGISTRY.map((p) => p.name);
  assert.ok(!prompts.includes(ROLE), `prompt list holds no ${ROLE}: ${prompts.join(", ")}`);
  assert.equal(prompts.length, 11, `11 prompts: ${prompts.join(", ")}`);
  assert.ok(!PROMPT_REGISTRY.some((p) => p.skillFile === "skill-doc-writer.md"), "no prompt loads the deleted SOP");

  // ROLE_SKILL_MAP: no key and no value naming the role.
  assert.ok(!Object.keys(ROLE_SKILL_MAP).includes(ROLE), `ROLE_SKILL_MAP has no ${ROLE} key`);
  assert.ok(!Object.values(ROLE_SKILL_MAP).includes("skill-doc-writer.md"), "ROLE_SKILL_MAP maps to no doc-writer SOP");

  // tw_switch_role: the JSON-schema enum holds no doc-writer, and the zod boundary refuses it.
  const sw = TOOL_REGISTRY.find((e) => e.name === "tw_switch_role");
  const roleEnum = sw.inputSchema.properties.role.enum;
  assert.ok(!roleEnum.includes(ROLE), `tw_switch_role role enum holds no ${ROLE}: ${roleEnum.join(", ")}`);
  let swResult;
  try {
    swResult = await sw.run({ workspace_path: mkWs("e616-s1-sw-"), role: ROLE });
  } catch (err) {
    swResult = { isError: true, content: [{ type: "text", text: err.message }] };
  }
  assert.ok(swResult.isError, `tw_switch_role(${ROLE}) is refused at the tool boundary: ${text(swResult)}`);
  assert.ok(!/## Core SOP|# Skill: doc-writer/.test(text(swResult)), "no SOP text is returned");

  // The shipped templates: no file named for the role.
  for (const rel of walk("templates")) {
    assert.ok(!rel.includes(ROLE), `no template file named for ${ROLE}: ${rel}`);
  }

  // The three deleted files.
  for (const rel of [
    "content/skill-doc-writer.md",
    "prompts/doc-writer.ts",
    "templates/claude-code-agents/doc-writer.md",
  ]) {
    assert.ok(!fs.existsSync(path.join(ROOT, rel)), `${rel} does not exist`);
  }
});

// ================================================================== S2

// The PASS_TASKS_INCOMPLETE hint after the ticket: the existing hint with its last (exempt-rows) sentence deleted.
// Source: specs/e616-remove-doc-writer.md ## Copy / Strings, hint.PASS_TASKS_INCOMPLETE.
const HINT =
  "A code-reviewer PASS must account for every open task in the feature's lane ledger: add each listed id to " +
  "completed_tasks with its QA evidence (a covers: line counts), or void a dropped task with tw_void_task, then " +
  "retry the PASS.";

test("S2 — An open doc-writer row blocks the judge's PASS", async () => {
  const F = "e900-x";
  const ws = mkWs("e616-s2-");
  // A feature lane: branch feat/e900-x, lane ledger .current/e900/tasks.md (the open-task gate is armed).
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/feat/e900-x\n");
  const ledger = path.join(ws, ".current", "e900", "tasks.md");
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  fs.writeFileSync(
    ledger,
    [
      "<!-- schema_version: 2 -->",
      "# Tasks",
      "",
      "## Active",
      "",
      "- [x] T-1 [P0] qa (first)",
      "- [ ] T-2 [P2] doc-writer: docs",
      "",
    ].join("\n"),
  );
  await seed(ws, { feature: F, agent: "code-reviewer", status: "In_Progress", notes: ["code-reviewer: claiming review"] });
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "review_reports", "review_T-1.md"), "# Code review\n\nVerdict: APPROVED\n");

  const r = await upd(ws, {
    active_feature: F, status: "PASS", agent_id: "code-reviewer", completed_tasks: ["T-1"],
    qa_review: "ok", pending_notes: ["code-reviewer: PASS"],
  });
  assert.ok(rejected(r), `the PASS is rejected: ${text(r)}`);
  assert.ok(text(r).includes("PASS_TASKS_INCOMPLETE: T-2."), `the open-task check names the doc-writer row: ${text(r)}`);
  assert.ok(!/exempt/i.test(text(r)), `the rejection carries no sentence about exempt rows: ${text(r)}`);
  assert.notEqual(state(ws).status, "PASS", "no state written");

  // The registered hint is the shortened text, with no exempt-rows sentence.
  const gate = GATE_REGISTRY.find((g) => g.errorCode === "PASS_TASKS_INCOMPLETE");
  assert.ok(gate, "PASS_TASKS_INCOMPLETE is registered");
  assert.equal(gate.hintStatic, HINT, "the hint is the existing hint with its exempt-rows sentence deleted");
});

// ================================================================== S3

test("S3 — The content no longer names the role", () => {
  const hits = [];
  for (const rel of [...walk("content"), ...walk("templates")]) {
    fs.readFileSync(path.join(ROOT, rel), "utf-8").split("\n").forEach((line, i) => {
      if (line.includes(ROLE)) hits.push(`${rel}:${i + 1}: ${line.slice(0, 160)}`);
    });
  }
  assert.deepEqual(hits, [], `no doc-writer in content/ or templates/:\n${hits.join("\n")}`);
});
