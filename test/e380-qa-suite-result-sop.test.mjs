// Coded by @qa-engineer
// Tests for specs/e247-qa-pass-unticked-gate.md AC9, AC13 (E380, E237 (a)).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";

// E433: the PASS write moved from the qa SOP to the code-reviewer SOP (the chain's judge);
// qa-engineer is the test author now and writes no PASS. The pinned line is the PASS row bullet.
const SOP = fs.readFileSync(new URL("../content/skill-code-reviewer.md", import.meta.url), "utf-8");
const QA_SOP = fs.readFileSync(new URL("../content/skill-qa-engineer.md", import.meta.url), "utf-8");

// E556 re-pin: the PASS row names the judge-report fields (spec Copy e556.sop.pass-row, verbatim).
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
