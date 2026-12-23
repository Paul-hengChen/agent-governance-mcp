import { test } from "node:test";
import assert from "node:assert/strict";

import { validateTransition } from "../dist/tools/transitions.js";

test("E128 repro (E615): sr-engineer:Blocked -> sr-engineer:Blocked is accepted; the incident pair release-engineer:Blocked -> release-engineer:Blocked is rejected AGENT_ID_REQUIRED", () => {
  const result = validateTransition({
    prev: { agent: "sr-engineer", status: "Blocked" },
    next: { agent: "sr-engineer", status: "Blocked" },
    prev_review_round: 0,
  });
  assert.equal(
    result,
    null,
    `expected acceptance (null), got rejection: ${JSON.stringify(result)}`,
  );
  const gone = validateTransition({
    prev: { agent: "release-engineer", status: "Blocked" },
    next: { agent: "release-engineer", status: "Blocked" },
    prev_review_round: 0,
  });
  assert.equal(gone?.error, "AGENT_ID_REQUIRED", `release-engineer is no longer an agent_id: ${JSON.stringify(gone)}`);
});
