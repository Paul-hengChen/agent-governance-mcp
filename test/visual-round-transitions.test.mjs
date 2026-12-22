// Coded by @qa-engineer
// A handoff written before the visual round cap was retired (E591) still moves:
// its prev_visual_round blocks no transition.

import { test } from "node:test";
import assert from "node:assert/strict";
import { validateTransition } from "../dist/tools/transitions.js";

// ---------- the visual round cap is gone (AC-8, E591) ----------

test("AC-8 (E591): a prev_visual_round at the old cap no longer rejects an sr-engineer transition", () => {
  const rejection = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "sr-engineer", status: "In_Progress" },
    prev_review_round: 0,
    prev_visual_round: 6,
    next_pending_notes: ["visual_fail: pixel"],
  });
  assert.equal(rejection, null, "no VISUAL_ROUND_EXCEEDED any more");
});

test("AC-8: (pm, In_Progress) is still accepted from (qa-engineer, FAIL)", () => {
  const rejection = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "pm", status: "In_Progress" },
    prev_review_round: 0,
    prev_visual_round: 6,
  });
  assert.equal(rejection, null, "PM rebudget stays accepted");
});
