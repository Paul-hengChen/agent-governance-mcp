import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const FIX = "update the 'Server-read-only' line of content/skill-coordinator-lite.md (E409) to match";

function body(src, name) {
  const start = src.indexOf(`export async function ${name}(`);
  assert.ok(start >= 0, `${name} must exist in tools/tasks.ts`);
  const next = src.indexOf("\nexport ", start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

const tasks = read("tools/tasks.ts");

test("AC2 (E435): handleCompleteTask is agent-gated (requireJudge), so lite's server-rejected claim holds", () => {
  const b = body(tasks, "handleCompleteTask");
  assert.match(b, /requireJudge\(/, FIX);
  assert.doesNotMatch(b, /requireQaEngineer\(/, "the removed qa-only gate must not return (E435)");
});

for (const [fn, tool] of [
  ["handleAddTask", "tw_add_task"],
  ["handleRollbackTask", "tw_rollback_task"],
  ["handleVoidTask", "tw_void_task"],
]) {
  test(`AC2: ${fn} runs enforcePreFlight and no agent gate, so ${tool} is SOP-forbidden only`, () => {
    const b = body(tasks, fn);
    assert.match(b, new RegExp(`enforcePreFlight\\([^)]*"${tool}"`), `${fn} keeps pre-flight`);
    assert.doesNotMatch(b, /requireJudge\(|requireQaEngineer\(|requireAgent|\.agent_id/, `${fn} gained an agent gate; ${FIX}`);
  });
}

test("AC2: tw_update_state rejects a write with no agent_id (AGENT_ID_REQUIRED) as precedence step 1", () => {
  const src = read("tools/transitions.ts");
  const start = src.indexOf("export function validateTransition(");
  assert.ok(start >= 0, "validateTransition must exist");
  const b = src.slice(start, start + 800);
  const nullCheck = b.indexOf("req.next.agent === null");
  const code = b.indexOf('"AGENT_ID_REQUIRED"');
  assert.ok(nullCheck >= 0 && code > nullCheck, `missing agent_id must map to AGENT_ID_REQUIRED; ${FIX}`);
});
