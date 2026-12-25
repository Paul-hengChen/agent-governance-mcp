import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { writeHandoffState } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { GATE_REGISTRY } from "../dist/gates/registry.js";
import { forceSeedStamp, forceSeedStampIfExists } from "./e148-seed-stamp.mjs";

let SqliteHandoffStorage = null;
try {
  SqliteHandoffStorage = (await import("../dist/tools/storage-sqlite.js")).SqliteHandoffStorage;
} catch {
  console.log("[skip] better-sqlite3 not installed -- SQLite e448 AC3 case skipped");
}

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");

const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

const HINT = {
  TRANSITION_REJECTED: " in ALLOWED_TRANSITIONS; pick a next state from the allowed list in this rejection.",
  CUT_APPROVAL_REQUIRED:
    "Cut approval missing. PM must present the ticket cut inline in chat and obtain human approval before routing to build. Set cut_approved: true on the pm:In_Progress write after approval (pm SOP, Cut-Approval Gate).",
  EXTERNAL_REFS_UNRESOLVED:
    " Each entry in external_refs must be fetched, indexed, or user-confirmed-ignorable before routing to build (pm SOP, Resource Audit Gate).",
  FEATURE_LEASE_HELD:
    "A second feature cannot take the workspace slot while the incumbent feature's lease is live (per-workspace mutual exclusion: at most one non-terminal feature per workspace_path). Wait for the incumbent to reach PASS or for its lease to expire, or run the new feature in a separate git worktree (distinct workspace_path).",
  QA_COMPLETION_EVIDENCE_MISSING:
    "code-reviewer is the judge: write its report for each newly added id first (qa_review with review_task_ids on a PASS/FAIL write, or qa_reports/review_<id>.md or a covers: file), or drop the unevidenced ids from completed_tasks. No exemption for any edge, status, or review_verdict.",
  REPRO_MANIFEST_MISSING:
    "Bugfix-mode fix cannot hand off to code-reviewer until qa_reports/expected-red_<feature>.txt records the failing reproduction test(s) proven red before the fix (skill-sr-engineer). If repro is infeasible, escalate status=Blocked to pm instead.",
  VISUAL_PROVENANCE_MISSING:
    "Each diffed surface in qa_reports/visual_<id>.md must carry a baseline: fingerprint and a diff-metric: value in its prose sub-section under ## Region Diff. Carry-forward surfaces (annotated \"pass (carried forward — git diff confirms source untouched)\") are exempt; \"B1 tool unavailable — LLM fallback\" satisfies the diff-metric requirement.",
  PIXEL_GATE_ATTESTATION_MISSING:
    "Each non-carry-forward surface in qa_reports/visual_<id>.md must carry '- pixel_gate_complete: true' in its ### <surface id> prose sub-section under ## Region Diff. Carry-forward surfaces are exempt.",
  REVIEW_VERDICT_STATUS_MISMATCH:
    "A code-reviewer APPROVED verdict requires status=PASS or In_Progress; CHANGES_REQUESTED requires status=FAIL. Align review_verdict with status, or omit review_verdict. Under evidence schema v4 a PASS also needs expected_red_diff.still_red empty and a clean run (qa_suite_result exit_code 0 and failed 0) or failed ≥ 1 equal to the number of rows in expected_red_diff.red_off_manifest; with dispatch_mode bugfix, no red_off_manifest rows.",
  NON_JUDGE_COMPLETED_TASKS_REJECTED:
    "completed_tasks on a write not stamped agent_id=code-reviewer is ledger pollution: only code-reviewer, the chain's judge, may grow completed_tasks (or complete tasks through tw_complete_task), backed by the QA_COMPLETION_EVIDENCE_MISSING evidence gate. Omit completed_tasks (or pass []) on this write.",
  NON_REVIEWER_VERDICT_REJECTED:
    "review_verdict is the code-reviewer's verdict field: only an agent_id=code-reviewer write may carry it. Omit review_verdict on this write.",
  AC_EXECUTION_LOG_MISSING:
    "Pass ac_execution_log on the PASS: one entry { scenario_id, ran, outcome, result } per proof:-annotated AC in specs/<feature>.md or per ticket scenario; the server writes each as a line under ## AC Execution Log in the judge report. Features pinned below evidence schema v4 may instead record that section in a qa_reports/review_<id>.md for one of the PASS'd ids (covers: files count; the heading may carry a prefix/suffix but must contain the canonical name, evidence schema v2). The server checks presence and per-scenario results only — the proofs' truthfulness stays with the judge.",
  PASS_TASKS_INCOMPLETE:
    "A code-reviewer PASS must account for every open task in the feature's lane ledger: add each listed id to completed_tasks with its QA evidence (a covers: line counts), or void a dropped task with tw_void_task, then retry the PASS.",
};
const HINT_MISSING_REVIEW_EVIDENCE =
  "Code-reviewer evidence missing: write review_reports/review_<task-id>.md for each reviewed id (in the file name a lower-case letter is written as _ and its capital: T-01a is review_T-01_A.md), or one .md report in review_reports/, under any name, whose covers: line names them, before the code-reviewer PASS write.";
const MRE_TRIGGER_EDGE =
  "status=PASS write by code-reviewer (the judge), whatever the previous state, with review scope (review_task_ids if non-empty, else completed_tasks); file-mode only";
const MRE_ARM_CONDITION =
  "agent_id === resolveJudgeReport().judge && status === PASS && hasCodeReviewEvidence(reviewScopeIds).missing non-empty; FileHandoffStorage only";
const MRE_CLEARING = "review_reports/review_<id>.md (or a covers: file) for every id in review scope";

function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanup.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}
const put = (ws, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(ws, rel)), { recursive: true });
  fs.writeFileSync(path.join(ws, rel), body);
};
const readRel = (ws, rel) => fs.readFileSync(path.join(ws, rel), "utf-8");
const text = (r) => r?.content?.[0]?.text ?? "";
const rejected = (r) => Boolean(r?.isError) || text(r).startsWith("⛔");
const handoffBytes = (ws) =>
  fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath, "utf-8").replace(/^last_updated:.*$/m, "last_updated: <pinned>");
const state = (ws) => new FileHandoffStorage().parse(ws);

async function seed(ws, feature, agent, status, opts = {}) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status, completedTasks: [], pendingNotes: ["seed"],
    lastAgent: agent, cutApproved: true, ...opts,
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

const F = "e448-feat";
const w = (agent, status, extra = {}) => ({ active_feature: F, status, agent_id: agent, ...extra });

const QA_HEAD = (id) => `# QA review — ${id}\n\nAll scenarios exercised.\n`;
const SERVER_PASS = (by = "code-reviewer") => `\n## 2026-11-20T00:00:00.000Z — PASS — by ${by}\n\nall ACs pass\n`;

async function judgeWs(prefix, { qa = {}, review = {} } = {}) {
  const ws = mkWs(prefix);
  await seed(ws, F, "code-reviewer", "In_Progress");
  for (const [id, body] of Object.entries(qa)) put(ws, `qa_reports/review_${id}.md`, body);
  for (const [name, body] of Object.entries(review)) put(ws, `review_reports/${name}`, body);
  return ws;
}

test("AC1: file-mode code-reviewer PASS with no review_reports/ file -> MISSING_REVIEW_EVIDENCE naming T1, hint.missing_review_evidence, no state written, auto-recorded section undone", async () => {
  const ws = await judgeWs("e448-ac1-", { qa: { T1: QA_HEAD("T1") } });
  assert.ok(!fs.existsSync(path.join(ws, "review_reports")), "fixture: no review_reports/ directory");
  const before = handoffBytes(ws);
  const reportBefore = readRel(ws, "qa_reports/review_T1.md");
  const r = await upd(ws, w("code-reviewer", "PASS", {
    completed_tasks: ["T1"], review_verdict: "APPROVED", qa_review: "every AC re-run and green",
  }));
  assert.ok(rejected(r), `judge PASS without a code-review report must be refused: ${text(r)}`);
  assert.ok(text(r).startsWith("⛔ MISSING_REVIEW_EVIDENCE: T1. "), `names T1: ${text(r)}`);
  assert.ok(text(r).endsWith(HINT_MISSING_REVIEW_EVIDENCE), `ends with hint.missing_review_evidence: ${text(r)}`);
  assert.equal(handoffBytes(ws), before, "no state written");
  assert.equal(state(ws).status, "In_Progress");
  assert.equal(readRel(ws, "qa_reports/review_T1.md"), reportBefore, "the same write's qa_review auto-record is undone");
});

test("AC2: the same PASS with review_reports/review_T1.md (any content) is accepted; one covers: T1, T2 report clears a PASS over [T1, T2]", async () => {
  const ws = await judgeWs("e448-ac2a-", { qa: { T1: QA_HEAD("T1") }, review: { "review_T1.md": "x\n" } });
  const r = await upd(ws, w("code-reviewer", "PASS", {
    completed_tasks: ["T1"], review_verdict: "APPROVED", qa_review: "every AC re-run and green",
  }));
  assert.ok(!rejected(r), `with a review report the PASS is accepted: ${text(r)}`);
  assert.equal(state(ws).status, "PASS");

  const ws2 = await judgeWs("e448-ac2b-", {
    qa: { T1: QA_HEAD("T1"), T2: QA_HEAD("T2") },
    review: { "review_T1.md": "# Code review\n\ncovers: T1, T2\n\nVerdict: APPROVED\n" },
  });
  const r2 = await upd(ws2, w("code-reviewer", "PASS", {
    completed_tasks: ["T1", "T2"], review_verdict: "APPROVED", qa_review: "both tasks judged",
  }));
  assert.ok(!rejected(r2), `a single covers: report clears both ids: ${text(r2)}`);
  assert.equal(state(ws2).status, "PASS");
});

test("AC2: review scope is review_task_ids when non-empty, else completed_tasks", async () => {
  const a = await judgeWs("e448-ac2c-", {
    qa: { T1: QA_HEAD("T1"), T2: QA_HEAD("T2") + SERVER_PASS() },
    review: { "review_T1.md": "x\n" },
  });
  const ra = await upd(a, w("code-reviewer", "PASS", {
    completed_tasks: ["T1", "T2"], review_task_ids: ["T1"], review_verdict: "APPROVED", qa_review: "T1 judged",
  }));
  assert.ok(!rejected(ra), `scope = review_task_ids [T1], which has its review report: ${text(ra)}`);

  const b = await judgeWs("e448-ac2d-", {
    qa: { T1: QA_HEAD("T1"), T2: QA_HEAD("T2") },
    review: { "review_T1.md": "x\n" },
  });
  const before = handoffBytes(b);
  const rb = await upd(b, w("code-reviewer", "PASS", {
    completed_tasks: ["T1", "T2"], review_verdict: "APPROVED", qa_review: "both judged",
  }));
  assert.ok(rejected(rb), `T2 has no code-review report: ${text(rb)}`);
  assert.ok(text(rb).startsWith("⛔ MISSING_REVIEW_EVIDENCE: T2. "), `names only T2: ${text(rb)}`);
  assert.equal(handoffBytes(b), before, "no state written");
});

test("AC3: SQLite judge PASS with no code-review rows is accepted", async (t) => {
  if (!SqliteHandoffStorage) return t.skip("better-sqlite3 not installed");
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e448-ac3-sq-")));
  cleanup.push(dir);
  const storage = new SqliteHandoffStorage(path.join(dir, "agc.db"));
  try {
    setActiveStorage(storage);
    await storage.writeState({ workspacePath: dir, activeFeature: F, status: "In_Progress", completedTasks: [], pendingNotes: ["seed"], lastAgent: "code-reviewer" });
    resetSession(dir);
    storage.readState(dir);
    let r;
    try {
      r = await UPD.run({ workspace_path: dir, pending_notes: [], ...w("code-reviewer", "PASS", {
        completed_tasks: ["T1"], review_verdict: "APPROVED", qa_review: "judged in SQLite mode",
      }) });
    } catch (err) {
      r = { isError: true, content: [{ type: "text", text: `⛔ ${err.message}` }] };
    }
    assert.ok(!rejected(r), `SQLite judge PASS accepted with no code-review rows: ${text(r)}`);
    assert.equal(storage.parse(dir)?.status, "PASS");
  } finally {
    setActiveStorage(new FileHandoffStorage());
    try { storage.close(); } catch {}
  }
});

test("AC4: MISSING_REVIEW_EVIDENCE registry entry carries hint.missing_review_evidence and a triggerEdge naming the code-reviewer PASS write; the step arms on a PASS write and names no qa-engineer", () => {
  const g = GATE_REGISTRY.find((x) => x.errorCode === "MISSING_REVIEW_EVIDENCE");
  assert.ok(g, "entry present");
  assert.equal(g.hintStatic, HINT_MISSING_REVIEW_EVIDENCE, "hint.missing_review_evidence verbatim");
  assert.equal(g.triggerEdge, MRE_TRIGGER_EDGE, "triggerEdge names the code-reviewer PASS write");
  assert.equal(g.armCondition, MRE_ARM_CONDITION);
  assert.equal(g.clearingArtifact, MRE_CLEARING);
  assert.doesNotMatch(g.triggerEdge, /qa-engineer/, "no qa-engineer hand-off in the trigger edge");
  assert.equal(g.producer, "orchestrator");
  assert.equal(g.envelope, "plain-text");
  assert.equal(g.documentedInProse, true);

  const src = fs.readFileSync(path.join(ROOT, "tools", "handoff-orchestrator.ts"), "utf-8");
  const at = src.indexOf('name: "MISSING_REVIEW_EVIDENCE"');
  assert.ok(at > 0, "step located");
  const end = src.indexOf("\n];", at);
  assert.ok(end > at, "end of the pipeline array located");
  const step = src.slice(at, end);
  assert.doesNotMatch(step, /qa-engineer/, `the step (code and comments) no longer names a qa-engineer hand-off:\n${step}`);
  assert.match(step, /\bPASS\b/, "the step arms on a PASS write");
});

test("AC19: the 13 live E458 (8) hints equal their Copy / Strings text verbatim", () => {
  assert.equal(Object.keys(HINT).length, 13, "the 18 codes of the cut minus the two E592 folded and the three E612 deleted");
  const live = Object.fromEntries(GATE_REGISTRY.map((g) => [g.errorCode, g]));
  for (const [code, want] of Object.entries(HINT)) {
    assert.ok(live[code], `${code} registered`);
    assert.equal(live[code].hintStatic, want, `${code} hintStatic is its Copy text`);
  }
});

const E556_HINT = {
  MISSING_EVIDENCE:
    "Pass qa_review on this PASS write with the id in review_task_ids (or leave review_task_ids out: completed_tasks then names the ids), or make the id's qa_reports/review_<id>.md (or the report whose covers: line names it) end with a server-recorded PASS verdict (file mode) / insert a PASS reports row (SQLite) before PASS. Under evidence schema v4 a code-reviewer PASS also needs qa_suite_result with exit_code and failed.",
  EXPECTED_RED_DIFF_MISSING:
    "qa_reports/expected-red_<feature>.txt is declared: pass expected_red_diff on the PASS with manifest_entries equal to its entry count (non-blank lines not starting with #) and every still-red or off-manifest red test listed; the server writes the ## Expected-Red Diff section. With no manifest, omit the field or pass \"skipped-no-manifest\". Features pinned below evidence schema v4 may instead record a ## Expected-Red Diff section in a qa_reports/review_<id>.md for the PASS'd ids (covers: files count).",
};

test("E556 S5/S10: the MISSING_EVIDENCE and EXPECTED_RED_DIFF_MISSING hints name the judge-report fields verbatim", () => {
  const live = Object.fromEntries(GATE_REGISTRY.map((g) => [g.errorCode, g]));
  for (const [code, want] of Object.entries(E556_HINT)) assert.equal(live[code].hintStatic, want, `${code} hintStatic`);
});

const REPO_PATH_RE = /(?<![\w./-])(specs|docs|content|gates|tools|test|research|scripts)\/([^\s,;:)"'`]*)/g;
const TICKET_ID_RE = /\bE\d{1,4}\b/;
function repoPathsIn(s) {
  return [...s.matchAll(REPO_PATH_RE)].filter((m) => !m[2].startsWith("<")).map((m) => m[0]);
}

test("AC20: no hintStatic in GATE_REGISTRY names a workspace-relative repo path or a bare ticket id", () => {
  assert.deepEqual(repoPathsIn("See specs/e1-feature-scoped-state-design.md."), ["specs/e1-feature-scoped-state-design.md."]);
  assert.deepEqual(repoPathsIn("(gates/lease-override.ts)"), ["gates/lease-override.ts"]);
  assert.deepEqual(repoPathsIn("execute each AC in specs/<feature>.md and"), []);
  assert.deepEqual(repoPathsIn("qa_reports/review_<id>.md and design/<feature>.md"), []);
  assert.ok(TICKET_ID_RE.test("See docs/backlog.md E40."));
  for (const [code, s] of Object.entries({ ...HINT, MISSING_REVIEW_EVIDENCE: HINT_MISSING_REVIEW_EVIDENCE })) {
    assert.deepEqual(repoPathsIn(s), [], `${code} Copy text`);
    assert.doesNotMatch(s, TICKET_ID_RE, `${code} Copy text`);
  }
  const E612_INSTALL_DOC = { VISUAL_BASELINES_REQUIRED: "docs/design-format.md", VISUAL_ASSERTIONS_REQUIRED: "docs/design-format.md" };
  const offenders = [];
  for (const g of GATE_REGISTRY) {
    const paths = repoPathsIn(g.hintStatic).filter((p) => p !== E612_INSTALL_DOC[g.errorCode]);
    const ids = g.hintStatic.match(new RegExp(TICKET_ID_RE.source, "g")) ?? [];
    if (paths.length || ids.length) offenders.push(`${g.errorCode}: ${[...paths, ...ids].join(", ")}`);
  }
  assert.deepEqual(offenders, [], `hints naming repo-only paths or ticket ids:\n${offenders.join("\n")}`);
});
