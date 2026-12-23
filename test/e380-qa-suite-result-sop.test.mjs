import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";

const SOP = fs.readFileSync(new URL("../content/skill-code-reviewer.md", import.meta.url), "utf-8");
const QA_SOP = fs.readFileSync(new URL("../content/skill-qa-engineer.md", import.meta.url), "utf-8");

const PASS_WRITE =
  "- **PASS row**: `tw_update_state(status=PASS, agent_id=\"code-reviewer\", review_verdict=\"APPROVED\", completed_tasks=[<ids>], qa_review=\"<summary>\", qa_suite_result={passed, total, failed, exit_code, command}, expected_red_diff, ac_execution_log)` from the full suite. `completed_tasks` lists every feature task, qa-engineer's and sr-engineer's (else `PASS_TASKS_INCOMPLETE`). The server writes the judge report from the fields and checks it (else `MISSING_EVIDENCE` / `QA_COMPLETION_EVIDENCE_MISSING`). Then `tw_complete_task(<task-id>, agent_id=\"code-reviewer\")` per id.";

function passLine() {
  return SOP.split("\n").find((l) => l.startsWith("- **PASS row**"));
}

test("AC9: skill-code-reviewer.md's PASS row equals the pinned PASS write byte for byte", () => {
  assert.equal(passLine(), PASS_WRITE);
});

test("AC13: the rejection row carries qa_suite_result too", () => {
  const rejection = SOP.split("\n").find((l) => l.startsWith("- **Rejection rows**"));
  assert.ok(rejection && rejection.includes("qa_suite_result"), "FAIL writes carry qa_suite_result too");
});

test("AC9: qa-engineer's SOP no longer carries a PASS write", () => {
  assert.ok(!QA_SOP.includes('status=PASS, agent_id="qa-engineer"'), "qa-engineer writes no PASS");
});
