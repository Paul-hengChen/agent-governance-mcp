// Coded by @qa-engineer
// Tests for the visual-round counter, cap and hand-off rules
// (specs/pixel-perfect-fixes-v3.14.md — AC-8, AC-9, AC-11): it increments only
// on a qa-engineer FAIL with a visual_fail: note, resets on PASS or
// (pm, In_Progress), caps at 6 (five fails, then pm only), and from round 3
// allows the sr-engineer -> pm split escalation.
// E435: computeNewRound loses its leading qa slot (signature now
// (prev_review_round, prev_visual_round, next, prev?, next_pending_notes?, ...))
// and no longer returns qa_round / qa_rounds_total. The visual-round counting
// itself is unchanged here (E420 owns the visual family).

import { test } from "node:test";
import assert from "node:assert/strict";

// E591 (docs/tickets/E591.md): the visual round counter, its cap and
// VISUAL_ROUND_EXCEEDED are retired (nothing has ticked them since E435).
// computeNewRound keeps the positional prev_visual_round slot but ignores it
// and returns no visual key; VISUAL_ROUND_CAP_EXPORTED is gone; validateTransition
// applies no visual cap. The AC-8 / AC-11 tests below pin that absence; the
// AC-9 split-escalation edge is unchanged.

// Namespace import: VISUAL_ROUND_CAP_EXPORTED must be absent, and a named import
// of a missing export would fail the whole file at link time.
import * as T from "../dist/tools/transitions.js";

const { computeNewRound, validateTransition } = T;
const VISUAL_KEYS = ["visual_round", "visual_rounds_total"];
const noVisualKey = (result, label) => {
  for (const k of VISUAL_KEYS) assert.equal(k in result, false, `${label}: E591 — no ${k} in the result`);
};

// ---------- the visual-round counter is gone (AC-8, E591) ----------

test("AC-8 (E591): (qa-engineer, FAIL) + visual_fail: token → no visual_round in the result", () => {
  // Why: the visual_fail: token used to tick visual_round; the counter is
  // retired, so the token changes nothing and no visual key comes back.
  const result = computeNewRound(
    0, 0,
    { agent: "qa-engineer", status: "FAIL" },
    undefined,
    ["visual_fail: datetime.picker, keyboard.virtual", "next_role: sr-engineer"],
  );
  noVisualKey(result, "visual_fail FAIL");
  assert.equal("qa_round" in result, false, "E435: no qa_round in the result");
});

test("AC-8 (E591): a non-zero prev_visual_round slot is ignored on FAIL, PASS, pm re-entry and other writes", () => {
  // Why: R16 keeps the slot so positional callers do not shift; its value must
  // never leak into the result.
  for (const next of [
    { agent: "qa-engineer", status: "FAIL" },
    { agent: "qa-engineer", status: "PASS" },
    { agent: "pm", status: "In_Progress" },
    { agent: "sr-engineer", status: "In_Progress" },
    { agent: "code-reviewer", status: "In_Progress" },
    { agent: "code-reviewer", status: "FAIL" },
    { agent: "architect", status: "In_Progress" },
  ]) {
    noVisualKey(computeNewRound(0, 4, next, undefined, ["visual_fail: pixel"]), `${next.agent}:${next.status}`);
  }
});

// ---------- the visual round cap is gone (AC-8, E591) ----------

test("AC-8 (E591): VISUAL_ROUND_CAP_EXPORTED is no longer exported", () => {
  // Why: a cap nothing can reach is a false promise to SOPs and tooling that grep it.
  assert.equal("VISUAL_ROUND_CAP_EXPORTED" in T, false, "VISUAL_ROUND_CAP_EXPORTED removed");
});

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

// ---------- a mid-loop hand-off from sr-engineer to pm is allowed (AC-9) ----------

test("AC-9: at visual_round=3, (sr-engineer → pm, In_Progress) is accepted", () => {
  // Why: the constitutional split-escalation early-escape path. Without
  // this transition being allowed, sr-engineer would have to grind 2 more
  // rounds before PM could split the widget into sub-tasks.
  const rejection = validateTransition({
    prev: { agent: "sr-engineer", status: "In_Progress" },
    next: { agent: "pm", status: "In_Progress" },
    prev_review_round: 0,
    prev_visual_round: 3,
    next_pending_notes: ["visual_split_requested: datetime.picker too large to converge", "next_role: pm"],
  });
  assert.equal(rejection, null, "split-escalation transition must be allowed at visual_round=3");
});

test("AC-9: split escalation also allowed at rounds 4 and 5 (Round 3-5 window)", () => {
  for (const round of [3, 4, 5]) {
    const rejection = validateTransition({
      prev: { agent: "sr-engineer", status: "In_Progress" },
      next: { agent: "pm", status: "In_Progress" },
        prev_review_round: 0,
      prev_visual_round: round,
      next_pending_notes: ["visual_split_requested: <reason>"],
    });
    assert.equal(rejection, null, `split escalation must be allowed at visual_round=${round}`);
  }
});

// ---------- computeNewRound's return shape (AC-11, E591) ----------

test("AC-11 (E591): callers passing 0 in the visual slot get { review_round, hop_count, review_rounds_total } only", () => {
  // Re-baselined expectation (E591): computeNewRound's return shape loses
  // visual_round and visual_rounds_total. No prev arg here (defaults to null
  // agent), so next.agent="sr-engineer" is a role transition → hop_count = 1;
  // next.agent is not code-reviewer, so the review total holds at 0.
  const result = computeNewRound(
    1, 0,
    { agent: "sr-engineer", status: "In_Progress" },
  );
  assert.deepEqual(result, { review_round: 1, hop_count: 1, review_rounds_total: 0 });
});

test("AC-11 (E591): visual_fail tokens with any whitespace no longer change the result", () => {
  // Why: the token detector is gone with the counter; every spelling of the
  // token yields the same result as no token at all.
  const base = computeNewRound(0, 0, { agent: "qa-engineer", status: "FAIL" }, undefined, []);
  for (const note of ["visual_fail: pixel", "  visual_fail: widget", "visual_fail:   ", "all visual checks fine, no visual_fail observed"]) {
    const result = computeNewRound(0, 0, { agent: "qa-engineer", status: "FAIL" }, undefined, [note]);
    assert.deepEqual(result, base, `note "${note}" changes nothing`);
    noVisualKey(result, `note "${note}"`);
  }
});
