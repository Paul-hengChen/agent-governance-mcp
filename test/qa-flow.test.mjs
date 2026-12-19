// Coded by @qa-engineer
// Tests for tools/transitions.ts + tools/evidence-file.ts + handoff qa_round
// round-trip (v3.2.0 QA-Flow Enforcement). Imports compiled dist/.
// Extra rationale: specs/e260h-comment-rationale.md (section test/qa-flow.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  validateTransition,
  computeNewRound,
  ALLOWED_TRANSITIONS,
} from "../dist/tools/transitions.js";
// Namespace import for the exports E435 adds or removes (requireJudge's new
// contract, ROUND_CAP_EXPORTED gone): a named import of a missing export
// fails module linking and would turn every test in this file into one error.
import * as T from "../dist/tools/transitions.js";
import {
  recordReviewInFile,
  hasEvidenceInFile,
} from "../dist/gates/qa-review.js";
import {
  recordCodeReviewInFile,
  hasCodeReviewEvidenceInFile,
} from "../dist/gates/code-review.js";
import { parseHandoff, writeHandoffState } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

function mkWorkspace(prefix = "twqa-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// All 8 routing-chain roles, in the same order the exhaustive transition-
// matrix sweep further down uses, so the per-role sweeps and that sweep stay
// easy to cross-check by eye. Also used by the Blocked self-loop sweeps.
// (T-E53-03(h), T-QA-E128-01)
const EIGHT_ROLES = [
  "pm",
  "researcher",
  "design-auditor",
  "architect",
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
  "release-engineer",
];
// E612 re-pin (docs/tickets/E612.md change 3): isAgent no longer accepts design-auditor, so the per-role sweeps
// that write as each role run over the seven roles left. The exhaustive matrix sweep keeps all eight in its
// universe, so it still proves no edge reaches design-auditor and its two legacy exit keys still lead to pm.
// E613 re-pin (docs/tickets/E613.md change 4): isAgent no longer accepts researcher either, so six roles write; the
// matrix sweep keeps researcher in its universe too, so it proves no edge reaches or leaves researcher.
const AGENT_ROLES = EIGHT_ROLES.filter((r) => r !== "design-auditor" && r !== "researcher");

// E435 copy texts (specs/e435-remove-old-path-architecture.md, Copy / Strings),
// frozen here so a wording drift in the server shows up as a red test.
// E537 S1 (docs/tickets/E537.md): the pre-v5 migration guide is deleted, so the sentence that pointed at it
// is gone from every rejection text; each hint now ends at its step hint, and no text names the guide or the
// pre-v5 chain.
const OLD_CHAIN_POINTERS = ["docs/migration-v5.md", "pre-v5 chain"];
function assertNoOldChainPointer(t, label) {
  for (const p of OLD_CHAIN_POINTERS) assert.ok(!t.includes(p), `${label}: rejection text does not name ${p}: ${t}`);
}
const PM_TO_SR_HINT = (a) =>
  ` The build entry is qa-engineer: hand off ${a}:In_Progress → qa-engineer:In_Progress; qa-engineer writes the scenario tests, or records that the ticket needs no new test, before sr-engineer builds.`;
const QA_JUDGE_HINT =
  " qa-engineer writes tests and never writes PASS or FAIL: code-reviewer is the judge and writes them from code-reviewer:In_Progress.";
const REVIEWER_TO_QA_HINT =
  ' code-reviewer is the judge and closes the feature: approve with code-reviewer:PASS (review_verdict: "APPROVED"), or reject with code-reviewer:FAIL; qa-engineer does not follow code-reviewer.';

// ---------- requireJudge (A — handler-side agent gate; E435: code-reviewer, unconditional) ----------

test("requireJudge accepts agent_id='code-reviewer' with no marker argument; requireQaEngineer is no longer exported", () => {
  // WHY: E435 has one chain, so the judge is code-reviewer on every feature;
  // there is no marker to pass and no qa-engineer fallback to export.
  assert.deepEqual(T.requireJudge("code-reviewer", "tw_complete_task"), { ok: true });
  assert.equal(T.requireQaEngineer, undefined, "requireQaEngineer must be removed (E435)");
});

test("requireJudge rejects qa-engineer, names code-reviewer as the judge, and adds no pre-v5 pointer (E537 S1)", () => {
  // WHY: a qa-engineer completing tasks is the old-path habit; the message
  // points it at the judge, and (E537) no longer at the deleted migration guide.
  const r = T.requireJudge("qa-engineer", "tw_complete_task");
  assert.equal(r.ok, false);
  assert.equal(
    r.message,
    `⛔ BLOCKED: tw_complete_task is reserved for code-reviewer, the chain's judge. Called by "qa-engineer". ` +
      `Hand off to code-reviewer and pass agent_id="code-reviewer".`,
  );
  assertNoOldChainPointer(r.message, "requireJudge(qa-engineer)");
});

test("requireJudge rejects sr-engineer and undefined with the judge named and no migration hint", () => {
  const sr = T.requireJudge("sr-engineer", "tw_complete_task");
  assert.equal(sr.ok, false);
  assert.match(sr.message, /tw_complete_task is reserved for code-reviewer, the chain's judge/);
  assert.match(sr.message, /sr-engineer/);
  assertNoOldChainPointer(sr.message, "requireJudge(sr-engineer)");
  const none = T.requireJudge(undefined, "tw_update_state(status=PASS)");
  assert.equal(none.ok, false);
  assert.match(none.message, /reserved for code-reviewer, the chain's judge/);
  assert.match(none.message, /unidentified agent/);
});

// ---------- validateTransition — fresh workspace ----------

test("validateTransition: null→(pm, In_Progress) accepted", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "pm", status: "In_Progress" },
  });
  assert.equal(r, null);
});

// E613 re-pin (docs/tickets/E613.md change 4): isAgent no longer accepts researcher.
test("validateTransition: null→(researcher, In_Progress) REJECTED AGENT_ID_REQUIRED — researcher is no longer a role (E613)", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "researcher", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

// E612 re-pin (docs/tickets/E612.md change 3): isAgent no longer accepts design-auditor.
test("validateTransition: null→(design-auditor, In_Progress) REJECTED AGENT_ID_REQUIRED — design-auditor is no longer a role (E612; was accepted since v3.8.0)", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "design-auditor", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("validateTransition: design-auditor→pm accepted — auditor hands off to PM (v3.8.0)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "design-auditor", status: "In_Progress" },
      next: { agent: "pm", status: "In_Progress" },
    }),
    null,
  );
});

test("validateTransition: design-auditor→sr-engineer REJECTED — auditor must go via PM (v3.8.0)", () => {
  const r = validateTransition({
    prev: { agent: "design-auditor", status: "In_Progress" },
    next: { agent: "sr-engineer", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
});

// E612 re-pin (docs/tickets/E612.md change 3): isAgent no longer accepts design-auditor.
test("validateTransition: researcher→design-auditor REJECTED AGENT_ID_REQUIRED — design-auditor is no longer a role (E612; was accepted since v3.8.0)", () => {
  const r = validateTransition({
    prev: { agent: "researcher", status: "In_Progress" },
    next: { agent: "design-auditor", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

// E612 re-pin (docs/tickets/E612.md change 3): isAgent no longer accepts design-auditor.
test("validateTransition: pm→design-auditor REJECTED AGENT_ID_REQUIRED — design-auditor is no longer a role (E612; was accepted since v3.8.0)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "design-auditor", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("validateTransition: null→(sr-engineer, In_Progress) REJECTED — must start at pm", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "sr-engineer", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.equal(r.attempted.prev_agent, null);
  assert.equal(r.attempted.new_agent, "sr-engineer");
  assert.ok(Array.isArray(r.allowed));
});

test("validateTransition: null→(qa-engineer, PASS) REJECTED with the qa-judge step hint (E435 S4)", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "qa-engineer", status: "PASS" },
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.hint.endsWith(QA_JUDGE_HINT), `S4 hint expected, got ${r.hint}`);
  assertNoOldChainPointer(r.hint, "old-path step");
});

// ---------- validateTransition — pm transitions ----------

test("validateTransition: pm→architect accepted", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "pm", status: "In_Progress" },
      next: { agent: "architect", status: "In_Progress" },
    }),
    null,
  );
});

test("validateTransition: pm→sr-engineer REJECTED — the build entry is qa-engineer, hint names it (E435 S1)", () => {
  // WHY: E435 removes the old build path; sr-engineer builds only to tests
  // qa-engineer wrote first. The hint names the legal step and nothing more
  // (E537: no pointer at the deleted migration guide).
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "sr-engineer", status: "In_Progress" },
  });
  assert.ok(r, "pm -> sr-engineer must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.hint.endsWith(PM_TO_SR_HINT("pm")), `S1 hint expected, got ${r.hint}`);
  assertNoOldChainPointer(r.hint, "old-path step");
  assert.ok(r.allowed.some((a) => a.new_agent === "qa-engineer" && a.new_status === "In_Progress"));
  assert.ok(!r.allowed.some((a) => a.new_agent === "sr-engineer"), "sr-engineer is not a pm successor");
});

test("validateTransition: pm→qa-engineer accepted with no resume_of — qa-engineer is the build entry (E435)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
  });
  assert.equal(r, null, `pm -> qa-engineer is an ordinary edge, got ${JSON.stringify(r)}`);
});

// ---------- validateTransition — sr-engineer / qa-engineer happy path ----------

test("validateTransition: sr-engineer→qa-engineer accepted — sr-engineer returns a test to its author (E435)", () => {
  // WHY: on the one chain qa-engineer writes the tests before sr builds, so
  // sr-engineer:In_Progress -> qa-engineer:In_Progress is the sr return edge
  // (capped by SR_RETURN_CAP_EXCEEDED), not a hand-off to a closing qa. The
  // forward edge stays code-reviewer:In_Progress, first in the row.
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 0,
    prev_sr_return_count: 0,
  });
  assert.equal(r, null, `sr -> qa return must be accepted, got ${JSON.stringify(r)}`);
  assert.deepEqual(ALLOWED_TRANSITIONS.get("sr-engineer:In_Progress")[0], {
    agent: "code-reviewer",
    status: "In_Progress",
  });
});

test("validateTransition: sr-engineer→qa-engineer:PASS REJECTED with the qa-judge step hint (E435 S4)", () => {
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "PASS" },
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.hint.endsWith(QA_JUDGE_HINT), `S4 hint expected, got ${r.hint}`);
  assertNoOldChainPointer(r.hint, "old-path step");
});

test("validateTransition: qa-engineer In_Progress→PASS REJECTED — code-reviewer is the judge (E435 S4)", () => {
  // WHY: builder != judge; qa-engineer is the test author and never closes.
  const r = validateTransition({
    prev: { agent: "qa-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "PASS" },
  });
  assert.ok(r, "qa-engineer PASS must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.hint.endsWith(QA_JUDGE_HINT), `S4 hint expected, got ${r.hint}`);
  assertNoOldChainPointer(r.hint, "old-path step");
  assert.ok(!r.allowed.some((a) => a.new_status === "PASS"), "qa-engineer:In_Progress has no PASS successor");
});

test("validateTransition: qa-engineer In_Progress→FAIL REJECTED — code-reviewer is the judge (E435 S5)", () => {
  const r = validateTransition({
    prev: { agent: "qa-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "FAIL" },
  });
  assert.ok(r, "qa-engineer FAIL must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.hint.endsWith(QA_JUDGE_HINT), `S5 hint expected, got ${r.hint}`);
  assertNoOldChainPointer(r.hint, "old-path step");
});

// qa-engineer:FAIL and qa-engineer:PASS are legacy exit keys (E435 DR-3): no
// longer reachable as targets, kept so a workspace left there can leave.
test("validateTransition: qa-engineer FAIL→sr-engineer accepted (legacy exit key)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "qa-engineer", status: "FAIL" },
      next: { agent: "sr-engineer", status: "In_Progress" },
    }),
    null,
  );
});

test("validateTransition: qa-engineer PASS→pm accepted (legacy exit key: next feature)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "qa-engineer", status: "PASS" },
      next: { agent: "pm", status: "In_Progress" },
    }),
    null,
  );
});

// ---------- self-loop fast path ----------

test("validateTransition: same-agent self-loop In_Progress→In_Progress accepted (sr-engineer)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "sr-engineer", status: "In_Progress" },
      next: { agent: "sr-engineer", status: "In_Progress" },
    }),
    null,
  );
});

test("validateTransition: self-loop does NOT apply across status change", () => {
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "In_Progress" },
    next: { agent: "sr-engineer", status: "PASS" },
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
});

// ---------- Blocked→Blocked self-loop fast path (T-QA-E128-01, E128) ----------
// A role stranded in Blocked with a malformed record may correct its own record
// without misstating its status. transitions.ts step 3 names same-agent
// Blocked→Blocked as an explicit pair, not a same-status wildcard, so PASS and
// FAIL stay terminal. These tests pin the added edges and every role's terminality.

test("T-QA-E128-01(a): same-agent Blocked→Blocked self-loop is accepted for all 7 agent roles (E612)", () => {
  // WHY: the fast path is role-agnostic (it keys only on prev.agent ===
  // next.agent), so only a sweep over every role proves it, not one example
  // pair. pm is included even though it also has its own static pm:Blocked ->
  // pm:Blocked table row: both paths now cover pm, with no side effect on the
  // counters, so the same assertion must hold for pm as well. (E58)
  for (const role of AGENT_ROLES) {
    const r = validateTransition({
      prev: { agent: role, status: "Blocked" },
      next: { agent: role, status: "Blocked" },
      prev_review_round: 0,
    });
    assert.equal(r, null, `${role}:Blocked -> ${role}:Blocked must be accepted`);
  }
});

test("T-QA-E128-01(b): same-agent PASS→PASS is rejected for all 7 agent roles (E612) (terminality stays structural, not merely tested for qa-engineer)", () => {
  // WHY: a role at PASS must never be accepted writing PASS again. The fast
  // path names two explicit pairs rather than a same-status wildcard because a
  // wildcard would have silently reopened PASS->PASS the moment
  // Blocked->Blocked was added. Sweeping all 8 roles makes "PASS is terminal"
  // a property of the fast path itself, not an accident of which role happened
  // to get exercised. (E86, E128)
  for (const role of AGENT_ROLES) {
    const r = validateTransition({
      prev: { agent: role, status: "PASS" },
      next: { agent: role, status: "PASS" },
      prev_review_round: 0,
    });
    assert.ok(r, `${role}:PASS -> ${role}:PASS must be rejected`);
    assert.equal(r.error, "TRANSITION_REJECTED", `${role}:PASS -> ${role}:PASS must reject as TRANSITION_REJECTED`);
  }
});

test("T-QA-E128-01(c): same-agent FAIL→FAIL is rejected for all 7 agent roles (E612)", () => {
  // WHY: symmetric to (b) — FAIL is not named as an accepted pair either, and
  // a same-status wildcard would have opened this one too. code-reviewer and
  // qa-engineer are the two roles with a real FAIL status in normal flow;
  // sweeping all 8 proves the exclusion is structural rather than
  // coincidentally true only for the roles that currently reach FAIL.
  for (const role of AGENT_ROLES) {
    const r = validateTransition({
      prev: { agent: role, status: "FAIL" },
      next: { agent: role, status: "FAIL" },
      prev_review_round: 0,
    });
    assert.ok(r, `${role}:FAIL -> ${role}:FAIL must be rejected`);
    assert.equal(r.error, "TRANSITION_REJECTED", `${role}:FAIL -> ${role}:FAIL must reject as TRANSITION_REJECTED`);
  }
});

// ---------- round-cap override ----------

// E435 (OQ (a) drop): qa-engineer never writes FAIL, so the qa round cap and
// QA_ROUND_EXCEEDED are gone. A stale caller still passing prev_qa_round
// (an old client, or a pre-v17 handoff read raw) must not be capped by it.

test("validateTransition: the qa round cap is gone — a stale prev_qa_round=4 caps nothing (E435)", () => {
  assert.equal(T.ROUND_CAP_EXPORTED, undefined, "ROUND_CAP_EXPORTED must be removed (E435)");
  const okR = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "pm", status: "In_Progress" },
    prev_qa_round: 4,
  });
  assert.equal(okR, null);

  // The legacy exit key qa-engineer:FAIL -> sr-engineer:In_Progress stays open.
  const legacy = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "sr-engineer", status: "In_Progress" },
    prev_qa_round: 4,
  });
  assert.equal(legacy, null, `no QA_ROUND_EXCEEDED after E435, got ${JSON.stringify(legacy)}`);
});

test("validateTransition: qa-engineer PASS with a stale prev_qa_round=4 is TRANSITION_REJECTED naming code-reviewer, not QA_ROUND_EXCEEDED (E435)", () => {
  const r = validateTransition({
    prev: { agent: "qa-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "PASS" },
    prev_qa_round: 4,
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.match(r.hint, /code-reviewer is the judge/);
});

test("T-QA-E128-01(d): the review round cap dominates the new Blocked→Blocked self-loop, for all 7 agent roles (E612) (E591: the visual cap is gone)", () => {
  // WHY: the review round cap (the qa cap went in E435, the visual cap in E591) is checked BEFORE step 3 in
  // validateTransition's precedence order (see its JSDoc in
  // tools/transitions.ts). Neither an edge-set sweep (which holds every counter
  // at 0) nor the exhaustive matrix sweep exercises a non-zero round counter,
  // so this is the only test that guards "the self-loop edge cannot be used to
  // loop past a cap". (T-E53-03(h))
  const caps = [
    { field: "prev_review_round", value: 4, error: "REVIEW_ROUND_EXCEEDED" },
  ];
  for (const role of AGENT_ROLES) {
    for (const cap of caps) {
      const req = {
        prev: { agent: role, status: "Blocked" },
        next: { agent: role, status: "Blocked" },
        prev_review_round: 0,
      };
      req[cap.field] = cap.value;
      const r = validateTransition(req);
      assert.ok(r, `${role}:Blocked self-loop must be rejected once ${cap.field}=${cap.value}`);
      assert.equal(
        r.error,
        cap.error,
        `${role}:Blocked self-loop at ${cap.field}=${cap.value} must reject as ${cap.error}, got ${r.error}`,
      );
      // The cap's own escape hatch — (pm, In_Progress) — must remain the only
      // way out, exactly as it is for every other capped edge.
      const escape = validateTransition({ ...req, next: { agent: "pm", status: "In_Progress" } });
      assert.equal(escape, null, `(pm, In_Progress) must still escape ${cap.field}=${cap.value}`);
    }
  }
});

test("T-QA-E128-01(e): computeNewRound ticks nothing — including hop_count — on the new Blocked→Blocked edge, for all 8 roles", () => {
  // WHY: computeNewRound is a separate pure function from validateTransition
  // (the orchestrator calls both), so an edge-set sweep of validateTransition
  // alone says nothing about whether the round and hop counters that limit
  // later writes stay put. Non-zero, distinct values on every counter make an
  // accidental increment or reset visible immediately (a bug that ticked
  // review_round would show 3, not 2). E435 signature: the prev_qa_round and
  // prev_qa_rounds_total slots are gone, and so are qa_round / qa_rounds_total.
  // E591: the visual slot (3) is ignored, the trailing ninth argument (9) is the
  // deleted prev_visual_rounds_total, and the result has no visual keys.
  for (const role of EIGHT_ROLES) {
    const result = computeNewRound(
      2,
      3,
      { agent: role, status: "Blocked" },
      { agent: role, status: "Blocked" },
      [],
      5,
      false,
      8,
      9,
    );
    assert.deepEqual(
      result,
      {
        review_round: 2,
        hop_count: 5,
        review_rounds_total: 8,
      },
      `computeNewRound must leave every counter unchanged on ${role}:Blocked -> ${role}:Blocked`,
    );
  }
});

// ---------- AGENT_ID_REQUIRED ----------

test("validateTransition: missing next.agent → AGENT_ID_REQUIRED", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: null, status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

// ---------- rejection envelope shape ----------

test("rejection envelope carries attempted + allowed + hint, and no attempted.qa_round (E435)", () => {
  // A stale caller still passes prev_qa_round; the envelope must not echo it
  // back as attempted.qa_round (OQ (a) drop).
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "PASS" },
    prev_qa_round: 0,
  });
  assert.ok(r);
  assert.equal(r.attempted.prev_agent, "sr-engineer");
  assert.equal(r.attempted.new_status, "PASS");
  assert.ok(!("qa_round" in r.attempted), `attempted.qa_round must be gone, got ${JSON.stringify(r.attempted)}`);
  assert.ok(Array.isArray(r.allowed));
  assert.ok(r.allowed.length > 0);
  assert.equal(typeof r.hint, "string");
});

// ---------- ALLOWED_TRANSITIONS map exposed ----------

// E613 re-pin (docs/tickets/E613.md change 4): researcher:In_Progress and researcher:Blocked are deleted, 22 -> 20.
test("ALLOWED_TRANSITIONS map has the 20 known keys, code-reviewer:PASS among them (E435, E613)", () => {
  assert.ok(ALLOWED_TRANSITIONS instanceof Map);
  assert.equal(ALLOWED_TRANSITIONS.size, 20, "E435 table: the 21 base keys + code-reviewer:PASS, minus E613's two researcher keys");
  assert.ok(!ALLOWED_TRANSITIONS.has("researcher:In_Progress") && !ALLOWED_TRANSITIONS.has("researcher:Blocked"), "no researcher key (E613)");
  assert.ok(ALLOWED_TRANSITIONS.has("null:null"));
  assert.ok(ALLOWED_TRANSITIONS.has("sr-engineer:In_Progress"));
  assert.ok(ALLOWED_TRANSITIONS.has("qa-engineer:In_Progress"));
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:PASS"), "the judge's PASS is a row of its own");
});

// ---------- computeNewRound ----------
// E435 signature (qa slots dropped, OQ (a)):
//   (prev_review_round, prev_visual_round, next, prev?, next_pending_notes?,
//    prev_hop_count?, feature_changed?, prev_review_rounds_total?)
// returning { review_round, hop_count, review_rounds_total } (E591: the
// prev_visual_round slot is kept and ignored, prev_visual_rounds_total is
// deleted, and no visual key is returned). This section pins that qa_round is
// gone and the resets; review_round semantics live in the T67 tests below; the
// retired visual counter is pinned in test/visual-round-transitions.test.mjs.

// hop_count note: computeNewRound also returns hop_count next to the three
// round fields, which it computes the same way as before; every deepEqual
// fixture below pins hop_count too. None of these calls pass prev_hop_count
// or feature_changed (both default), and every one is a role change
// (next.agent differs from the possibly-omitted, i.e. null, prev.agent), so
// hop_count = 0 + 1 = 1 in every case here, never a reset: no call in this
// file sets feature_changed=true. (d2-server-brake-accounting, DR-9)

test("computeNewRound: no qa_round / qa_rounds_total in the result; a legacy (qa-engineer, FAIL) holds review_round (E435)", () => {
  // WHY: qa-engineer never writes FAIL on the one chain, so a qa counter would
  // stay 0 forever; OQ (a) drops it instead of reporting an always-0 field.
  const r = computeNewRound(1, 0, { agent: "qa-engineer", status: "FAIL" });
  assert.deepEqual(r, { review_round: 1, hop_count: 1, review_rounds_total: 0 });
  assert.ok(!("qa_round" in r) && !("qa_rounds_total" in r));
});

test("computeNewRound: (code-reviewer, PASS) resets review_round — the judge's PASS closes the review cycle (E435)", () => {
  assert.deepEqual(computeNewRound(3, 0, { agent: "code-reviewer", status: "PASS" }), { review_round: 0, hop_count: 1, review_rounds_total: 0 });
  // A stale (qa-engineer, PASS) no longer resets anything it does not own.
  assert.deepEqual(computeNewRound(2, 0, { agent: "qa-engineer", status: "PASS" }), { review_round: 2, hop_count: 1, review_rounds_total: 0 });
});

test("computeNewRound: (pm, In_Progress) resets both counters (re-entry)", () => {
  assert.deepEqual(computeNewRound(3, 2, { agent: "pm", status: "In_Progress" }), { review_round: 0, hop_count: 1, review_rounds_total: 0 });
});

test("computeNewRound: other writes hold both counters unchanged", () => {
  assert.deepEqual(computeNewRound(1, 2, { agent: "sr-engineer", status: "In_Progress" }), { review_round: 1, hop_count: 1, review_rounds_total: 0 });
  // (qa-engineer, In_Progress) never resets review_round now (the code-reviewer -> qa-engineer edge is gone).
  assert.deepEqual(computeNewRound(1, 2, { agent: "qa-engineer", status: "In_Progress" }, { agent: "code-reviewer", status: "In_Progress" }), { review_round: 1, hop_count: 1, review_rounds_total: 0 });
  assert.deepEqual(computeNewRound(1, 2, { agent: "pm", status: "Blocked" }), { review_round: 1, hop_count: 1, review_rounds_total: 0 });
});

// ---------- v3.15.0 AC-11/AC-12/AC-13 — Round 4 sentinel symmetric `>=` predicate ----------
// v3.14.1 fixed visual_round Round 6. v3.15.0 brings qa_round and review_round in line.
// Predicate is `new >= 4 && prev < 4` for both counters — fires on every cap-cross
// from any prior value (handles migration / hand-edit edge cases).

test("v3.15.0 AC-11 (E435): no qa_round Round 4 cap-cross — a qa-engineer FAIL yields no qa_round to cross", () => {
  // E435 drops qa_round, so the qa Round 4 sentinel has no counter to fire on;
  // the review_round sentinel below is the only Round 4 sentinel left.
  const result = computeNewRound(0, 0, { agent: "qa-engineer", status: "FAIL" });
  assert.equal(result.qa_round, undefined);
  assert.equal(result.review_round, 0);
});

test("v3.15.0 AC-11: qa_round Round 4 cap-cross predicate fires from prev<3 (external bump)", () => {
  // Hypothetical: migration / hand-edit places counter at 4+ while prev<3.
  // The new `>= && <` predicate handles this case where the old `=== && ===`
  // would have silently skipped the sentinel.
  const prev = 2;
  const next = 4;
  const oldPredicate = next === 4 && prev === 3;
  const newPredicate = next >= 4 && prev < 4;
  assert.equal(oldPredicate, false, "v3.14.0 predicate would SKIP this case");
  assert.equal(newPredicate, true, "v3.15.0 predicate MUST fire");
});

test("v3.15.0 AC-11: qa_round Round 4 predicate does NOT fire past cap", () => {
  // After the lock, subsequent writes must not re-inject the sentinel.
  const prev = 4;
  const next = 5;
  const newPredicate = next >= 4 && prev < 4;
  assert.equal(newPredicate, false, "predicate must fire exactly once per crossing");
});

test("v3.15.0 AC-12: review_round Round 4 cap-cross predicate fires from prev=3 (normal)", () => {
  const result = computeNewRound(3, 0, { agent: "code-reviewer", status: "FAIL" });
  assert.equal(result.review_round, 4);
  const shouldInject = result.review_round >= 4 && 3 < 4;
  assert.equal(shouldInject, true);
});

test("v3.15.0 AC-12: review_round Round 4 cap-cross predicate fires from prev<3 (external bump)", () => {
  const prev = 1;
  const next = 4;
  const newPredicate = next >= 4 && prev < 4;
  assert.equal(newPredicate, true);
});

test("v3.15.0 AC-13: review sentinel wording unchanged; the qa_round sentinel is gone (E435)", () => {
  // Why: AC-13 mandates that only the predicate changes — the user-visible
  // sentinel text stays identical so existing operator runbooks / docs
  // don't break. E435 removes the qa_round sentinel with its counter.
  // Relocated by the registry-pattern refactor: the tw_update_state gate-orchestration
  // body (including these sentinels) moved verbatim from index.ts to
  // tools/handoff-orchestrator.ts.
  const __dirname_ac13 = path.dirname(new URL(import.meta.url).pathname);
  const indexTs = fs.readFileSync(path.join(__dirname_ac13, "..", "tools", "handoff-orchestrator.ts"), "utf-8");
  assert.doesNotMatch(indexTs, /⛔ Round 4: forced rollback to pm — no further QA allowed until PM resets\./,
    "qa_round sentinel must be removed (E435)");
  assert.match(indexTs, /⛔ Review Round 4: forced rollback to pm — no further code-review allowed until PM resets\./,
    "review_round sentinel wording must be unchanged");
});

// ---------- evidence-file: recordReview + hasEvidence ----------

test("hasEvidenceInFile: missing returns all in missing[]", () => {
  const ws = mkWorkspace();
  const result = hasEvidenceInFile(ws, ["T01", "T02"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T01", "T02"]);
});

test("recordReviewInFile creates qa_reports/review_<id>.md per task", async () => {
  const ws = mkWorkspace();
  await recordReviewInFile(ws, ["T01", "T02"], "PASS", "qa-engineer", "all checks green");
  const p1 = path.join(ws, "qa_reports", "review_T01.md");
  const p2 = path.join(ws, "qa_reports", "review_T02.md");
  assert.ok(fs.existsSync(p1));
  assert.ok(fs.existsSync(p2));
  const body = fs.readFileSync(p1, "utf-8");
  // E462 re-pin: a newly created judge report is titled `# Review — <id>` (e462.report-heading).
  assert.match(body, /^# Review — T01/);
  assert.match(body, /PASS — by qa-engineer/);
  assert.match(body, /all checks green/);
});

test("recordReviewInFile appends new round without truncating prior content", async () => {
  const ws = mkWorkspace();
  await recordReviewInFile(ws, ["T01"], "FAIL", "qa-engineer", "round 1 — found bug");
  await recordReviewInFile(ws, ["T01"], "PASS", "qa-engineer", "round 2 — bug fixed");
  const body = fs.readFileSync(path.join(ws, "qa_reports", "review_T01.md"), "utf-8");
  assert.match(body, /round 1 — found bug/);
  assert.match(body, /round 2 — bug fixed/);
  // Two ## sections expected
  const sectionCount = (body.match(/^## /gm) ?? []).length;
  assert.equal(sectionCount, 2);
});

test("hasEvidenceInFile: present after recordReview", async () => {
  const ws = mkWorkspace();
  await recordReviewInFile(ws, ["T01"], "PASS", "qa-engineer", "ok");
  const result = hasEvidenceInFile(ws, ["T01", "T02"]);
  assert.deepEqual(result.present, ["T01"]);
  assert.deepEqual(result.missing, ["T02"]);
});

test("recordReviewInFile sanitises path-traversal in task id", async () => {
  const ws = mkWorkspace();
  await recordReviewInFile(ws, ["../escape"], "PASS", "qa-engineer", "nope");
  // Resulting file must live inside qa_reports/, not above
  const evilEscape = path.join(ws, "qa_reports", "review_..", "escape.md");
  assert.equal(fs.existsSync(evilEscape), false);
  const safe = path.join(ws, "qa_reports", "review_..__002F_E_S_C_A_P_E.md");
  assert.ok(fs.existsSync(safe));
});

// ---------- handoff qa_round removal (E435, schema 17) ----------
// Schema 17 drops qa_round / qa_rounds_total (OQ (a)). The positional write
// overload keeps its qaRound slot, ignored, so later positionals do not shift.

test("writeHandoffState ignores the positional qaRound slot: schema 17 writes and parses no qa_round (E435)", async () => {
  const ws = mkWorkspace("twqar-");
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState(ws, "feat", "In_Progress", [], [], undefined, "qa-engineer", 2);
  const state = parseHandoff(ws);
  assert.equal(state.qa_round, undefined);
  assert.equal(state.qa_rounds_total, undefined);
  assert.equal(state.last_agent, "qa-engineer", "the slots before qaRound still land");
  const raw = fs.readFileSync(path.join(ws, ".current", "_primary", "handoff.md"), "utf-8");
  assert.doesNotMatch(raw, /^qa_rounds?(_total)?:/m, "no qa_round line on disk");
  assert.match(raw, /^schema_version: 18$/m, "E591: the current handoff schema is 18");
});

test("writeHandoffState with qaRound omitted writes no qa_round either (E435)", async () => {
  const ws = mkWorkspace("twqar-");
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState(ws, "feat", "In_Progress", [], [], undefined, undefined);
  const state = parseHandoff(ws);
  assert.ok(!("qa_round" in state), `no qa_round key expected, got ${state.qa_round}`);
});

test("parseHandoff backward-compat: missing qa_round frontmatter → no qa_round field (E435)", () => {
  const ws = mkWorkspace("twqar-");
  const body = `---
active_feature: "legacy-feature"
status: "In_Progress"
last_updated: "2026-05-13T00:00:00.000Z"
---
# 📍 Handoff
## ✅ Completed
- 無
## ⚠️ Pending
- 無
`;
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), body);
  const state = parseHandoff(ws);
  assert.ok(!("qa_round" in state), `no qa_round key expected, got ${state.qa_round}`);
});

test("parseHandoff drops a legacy on-disk qa_round (negative here) instead of sanitising it (E435 v16 -> v17)", () => {
  const ws = mkWorkspace("twqar-");
  const body = `---
active_feature: "feat"
status: "In_Progress"
last_updated: "2026-05-13T00:00:00.000Z"
qa_round: -7
---
# Handoff
## Completed
- 無
## Pending
- 無
`;
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), body);
  const state = parseHandoff(ws);
  assert.ok(!("qa_round" in state), `qa_round must be dropped by the migration, got ${state.qa_round}`);
  assert.equal(state.active_feature, "feat", "the rest of the legacy handoff survives");
});

// ============================================================================
// T67 / AC-12 — v3.9.0 code-reviewer chain coverage
// ============================================================================
// New behaviour from the code-reviewer role split. Earlier tests whose edges
// v3.9.0 removed were revised, not deleted; each revision is noted inline.

// ---------- AC-12(a) — new ALLOWED edges accept ----------

test("AC-12: sr-engineer:In_Progress → code-reviewer:In_Progress accepted", () => {
  // The replacement edge for the removed sr→qa direct handoff.
  assert.equal(
    validateTransition({
      prev: { agent: "sr-engineer", status: "In_Progress" },
      next: { agent: "code-reviewer", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("AC-12: code-reviewer:In_Progress → code-reviewer:FAIL accepted (CHANGES_REQUESTED bounce)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "In_Progress" },
      next: { agent: "code-reviewer", status: "FAIL" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("AC-12: code-reviewer:In_Progress → code-reviewer:Blocked accepted", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "In_Progress" },
      next: { agent: "code-reviewer", status: "Blocked" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("AC-12 (E435 S3): code-reviewer:In_Progress → qa-engineer:In_Progress REJECTED — the judge closes with code-reviewer:PASS", () => {
  // WHY: on the one chain code-reviewer is the judge, so its APPROVED review
  // ends in its own PASS; the old APPROVED hand-off to a qa verdict is gone.
  // The rejection names the judge's two exits and nothing after them
  // (E537: no pointer at the deleted migration guide).
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "code-reviewer → qa-engineer must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.hint.endsWith(REVIEWER_TO_QA_HINT), `hint must end with the S3 hint, nothing after it; got ${r.hint}`);
  assertNoOldChainPointer(r.hint, "old-path step");
  assert.deepEqual(
    r.allowed.map((a) => `${a.new_agent}:${a.new_status}`),
    ["code-reviewer:FAIL", "code-reviewer:Blocked", "code-reviewer:PASS"],
  );
});

test("AC-12: code-reviewer:FAIL → sr-engineer:In_Progress accepted (Round N+1 fix cycle)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "FAIL" },
      next: { agent: "sr-engineer", status: "In_Progress" },
      prev_review_round: 1,
    }),
    null,
  );
});

test("AC-12: code-reviewer:FAIL → pm:In_Progress accepted (manual escalation)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "FAIL" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 2,
    }),
    null,
  );
});

test("AC-12: code-reviewer:Blocked → code-reviewer:In_Progress accepted (unblock self-loop)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "Blocked" },
      next: { agent: "code-reviewer", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("AC-12: code-reviewer:Blocked → pm:In_Progress accepted (manual escalation)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "Blocked" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("AC-12 (E435): sr-engineer cannot skip code-reviewer — sr→code-reviewer:PASS rejected; allowed = review first, qa-engineer only as the test return", () => {
  // Why: the build still has to pass through the judge's review. On the one
  // chain sr→qa-engineer is the return of a test to its author, not a verdict
  // hop, so the envelope lists code-reviewer:In_Progress first and
  // qa-engineer:In_Progress last, on every feature (no marker).
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "PASS" },
    prev_review_round: 0,
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.deepEqual(
    r.allowed.map((a) => `${a.new_agent}:${a.new_status}`),
    ["code-reviewer:In_Progress", "sr-engineer:Blocked", "pm:In_Progress", "qa-engineer:In_Progress"],
  );
});

// ---------- AC-12(b) — review_round cap ----------

test("AC-12: review_round=3 + (code-reviewer, FAIL) → REVIEW_ROUND_EXCEEDED (only pm allowed)", () => {
  // Why: the AC-3 circuit breaker — 3 FAILs allowed; the 4th FAIL must force
  // PM escalation. Since E435 the judge's review_round is the chain's loop cap.
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "FAIL" },
    prev_review_round: 4, // cap is REVIEW_ROUND_CAP=4; prev>=cap triggers the gate
  });
  assert.ok(r);
  assert.equal(r.error, "REVIEW_ROUND_EXCEEDED");
  assert.equal(r.allowed.length, 1);
  assert.equal(r.allowed[0].new_agent, "pm");
  assert.equal(r.allowed[0].new_status, "In_Progress");
});

test("AC-12: review_round cap exceeded — (pm, In_Progress) is the only accepted next", () => {
  // The escape valve — once the cap is hit, only PM re-entry resets the loop.
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "FAIL" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 4,
    }),
    null,
  );
});

test("AC-12 (E591): the review_round cap is the only round cap; a stale prev_qa_round=4 or prev_visual_round=6 caps nothing", () => {
  // WHY: E435 drops the qa cap (OQ (a)) and E591 the visual cap; the review cap
  // is checked alone, and its envelope reports no qa_round or visual_round.
  const judgeFail = { prev: { agent: "code-reviewer", status: "In_Progress" }, next: { agent: "code-reviewer", status: "FAIL" } };
  assert.equal(validateTransition({ ...judgeFail, prev_qa_round: 4, prev_review_round: 0 }), null, "no qa cap left to fire");
  const review = validateTransition({ ...judgeFail, prev_review_round: 4, prev_visual_round: 0 });
  assert.equal(review?.error, "REVIEW_ROUND_EXCEEDED");
  assert.ok(!("qa_round" in review.attempted), "no attempted.qa_round (E435)");
  assert.ok(!("visual_round" in review.attempted), "no attempted.visual_round (E591)");
  assert.equal(validateTransition({ ...judgeFail, prev_review_round: 0, prev_visual_round: 6 }), null, "no visual cap left to fire (E591)");
});

// ---------- AC-12(c) — computeNewRound for review_round ----------

// E435: computeNewRound(review, visual, next, prev?, notes?, hop?, featureChanged?,
// reviewTot?, visualTot?) — no qa slots, no qa_round / qa_rounds_total out.
// E591: the visual slot is ignored, visualTot is deleted, and no visual key comes out.

test("AC-12 (E591): computeNewRound — (code-reviewer, FAIL) increments review_round and its total; no visual key", () => {
  // Why: a code-reviewer FAIL must increment review_round (AC-3); the visual
  // slot is ignored (E591). hop_count is 1 for the reason in the
  // hop_count note above (role change, no feature_changed). (d2-server-brake-accounting)
  assert.deepEqual(
    computeNewRound(0, 0, { agent: "code-reviewer", status: "FAIL" }),
    { review_round: 1, hop_count: 1, review_rounds_total: 1 },
  );
  assert.deepEqual(
    computeNewRound(2, 3, { agent: "code-reviewer", status: "FAIL" }),
    { review_round: 3, hop_count: 1, review_rounds_total: 1 },
  );
});

test("AC-12 (E435): computeNewRound — a stale code-reviewer→qa-engineer prev no longer resets review_round (edge gone)", () => {
  // Why: the APPROVED hand-off to qa-engineer is gone; the judge's own PASS is
  // the only review-cycle close, so this prev must not clear the cap counter.
  assert.deepEqual(
    computeNewRound(
      2,
      0,
      { agent: "qa-engineer", status: "In_Progress" },
      { agent: "code-reviewer", status: "In_Progress" },
    ),
    { review_round: 2, hop_count: 1, review_rounds_total: 0 },
  );
});

test("AC-12 (E435): computeNewRound — (qa-engineer, In_Progress) from sr-engineer does NOT reset review_round", () => {
  // The sr→qa test return is not a review close; clearing the counter here
  // would let a build loop past the review cap.
  assert.deepEqual(
    computeNewRound(
      2,
      0,
      { agent: "qa-engineer", status: "In_Progress" },
      { agent: "sr-engineer", status: "In_Progress" },
    ),
    { review_round: 2, hop_count: 1, review_rounds_total: 0 },
  );
});

test("AC-12 (E591): computeNewRound — (pm, In_Progress) resets review_round (re-entry); no visual key", () => {
  // The unified escape valve — PM re-entry clears the whole loop history.
  // E591: the visual_round it also reset since v3.14.0 is retired.
  assert.deepEqual(
    computeNewRound(2, 4, { agent: "pm", status: "In_Progress" }),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

// ---------- AC-12(d) — evidence-file: code-reviewer review_reports/ ----------

test("AC-12: hasCodeReviewEvidenceInFile — missing review file marks task as missing", () => {
  // Why: AC-8 — the cr→qa handoff is rejected when any task in completed_tasks
  // lacks its review file. The storage helper IS the gate.
  const ws = mkWorkspace();
  const result = hasCodeReviewEvidenceInFile(ws, ["T100", "T101"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T100", "T101"]);
});

test("AC-12: recordCodeReviewInFile → hasCodeReviewEvidenceInFile present", async () => {
  // Why: round-trip the evidence pair end-to-end. The dir auto-creates;
  // the file lands at review_reports/review_<id>.md.
  const ws = mkWorkspace();
  await recordCodeReviewInFile(ws, ["T200"], "APPROVED", "code-reviewer", "looks good");
  const result = hasCodeReviewEvidenceInFile(ws, ["T200", "T201"]);
  assert.deepEqual(result.present, ["T200"]);
  assert.deepEqual(result.missing, ["T201"]);

  // Confirm the file is at the documented path.
  const expected = path.join(ws, "review_reports", "review_T200.md");
  assert.ok(fs.existsSync(expected), `review file must exist at ${expected}`);
});

test("AC-12: recordCodeReviewInFile sanitises unsafe task ids", () => {
  // Why: path-traversal defence. Mirrors qa_reports/ regex `[^A-Za-z0-9._-]`.
  // A task id of "../../etc/passwd" must NOT write outside review_reports/.
  const ws = mkWorkspace();
  recordCodeReviewInFile(ws, ["../../evil"], "CHANGES_REQUESTED", "cr", "bad").catch(() => {});
  // The sanitised name replaces every disallowed char with _.
  const sanitised = path.join(ws, "review_reports", "review_______evil.md");
  // Ensure no traversal happened: the parent dir of workspace was NOT touched.
  const traversalTarget = path.join(path.dirname(ws), "evil");
  assert.equal(fs.existsSync(traversalTarget), false, "must not write outside workspace");
});

test("AC-12: evidence gate verbatim hint string is reachable from compiled handoff-orchestrator.js", async () => {
  // Why: AC-8 mandates the exact hint substring in the rejection envelope.
  // The string is composed inline in the handler; this test guards
  // against future refactors that paraphrase the hint and break the contract.
  // Relocated by the gate-registry refactor (A10): the MISSING_REVIEW_EVIDENCE
  // hint body is sourced from gates/registry.ts (gate("...").hintStatic), so its
  // verbatim text compiles into dist/gates/registry.js. The `⛔ CODE: ${listing}. `
  // prefix stays at the orchestrator emit site.
  const distIndex = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "gates", "registry.js"),
    "utf-8",
  );
  // E448 re-pin: the check now arms on the code-reviewer PASS write, so the hint is
  // hint.missing_review_evidence (it no longer names the removed hand-off to qa-engineer).
  // The source may split the literal across concatenated lines, so the compiled
  // module is evaluated and its runtime value compared verbatim.
  assert.ok(distIndex.includes("MISSING_REVIEW_EVIDENCE"), "the compiled registry carries the code");
  const { GATE_REGISTRY } = await import(new URL("../dist/gates/registry.js", import.meta.url).href);
  const g = GATE_REGISTRY.find((x) => x.errorCode === "MISSING_REVIEW_EVIDENCE");
  assert.equal(
    g.hintStatic,
    "Code-reviewer evidence missing: write review_reports/review_<task-id>.md for each reviewed id (or one report whose covers: line names them) before the code-reviewer PASS write.",
    "verbatim hint.missing_review_evidence in the compiled registry",
  );
  assert.ok(!g.hintStatic.includes("qa-engineer"), "the hint no longer names a hand-off to qa-engineer");
});

// ---------- AC-12(f) — qa-engineer scope safety net ----------

test("AC-12 (E435): the judge's terminal step code-reviewer:In_Progress → code-reviewer:PASS is accepted on every feature (regression guard)", () => {
  // Why: E435 moved the chain's terminal step from qa-engineer to the judge.
  // The (code-reviewer, In_Progress → code-reviewer, PASS) edge must be valid
  // with no marker, or no feature could close.
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "In_Progress" },
      next: { agent: "code-reviewer", status: "PASS" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("AC-12 (E435): code-reviewer rows in ALLOWED_TRANSITIONS include the code-reviewer:PASS exit row", () => {
  // Spot-check the code-reviewer rows live in the exported map, including the
  // PASS row a closed feature leaves through (same targets as the legacy qa PASS row).
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:In_Progress"));
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:FAIL"));
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:Blocked"));
  assert.deepEqual(
    (ALLOWED_TRANSITIONS.get("code-reviewer:PASS") ?? []).map((c) => `${c.agent}:${c.status}`),
    ["pm:In_Progress", "release-engineer:In_Progress"], // E612: design-auditor is no longer an exit; E613: nor researcher
  );
});

// ============================================================================
// release-engineer is a full member of the routing chain (T-MATRIX-A5, v3.28.0)
// ============================================================================
// release-engineer must be in the AgentName union, the isAgent() guard and the
// ALLOWED map; missing any one leaves (release-engineer, PASS) with no legal
// next transition and wedges the chain.

// ---------- isAgent recognises release-engineer (T-MATRIX-A5(a)) ----------

test("T-MATRIX-A5: release-engineer is a valid agent_id (unknown-agent gate does not fire)", () => {
  // WHY: the isAgent() guard rejects unknown agent_id values with
  // AGENT_ID_REQUIRED. Before A5, "release-engineer" fell through as unknown.
  // Now it must be accepted so the write can reach the table-lookup step.
  // We verify by requesting a known-valid transition; AGENT_ID_REQUIRED would
  // fire before TRANSITION_REJECTED, so absence of that error code is the proof.
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "PASS" },
    next: { agent: "pm", status: "In_Progress" },
    prev_review_round: 0,
  });
  // null means accepted — the agent was recognised and the edge is in ALLOWED.
  assert.equal(r, null, "release-engineer:PASS → pm:In_Progress must be accepted");
});

// ---------- allowed edges from release-engineer:PASS (T-MATRIX-A5(b)) ----------

test("T-MATRIX-A5: release-engineer:PASS → pm:In_Progress accepted", () => {
  // WHY: mirrors code-reviewer:PASS → pm:In_Progress (post-release PM entry).
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "PASS" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

// E613 re-pin (docs/tickets/E613.md change 4): the release-engineer:PASS → researcher:In_Progress edge is deleted.
test("T-MATRIX-A5: release-engineer:PASS → researcher:In_Progress REJECTED AGENT_ID_REQUIRED (E613)", () => {
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "PASS" },
    next: { agent: "researcher", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

// ---------- rejected edge from release-engineer:PASS (T-MATRIX-A5(c)) ----------

test("T-MATRIX-A5: release-engineer:PASS → sr-engineer:In_Progress REJECTED", () => {
  // WHY: the row only grants (pm, In_Progress) (E613: researcher is deleted).
  // Jumping back to sr-engineer would bypass PM triage, which the matrix
  // forbids. The rejection envelope's allowed list must NOT contain sr-engineer.
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "PASS" },
    next: { agent: "sr-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(
    !r.allowed.some((a) => a.new_agent === "sr-engineer"),
    `allowed list must NOT contain sr-engineer; got ${JSON.stringify(r.allowed)}`,
  );
  // Positive assertion: the valid target must appear in the allowed list; researcher no longer does (E613).
  assert.ok(
    r.allowed.some((a) => a.new_agent === "pm" && a.new_status === "In_Progress"),
    "allowed list must contain (pm, In_Progress)",
  );
  assert.ok(
    !r.allowed.some((a) => a.new_agent === "researcher"),
    "allowed list must not contain researcher (E613)",
  );
});

// ---------- release-engineer:PASS is never wedged again (T-MATRIX-A5(d)) ----------

test("T-MATRIX-A5: release-engineer:PASS row is present in ALLOWED_TRANSITIONS (empty-set wedge regression)", () => {
  // WHY: before A5 the ALLOWED map had no "release-engineer:PASS" key.
  // ALLOWED.get("release-engineer:PASS") returned undefined, which the
  // validator treated as an empty allowed set — validateTransition would
  // return TRANSITION_REJECTED with allowed=[] for EVERY next tuple,
  // permanently wedging the chain with no valid exit. This test encodes that
  // exact regression: the key MUST be present AND its value must be non-empty.
  assert.ok(
    ALLOWED_TRANSITIONS.has("release-engineer:PASS"),
    "ALLOWED_TRANSITIONS must have a 'release-engineer:PASS' key (absent before A5 — the wedge)",
  );
  const row = ALLOWED_TRANSITIONS.get("release-engineer:PASS");
  assert.ok(row && row.length > 0, "release-engineer:PASS row must have at least one allowed target");
});

// ============================================================================
// Amend-Resume edge: pm may hand back to the role it interrupted (C1-07)
// ============================================================================
// pm:In_Progress -> code-reviewer:In_Progress opens only via the structured
// `next_resume_of` field, never a pending-notes line, so pm can return to an
// interrupted judge without a detour (specs/pm-repair-resume-routing.md,
// specs/c9-protocol-fields.md). E435: pm -> qa-engineer is an ordinary edge
// (qa-engineer is the build entry), so it needs no resume_of and the field
// cannot open or close it. Covers accept, reject, inert notes, round-cap
// precedence, gate isolation.

// ---------- AC-2: accept — exact field, exact role ----------

test("C1-07/AC-2: pm:In_Progress -> code-reviewer:In_Progress accepted with resume_of: code-reviewer", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "pm", status: "In_Progress" },
      next: { agent: "code-reviewer", status: "In_Progress" },
      prev_review_round: 0,
      next_resume_of: "code-reviewer",
    }),
    null,
  );
});

test("C1-07/AC-2 (E435): pm:In_Progress -> qa-engineer:In_Progress accepted with a stale resume_of: qa-engineer — the edge is ordinary, the field is irrelevant", () => {
  // WHY: a direct caller still passing the pre-v5 value must not change the
  // outcome of a table edge; step 3.5 only ever adds the code-reviewer path.
  assert.equal(
    validateTransition({
      prev: { agent: "pm", status: "In_Progress" },
      next: { agent: "qa-engineer", status: "In_Progress" },
      prev_review_round: 0,
      next_resume_of: "qa-engineer",
    }),
    null,
  );
});

test("C1-07/AC-2/c9: next_resume_of alone is sufficient — the field is independent of pending_notes content", () => {
  // Why: the structured field is the only thing validateTransition reads at
  // step 3.5 — TransitionRequest has no next_pending_notes property at all —
  // so this accepts purely on the field, with no pending-notes input. (c9, DR-6)
  assert.equal(
    validateTransition({
      prev: { agent: "pm", status: "In_Progress" },
      next: { agent: "code-reviewer", status: "In_Progress" },
      prev_review_round: 0,
      next_resume_of: "code-reviewer",
    }),
    null,
  );
});

// ---------- AC-3: reject — no field ----------

test("C1-07/AC-3 (E435): pm:In_Progress -> code-reviewer:In_Progress REJECTED with next_resume_of absent; only the code-reviewer entry is conditional", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    // next_resume_of omitted entirely (undefined !== "code-reviewer").
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
  // E151: no UNCONDITIONAL code-reviewer entry; the one conditional
  // Amend-Resume entry requires resume_of: code-reviewer. E435: qa-engineer is
  // an ordinary pm successor now, listed without `requires`, and no entry asks
  // for resume_of: qa-engineer.
  assert.ok(
    !r.allowed.some((a) => a.new_agent === "code-reviewer" && !a.requires),
    `no unconditional code-reviewer entry allowed without resume_of; got ${JSON.stringify(r.allowed)}`,
  );
  assert.ok(
    r.allowed.some((a) => a.new_agent === "code-reviewer" && a.new_status === "In_Progress" && a.requires?.resume_of === "code-reviewer"),
    "conditional code-reviewer entry must be present",
  );
  assert.ok(
    r.allowed.some((a) => a.new_agent === "qa-engineer" && a.new_status === "In_Progress" && !a.requires),
    `qa-engineer:In_Progress must be an unconditional pm successor; got ${JSON.stringify(r.allowed)}`,
  );
  assert.ok(
    !r.allowed.some((a) => a.requires?.resume_of === "qa-engineer"),
    "no allowed entry may require resume_of: qa-engineer (E435)",
  );
  assert.ok(
    r.hint.includes(' Amend-Resume edge: set resume_of: "code-reviewer" on this write itself'),
    `the Amend-Resume hint names code-reviewer only; got ${r.hint}`,
  );
  assertNoOldChainPointer(r.hint, "legal-chain resume miss");
});

test("C1-07/AC-3 (E435): pm:In_Progress -> qa-engineer:In_Progress ACCEPTED with next_resume_of undefined — ordinary edge, no resume_of needed", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.equal(r, null, `pm -> qa-engineer is the build entry; got ${JSON.stringify(r)}`);
});

// ---------- AC-3: reject — field names the wrong role ----------

test("C1-07/AC-3 (E435): pm:In_Progress -> qa-engineer:In_Progress ACCEPTED with resume_of: code-reviewer — a resume_of naming another role cannot close a table edge", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 0,
    next_resume_of: "code-reviewer",
  });
  assert.equal(r, null, `got ${JSON.stringify(r)}`);
});

test("C1-07/AC-3: pm:In_Progress -> code-reviewer:In_Progress REJECTED with resume_of: qa-engineer (wrong role)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    next_resume_of: "qa-engineer",
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
});

// ---------- AC-4/AC-9/DR-2: legacy pending_notes token is now INERT ----------
// Byte-identical fall-through in every case: TRANSITION_REJECTED, no new error
// code. TransitionRequest no longer has a next_pending_notes property at all
// (DR-6) — these tests pin that passing pending_notes-shaped data (even a
// well-formed legacy token) has ZERO effect without the structured field.

test("C1-07/c9: well-formed legacy 'resume_of: code-reviewer' pending_notes token, with NO next_resume_of field, does NOT open the edge (inert)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    // Legacy shape, no longer a field on TransitionRequest — passed here only
    // to prove the extra/unknown property is silently ignored, not honored.
    next_pending_notes: ["resume_of: code-reviewer"],
  });
  assert.ok(r, "a legacy pending_notes-shaped token must NOT open the edge post-c9");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

test("C1-07/c9 (E435): a legacy 'resume_of: qa-engineer' pending_notes token is inert — pm -> qa-engineer is accepted the same with or without it", () => {
  // WHY: the token neither opens nor closes anything; pm -> qa-engineer is a
  // table edge since E435, so the outcome is the table's either way.
  const base = { prev: { agent: "pm", status: "In_Progress" }, next: { agent: "qa-engineer", status: "In_Progress" }, prev_review_round: 0 };
  assert.equal(validateTransition(base), null, "pm -> qa-engineer is an ordinary edge");
  assert.equal(validateTransition({ ...base, next_pending_notes: ["resume_of: qa-engineer"] }), null, "the legacy token changes nothing");
});

test("C1-07/c9: legacy pending_notes token PLUS an unrelated next_resume_of value still rejects (field, not prose, is authoritative)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    next_pending_notes: ["resume_of: code-reviewer"], // legacy text names the RIGHT role...
    next_resume_of: "qa-engineer", // ...but the structured field names the WRONG one — field wins.
  });
  assert.ok(r, "the structured field is authoritative — legacy prose naming the correct role must not override a mismatched field");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

// ---------- Status must be In_Progress on BOTH sides (architecture step-3.5 guard) ----------

test("C1-07: prev status Blocked (not In_Progress) does NOT open the edge even with a valid resume_of field", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "Blocked" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    next_resume_of: "code-reviewer",
  });
  assert.ok(r, "prev.status must be pinned to In_Progress — Blocked must not qualify");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

test("C1-07: next status FAIL (not In_Progress) does NOT open the edge even with a valid resume_of field", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "FAIL" },
    prev_review_round: 0,
    next_resume_of: "code-reviewer",
  });
  assert.ok(r, "next.status must be In_Progress — FAIL must not qualify for the resume edge");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

test("C1-07: next status Blocked (not In_Progress) does NOT open the edge even with a valid resume_of field", () => {
  // E435: resume_of names only code-reviewer, so the probe is code-reviewer:Blocked.
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "Blocked" },
    prev_review_round: 0,
    next_resume_of: "code-reviewer",
  });
  assert.ok(r, "next.status must be In_Progress — Blocked must not qualify for the resume edge");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

// ---------- AC-8(d): pre-existing pm:In_Progress edges unaffected, field-independent ----------

// E435: qa-engineer replaces sr-engineer as the build entry (pm -> sr-engineer
// is an old-path step, pinned rejected right after this loop).
const PRE_EXISTING_PM_TARGETS = [
  { agent: "architect", status: "In_Progress" },
  { agent: "qa-engineer", status: "In_Progress" },
  // { agent: "researcher", status: "In_Progress" } — removed by E613 (docs/tickets/E613.md change 4).
  // { agent: "design-auditor", status: "In_Progress" } — removed by E612 (docs/tickets/E612.md change 3).
  { agent: "pm", status: "Blocked" },
  { agent: "pm", status: "In_Progress" },
];

for (const target of PRE_EXISTING_PM_TARGETS) {
  test(`C1-07/AC-8(d): pm:In_Progress -> ${target.agent}:${target.status} still accepted WITHOUT a resume_of field`, () => {
    assert.equal(
      validateTransition({
        prev: { agent: "pm", status: "In_Progress" },
        next: { agent: target.agent, status: target.status },
        prev_review_round: 0,
      }),
      null,
    );
  });

  test(`C1-07/AC-8(d): pm:In_Progress -> ${target.agent}:${target.status} still accepted WITH an (irrelevant) resume_of field present`, () => {
    // A resume_of field naming a role that isn't the target must not change
    // the outcome of an already-allowed edge — step 3.5 only ever ADDS an
    // acceptance path; it never removes one from the static table.
    assert.equal(
      validateTransition({
        prev: { agent: "pm", status: "In_Progress" },
        next: { agent: target.agent, status: target.status },
        prev_review_round: 0,
        next_resume_of: "code-reviewer",
      }),
      null,
    );
  });
}

test("C1-07/AC-8(d) (E435 S1): pm:In_Progress -> sr-engineer:In_Progress REJECTED with or without a resume_of field; the hint names qa-engineer", () => {
  // WHY: the old build entry is gone; no resume_of value reopens it, and the
  // rejection points at qa-engineer and nowhere else (E537: no migration guide).
  for (const extra of [{}, { next_resume_of: "code-reviewer" }]) {
    const r = validateTransition({
      prev: { agent: "pm", status: "In_Progress" },
      next: { agent: "sr-engineer", status: "In_Progress" },
      prev_review_round: 0,
      ...extra,
    });
    assert.ok(r, `pm -> sr-engineer must be rejected (${JSON.stringify(extra)})`);
    assert.equal(r.error, "TRANSITION_REJECTED");
    assert.ok(r.hint.endsWith(PM_TO_SR_HINT("pm")), `S1 hint; got ${r.hint}`);
    assertNoOldChainPointer(r.hint, "old-path step");
  }
});

// ---------- Round-cap precedence (architecture Test Surface item 7) ----------

test("C1-07: review_round at cap (4) rejects the resume edge even with a valid resume_of field (round cap outranks step 3.5)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 4,
    next_resume_of: "code-reviewer",
  });
  assert.ok(r, "must be rejected despite the valid field");
  assert.equal(r.error, "REVIEW_ROUND_EXCEEDED");
});

test("C1-07 (E435): a stale prev_qa_round=4 does not cap pm -> qa-engineer — the qa round cap is gone (OQ (a))", () => {
  // WHY: qa-engineer never writes FAIL, so no qa round is counted; a stale
  // on-disk value from a pre-v5 handoff must not wedge the build entry.
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_qa_round: 4,
    prev_review_round: 0,
  });
  assert.equal(r, null, `no QA_ROUND_EXCEEDED any more; got ${JSON.stringify(r)}`);
});

// ---------- Gate isolation (AC-1 / AC-8(e)) — integration via handleUpdateState ----------
// The resume edge must never arm or weaken the Scope Decision and Cut-Approval
// gates, which fire only on pm -> {architect, qa-engineer} (E435: qa-engineer is
// the build entry; pm -> sr-engineer is gone). On an armed workspace with
// neither attestation, the code-reviewer resume edge trips neither gate, and
// pm -> qa-engineer trips both (positive control). Runs the real orchestrator.

function mkGateWorkspace(feature = "c1-gate-fixture") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twc1gate-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(path.join(ws, "design", `${feature}.md`), "# Design\n\n## Mode\n\nfigma\n");
  return { ws, feature };
}

async function seedPmInProgress(ws, feature, extra = {}) {
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["resuming"],
    lastAgent: "pm",
    ...extra,
  });
  // Pin the seed's last_updated to a fixed value instead of the wall clock, so
  // a rare wall-clock stamp ending in ":00.000Z" cannot trip
  // STAMP_PROVENANCE_SUSPECT on the next write (see test/e148-seed-stamp.mjs, E148).
  forceSeedStamp(ws);
}

test("C1-07/AC-1/AC-8(e)/c9: armed+unattested pm->code-reviewer with resume_of field trips NEITHER gate", async () => {
  // The tool-boundary argument that opens the edge is the structured
  // `resume_of` field, not a `pending_notes` line. (c9 AC-4)
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-cr");
  await seedPmInProgress(ws, feature); // no scope_decision, no cut_approved

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["resuming after PM amendment"],
    resume_of: "code-reviewer",
  });
  const text = result.content[0].text;
  assert.ok(!result.isError, `resume edge must not be rejected; got: ${text}`);
  assert.ok(!text.includes("SCOPE_DECISION_REQUIRED"), "Scope Decision Gate must NOT fire on the resume edge");
  assert.ok(!text.includes("CUT_APPROVAL_REQUIRED"), "Cut-Approval Gate must NOT fire on the resume edge");
});

// E592 re-pin (docs/tickets/E592.md S0, rulings R7/R20): the scope-decision check folds into the cut-approval
// step, so the armed, unattested build entry gets ONE CUT_APPROVAL_REQUIRED rejection naming both records.
test("C1-07/AC-1 positive control (E435, E592): armed+unattested pm->qa-engineer (no resume_of) trips CUT_APPROVAL_REQUIRED naming the scope decision — qa-engineer is the build entry", async () => {
  // WHY: pm -> qa-engineer stopped being a resume edge; it is the build-entry
  // hop now, so the build-entry gates arm on it like they did on pm -> sr.
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-qa");
  await seedPmInProgress(ws, feature); // no scope_decision, no cut_approved

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "qa-engineer",
    completed_tasks: [],
    pending_notes: ["qa-engineer: writing tests"],
  });
  const text = result.content[0].text;
  assert.ok(result.isError, `the build-entry edge must be gated; got: ${text}`);
  assert.ok(text.startsWith("⛔ CUT_APPROVAL_REQUIRED\n"), `the folded cut-approval step fires on pm->qa-engineer; got: ${text}`);
  assert.ok(!text.includes("SCOPE_DECISION_REQUIRED"), "the folded code is never emitted (E592)");
  assert.ok(text.includes("scope_decision"), `the hint names the missing scope decision; got: ${text}`);
});

test("C1-07/c9: armed+unattested pm->code-reviewer with ONLY a legacy pending_notes token (no resume_of field) IS rejected — TRANSITION_REJECTED, not a gate", async () => {
  // Why: proves the inert-token contract end-to-end through the real tool
  // boundary, not just validateTransition in isolation. A legacy-shaped note
  // with no structured resume_of field must fall through to the ordinary
  // TRANSITION_REJECTED path (the edge simply never opens) — it must NOT be
  // silently accepted, and must NOT be misreported as a gate failure.
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-inert");
  await seedPmInProgress(ws, feature);

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["resume_of: code-reviewer"],
    // resume_of field intentionally omitted.
  });
  const text = result.content[0].text;
  assert.ok(result.isError, "the edge must NOT open on a legacy pending_notes token alone");
  assert.ok(text.includes("TRANSITION_REJECTED"), `expected TRANSITION_REJECTED; got: ${text}`);
});

test("C1-07/AC-1 (E435 S1): armed+unattested pm->sr-engineer (SAME state) is TRANSITION_REJECTED with the S1 hint, before any build-entry gate", async () => {
  // WHY: the old build-entry edge is gone, so step 1 (TRANSITION_VALIDATION)
  // rejects it before the scope / cut-approval gates (steps 3-4) are reached.
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-positive-scope");
  await seedPmInProgress(ws, feature); // no scope_decision, no cut_approved

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "sr-engineer",
    completed_tasks: [],
    pending_notes: [],
  });
  const text = result.content[0].text;
  assert.ok(result.isError, "pm->sr-engineer must be rejected");
  assert.ok(text.includes("TRANSITION_REJECTED"), `expected TRANSITION_REJECTED; got: ${text}`);
  assert.ok(!text.includes("SCOPE_DECISION_REQUIRED"), "the transition check runs before the Scope Decision Gate");
  assert.ok(text.includes(PM_TO_SR_HINT("pm").trim()), `the hint names qa-engineer as the build entry; got: ${text}`);
  assertNoOldChainPointer(text, "pm -> sr-engineer via handleUpdateState");
});

test("C1-07/AC-1 positive control (E435): armed pm->qa-engineer with scope_decision set but NO cut_approved trips CUT_APPROVAL_REQUIRED", async () => {
  // Second gate, isolated: once scope is cleared, the cut-approval gate (which
  // runs next, unconditionally) must still fire on the SAME pre-existing edge —
  // proving the resume edge's marker-consistency check did not fold into or
  // replace the cut-approval gate's own predicate.
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-positive-cut");
  await seedPmInProgress(ws, feature, { scopeDecision: "single-feature" }); // scope cleared, cut_approved absent

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "qa-engineer",
    completed_tasks: [],
    pending_notes: [],
  });
  const text = result.content[0].text;
  assert.ok(result.isError, "the build-entry edge must be gated");
  assert.ok(text.includes("CUT_APPROVAL_REQUIRED"), `Cut-Approval Gate must fire on pm->qa-engineer; got: ${text}`);
  assert.ok(!text.includes("SCOPE_DECISION_REQUIRED"), "Scope Decision Gate must be clear (already satisfied)");
});

// ---------- Marker single-use (architecture "Consumption" section) ----------

test("C1-07: resume_of marker is single-use — pending_notes are replaced (not merged) on the next write", async () => {
  // WHY: architecture doc — "pending_notes are REPLACED on every write ... The
  // marker therefore never persists past the write that carries it." This pins
  // that contract directly against writeHandoffState (the mechanism the resume
  // edge's single-use property rests on).
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twc1su-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "c1-single-use",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["resume_of: code-reviewer"],
    lastAgent: "code-reviewer",
  });
  let state = parseHandoff(ws);
  assert.ok(state.pending_notes.some((n) => n.trim() === "resume_of: code-reviewer"), "marker must be present immediately after the edge-crossing write");

  // Next write supplies its own notes, without the marker.
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "c1-single-use",
    status: "FAIL",
    completedTasks: [],
    pendingNotes: ["next_role: sr-engineer"],
    lastAgent: "code-reviewer",
  });
  state = parseHandoff(ws);
  assert.ok(
    !state.pending_notes.some((n) => n.trim() === "resume_of: code-reviewer"),
    "marker must NOT survive into the next write — pending_notes are replaced, not merged",
  );
});

// ============================================================================
// Closed enums and the review-verdict/status consistency check (T-C9-10)
// ============================================================================
// next_role, resume_of and review_verdict are closed enums. Two layers are
// pinned: the real TOOL_REGISTRY zod schema rejects an out-of-enum value before
// any check, and REVIEW_VERDICT_STATUS_MISMATCH fires only on a code-reviewer
// write whose review_verdict is present and disagrees with status (specs/c9-protocol-fields.md).

// ---------- AC-2: zod enum rejection at the tool boundary ----------

const UPDATE_STATE_ENTRY = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");

test("T-C9-10/AC-2: tw_update_state rejects an out-of-enum next_role at the zod boundary", async () => {
  assert.ok(UPDATE_STATE_ENTRY, "tw_update_state must be registered in TOOL_REGISTRY");
  // NOTE: ToolRegistryEntry.run is `(rawArgs) => spec.handler(spec.zodSchema.parse(rawArgs))`
  // — a non-async arrow. When .parse() throws, run() throws SYNCHRONOUSLY (it never
  // gets far enough to return a promise). assert.rejects only converts a synchronous
  // throw into a proper rejection to await/inspect when the function IT calls is
  // itself `async` — hence the `async () => { ... }` wrapper below (a plain
  // `() => UPDATE_STATE_ENTRY.run(...)` throws past assert.rejects uncaught).
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        next_role: "reviewer", // not one of the 8 AgentName values
      });
    },
    /ZodError|invalid_value|invalid_enum_value/i,
    "an out-of-enum next_role must be rejected by zod before any gate/handler logic runs",
  );
});

test("T-C9-10/AC-2 (E435): tw_update_state rejects an out-of-enum resume_of (pm, and the pre-v5 qa-engineer) at the zod boundary", async () => {
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        resume_of: "pm", // E435: restricted to code-reviewer only
      });
    },
    /ZodError|invalid_value|invalid_enum_value/i,
    "an out-of-enum resume_of (e.g. 'pm', 'architect', 'sr-engineer') must be rejected by zod",
  );
  // E435: the pre-v5 value qa-engineer is out of the enum too, with a message
  // telling an old client that pm -> qa-engineer needs no resume_of.
  let issues = null;
  try {
    UPDATE_STATE_ENTRY.run({
      workspace_path: "/tmp/does-not-matter",
      active_feature: "x",
      status: "In_Progress",
      agent_id: "pm",
      resume_of: "qa-engineer",
    });
  } catch (e) {
    issues = e.issues ?? [];
  }
  assert.ok(issues, "resume_of: qa-engineer must be rejected by zod (E435)");
  assert.ok(
    issues.some((i) => i.message === 'resume_of accepts only "code-reviewer"; pm:In_Progress → qa-engineer:In_Progress is an ordinary edge, so omit resume_of there.'),
    `RESUME_OF_ENUM_MESSAGE expected; got ${JSON.stringify(issues)}`,
  );
});

test("T-C9-10/AC-2: tw_update_state rejects a lowercase (out-of-enum) review_verdict at the zod boundary", async () => {
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "code-reviewer",
        review_verdict: "approved", // must be exactly "APPROVED" | "CHANGES_REQUESTED"
      });
    },
    /ZodError|invalid_value|invalid_enum_value/i,
    "a lowercase/garbage review_verdict must be rejected by zod",
  );
});

test("T-C9-10/AC-2: tw_update_state ACCEPTS valid enum values for all three fields at the zod boundary (the pm write then trips NON_REVIEWER_VERDICT_REJECTED, not a ZodError)", async () => {
  // Positive control for the three rejection tests above — proves the schema
  // isn't accidentally rejecting everything. Exercises a real self-loop write
  // (pm:In_Progress -> pm:In_Progress, untouched by the scope/cut/external-refs
  // build-entry gates) carrying all three fields at once; a ZodError here would
  // mean the enum definitions themselves are broken, not just the negative cases.
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twc9enum-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  await seedState(ws, "c9-enum-ok", "pm", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await UPDATE_STATE_ENTRY.run({
    workspace_path: ws,
    active_feature: "c9-enum-ok",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["pm: re-evaluating"],
    next_role: "sr-engineer",
    resume_of: "code-reviewer", // E435: the one value left in the enum
    review_verdict: "APPROVED",
  });
  // Zod accepted all three enum values (no throw above). The write itself is now refused by the
  // authorship half of the verdict gate: pm may not carry review_verdict. Reaching that gate,
  // rather than a ZodError, is what proves the enum definitions are intact.
  assert.ok(result.isError, "a pm write carrying review_verdict is rejected by NON_REVIEWER_VERDICT_REJECTED");
  assert.match(result.content?.[0]?.text ?? "", /NON_REVIEWER_VERDICT_REJECTED/);
});

// ---------- AC-5/DR-8: REVIEW_VERDICT_STATUS_MISMATCH gate matrix (integration, real orchestrator) ----------

function mkMismatchWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twc9mm-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedState(ws, feature, agent, status, extra = {}) {
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status,
    completedTasks: [],
    pendingNotes: ["seed"],
    lastAgent: agent,
    ...extra,
  });
  // Pin the seed's last_updated to a fixed value instead of the wall clock, so
  // a rare wall-clock stamp ending in ":00.000Z" cannot trip
  // STAMP_PROVENANCE_SUSPECT on the next write (see test/e148-seed-stamp.mjs, E148).
  forceSeedStamp(ws);
}

// Expected outcomes (agent_id, review_verdict, status -> result):
//   code-reviewer APPROVED + FAIL, CHANGES_REQUESTED + In_Progress -> reject;
//   code-reviewer APPROVED + In_Progress, CHANGES_REQUESTED + FAIL -> accept;
//   code-reviewer with no verdict + FAIL -> accept (never fires);
//   sr-engineer APPROVED + In_Progress -> accept (non-reviewer never fires).

test("T-C9-10/AC-5: code-reviewer APPROVED + status=FAIL is REJECTED (polarity mismatch)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-1");
  await seedState(ws, "c9-mm-1", "code-reviewer", "In_Progress"); // prev: code-reviewer:In_Progress (valid edge to code-reviewer:FAIL)
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "c9-mm-1",
    status: "FAIL",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: found a correctness issue"],
    review_verdict: "APPROVED",
  });
  assert.ok(result.isError, "APPROVED with status=FAIL must be rejected");
  assert.ok(result.content[0].text.includes("REVIEW_VERDICT_STATUS_MISMATCH"), `expected REVIEW_VERDICT_STATUS_MISMATCH; got: ${result.content[0].text}`);
});

test("T-C9-10/AC-5: code-reviewer CHANGES_REQUESTED + status=In_Progress is REJECTED (polarity mismatch)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-2");
  await seedState(ws, "c9-mm-2", "sr-engineer", "In_Progress"); // prev: sr-engineer:In_Progress (valid edge to code-reviewer:In_Progress)
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "c9-mm-2",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: starting review"],
    review_verdict: "CHANGES_REQUESTED",
  });
  assert.ok(result.isError, "CHANGES_REQUESTED with status=In_Progress must be rejected");
  assert.ok(result.content[0].text.includes("REVIEW_VERDICT_STATUS_MISMATCH"), `expected REVIEW_VERDICT_STATUS_MISMATCH; got: ${result.content[0].text}`);
});

test("T-C9-10/AC-5: code-reviewer APPROVED + status=In_Progress is ACCEPTED", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-3");
  await seedState(ws, "c9-mm-3", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "c9-mm-3",
    status: "In_Progress",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: approved"],
    review_verdict: "APPROVED",
  });
  assert.ok(!result.isError, `APPROVED with status=In_Progress must be accepted; got: ${result.content?.[0]?.text}`);
});

test("T-C9-10/AC-5: code-reviewer CHANGES_REQUESTED + status=FAIL is ACCEPTED", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-4");
  await seedState(ws, "c9-mm-4", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "c9-mm-4",
    status: "FAIL",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: changes requested"],
    review_verdict: "CHANGES_REQUESTED",
  });
  assert.ok(!result.isError, `CHANGES_REQUESTED with status=FAIL must be accepted; got: ${result.content?.[0]?.text}`);
});

test("T-C9-10/AC-5: code-reviewer FAIL with review_verdict ABSENT is ACCEPTED (gate never fires on absence)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-5");
  await seedState(ws, "c9-mm-5", "code-reviewer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "c9-mm-5",
    status: "FAIL",
    agent_id: "code-reviewer",
    completed_tasks: [],
    pending_notes: ["code-reviewer: changes requested, no verdict field set"],
    // review_verdict intentionally omitted.
  });
  assert.ok(!result.isError, `a code-reviewer FAIL with no review_verdict must be legal; got: ${result.content?.[0]?.text}`);
});

test("T-C9-10/AC-5: sr-engineer write carrying review_verdict=APPROVED is REJECTED by NON_REVIEWER_VERDICT_REJECTED (REVIEW_VERDICT_STATUS_MISMATCH stays code-reviewer-only)", async () => {
  // Uses the sr-engineer:Blocked -> sr-engineer:In_Progress self-resume edge
  // (not a pm->build-entry edge) so SCOPE_DECISION_REQUIRED/CUT_APPROVAL_REQUIRED
  // — unrelated build-entry gates — cannot confound this assertion.
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-6");
  await seedState(ws, "c9-mm-6", "sr-engineer", "Blocked");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "c9-mm-6",
    status: "In_Progress",
    agent_id: "sr-engineer",
    completed_tasks: [],
    pending_notes: ["sr-engineer: implementing"],
    review_verdict: "APPROVED", // nonsensical for this role, but the gate only keys on agent_id === "code-reviewer"
  });
  // The consistency gate stays code-reviewer-only (it never fires here); the authorship gate
  // now rejects the same write under its own code.
  assert.ok(result.isError, "an sr-engineer write carrying review_verdict is rejected");
  const text = result.content?.[0]?.text ?? "";
  assert.match(text, /NON_REVIEWER_VERDICT_REJECTED/);
  assert.doesNotMatch(text, /REVIEW_VERDICT_STATUS_MISMATCH/);
});

// ============================================================================
// release-engineer has a legal write path in and out (T-MATRIX-C13, v3.49.0)
// ============================================================================
// Without a legal path an agent may hand-edit handoff.md instead of stopping.
// Pins code-reviewer:PASS → release-engineer:In_Progress (E435: the judge's
// PASS; qa-engineer:PASS survives only as a legacy exit key), release-engineer:In_Progress
// → pm:In_Progress, a non-empty allowed set, the PASS successors
// and steady round counters (specs/c13-release-engineer-write-path.md).

// ---------- opening edge — code-reviewer:PASS → release-engineer:In_Progress (T-MATRIX-C13(a)) ----------

test("T-MATRIX-C13 (E435): code-reviewer:PASS → release-engineer:In_Progress accepted", () => {
  // WHY: this is the legal opening write the incident lacked — release-engineer
  // stamping its own agent_id straight out of PASS, no more mis-stamping as
  // "pm" and no more hand-editing handoff.md to route around a rejection.
  // Since E435 the PASS it opens from is the judge's, code-reviewer:PASS.
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "PASS" },
      next: { agent: "release-engineer", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

// ---------- closing edge — release-engineer:In_Progress → pm:In_Progress (T-MATRIX-C13(b)) ----------

test("T-MATRIX-C13: release-engineer:In_Progress → pm:In_Progress accepted", () => {
  // WHY: the legal closing write — release-engineer hands the chain back to
  // pm with a true last_agent="release-engineer" audit trail during the
  // release window, rather than the old stamp-as-pm convention that recorded
  // a false last_agent for work pm never did.
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "In_Progress" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

// ---------- rejected edge + no-wedge guard (T-MATRIX-C13(c)) ----------

test("T-MATRIX-C13: release-engineer:In_Progress → sr-engineer:In_Progress REJECTED with non-empty allowed set", () => {
  // release-engineer hands back only to pm (or Blocked), never sr-engineer. The
  // allowed set must be non-empty: a missing row returns allowed=[] and wedges
  // the chain. The no-wedge assertions catch a real wedge; the exact-shape pin
  // records the intended two-successor row (E53).
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "In_Progress" },
    next: { agent: "sr-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.allowed.length > 0, "allowed set must be NON-EMPTY — empty is the wedge regression");
  assert.ok(
    !r.allowed.some((a) => a.new_agent === "sr-engineer"),
    `allowed list must NOT contain sr-engineer; got ${JSON.stringify(r.allowed)}`,
  );
  assert.deepEqual(
    r.allowed,
    [
      { new_agent: "pm", new_status: "In_Progress" },
      { new_agent: "release-engineer", new_status: "Blocked" },
    ],
    "allowed set must be exactly {pm:In_Progress, release-engineer:Blocked} per E53 AC1 — no other successor",
  );
});

test("T-MATRIX-C13: release-engineer:In_Progress → qa-engineer:In_Progress REJECTED with non-empty allowed set", () => {
  // WHY: same wedge-regression guard as the sr-engineer case above, exercised
  // against a second unrelated target to rule out a narrower bug (e.g. a
  // fix that special-cased sr-engineer only).
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "TRANSITION_REJECTED");
  assert.ok(r.allowed.length > 0, "allowed set must be NON-EMPTY — empty is the wedge regression");
  assert.ok(
    r.allowed.some((a) => a.new_agent === "pm" && a.new_status === "In_Progress"),
    "allowed list must contain (pm, In_Progress)",
  );
});

test("T-MATRIX-C13: release-engineer:In_Progress row is present in ALLOWED_TRANSITIONS and non-empty (wedge regression)", () => {
  // Static-map counterpart of the rejection tests: with no
  // "release-engineer:In_Progress" key every next tuple is rejected and the
  // chain wedges. The key must exist with at least one target; the exact shape
  // includes release-engineer:Blocked as the second successor (E53).
  assert.ok(
    ALLOWED_TRANSITIONS.has("release-engineer:In_Progress"),
    "ALLOWED_TRANSITIONS must have a 'release-engineer:In_Progress' key (absent before C13 — the wedge)",
  );
  const row = ALLOWED_TRANSITIONS.get("release-engineer:In_Progress");
  assert.ok(row && row.length > 0, "release-engineer:In_Progress row must have at least one allowed target");
  assert.deepEqual(
    row,
    [
      { agent: "pm", status: "In_Progress" },
      { agent: "release-engineer", status: "Blocked" },
    ],
    "row must be exactly [{pm, In_Progress}, {release-engineer, Blocked}] per E53 AC1 — no researcher/architect/self-loop successor beyond the new Blocked edge",
  );
});

// ---------- the judge's PASS keeps the pm successor (T-MATRIX-C13(d); E613 drops researcher) ----------

test("T-MATRIX-C13 (E435): code-reviewer:PASS → pm:In_Progress accepted (the next feature opens from the judge's PASS)", () => {
  // WHY: AC1 is additive — release-engineer as a successor of the PASS row
  // must not disturb the pre-existing edges; E435 moves them to code-reviewer:PASS.
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "PASS" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

// E613 re-pin (docs/tickets/E613.md change 4): the code-reviewer:PASS → researcher:In_Progress edge is deleted.
test("T-MATRIX-C13 (E435, E613): code-reviewer:PASS → researcher:In_Progress REJECTED AGENT_ID_REQUIRED", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "PASS" },
    next: { agent: "researcher", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("T-MATRIX-C13/E37 (E435, E612, E613): code-reviewer:PASS and the legacy qa-engineer:PASS exit key both list exactly {pm, release-engineer}", () => {
  // WHY: a direct spot-check of the static rows, complementing the behavioural
  // accept tests above. deepEqual pins identity, count and order, so swapping
  // one successor for another is still caught (E37). E435: code-reviewer:PASS
  // is the new key; qa-engineer:PASS stays, unreachable as a target, so a
  // workspace upgraded at a closed qa PASS can still open its next feature (DR-3).
  const expected = [
    { agent: "pm", status: "In_Progress" },
    // E613: researcher:In_Progress left both rows (docs/tickets/E613.md change 4).
    { agent: "release-engineer", status: "In_Progress" },
    // E612: design-auditor:In_Progress left both rows (docs/tickets/E612.md change 3).
  ];
  assert.deepEqual(ALLOWED_TRANSITIONS.get("code-reviewer:PASS"), expected, "code-reviewer:PASS row (new key)");
  assert.deepEqual(ALLOWED_TRANSITIONS.get("qa-engineer:PASS"), expected, "qa-engineer:PASS legacy exit row, unchanged");
});

// ---------- round counters hold across the release hop (T-MATRIX-C13(e)) ----------

test("T-MATRIX-C13 (E591): computeNewRound holds review_round steady (no visual key) across code-reviewer:PASS → release-engineer:In_Progress", () => {
  // WHY: next=(release-engineer, In_Progress) matches none of computeNewRound's
  // reset-or-increment branches, so both counters hold from a nonzero prior
  // value — PASS already zeroed them and nothing changes on the release hop.
  // Role change with no feature_changed, so hop_count = 1. E435 signature:
  // (review, visual, next, prev, …); no qa_round / qa_rounds_total. (spec AC4)
  const cr_pass = { agent: "code-reviewer", status: "PASS" };
  assert.deepEqual(
    computeNewRound(3, 4, { agent: "release-engineer", status: "In_Progress" }, cr_pass),
    { review_round: 3, hop_count: 1, review_rounds_total: 0 },
  );
  // Also pin the zero-prior case (the realistic post-PASS state).
  assert.deepEqual(
    computeNewRound(0, 0, { agent: "release-engineer", status: "In_Progress" }, cr_pass),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

test("T-MATRIX-C13 (E435): computeNewRound re-zeros both counters on release-engineer:In_Progress → pm:In_Progress", () => {
  // WHY: the closing write hits the (pm, In_Progress) reset branch, pinned
  // here after a (release-engineer, In_Progress) prev. Role change, no
  // feature_changed, so hop_count = 1. (spec AC4)
  assert.deepEqual(
    computeNewRound(3, 4, { agent: "pm", status: "In_Progress" }, { agent: "release-engineer", status: "In_Progress" }),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

// ============================================================================
// design-auditor may open the next feature after a PASS (T-E37-01, v3.94.0)
// ============================================================================
// The design-armed chain opens each feature with design-auditor before pm, so
// the PASS row (code-reviewer:PASS since E435) must admit design-auditor:In_Progress,
// or every feature after the first is rejected. The FAIL rows are deliberately not
// widened (a failure starts a fix loop, not a re-audit); a reject test pins that.

// ---------- opening edge — code-reviewer:PASS → design-auditor:In_Progress (T-E37-01(a)) ----------

// E612 re-pin (docs/tickets/E612.md changes 2-3): design-auditor is deleted; spec-workshop writes the design file
// before pm, so no feature opens with design-auditor and isAgent rejects it as an agent_id.
test("T-E37-01 (E435, E612): code-reviewer:PASS → design-auditor:In_Progress REJECTED AGENT_ID_REQUIRED (design-auditor is deleted)", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "PASS" },
    next: { agent: "design-auditor", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

// ---------- limit — the FAIL rows → design-auditor:In_Progress rejected (T-E37-01(b)) ----------

test("T-E37-01 (E435): code-reviewer:FAIL → design-auditor:In_Progress REJECTED; the legacy qa-engineer:FAIL exit key stays unwidened (E38 deferral pin)", () => {
  // WHY: a failure starts a fix loop (sr-engineer, the test author qa-engineer,
  // or pm), not a re-audit, so the judge's FAIL row is deliberately NOT widened
  // alongside the PASS row. Any future widening must be a deliberate, reviewed
  // edit. E435: the judge's FAIL is code-reviewer:FAIL; its row gains
  // qa-engineer:In_Progress (a test defect goes back to the test author).
  // E612 re-pin: design-auditor is no longer an agent, so the rejection is AGENT_ID_REQUIRED; the FAIL rows
  // themselves are pinned through the table (and through an off-row probe with a live role, release-engineer).
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "FAIL" },
    next: { agent: "design-auditor", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "AGENT_ID_REQUIRED");
  const probe = validateTransition({
    prev: { agent: "code-reviewer", status: "FAIL" },
    next: { agent: "release-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.equal(probe?.error, "TRANSITION_REJECTED");
  assert.deepEqual(
    probe.allowed,
    [
      { new_agent: "sr-engineer", new_status: "In_Progress" },
      { new_agent: "pm", new_status: "In_Progress" },
      { new_agent: "qa-engineer", new_status: "In_Progress" },
    ],
    "code-reviewer:FAIL allowed set must be exactly {sr-engineer, pm, qa-engineer}",
  );
  const legacy = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "release-engineer", status: "In_Progress" }, // E612: was design-auditor
  });
  assert.equal(legacy?.error, "TRANSITION_REJECTED");
  assert.deepEqual(
    legacy.allowed,
    [
      { new_agent: "sr-engineer", new_status: "In_Progress" },
      { new_agent: "pm", new_status: "In_Progress" },
    ],
    "qa-engineer:FAIL legacy exit key must be unchanged — exactly {sr-engineer, pm}",
  );
});

// ---------- round counters hold across the design-auditor hop (T-E37-01(c)) ----------

test("T-E37-01 (E591): computeNewRound holds review_round steady (no visual key) across code-reviewer:PASS → design-auditor:In_Progress", () => {
  // Same expectation as the release-engineer hop test: design-auditor matches
  // no reset or increment branch, so both counters hold from nonzero. A
  // reachable PASS state already has them at zero, but a future edit adding
  // design-auditor to a reset branch would otherwise go unnoticed.
  const cr_pass = { agent: "code-reviewer", status: "PASS" };
  assert.deepEqual(
    computeNewRound(3, 4, { agent: "design-auditor", status: "In_Progress" }, cr_pass),
    { review_round: 3, hop_count: 1, review_rounds_total: 0 },
  );
  // Also pin the zero-prior case (the realistic post-PASS state).
  assert.deepEqual(
    computeNewRound(0, 0, { agent: "design-auditor", status: "In_Progress" }, cr_pass),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

// ============================================================================
// qa-engineer:Blocked can escape to pm:In_Progress (T-E45-01, v3.95.0)
// ============================================================================
// QA halted at Blocked on a contract defect needs a way to pm, like the other
// Blocked rows; the edge needs no resume_of (that gates only pm's return edge).
// Pins the accept, the exact row membership, sibling rows, the round-cap
// envelopes and the next_role lookahead advisory on a Blocked state.

// ---------- positive accept: the edge the ticket exists for ----------

test("T-E45-01: qa-engineer:Blocked → pm:In_Progress accepted, no resume_of required", () => {
  // WHY: this is the escape edge itself. next_resume_of is omitted entirely
  // below — resume_of gates ONLY pm's RETURN edge (pm:In_Progress ->
  // {code-reviewer,qa-engineer}) and plays no part in this OUTBOUND edge — so
  // this must accept without it, as the human chose (no resume_of needed). (E45)
  assert.equal(
    validateTransition({
      prev: { agent: "qa-engineer", status: "Blocked" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

// ---------- row-equality pin (same shape as T-MATRIX-C13/E37) ----------

test("T-E45-01: qa-engineer:Blocked row equals exactly {sr-engineer:In_Progress, qa-engineer:In_Progress, pm:In_Progress}", () => {
  // WHY: mirrors the qa-engineer:PASS row identity-and-count pin above
  // (T-MATRIX-C13/E37). deepEqual pins membership AND order (the pm entry is
  // appended last, following the same append convention), so a future
  // additive edit to this row can no longer land silently. (E45)
  const row = ALLOWED_TRANSITIONS.get("qa-engineer:Blocked");
  assert.ok(row, "qa-engineer:Blocked row must exist");
  assert.deepEqual(
    row,
    [
      { agent: "sr-engineer", status: "In_Progress" },
      { agent: "qa-engineer", status: "In_Progress" },
      { agent: "pm", status: "In_Progress" },
    ],
    "qa-engineer:Blocked row must be exactly these three successors, in this order",
  );
});

// ---------- regression pin: qa-engineer:In_Progress unaffected (no direct pm leak) ----------

test("T-E45-01 (regression pin, E435): qa-engineer:In_Progress row admits only qa-engineer:Blocked and the sr-engineer hand-off — no PASS/FAIL, no direct pm entry", () => {
  // WHY: the pm escape belongs to the qa-engineer:Blocked row only; the
  // qa-engineer:In_Progress row (QA writing tests) has no shortcut to pm. E435:
  // qa-engineer writes tests and is not the judge, so PASS/FAIL leave the row
  // and the forward edge is the hand-off to sr-engineer. (E45)
  assert.deepEqual(
    ALLOWED_TRANSITIONS.get("qa-engineer:In_Progress"),
    [
      { agent: "qa-engineer", status: "Blocked" },
      { agent: "sr-engineer", status: "In_Progress" },
    ],
    "qa-engineer:In_Progress must admit only Blocked and sr-engineer:In_Progress — no PASS/FAIL, no pm leak",
  );
  // The removed qa verdict steps are rejected naming the judge (S4/S5 hint).
  for (const status of ["PASS", "FAIL"]) {
    const r = validateTransition({
      prev: { agent: "qa-engineer", status: "In_Progress" },
      next: { agent: "qa-engineer", status },
    });
    assert.equal(r?.error, "TRANSITION_REJECTED", `qa-engineer:${status} must be rejected`);
    assert.ok(r.hint.endsWith(QA_JUDGE_HINT), `qa-engineer:${status} hint names code-reviewer; got ${r.hint}`);
    assertNoOldChainPointer(r.hint, "old-path step");
  }
});

// ---------- regression pin: round-cap override envelopes unaffected, pinned from this row's direction ----------

test("T-E45-01 (regression pin, E435): a stale prev_qa_round=4 no longer caps qa-engineer:Blocked → sr-engineer:In_Progress — the qa round cap is gone (OQ (a))", () => {
  // WHY: the qa round cap left with qa-engineer's FAIL (E435 OQ (a)); a stale
  // prev_qa_round from an older client is ignored, so the table-legal edge is
  // accepted. The review and visual caps below still outrank the table.
  const r = validateTransition({
    prev: { agent: "qa-engineer", status: "Blocked" },
    next: { agent: "sr-engineer", status: "In_Progress" },
    prev_qa_round: 4,
    prev_review_round: 0,
  });
  assert.equal(r, null, `expected accept; got ${JSON.stringify(r)}`);
});

test("T-E45-01 (regression pin): review_round at cap still rejects qa-engineer:Blocked → qa-engineer:In_Progress (REVIEW_ROUND_EXCEEDED, pm-only)", () => {
  const r = validateTransition({
    prev: { agent: "qa-engineer", status: "Blocked" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 4,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "REVIEW_ROUND_EXCEEDED");
  assert.deepEqual(r.allowed, [{ new_agent: "pm", new_status: "In_Progress" }]);
});

test("T-E45-01 (regression pin): visual_round at cap still accepts qa-engineer:Blocked → pm:In_Progress (the cap's own escape, unweakened)", () => {
  // WHY: at visual_round cap, (pm, In_Progress) was already the sole legal
  // landing regardless of the table row. This confirms the new table entry
  // didn't change the cap's own behavior — no duplicate/shadowing effect —
  // by exercising the cap from qa-engineer:Blocked specifically.
  assert.equal(
    validateTransition({
      prev: { agent: "qa-engineer", status: "Blocked" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
      prev_visual_round: 6,
    }),
    null,
  );
});

// ---------- next_role lookahead advisory, pinned on a Blocked state (E38) ----------
// WHY: these two tests pin how the next_role lookahead advisory
// (tools/handoff-orchestrator.ts) behaves on a Blocked state, in both
// directions: silent now that pm is a legal successor of qa-engineer:Blocked,
// and still firing for a truly unreachable next_role from that same state —
// so together they pin the advisory's check itself, not merely its silence
// on this one edge. (E45)

test("T-E45-01/E38: qa-engineer:Blocked write with next_role=pm produces NO advisory (pm now a legal successor)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twe45-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  await seedState(ws, "e45-lookahead-silent", "qa-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e45-lookahead-silent",
    status: "Blocked",
    agent_id: "qa-engineer",
    completed_tasks: [],
    pending_notes: [],
    blocking_reason: "e45 probe — Blocked with next_role=pm",
    next_role: "pm",
  });
  const text = result.content[0].text;
  assert.ok(!result.isError, `write must succeed; got: ${text}`);
  const envelope = JSON.parse(text);
  assert.equal(
    envelope.warnings,
    undefined,
    "next_role=pm from qa-engineer:Blocked must stay silent now that pm is a legal successor of this row",
  );
});

test("T-E45-01/E38: qa-engineer:Blocked write with an unreachable next_role STILL warns (predicate pinned, not just its silence)", async () => {
  // WHY: "architect" is not, and never was, in the qa-engineer:Blocked row
  // ({sr-engineer, qa-engineer, pm}) — this proves the pm escape widened the
  // row's set of legal successors, not the advisory's willingness to fire. (E45)
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twe45-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  await seedState(ws, "e45-lookahead-fires", "qa-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e45-lookahead-fires",
    status: "Blocked",
    agent_id: "qa-engineer",
    completed_tasks: [],
    pending_notes: [],
    blocking_reason: "e45 probe — Blocked with unreachable next_role",
    next_role: "architect",
  });
  const text = result.content[0].text;
  assert.ok(!result.isError, `write must succeed (advisory never rejects); got: ${text}`);
  const envelope = JSON.parse(text);
  assert.ok(Array.isArray(envelope.warnings) && envelope.warnings.length === 1, "exactly one warning expected");
  const warning = envelope.warnings[0];
  assert.match(warning, /next_role="architect"/);
  assert.match(warning, /qa-engineer:Blocked/, "warning must name the state just written");
  assert.match(warning, /sr-engineer:In_Progress/, "remedy must name sr-engineer:In_Progress");
  assert.match(warning, /qa-engineer:In_Progress/, "remedy must name qa-engineer:In_Progress");
  assert.match(warning, /pm:In_Progress/, "remedy must name pm:In_Progress (the E45 edge)");
});

// ============================================================================
// release-engineer:Blocked is reachable, and sr-engineer:Blocked can route
// to design-auditor (T-E53-03, v3.98.0, E53)
// ============================================================================
// The release and sr-engineer SOPs halt via Blocked, so five edges open here.
// Each is pinned, each row's membership and order is pinned, and a final sweep
// re-derives the whole accepted edge set, so any matrix change fails loudly.

// ---------- positive accepts: the five edges this ticket opens ----------

test("T-E53-03(a): release-engineer:In_Progress → release-engineer:Blocked accepted (the entry edge)", () => {
  // WHY: the edge that makes release-engineer:Blocked reachable at all. Its
  // SOP tells the role to write that state; without a source edge leading
  // there, the write would hit TRANSITION_REJECTED. (E53)
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "In_Progress" },
      next: { agent: "release-engineer", status: "Blocked" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-E53-03(b): release-engineer:Blocked → release-engineer:In_Progress accepted (self-resume)", () => {
  // WHY: NOT covered by the generic self-loop fast path in validateTransition
  // (step 3) — that path only fires on same-agent In_Progress→In_Progress;
  // Blocked→In_Progress for the same agent must come from the table. This is
  // the resume-after-halt edge every peer <role>:Blocked row already has.
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "Blocked" },
      next: { agent: "release-engineer", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-E53-03(c): release-engineer:Blocked → pm:In_Progress accepted (recovery escape)", () => {
  // WHY: mirrors the pm-escape shape all six other <role>:Blocked rows carry
  // (researcher/design-auditor/pm/architect/sr-engineer/code-reviewer). Most of
  // the Escalation Routes rows in content/skill-release-engineer.md hand back to
  // the human (no next_role field since E394, where the enum has no "human"),
  // which resolves through this edge (coordinator recovery) or the
  // self-resume edge above. Rows that do route set next_role=pm.
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "Blocked" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-E53-03(d): release-engineer:Blocked → qa-engineer:In_Progress accepted (npm-test-regression row)", () => {
  // WHY: the one Escalation Routes row (content/skill-release-engineer.md, the
  // "test regression or hardcoded version literal" row) that names
  // next_role=qa-engineer rather than a human handback — pm alone would have
  // been the wrong destination set for this key.
  // Precedent: qa-engineer:Blocked -> sr-engineer:In_Progress (route to the
  // role that must fix, not just to pm).
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "Blocked" },
      next: { agent: "qa-engineer", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

// E612 re-pin (docs/tickets/E612.md change 3): the gap-B edge goes with design-auditor; an sr-engineer stuck on
// an unspecified visual structure escalates to pm (sr-engineer:Blocked -> pm:In_Progress).
test("T-E53-03(e) (E612): sr-engineer:Blocked → design-auditor:In_Progress REJECTED AGENT_ID_REQUIRED (gap B closed with the role)", () => {
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "Blocked" },
    next: { agent: "design-auditor", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.equal(r?.error, "AGENT_ID_REQUIRED");
});

// ---------- row-equality pins (same shape as T-MATRIX-C13/E37/T-E45-01) ----------

test("T-E53-03(f): release-engineer:Blocked row equals exactly {release-engineer:In_Progress, pm:In_Progress, qa-engineer:In_Progress}, in this order", () => {
  // WHY: pinning this row's membership AND order means any future additive
  // edit to it is caught at review time, instead of landing unpinned the way
  // an additive edit to the qa-engineer:Blocked row once did. (E53, E45)
  const row = ALLOWED_TRANSITIONS.get("release-engineer:Blocked");
  assert.ok(row, "release-engineer:Blocked row must exist");
  assert.deepEqual(
    row,
    [
      { agent: "release-engineer", status: "In_Progress" },
      { agent: "pm", status: "In_Progress" },
      { agent: "qa-engineer", status: "In_Progress" },
    ],
    "release-engineer:Blocked row must be exactly these three successors, in this order",
  );
});

test("T-E53-03(g) (E612): sr-engineer:Blocked row equals exactly {sr-engineer:In_Progress, pm:In_Progress}, in this order", () => {
  // WHY: same reason as the qa-engineer:PASS row pin above (T-MATRIX-C13/E37)
  // — an additive edit to an existing row is invisible to a chain of
  // membership assert.ok checks; only deepEqual on the full row catches a stray
  // sixth successor or a silently dropped existing one.
  const row = ALLOWED_TRANSITIONS.get("sr-engineer:Blocked");
  assert.ok(row, "sr-engineer:Blocked row must exist");
  assert.deepEqual(
    row,
    [
      { agent: "sr-engineer", status: "In_Progress" },
      { agent: "pm", status: "In_Progress" },
      // E612: design-auditor:In_Progress left the row (docs/tickets/E612.md change 3).
    ],
    "sr-engineer:Blocked row must be exactly these two successors, in this order",
  );
});

// ---------- exhaustive negative pin: nothing else opened (durable differential) ----------

// Builds the full 1056-tuple universe (33 prev tuples x 32 next tuples)
// from source and returns the sorted list of accepted
// "agent:status -> agent:status" edge strings. Shared by the literal-snapshot
// pin and the differential assertion below so both sweep identical input
// rather than two copies that could silently drift apart.
// (T-E53-03(h), T-QA-E128-01(f))
function sweepAcceptedEdges() {
  const prevTuples = [{ agent: null, status: null }];
  for (const a of EIGHT_ROLES) for (const s of ["In_Progress", "PASS", "FAIL", "Blocked"]) prevTuples.push({ agent: a, status: s });
  const nextTuples = [];
  for (const a of EIGHT_ROLES) for (const s of ["In_Progress", "PASS", "FAIL", "Blocked"]) nextTuples.push({ agent: a, status: s });
  assert.equal(prevTuples.length, 33, "prev universe must be 33 tuples");
  assert.equal(nextTuples.length, 32, "next universe must be 32 tuples");

  const accepted = [];
  for (const prev of prevTuples) {
    for (const next of nextTuples) {
      const r = validateTransition({ prev, next, prev_review_round: 0 });
      if (r === null) accepted.push(`${prev.agent ?? "null"}:${prev.status ?? "null"} -> ${next.agent}:${next.status}`);
    }
  }
  return accepted.slice().sort();
}

// The 69 accepted edges before the Blocked self-loop fast path was added.
// The fast path only ADDS to this set and never removes from it, which the
// differential assertion below checks independently of the literal 76-edge
// pin. (E53, E58, E128, T-QA-E128-01(f))
const E53_BASELINE_69 = [
    "null:null -> pm:In_Progress",
    "null:null -> pm:Blocked",
    "null:null -> researcher:In_Progress",
    "null:null -> researcher:Blocked",
    "null:null -> design-auditor:In_Progress",
    "null:null -> design-auditor:Blocked",
    "pm:In_Progress -> pm:In_Progress",
    "pm:In_Progress -> pm:Blocked",
    "pm:In_Progress -> researcher:In_Progress",
    "pm:In_Progress -> design-auditor:In_Progress",
    "pm:In_Progress -> architect:In_Progress",
    "pm:In_Progress -> sr-engineer:In_Progress",
    "pm:Blocked -> pm:In_Progress",
    "pm:Blocked -> pm:Blocked",
    "pm:Blocked -> design-auditor:In_Progress",
    "researcher:In_Progress -> pm:In_Progress",
    "researcher:In_Progress -> pm:Blocked",
    "researcher:In_Progress -> researcher:In_Progress",
    "researcher:In_Progress -> researcher:Blocked",
    "researcher:In_Progress -> design-auditor:In_Progress",
    "researcher:Blocked -> pm:In_Progress",
    "researcher:Blocked -> researcher:In_Progress",
    "design-auditor:In_Progress -> pm:In_Progress",
    "design-auditor:In_Progress -> design-auditor:In_Progress",
    "design-auditor:In_Progress -> design-auditor:Blocked",
    "design-auditor:Blocked -> pm:In_Progress",
    "design-auditor:Blocked -> design-auditor:In_Progress",
    "architect:In_Progress -> pm:In_Progress",
    "architect:In_Progress -> architect:In_Progress",
    "architect:In_Progress -> architect:Blocked",
    "architect:In_Progress -> sr-engineer:In_Progress",
    "architect:Blocked -> pm:In_Progress",
    "architect:Blocked -> architect:In_Progress",
    "sr-engineer:In_Progress -> pm:In_Progress",
    "sr-engineer:In_Progress -> sr-engineer:In_Progress",
    "sr-engineer:In_Progress -> sr-engineer:Blocked",
    "sr-engineer:In_Progress -> code-reviewer:In_Progress",
    "sr-engineer:Blocked -> pm:In_Progress",
    "sr-engineer:Blocked -> design-auditor:In_Progress",
    "sr-engineer:Blocked -> sr-engineer:In_Progress",
    "code-reviewer:In_Progress -> code-reviewer:In_Progress",
    "code-reviewer:In_Progress -> code-reviewer:FAIL",
    "code-reviewer:In_Progress -> code-reviewer:Blocked",
    "code-reviewer:In_Progress -> qa-engineer:In_Progress",
    "code-reviewer:FAIL -> pm:In_Progress",
    "code-reviewer:FAIL -> sr-engineer:In_Progress",
    "code-reviewer:Blocked -> pm:In_Progress",
    "code-reviewer:Blocked -> code-reviewer:In_Progress",
    "qa-engineer:In_Progress -> qa-engineer:In_Progress",
    "qa-engineer:In_Progress -> qa-engineer:PASS",
    "qa-engineer:In_Progress -> qa-engineer:FAIL",
    "qa-engineer:In_Progress -> qa-engineer:Blocked",
    "qa-engineer:PASS -> pm:In_Progress",
    "qa-engineer:PASS -> researcher:In_Progress",
    "qa-engineer:PASS -> design-auditor:In_Progress",
    "qa-engineer:PASS -> release-engineer:In_Progress",
    "qa-engineer:FAIL -> pm:In_Progress",
    "qa-engineer:FAIL -> sr-engineer:In_Progress",
    "qa-engineer:Blocked -> pm:In_Progress",
    "qa-engineer:Blocked -> sr-engineer:In_Progress",
    "qa-engineer:Blocked -> qa-engineer:In_Progress",
    "release-engineer:In_Progress -> pm:In_Progress",
    "release-engineer:In_Progress -> release-engineer:In_Progress",
    "release-engineer:In_Progress -> release-engineer:Blocked",
    "release-engineer:PASS -> pm:In_Progress",
    "release-engineer:PASS -> researcher:In_Progress",
    "release-engineer:Blocked -> pm:In_Progress",
    "release-engineer:Blocked -> qa-engineer:In_Progress",
    "release-engineer:Blocked -> release-engineer:In_Progress",
  ].sort();

// The exact 7 edges the Blocked self-loop fast path adds:
// <role>:Blocked -> <role>:Blocked for every role EXCEPT pm, which already
// has a static pm:Blocked -> pm:Blocked table row inside E53_BASELINE_69
// above. (E128, E58)
const E128_NEW_EDGES_7 = [
  "architect:Blocked -> architect:Blocked",
  "code-reviewer:Blocked -> code-reviewer:Blocked",
  "design-auditor:Blocked -> design-auditor:Blocked",
  "qa-engineer:Blocked -> qa-engineer:Blocked",
  "release-engineer:Blocked -> release-engineer:Blocked",
  "researcher:Blocked -> researcher:Blocked",
  "sr-engineer:Blocked -> sr-engineer:Blocked",
].sort();

// E435 (one chain, code-reviewer the judge): the 5 old-path edges removed and
// the 10 new-chain edges added (specs/e435-remove-old-path-architecture.md,
// New ALLOWED_TRANSITIONS). 76 - 5 + 10 = 81.
const E435_REMOVED_5 = [
  "architect:In_Progress -> sr-engineer:In_Progress",
  "code-reviewer:In_Progress -> qa-engineer:In_Progress",
  "pm:In_Progress -> sr-engineer:In_Progress",
  "qa-engineer:In_Progress -> qa-engineer:FAIL",
  "qa-engineer:In_Progress -> qa-engineer:PASS",
].sort();
const E435_ADDED_10 = [
  "architect:In_Progress -> qa-engineer:In_Progress",
  "code-reviewer:FAIL -> qa-engineer:In_Progress",
  "code-reviewer:In_Progress -> code-reviewer:PASS",
  "code-reviewer:PASS -> design-auditor:In_Progress",
  "code-reviewer:PASS -> pm:In_Progress",
  "code-reviewer:PASS -> release-engineer:In_Progress",
  "code-reviewer:PASS -> researcher:In_Progress",
  "pm:In_Progress -> qa-engineer:In_Progress",
  "qa-engineer:In_Progress -> sr-engineer:In_Progress",
  "sr-engineer:In_Progress -> qa-engineer:In_Progress",
].sort();

// E612 (docs/tickets/E612.md change 3): every edge INTO design-auditor goes (isAgent rejects it as a next agent),
// 12 edges; its two legacy exit keys keep only design-auditor:* -> pm:In_Progress. 81 - 12 = 69.
const E612_REMOVED_12 = [
  "code-reviewer:PASS -> design-auditor:In_Progress",
  "design-auditor:Blocked -> design-auditor:Blocked",
  "design-auditor:Blocked -> design-auditor:In_Progress",
  "design-auditor:In_Progress -> design-auditor:Blocked",
  "design-auditor:In_Progress -> design-auditor:In_Progress",
  "null:null -> design-auditor:Blocked",
  "null:null -> design-auditor:In_Progress",
  "pm:Blocked -> design-auditor:In_Progress",
  "pm:In_Progress -> design-auditor:In_Progress",
  "qa-engineer:PASS -> design-auditor:In_Progress",
  "researcher:In_Progress -> design-auditor:In_Progress",
  "sr-engineer:Blocked -> design-auditor:In_Progress",
].sort();

// E613 (docs/tickets/E613.md change 4): every edge into or out of researcher goes — its two keys are deleted and isAgent
// rejects it as a next agent; no exit key is kept. 13 edges. 69 - 13 = 56.
const E613_REMOVED_13 = [
  "code-reviewer:PASS -> researcher:In_Progress",
  "null:null -> researcher:Blocked",
  "null:null -> researcher:In_Progress",
  "pm:In_Progress -> researcher:In_Progress",
  "qa-engineer:PASS -> researcher:In_Progress",
  "release-engineer:PASS -> researcher:In_Progress",
  "researcher:Blocked -> pm:In_Progress",
  "researcher:Blocked -> researcher:Blocked",
  "researcher:Blocked -> researcher:In_Progress",
  "researcher:In_Progress -> pm:Blocked",
  "researcher:In_Progress -> pm:In_Progress",
  "researcher:In_Progress -> researcher:Blocked",
  "researcher:In_Progress -> researcher:In_Progress",
].sort();

test("T-E53-03(h) (E435, E612, E613): exhaustive matrix sweep — accepted edge set is EXACTLY the 56 tuples E53+E58+E128+E435+E612+E613 leave standing (durable form of the reviewer's 1056-tuple differential; extended by T-E39-03 for E58's pm:Blocked -> design-auditor:In_Progress edge, and by T-QA-E128-01 for the 7 Blocked->Blocked self-loops)", () => {
  // Builds all 1056 (prev, next) tuples from source and pins the accepted set as
  // a literal, so opening or closing any edge fails with a diff. Pinning the
  // accepted set is exhaustive by construction; a list of rejected tuples covers
  // only the ones someone wrote down. 56 = 69 baseline + 7 Blocked self-loops
  // - 5 E435 old-path edges + 10 E435 new-chain edges - 12 E612 design-auditor edges - 13 E613 researcher edges.
  const EXPECTED = [...E53_BASELINE_69, ...E128_NEW_EDGES_7, ...E435_ADDED_10]
    .filter((e) => !E435_REMOVED_5.includes(e) && !E612_REMOVED_12.includes(e) && !E613_REMOVED_13.includes(e))
    .sort();
  assert.equal(EXPECTED.length, 56, "69 + 7 - 5 + 10 - 12 - 13 must equal 56");
  assert.ok(!EXPECTED.some((e) => e.includes("researcher")), "no expected edge reaches or leaves researcher (E613)");

  const sortedAccepted = sweepAcceptedEdges();
  assert.equal(sortedAccepted.length, 56, `expected exactly 56 accepted edges, got ${sortedAccepted.length}`);
  assert.deepEqual(
    sortedAccepted,
    EXPECTED,
    "accepted edge set must match the E53+E58+E128+E435+E612+E613 set exactly — any diff here is either an unintended edge opened or an unintended edge closed",
  );
});

test("T-QA-E128-01(f) (E435, E612, E613): differential — accepted-edge-set minus the E53 baseline equals EXACTLY the 5 surviving Blocked self-loops plus the 8 surviving E435 edges, and the only removals are the 5 E435 old-path edges, the E612 design-auditor edges and the E613 researcher edges", () => {
  // A length-only check misses an edit that swaps one edge for another at 81.
  // This checks the shape of the change by set subtraction both ways: the fast
  // path only ever adds same-agent Blocked self-loops, and E435 removes exactly
  // the old-path steps it names.
  const sortedAccepted = sweepAcceptedEdges();

  const added = sortedAccepted.filter((e) => !E53_BASELINE_69.includes(e));
  const removed = E53_BASELINE_69.filter((e) => !sortedAccepted.includes(e));

  // E612: the design-auditor self-loop and code-reviewer:PASS -> design-auditor are added edges that E612 removes;
  // the other 10 E612 edges were in the E53 baseline, so they show up as removals.
  assert.deepEqual(
    added,
    [...E128_NEW_EDGES_7, ...E435_ADDED_10].filter((e) => !E612_REMOVED_12.includes(e) && !E613_REMOVED_13.includes(e)).sort(),
    "accepted-set minus the E53 baseline must equal exactly the 5 surviving Blocked->Blocked self-loops plus the 8 surviving E435 edges",
  );
  assert.deepEqual(
    removed,
    [
      ...E435_REMOVED_5,
      ...E612_REMOVED_12.filter((e) => E53_BASELINE_69.includes(e)),
      ...E613_REMOVED_13.filter((e) => E53_BASELINE_69.includes(e)),
    ].sort(),
    "the only edges removed from the E53 baseline are E435's 5 old-path steps, E612's design-auditor edges and E613's researcher edges",
  );
});
