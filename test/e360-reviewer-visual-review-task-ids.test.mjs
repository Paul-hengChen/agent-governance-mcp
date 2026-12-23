import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
test("AC-E360-1: every visual tw_update_state(status=FAIL call carries review_task_ids and the code-reviewer identity", () => {
  const SKILL = fs.readFileSync(path.join(ROOT, "content/skill-reviewer-visual.md"), "utf-8");
  const calls = SKILL.split("\n").filter((l) => l.includes("tw_update_state(status=FAIL"));
  for (const l of calls) {
    assert.match(l, /review_task_ids=\[/, `FAIL call names review_task_ids: ${l.slice(0, 120)}`);
    assert.match(l, /agent_id="code-reviewer"/, `FAIL call is a code-reviewer write: ${l.slice(0, 120)}`);
  }
  assert.ok(!SKILL.includes('agent_id="qa-engineer"'), "no qa-engineer visual FAIL call remains");
});
