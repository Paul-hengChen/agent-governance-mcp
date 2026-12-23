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
const AGENT_ROLES = EIGHT_ROLES.filter((r) => r !== "design-auditor" && r !== "researcher" && r !== "release-engineer");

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

test("requireJudge accepts agent_id='code-reviewer' with no marker argument; requireQaEngineer is no longer exported", () => {
  assert.deepEqual(T.requireJudge("code-reviewer", "tw_complete_task"), { ok: true });
  assert.equal(T.requireQaEngineer, undefined, "requireQaEngineer must be removed (E435)");
});

test("requireJudge rejects qa-engineer, names code-reviewer as the judge, and adds no pre-v5 pointer (E537 S1)", () => {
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

test("validateTransition: null→(pm, In_Progress) accepted", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "pm", status: "In_Progress" },
  });
  assert.equal(r, null);
});

test("validateTransition: null→(researcher, In_Progress) REJECTED AGENT_ID_REQUIRED — researcher is no longer a role (E613)", () => {
  const r = validateTransition({
    prev: { agent: null, status: null },
    next: { agent: "researcher", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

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

test("validateTransition: researcher→design-auditor REJECTED AGENT_ID_REQUIRED — design-auditor is no longer a role (E612; was accepted since v3.8.0)", () => {
  const r = validateTransition({
    prev: { agent: "researcher", status: "In_Progress" },
    next: { agent: "design-auditor", status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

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

test("validateTransition: sr-engineer→qa-engineer accepted — sr-engineer returns a test to its author (E435)", () => {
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

test("T-QA-E128-01(a): same-agent Blocked→Blocked self-loop is accepted for every agent role", () => {
  for (const role of AGENT_ROLES) {
    const r = validateTransition({
      prev: { agent: role, status: "Blocked" },
      next: { agent: role, status: "Blocked" },
      prev_review_round: 0,
    });
    assert.equal(r, null, `${role}:Blocked -> ${role}:Blocked must be accepted`);
  }
});

test("T-QA-E128-01(b): same-agent PASS→PASS is rejected for every agent role (terminality stays structural, not merely tested for qa-engineer)", () => {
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

test("T-QA-E128-01(c): same-agent FAIL→FAIL is rejected for every agent role", () => {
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

test("validateTransition: the qa round cap is gone — a stale prev_qa_round=4 caps nothing (E435)", () => {
  assert.equal(T.ROUND_CAP_EXPORTED, undefined, "ROUND_CAP_EXPORTED must be removed (E435)");
  const okR = validateTransition({
    prev: { agent: "qa-engineer", status: "FAIL" },
    next: { agent: "pm", status: "In_Progress" },
    prev_qa_round: 4,
  });
  assert.equal(okR, null);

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

test("T-QA-E128-01(d): the review round cap dominates the Blocked→Blocked self-loop, for every agent role", () => {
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
      const escape = validateTransition({ ...req, next: { agent: "pm", status: "In_Progress" } });
      assert.equal(escape, null, `(pm, In_Progress) must still escape ${cap.field}=${cap.value}`);
    }
  }
});

test("T-QA-E128-01(e): computeNewRound ticks nothing — including hop_count — on the new Blocked→Blocked edge, for all 8 roles", () => {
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

test("validateTransition: missing next.agent → AGENT_ID_REQUIRED", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: null, status: "In_Progress" },
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("rejection envelope carries attempted + allowed + hint, and no attempted.qa_round (E435)", () => {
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

test("ALLOWED_TRANSITIONS map has the 20 known keys, code-reviewer:PASS among them (E435, E613)", () => {
  assert.ok(ALLOWED_TRANSITIONS instanceof Map);
  assert.equal(ALLOWED_TRANSITIONS.size, 20, "E435 table: the 21 base keys + code-reviewer:PASS, minus E613's two researcher keys");
  assert.ok(!ALLOWED_TRANSITIONS.has("researcher:In_Progress") && !ALLOWED_TRANSITIONS.has("researcher:Blocked"), "no researcher key (E613)");
  assert.ok(ALLOWED_TRANSITIONS.has("null:null"));
  assert.ok(ALLOWED_TRANSITIONS.has("sr-engineer:In_Progress"));
  assert.ok(ALLOWED_TRANSITIONS.has("qa-engineer:In_Progress"));
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:PASS"), "the judge's PASS is a row of its own");
});

test("computeNewRound: no qa_round / qa_rounds_total in the result; a legacy (qa-engineer, FAIL) holds review_round (E435)", () => {
  const r = computeNewRound(1, 0, { agent: "qa-engineer", status: "FAIL" });
  assert.deepEqual(r, { review_round: 1, hop_count: 1, review_rounds_total: 0 });
  assert.ok(!("qa_round" in r) && !("qa_rounds_total" in r));
});

test("computeNewRound: (code-reviewer, PASS) resets review_round — the judge's PASS closes the review cycle (E435)", () => {
  assert.deepEqual(computeNewRound(3, 0, { agent: "code-reviewer", status: "PASS" }), { review_round: 0, hop_count: 1, review_rounds_total: 0 });
  assert.deepEqual(computeNewRound(2, 0, { agent: "qa-engineer", status: "PASS" }), { review_round: 2, hop_count: 1, review_rounds_total: 0 });
});

test("computeNewRound: other writes hold review_round unchanged", () => {
  assert.deepEqual(computeNewRound(1, 2, { agent: "sr-engineer", status: "In_Progress" }), { review_round: 1, hop_count: 1, review_rounds_total: 0 });
  assert.deepEqual(computeNewRound(1, 2, { agent: "qa-engineer", status: "In_Progress" }, { agent: "code-reviewer", status: "In_Progress" }), { review_round: 1, hop_count: 1, review_rounds_total: 0 });
  assert.deepEqual(computeNewRound(1, 2, { agent: "pm", status: "Blocked" }), { review_round: 1, hop_count: 1, review_rounds_total: 0 });
});

test("v3.15.0 AC-13: review sentinel wording unchanged", () => {
  const __dirname_ac13 = path.dirname(new URL(import.meta.url).pathname);
  const indexTs = fs.readFileSync(path.join(__dirname_ac13, "..", "tools", "handoff-orchestrator.ts"), "utf-8");
  assert.match(indexTs, /⛔ Review Round 4: forced rollback to pm — no further code-review allowed until PM resets\./,
    "review_round sentinel wording must be unchanged");
});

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
  const evilEscape = path.join(ws, "qa_reports", "review_..", "escape.md");
  assert.equal(fs.existsSync(evilEscape), false);
  const safe = path.join(ws, "qa_reports", "review_..__002F_E_S_C_A_P_E.md");
  assert.ok(fs.existsSync(safe));
});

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

test("AC-12: sr-engineer:In_Progress → code-reviewer:In_Progress accepted", () => {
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

test("AC-12: review_round=3 + (code-reviewer, FAIL) → REVIEW_ROUND_EXCEEDED (only pm allowed)", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "FAIL" },
    prev_review_round: 4,
  });
  assert.ok(r);
  assert.equal(r.error, "REVIEW_ROUND_EXCEEDED");
  assert.equal(r.allowed.length, 1);
  assert.equal(r.allowed[0].new_agent, "pm");
  assert.equal(r.allowed[0].new_status, "In_Progress");
});

test("AC-12: review_round cap exceeded — (pm, In_Progress) is the only accepted next", () => {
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
  const judgeFail = { prev: { agent: "code-reviewer", status: "In_Progress" }, next: { agent: "code-reviewer", status: "FAIL" } };
  assert.equal(validateTransition({ ...judgeFail, prev_qa_round: 4, prev_review_round: 0 }), null, "no qa cap left to fire");
  const review = validateTransition({ ...judgeFail, prev_review_round: 4, prev_visual_round: 0 });
  assert.equal(review?.error, "REVIEW_ROUND_EXCEEDED");
  assert.ok(!("qa_round" in review.attempted), "no attempted.qa_round (E435)");
  assert.ok(!("visual_round" in review.attempted), "no attempted.visual_round (E591)");
  assert.equal(validateTransition({ ...judgeFail, prev_review_round: 0, prev_visual_round: 6 }), null, "no visual cap left to fire (E591)");
});

test("AC-12 (E591): computeNewRound — (code-reviewer, FAIL) increments review_round and its total; no visual key", () => {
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
  assert.deepEqual(
    computeNewRound(2, 4, { agent: "pm", status: "In_Progress" }),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

test("AC-12: hasCodeReviewEvidenceInFile — missing review file marks task as missing", () => {
  const ws = mkWorkspace();
  const result = hasCodeReviewEvidenceInFile(ws, ["T100", "T101"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T100", "T101"]);
});

test("AC-12: recordCodeReviewInFile → hasCodeReviewEvidenceInFile present", async () => {
  const ws = mkWorkspace();
  await recordCodeReviewInFile(ws, ["T200"], "APPROVED", "code-reviewer", "looks good");
  const result = hasCodeReviewEvidenceInFile(ws, ["T200", "T201"]);
  assert.deepEqual(result.present, ["T200"]);
  assert.deepEqual(result.missing, ["T201"]);

  const expected = path.join(ws, "review_reports", "review_T200.md");
  assert.ok(fs.existsSync(expected), `review file must exist at ${expected}`);
});

test("AC-12: recordCodeReviewInFile sanitises unsafe task ids", () => {
  const ws = mkWorkspace();
  recordCodeReviewInFile(ws, ["../../evil"], "CHANGES_REQUESTED", "cr", "bad").catch(() => {});
  const sanitised = path.join(ws, "review_reports", "review_______evil.md");
  const traversalTarget = path.join(path.dirname(ws), "evil");
  assert.equal(fs.existsSync(traversalTarget), false, "must not write outside workspace");
});

test("AC-12 (E435): the judge's terminal step code-reviewer:In_Progress → code-reviewer:PASS is accepted on every feature (regression guard)", () => {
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
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:In_Progress"));
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:FAIL"));
  assert.ok(ALLOWED_TRANSITIONS.has("code-reviewer:Blocked"));
  assert.deepEqual(
    (ALLOWED_TRANSITIONS.get("code-reviewer:PASS") ?? []).map((c) => `${c.agent}:${c.status}`),
    ["pm:In_Progress"],
  );
});

test("T-MATRIX-A5: release-engineer:PASS → pm:In_Progress accepted", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "PASS" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-MATRIX-A5: release-engineer:PASS → researcher:In_Progress REJECTED AGENT_ID_REQUIRED (E613)", () => {
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "PASS" },
    next: { agent: "researcher", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("T-MATRIX-A5: release-engineer:PASS → sr-engineer:In_Progress REJECTED", () => {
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
  assert.ok(
    r.allowed.some((a) => a.new_agent === "pm" && a.new_status === "In_Progress"),
    "allowed list must contain (pm, In_Progress)",
  );
  assert.ok(
    !r.allowed.some((a) => a.new_agent === "researcher"),
    "allowed list must not contain researcher (E613)",
  );
});

test("T-MATRIX-A5: release-engineer:PASS row is present in ALLOWED_TRANSITIONS (empty-set wedge regression)", () => {
  assert.ok(
    ALLOWED_TRANSITIONS.has("release-engineer:PASS"),
    "ALLOWED_TRANSITIONS must have a 'release-engineer:PASS' key (absent before A5 — the wedge)",
  );
  const row = ALLOWED_TRANSITIONS.get("release-engineer:PASS");
  assert.ok(row && row.length > 0, "release-engineer:PASS row must have at least one allowed target");
});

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

test("C1-07/AC-3 (E435): pm:In_Progress -> code-reviewer:In_Progress REJECTED with next_resume_of absent; only the code-reviewer entry is conditional", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r);
  assert.equal(r.error, "TRANSITION_REJECTED");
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

test("C1-07/c9: well-formed legacy 'resume_of: code-reviewer' pending_notes token, with NO next_resume_of field, does NOT open the edge (inert)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    next_pending_notes: ["resume_of: code-reviewer"],
  });
  assert.ok(r, "a legacy pending_notes-shaped token must NOT open the edge post-c9");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

test("C1-07/c9 (E435): a legacy 'resume_of: qa-engineer' pending_notes token is inert — pm -> qa-engineer is accepted the same with or without it", () => {
  const base = { prev: { agent: "pm", status: "In_Progress" }, next: { agent: "qa-engineer", status: "In_Progress" }, prev_review_round: 0 };
  assert.equal(validateTransition(base), null, "pm -> qa-engineer is an ordinary edge");
  assert.equal(validateTransition({ ...base, next_pending_notes: ["resume_of: qa-engineer"] }), null, "the legacy token changes nothing");
});

test("C1-07/c9: legacy pending_notes token PLUS an unrelated next_resume_of value still rejects (field, not prose, is authoritative)", () => {
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "In_Progress" },
    prev_review_round: 0,
    next_pending_notes: ["resume_of: code-reviewer"],
    next_resume_of: "qa-engineer",
  });
  assert.ok(r, "the structured field is authoritative — legacy prose naming the correct role must not override a mismatched field");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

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
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "code-reviewer", status: "Blocked" },
    prev_review_round: 0,
    next_resume_of: "code-reviewer",
  });
  assert.ok(r, "next.status must be In_Progress — Blocked must not qualify for the resume edge");
  assert.equal(r.error, "TRANSITION_REJECTED");
});

const PRE_EXISTING_PM_TARGETS = [
  { agent: "architect", status: "In_Progress" },
  { agent: "qa-engineer", status: "In_Progress" },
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
  const r = validateTransition({
    prev: { agent: "pm", status: "In_Progress" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_qa_round: 4,
    prev_review_round: 0,
  });
  assert.equal(r, null, `no QA_ROUND_EXCEEDED any more; got ${JSON.stringify(r)}`);
});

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
  forceSeedStamp(ws);
}

test("C1-07/AC-1/AC-8(e)/c9: armed+unattested pm->code-reviewer with resume_of field trips NEITHER gate", async () => {
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-cr");
  await seedPmInProgress(ws, feature);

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

test("C1-07/AC-1 positive control (E435, E592): armed+unattested pm->qa-engineer (no resume_of) trips CUT_APPROVAL_REQUIRED naming the scope decision — qa-engineer is the build entry", async () => {
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-qa");
  await seedPmInProgress(ws, feature);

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
  });
  const text = result.content[0].text;
  assert.ok(result.isError, "the edge must NOT open on a legacy pending_notes token alone");
  assert.ok(text.includes("TRANSITION_REJECTED"), `expected TRANSITION_REJECTED; got: ${text}`);
});

test("C1-07/AC-1 (E435 S1): armed+unattested pm->sr-engineer (SAME state) is TRANSITION_REJECTED with the S1 hint, before any build-entry gate", async () => {
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-positive-scope");
  await seedPmInProgress(ws, feature);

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
  setActiveStorage(new FileHandoffStorage());
  const { ws, feature } = mkGateWorkspace("c1-gate-positive-cut");
  await seedPmInProgress(ws, feature, { scopeDecision: "single-feature" });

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

test("C1-07: resume_of marker is single-use — pending_notes are replaced (not merged) on the next write", async () => {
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

const UPDATE_STATE_ENTRY = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");

test("T-C9-10/AC-2: tw_update_state rejects an out-of-enum next_role at the zod boundary", async () => {
  assert.ok(UPDATE_STATE_ENTRY, "tw_update_state must be registered in TOOL_REGISTRY");
  await assert.rejects(
    async () => {
      UPDATE_STATE_ENTRY.run({
        workspace_path: "/tmp/does-not-matter",
        active_feature: "x",
        status: "In_Progress",
        agent_id: "pm",
        next_role: "reviewer",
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
        resume_of: "pm",
      });
    },
    /ZodError|invalid_value|invalid_enum_value/i,
    "an out-of-enum resume_of (e.g. 'pm', 'architect', 'sr-engineer') must be rejected by zod",
  );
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
        review_verdict: "approved",
      });
    },
    /ZodError|invalid_value|invalid_enum_value/i,
    "a lowercase/garbage review_verdict must be rejected by zod",
  );
});

test("T-C9-10/AC-2: tw_update_state ACCEPTS valid enum values for all three fields at the zod boundary (the pm write then trips NON_REVIEWER_VERDICT_REJECTED, not a ZodError)", async () => {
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
    resume_of: "code-reviewer",
    review_verdict: "APPROVED",
  });
  assert.ok(result.isError, "a pm write carrying review_verdict is rejected by NON_REVIEWER_VERDICT_REJECTED");
  assert.match(result.content?.[0]?.text ?? "", /NON_REVIEWER_VERDICT_REJECTED/);
});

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
  forceSeedStamp(ws);
}

test("T-C9-10/AC-5: code-reviewer APPROVED + status=FAIL is REJECTED (polarity mismatch)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkMismatchWorkspace("c9-mm-1");
  await seedState(ws, "c9-mm-1", "code-reviewer", "In_Progress");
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
  await seedState(ws, "c9-mm-2", "sr-engineer", "In_Progress");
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
  });
  assert.ok(!result.isError, `a code-reviewer FAIL with no review_verdict must be legal; got: ${result.content?.[0]?.text}`);
});

test("T-C9-10/AC-5: sr-engineer write carrying review_verdict=APPROVED is REJECTED by NON_REVIEWER_VERDICT_REJECTED (REVIEW_VERDICT_STATUS_MISMATCH stays code-reviewer-only)", async () => {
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
    review_verdict: "APPROVED",
  });
  assert.ok(result.isError, "an sr-engineer write carrying review_verdict is rejected");
  const text = result.content?.[0]?.text ?? "";
  assert.match(text, /NON_REVIEWER_VERDICT_REJECTED/);
  assert.doesNotMatch(text, /REVIEW_VERDICT_STATUS_MISMATCH/);
});

test("T-MATRIX-C13 (E435, E615): code-reviewer:PASS → release-engineer:In_Progress REJECTED AGENT_ID_REQUIRED", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "PASS" },
    next: { agent: "release-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("T-MATRIX-C13: release-engineer:In_Progress → pm:In_Progress accepted", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "In_Progress" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-MATRIX-C13: release-engineer:In_Progress → sr-engineer:In_Progress REJECTED with non-empty allowed set", () => {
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
    [{ new_agent: "pm", new_status: "In_Progress" }],
    "allowed set must be exactly {pm:In_Progress} (E615) — no other successor",
  );
});

test("T-MATRIX-C13: release-engineer:In_Progress → qa-engineer:In_Progress REJECTED with non-empty allowed set", () => {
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
  assert.ok(
    ALLOWED_TRANSITIONS.has("release-engineer:In_Progress"),
    "ALLOWED_TRANSITIONS must have a 'release-engineer:In_Progress' key (absent before C13 — the wedge)",
  );
  const row = ALLOWED_TRANSITIONS.get("release-engineer:In_Progress");
  assert.ok(row && row.length > 0, "release-engineer:In_Progress row must have at least one allowed target");
  assert.deepEqual(
    row,
    [{ agent: "pm", status: "In_Progress" }],
    "row must be exactly [{pm, In_Progress}] (E615) — the pre-6.0.0 exit only",
  );
});

test("T-MATRIX-C13 (E435): code-reviewer:PASS → pm:In_Progress accepted (the next feature opens from the judge's PASS)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "code-reviewer", status: "PASS" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-MATRIX-C13 (E435, E613): code-reviewer:PASS → researcher:In_Progress REJECTED AGENT_ID_REQUIRED", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "PASS" },
    next: { agent: "researcher", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r);
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("T-MATRIX-C13/E37 (E435, E612, E613, E615): code-reviewer:PASS and the legacy qa-engineer:PASS exit key both list exactly {pm}", () => {
  const expected = [
    { agent: "pm", status: "In_Progress" },
  ];
  assert.deepEqual(ALLOWED_TRANSITIONS.get("code-reviewer:PASS"), expected, "code-reviewer:PASS row (new key)");
  assert.deepEqual(ALLOWED_TRANSITIONS.get("qa-engineer:PASS"), expected, "qa-engineer:PASS legacy exit row, unchanged");
});

test("T-MATRIX-C13 (E591): computeNewRound holds review_round steady (no visual key) across code-reviewer:PASS → release-engineer:In_Progress", () => {
  const cr_pass = { agent: "code-reviewer", status: "PASS" };
  assert.deepEqual(
    computeNewRound(3, 4, { agent: "release-engineer", status: "In_Progress" }, cr_pass),
    { review_round: 3, hop_count: 1, review_rounds_total: 0 },
  );
  assert.deepEqual(
    computeNewRound(0, 0, { agent: "release-engineer", status: "In_Progress" }, cr_pass),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

test("T-E37-01 (E435, E612): code-reviewer:PASS → design-auditor:In_Progress REJECTED AGENT_ID_REQUIRED (design-auditor is deleted)", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "PASS" },
    next: { agent: "design-auditor", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "AGENT_ID_REQUIRED");
});

test("T-E37-01 (E435): code-reviewer:FAIL → design-auditor:In_Progress REJECTED; the legacy qa-engineer:FAIL exit key stays unwidened (E38 deferral pin)", () => {
  const r = validateTransition({
    prev: { agent: "code-reviewer", status: "FAIL" },
    next: { agent: "design-auditor", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.ok(r, "transition must be rejected");
  assert.equal(r.error, "AGENT_ID_REQUIRED");
  const probe = validateTransition({
    prev: { agent: "code-reviewer", status: "FAIL" },
    next: { agent: "architect", status: "In_Progress" },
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
    next: { agent: "architect", status: "In_Progress" },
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

test("T-E37-01 (E591): computeNewRound holds review_round steady (no visual key) across code-reviewer:PASS → design-auditor:In_Progress", () => {
  const cr_pass = { agent: "code-reviewer", status: "PASS" };
  assert.deepEqual(
    computeNewRound(3, 4, { agent: "design-auditor", status: "In_Progress" }, cr_pass),
    { review_round: 3, hop_count: 1, review_rounds_total: 0 },
  );
  assert.deepEqual(
    computeNewRound(0, 0, { agent: "design-auditor", status: "In_Progress" }, cr_pass),
    { review_round: 0, hop_count: 1, review_rounds_total: 0 },
  );
});

test("T-E45-01: qa-engineer:Blocked → pm:In_Progress accepted, no resume_of required", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "qa-engineer", status: "Blocked" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-E45-01: qa-engineer:Blocked row equals exactly {sr-engineer:In_Progress, qa-engineer:In_Progress, pm:In_Progress}", () => {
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

test("T-E45-01 (regression pin, E435): qa-engineer:In_Progress row admits only qa-engineer:Blocked and the sr-engineer hand-off — no PASS/FAIL, no direct pm entry", () => {
  assert.deepEqual(
    ALLOWED_TRANSITIONS.get("qa-engineer:In_Progress"),
    [
      { agent: "qa-engineer", status: "Blocked" },
      { agent: "sr-engineer", status: "In_Progress" },
    ],
    "qa-engineer:In_Progress must admit only Blocked and sr-engineer:In_Progress — no PASS/FAIL, no pm leak",
  );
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

test("T-E45-01 (regression pin, E435): a stale prev_qa_round=4 no longer caps qa-engineer:Blocked → sr-engineer:In_Progress — the qa round cap is gone (OQ (a))", () => {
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

test("T-E53-03(a) (E615): release-engineer:In_Progress → release-engineer:Blocked REJECTED AGENT_ID_REQUIRED (the entry edge is gone)", () => {
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "In_Progress" },
    next: { agent: "release-engineer", status: "Blocked" },
    prev_review_round: 0,
  });
  assert.equal(r?.error, "AGENT_ID_REQUIRED");
});

test("T-E53-03(b) (E615): release-engineer:Blocked → release-engineer:In_Progress REJECTED AGENT_ID_REQUIRED (no self-resume)", () => {
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "Blocked" },
    next: { agent: "release-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.equal(r?.error, "AGENT_ID_REQUIRED");
});

test("T-E53-03(c): release-engineer:Blocked → pm:In_Progress accepted (recovery escape)", () => {
  assert.equal(
    validateTransition({
      prev: { agent: "release-engineer", status: "Blocked" },
      next: { agent: "pm", status: "In_Progress" },
      prev_review_round: 0,
    }),
    null,
  );
});

test("T-E53-03(d) (E615): release-engineer:Blocked → qa-engineer:In_Progress REJECTED (the npm-test-regression route is gone)", () => {
  const r = validateTransition({
    prev: { agent: "release-engineer", status: "Blocked" },
    next: { agent: "qa-engineer", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.equal(r?.error, "TRANSITION_REJECTED");
  assert.deepEqual(r.allowed, [{ new_agent: "pm", new_status: "In_Progress" }], "the only successor is pm:In_Progress");
});

test("T-E53-03(e) (E612): sr-engineer:Blocked → design-auditor:In_Progress REJECTED AGENT_ID_REQUIRED (gap B closed with the role)", () => {
  const r = validateTransition({
    prev: { agent: "sr-engineer", status: "Blocked" },
    next: { agent: "design-auditor", status: "In_Progress" },
    prev_review_round: 0,
  });
  assert.equal(r?.error, "AGENT_ID_REQUIRED");
});

test("T-E53-03(f) (E615): release-engineer:Blocked row equals exactly {pm:In_Progress}", () => {
  const row = ALLOWED_TRANSITIONS.get("release-engineer:Blocked");
  assert.ok(row, "release-engineer:Blocked row must exist");
  assert.deepEqual(
    row,
    [{ agent: "pm", status: "In_Progress" }],
    "release-engineer:Blocked row must be exactly the pm exit (E615)",
  );
});

test("T-E53-03(g) (E612): sr-engineer:Blocked row equals exactly {sr-engineer:In_Progress, pm:In_Progress}, in this order", () => {
  const row = ALLOWED_TRANSITIONS.get("sr-engineer:Blocked");
  assert.ok(row, "sr-engineer:Blocked row must exist");
  assert.deepEqual(
    row,
    [
      { agent: "sr-engineer", status: "In_Progress" },
      { agent: "pm", status: "In_Progress" },
    ],
    "sr-engineer:Blocked row must be exactly these two successors, in this order",
  );
});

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

const E128_NEW_EDGES_7 = [
  "architect:Blocked -> architect:Blocked",
  "code-reviewer:Blocked -> code-reviewer:Blocked",
  "design-auditor:Blocked -> design-auditor:Blocked",
  "qa-engineer:Blocked -> qa-engineer:Blocked",
  "release-engineer:Blocked -> release-engineer:Blocked",
  "researcher:Blocked -> researcher:Blocked",
  "sr-engineer:Blocked -> sr-engineer:Blocked",
].sort();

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

const E615_REMOVED_7 = [
  "code-reviewer:PASS -> release-engineer:In_Progress",
  "qa-engineer:PASS -> release-engineer:In_Progress",
  "release-engineer:Blocked -> qa-engineer:In_Progress",
  "release-engineer:Blocked -> release-engineer:Blocked",
  "release-engineer:Blocked -> release-engineer:In_Progress",
  "release-engineer:In_Progress -> release-engineer:Blocked",
  "release-engineer:In_Progress -> release-engineer:In_Progress",
].sort();

test("T-E53-03(h) (E435, E612, E613, E615): exhaustive matrix sweep — accepted edge set is EXACTLY the 49 tuples E53+E58+E128+E435+E612+E613+E615 leave standing (durable form of the reviewer's 1056-tuple differential; extended by T-E39-03 for E58's pm:Blocked -> design-auditor:In_Progress edge, and by T-QA-E128-01 for the 7 Blocked->Blocked self-loops)", () => {
  const EXPECTED = [...E53_BASELINE_69, ...E128_NEW_EDGES_7, ...E435_ADDED_10]
    .filter((e) => !E435_REMOVED_5.includes(e) && !E612_REMOVED_12.includes(e) && !E613_REMOVED_13.includes(e) && !E615_REMOVED_7.includes(e))
    .sort();
  assert.equal(EXPECTED.length, 49, "69 + 7 - 5 + 10 - 12 - 13 - 7 must equal 49");
  assert.ok(!EXPECTED.some((e) => e.includes("researcher")), "no expected edge reaches or leaves researcher (E613)");
  assert.ok(
    EXPECTED.filter((e) => e.includes("release-engineer")).every((e) => /^release-engineer:\w+ -> pm:In_Progress$/.test(e)),
    "the only expected edges naming release-engineer are its exits to pm:In_Progress (E615)",
  );

  const sortedAccepted = sweepAcceptedEdges();
  assert.equal(sortedAccepted.length, 49, `expected exactly 49 accepted edges, got ${sortedAccepted.length}`);
  assert.deepEqual(
    sortedAccepted,
    EXPECTED,
    "accepted edge set must match the E53+E58+E128+E435+E612+E613+E615 set exactly — any diff here is either an unintended edge opened or an unintended edge closed",
  );
});

test("T-QA-E128-01(f) (E435, E612, E613, E615): differential — accepted-edge-set minus the E53 baseline equals EXACTLY the 4 surviving Blocked self-loops plus the 7 surviving E435 edges, and the only removals are the 5 E435 old-path edges, the E612 design-auditor edges, the E613 researcher edges and the E615 release-engineer edges", () => {
  const sortedAccepted = sweepAcceptedEdges();

  const added = sortedAccepted.filter((e) => !E53_BASELINE_69.includes(e));
  const removed = E53_BASELINE_69.filter((e) => !sortedAccepted.includes(e));

  assert.deepEqual(
    added,
    [...E128_NEW_EDGES_7, ...E435_ADDED_10].filter((e) => !E612_REMOVED_12.includes(e) && !E613_REMOVED_13.includes(e) && !E615_REMOVED_7.includes(e)).sort(),
    "accepted-set minus the E53 baseline must equal exactly the 4 surviving Blocked->Blocked self-loops plus the 7 surviving E435 edges",
  );
  assert.deepEqual(
    removed,
    [
      ...E435_REMOVED_5,
      ...E612_REMOVED_12.filter((e) => E53_BASELINE_69.includes(e)),
      ...E613_REMOVED_13.filter((e) => E53_BASELINE_69.includes(e)),
      ...E615_REMOVED_7.filter((e) => E53_BASELINE_69.includes(e)),
    ].sort(),
    "the only edges removed from the E53 baseline are E435's 5 old-path steps, E612's design-auditor edges, E613's researcher edges and E615's release-engineer edges",
  );
});
