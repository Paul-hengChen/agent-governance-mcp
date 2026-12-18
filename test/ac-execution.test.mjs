// Coded by @qa-engineer
// Tests for the AC-execution gate (gates/ac-execution.ts): proof-annotated acceptance criteria
// need a `## AC Execution Log` section in qa_reports/review_<id>.md before PASS is accepted.
// Specs: specs/e3-outcome-shaped-acceptance.md (AC1-AC8) and its architecture doc.
// Placement: this file is flat under test/ because `npm test` globs test/*.test.mjs non-recursively.
// U1-U14 are unit tests, I1-I5 integration; the server only checks the section exists.
// More: specs/e260e-comment-rationale.md (ac-execution.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  hasProofAnnotatedAC,
  hasAcExecutionLogDisposition,
  specFilePath,
} from "../dist/gates/ac-execution.js";
import { FileHandoffStorage, setActiveStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

function mkWorkspace(prefix = "ace-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeSpec(ws, feature, body) {
  const dir = path.join(ws, "specs");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(specFilePath(ws, feature), body, "utf-8");
}

function writeReview(ws, taskId, body) {
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `review_${taskId}.md`), body, "utf-8");
}

const ARMED_SPEC = [
  "# feat",
  "",
  "## Acceptance Criteria",
  "- **AC1** — Given the CLI is installed, when `mycli --version` runs, then it prints the version.",
  "  proof: `mycli --version` prints the package.json version.",
  "",
].join("\n");

// ============================================================================
// U1-U6 — hasProofAnnotatedAC (arm check)
// ============================================================================

test("U1: no spec file -> armed:false (gate dormant, zero-cost)", () => {
  const ws = mkWorkspace();
  const r = hasProofAnnotatedAC(ws, "feat-x");
  assert.equal(r.armed, false, "absent spec file -> gate never arms");
  assert.ok(r.specPath.endsWith(path.join("specs", "feat-x.md")));
});

test("U2: spec file present with a line-leading `proof:` AC -> armed:true", () => {
  const ws = mkWorkspace();
  writeSpec(ws, "feat-x", ARMED_SPEC);
  const r = hasProofAnnotatedAC(ws, "feat-x");
  assert.equal(r.armed, true, "spec declares >=1 proof: AC -> gate arms");
});

test("U3: spec file present with ZERO proof: lines -> armed:false (AC5, unarmed dormant)", () => {
  const ws = mkWorkspace();
  writeSpec(
    ws,
    "feat-unarmed",
    "# feat\n\n## Acceptance Criteria\n- **AC1** — Given X, when Y, then Z (subjective, no proof).\n",
  );
  const r = hasProofAnnotatedAC(ws, "feat-unarmed");
  assert.equal(r.armed, false, "spec with zero proof: lines must not arm the gate");
});

test("U4: empty active_feature collapses to dormant gate (defensive, mirrors expected-red/visual gates)", () => {
  const ws = mkWorkspace();
  const r = hasProofAnnotatedAC(ws, "");
  assert.equal(r.armed, false, "empty feature name must not arm the gate");
});

test("U5: active_feature with path-unsafe characters is sanitised (slashes collapsed, no traversal)", () => {
  const ws = mkWorkspace();
  const r = hasProofAnnotatedAC(ws, "evil/feature/name");
  assert.ok(r.specPath.includes(path.join(ws, "specs")), "specPath must remain inside workspace/specs/");
  assert.ok(!r.specPath.includes("/evil/"), "slashes in feature name must be sanitised");
});

test("U6: `..` runs in active_feature collapse to `_` (v3.14.1-style hardening, same as gates/expected-red.ts)", () => {
  const ws = mkWorkspace();
  const r = hasProofAnnotatedAC(ws, "..feat");
  assert.ok(!r.specPath.includes(".."), "leading `..` MUST be collapsed");
  assert.ok(r.specPath.endsWith("_feat.md"));
});

// ---------------------------------------------------------------------------
// Arm-regex precision (architecture Test Specification §1, explicit case):
// mid-line / backtick "proof:" prose must NEVER false-arm; only a line whose
// FIRST non-whitespace token is `proof:` may arm.
// ---------------------------------------------------------------------------

test("arm-regex precision: mid-line prose mentioning 'proof:' does NOT arm", () => {
  const ws = mkWorkspace();
  writeSpec(
    ws,
    "feat-prose",
    "# feat\n\n## Acceptance Criteria\n- **AC1** — the AC line carries a `proof:` annotation naming the exact command.\n",
  );
  const r = hasProofAnnotatedAC(ws, "feat-prose");
  assert.equal(r.armed, false, "mid-line 'proof:' occurring after other text must not arm the gate");
});

test("arm-regex precision: backtick-quoted `proof: pixel-diff <region>` prose does NOT arm", () => {
  const ws = mkWorkspace();
  writeSpec(
    ws,
    "feat-backtick",
    "# feat\n\n## Out of Scope\n- An AC MAY name `proof: pixel-diff <region>` as its proof category.\n",
  );
  const r = hasProofAnnotatedAC(ws, "feat-backtick");
  assert.equal(r.armed, false, "backtick-fenced 'proof:' prose must not arm the gate");
});

test("arm-regex precision: line-leading `  proof:` (indented under an AC bullet) DOES arm", () => {
  const ws = mkWorkspace();
  writeSpec(ws, "feat-indented", ARMED_SPEC);
  const r = hasProofAnnotatedAC(ws, "feat-indented");
  assert.equal(r.armed, true, "an indented line whose first non-whitespace token is 'proof:' must arm");
});

// ============================================================================
// U7-U14 — hasAcExecutionLogDisposition (disposition check: direct file,
// covers: fallback, never-throws) — mirrors gates/expected-red.ts U6-U13.
// ============================================================================

test("U7: no review files at all -> present:false", () => {
  const ws = mkWorkspace();
  const r = hasAcExecutionLogDisposition(ws, ["T01"]);
  assert.equal(r.present, false);
});

test("U8: direct review_<id>.md exists but has no ## AC Execution Log H2 -> present:false", () => {
  const ws = mkWorkspace();
  writeReview(ws, "T01", "# Review\n\n## Summary\nlooks fine\n");
  const r = hasAcExecutionLogDisposition(ws, ["T01"]);
  assert.equal(r.present, false, "review file without the H2 section must not satisfy the gate");
});

test("U9: direct review_<id>.md contains ## AC Execution Log H2 -> present:true", () => {
  const ws = mkWorkspace();
  writeReview(
    ws,
    "T01",
    "# Review\n\n## AC Execution Log\nAC1: `mycli --version` -> printed 1.2.3, exit=0. PASS.\n",
  );
  const r = hasAcExecutionLogDisposition(ws, ["T01"]);
  assert.equal(r.present, true, "direct file carrying the H2 must satisfy the gate");
});

test("U10: direct file for the id is MISSING, but a covers: file satisfies it (fallback on miss)", () => {
  const ws = mkWorkspace();
  writeReview(
    ws,
    "T01",
    "covers: T01, T02\n\n## AC Execution Log\nAC1 executed, PASS.\n",
  );
  const r = hasAcExecutionLogDisposition(ws, ["T02"]);
  assert.equal(r.present, true, "covers: fallback must find the H2 in the covering file");
});

test("U11: 'at least one across all ids' — first id's direct file lacks the H2, second id's covering file has it", () => {
  const ws = mkWorkspace();
  writeReview(ws, "T01", "# Review\n\nno disposition section here\n");
  writeReview(ws, "T02", "covers: T02, T03\n\n## AC Execution Log\ndispositioned\n");
  const r = hasAcExecutionLogDisposition(ws, ["T01", "T03"]);
  assert.equal(r.present, true, "ANY PASS'd id resolving to a file with the H2 satisfies the gate");
});

test("U12: direct file exists WITH the H2 — direct-hit takes precedence, no fallback attempted", () => {
  const ws = mkWorkspace();
  writeReview(ws, "T01", "## AC Execution Log\ndispositioned directly\n");
  const r = hasAcExecutionLogDisposition(ws, ["T01"]);
  assert.equal(r.present, true);
});

test("U13: never throws on unreadable/malformed content (bad encoding) — fail-closed, not fail-loud", () => {
  const ws = mkWorkspace();
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "review_T01.md"), Buffer.from([0xff, 0xfe, 0xfd, 0x00]));
  let threw = false;
  let r;
  try {
    r = hasAcExecutionLogDisposition(ws, ["T01"]);
  } catch {
    threw = true;
  }
  assert.equal(threw, false, "MUST NOT throw on bad-encoding read");
  assert.ok(r, "must return a result object even on read failure");
});

test("U14: empty task id list -> present:false (no ids to satisfy the gate)", () => {
  const ws = mkWorkspace();
  const r = hasAcExecutionLogDisposition(ws, []);
  assert.equal(r.present, false);
});

// ============================================================================
// I1-I4 — Integration: handleUpdateState composition (AC_EXECUTION_LOG_MISSING)
// Drives the real tw_update_state orchestrator; the qa_review text on the judge's PASS write is
// recorded verbatim into qa_reports/review_<id>.md, so it can carry the AC Execution Log H2.
// E435: the judge is code-reviewer on every feature (no marker); each PASS is a
// code-reviewer:In_Progress -> code-reviewer:PASS write.
// ============================================================================

async function seedJudgeInProgress(ws, feature) {
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["code-reviewer: claiming review"],
    lastAgent: "code-reviewer",
  });
  // Force the seed's last_updated off the wall clock so the caller's
  // follow-up handleUpdateState call below never has a ~1/60000 chance of
  // tripping STAMP_PROVENANCE_SUSPECT (E148, docs/backlog.md row E148).
  forceSeedStamp(ws);
  // E448 re-pin: a file-mode judge PASS needs review_reports/review_<id>.md for every reviewed id.
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "review_reports", "review_T01.md"), "# Code review\n\nVerdict: APPROVED\n");
}

test("I1 (E435): code-reviewer PASS rejected with AC_EXECUTION_LOG_MISSING when spec armed + qa_review carries no AC Execution Log section", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  const feature = "e3-int-blocked";
  writeSpec(ws, feature, ARMED_SPEC);
  await seedJudgeInProgress(ws, feature);

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: ["T01"],
    pending_notes: ["code-reviewer: T01 PASS"],
    qa_review: "Looks good, no AC execution log written.",
  });
  const text = result.content[0].text;
  assert.ok(result.isError, `PASS must be rejected when the spec is armed with no AC Execution Log section; got: ${text}`);
  assert.ok(text.includes("AC_EXECUTION_LOG_MISSING"), `expected AC_EXECUTION_LOG_MISSING; got: ${text}`);
});

test("I2 (E435): code-reviewer PASS succeeds once qa_review carries a ## AC Execution Log section (spec armed)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  const feature = "e3-int-unblocked";
  writeSpec(ws, feature, ARMED_SPEC);
  await seedJudgeInProgress(ws, feature);

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: ["T01"],
    pending_notes: ["code-reviewer: T01 PASS"],
    qa_review:
      "## AC Execution Log\nAC1: `mycli --version` -> printed 1.2.3, exit=0. PASS.\n",
  });
  const text = result.content[0].text;
  assert.ok(!result.isError, `PASS must succeed once the AC Execution Log section is recorded; got: ${text}`);
  assert.ok(!text.includes("AC_EXECUTION_LOG_MISSING"), "gate must not fire once satisfied");
});

test("I3 (E435): code-reviewer PASS succeeds with zero overhead when the spec has zero proof: lines (AC5, unarmed)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  const feature = "e3-int-unarmed";
  writeSpec(
    ws,
    feature,
    "# feat\n\n## Acceptance Criteria\n- **AC1** — subjective judgment call, no proof: line.\n",
  );
  await seedJudgeInProgress(ws, feature);

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: ["T01"],
    pending_notes: ["code-reviewer: T01 PASS"],
    qa_review: "Looks good, no AC execution log, spec has no proof: lines.",
  });
  const text = result.content[0].text;
  assert.ok(!result.isError, `PASS must succeed when the spec declares zero proof: ACs; got: ${text}`);
  assert.ok(!text.includes("AC_EXECUTION_LOG_MISSING"), "gate must never fire when never armed");
});

test("I3b (E435): code-reviewer PASS succeeds with zero overhead when no spec file exists at all (AC5, no-spec-file dormant)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  const feature = "e3-int-no-spec";
  // Intentionally NO specs/<feature>.md written.
  await seedJudgeInProgress(ws, feature);

  resetSession(ws);
  markStateRead(ws);
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "PASS",
    agent_id: "code-reviewer",
    completed_tasks: ["T01"],
    pending_notes: ["code-reviewer: T01 PASS"],
    qa_review: "Looks good, no spec file ever existed for this feature.",
  });
  const text = result.content[0].text;
  assert.ok(!result.isError, `PASS must succeed when no spec file exists; got: ${text}`);
  assert.ok(!text.includes("AC_EXECUTION_LOG_MISSING"), "gate must never fire when the spec is absent");
});

// NOTE: no integration-level covers: test exists. The auto-record step always creates a direct
// review_<id>.md for every PASS'd id, and a direct hit takes precedence (U12), so the covers:
// fallback is unreachable here; U10 and U11 exercise it at unit level.

// ============================================================================
// I5 — AC5: file-mode-only guard (SQLite-mode skip)
//
// Mirrors the established convention (test/gates-expected-red.test.mjs I5/I5b):
// the gate is wrapped in `storage instanceof FileHandoffStorage` at the
// orchestrator call site.
// ============================================================================

test("I5: gate is wrapped in instanceof FileHandoffStorage — a non-file storage fails the check (SQLite-mode skip, AC5)", () => {
  const fakeNonFileStorage = { parse() { return null; }, writeState() {} };
  assert.equal(
    fakeNonFileStorage instanceof FileHandoffStorage,
    false,
    "a plain object must not satisfy instanceof FileHandoffStorage (SQLite-skip predicate fails as expected)",
  );
  const fileStorage = new FileHandoffStorage();
  assert.equal(
    fileStorage instanceof FileHandoffStorage,
    true,
    "FileHandoffStorage instance must satisfy instanceof check (gate arms in file mode)",
  );
});

test("I5b: source pins the guard — the hasProofAnnotatedAC call site is FileHandoffStorage-guarded", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const src = fs.readFileSync(path.join(root, "tools", "handoff-orchestrator.ts"), "utf-8");

  const callIdx = src.indexOf("hasProofAnnotatedAC(parsed.workspace_path");
  assert.ok(callIdx !== -1, "hasProofAnnotatedAC call site must exist");
  const guardIdx = src.lastIndexOf("if (storage instanceof FileHandoffStorage)", callIdx);
  assert.ok(guardIdx !== -1, "call site must be wrapped in a FileHandoffStorage guard");
  const between = src.slice(guardIdx, callIdx);
  assert.ok(!between.includes("\n        }\n"), "guard must directly wrap the AC-execution gate call (no intervening block close)");
});

// ============================================================================
// Skill-content assertions (architecture Test Specification §2, spec AC2/AC3/AC6)
// ============================================================================

// E433 re-pin: the AC Execution step moved from the qa SOP (Phase 3.5) to the
// code-reviewer SOP (the chain's judge, step 8); the same three contracts hold there.
test("AC3: skill-code-reviewer.md contains the exact AC Execution step heading verbatim", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const body = fs.readFileSync(path.join(root, "content", "skill-code-reviewer.md"), "utf-8");
  assert.ok(
    body.includes("**AC Execution**"),
    "skill-code-reviewer.md must contain the literal step heading '**AC Execution**' (AC3, test-asserted verbatim)",
  );
});

test("AC3/AC4: skill-code-reviewer.md contains the ## AC Execution Log H2 token (the disposition heading the gate keys on)", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const body = fs.readFileSync(path.join(root, "content", "skill-code-reviewer.md"), "utf-8");
  assert.ok(
    body.includes("## AC Execution Log"),
    "skill-code-reviewer.md must document the exact '## AC Execution Log' H2 token, matching gates/ac-execution.ts's DISPOSITION_HEADING",
  );
});

test("AC6: AC Execution step routes a failed proof into the rejection rows and introduces NO new escalation-table row", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const body = fs.readFileSync(path.join(root, "content", "skill-code-reviewer.md"), "utf-8");
  assert.match(
    body,
    /\*\*AC Execution\*\*[^\n]*Any fail is a rejection/,
    "the AC Execution step must say a failed scenario/proof is a rejection (the existing rejection route, no new outcome type)",
  );
  // The Escalation Routes table is pinned at its current row count (6: PASS, test defect,
  // implementation only, scenario defect, contract defect, design defect) so an accidental add or removal
  // fails this test; AC execution failures add no row of their own.
  // E606 re-baseline (docs/tickets/E606.md change 9, R80): the design defect row is added after the contract defect
  // row; the ## Integrator dispatch table sits before the ## Escalation Routes heading and is not counted.
  const tableStart = body.indexOf("## Escalation Routes");
  assert.ok(tableStart > 0, "## Escalation Routes section must exist");
  const tableBody = body.slice(tableStart);
  const rows = tableBody.split("\n").filter((l) => l.startsWith("|") && !l.includes("---") && !l.includes("situation"));
  assert.equal(
    rows.length,
    6,
    `Escalation Routes table must stay at 6 data rows (no new row for AC-execution failures), got ${rows.length}:\n${rows.join("\n")}`,
  );
});

test("AC2: skill-pm.md's proof: annotation guidance states the convention is conditional ('where feasible'), not mandatory", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const body = fs.readFileSync(path.join(root, "content", "skill-pm.md"), "utf-8");
  assert.ok(
    body.includes("where feasible"),
    "skill-pm.md must state the proof: convention is conditional ('where feasible' literal), per AC2 (a genuinely subjective AC MAY omit proof:)",
  );
  assert.ok(
    body.includes("proof:"),
    "skill-pm.md must document the proof: annotation token itself",
  );
});

// E396 / e247 AC16 reproduction: same shape as the expected-red covers: defect. The covering file holds the
// H2, but a direct review_<id>.md without it exists for every covered id, so the covers: fallback never runs.
test("AC-X: direct per-id files lack the H2 but a covers: file holds it -> present:true", () => {
  const ws = mkWorkspace();
  const ids = ["T-E391-01", "T-E391-02", "T-E391-04"];
  writeReview(
    ws,
    "E391",
    `# review E391\n\ncovers: ${ids.join(", ")}\n\n## AC Execution Log\nAC1 executed, PASS.\n`,
  );
  for (const id of ids) writeReview(ws, id, `# ${id}\n\nnotes only\n`);
  assert.equal(
    hasAcExecutionLogDisposition(ws, ids).present,
    true,
    "the covers: file must still be consulted when the direct file lacks the H2",
  );
});
