import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

function readContentFile(f) {
  return fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
}

const CONST08 = readContentFile("const-08-chain-31-mid.md");
const COORD03 = readContentFile("coord-03-core-fallback.md");

test("E16-01: const-08 §3.1 Single-role judge dispatch charter is appended to the Amend-Resume Edge bullet, resume_of is still required", () => {
  assert.match(
    CONST08,
    /\*\*Amend-Resume Edge[\s\S]*?\*\*Single-role judge dispatch/,
    "the new charter clause must live inside the Amend-Resume Edge bullet, not a new top-level rule",
  );
  assert.match(
    CONST08,
    /\*\*Single-role judge dispatch[\s\S]*?Same field \(`resume_of` names the dispatched role\)/,
    "charter must pin that resume_of is the SAME field, still required, naming the dispatched role",
  );
  assert.match(
    CONST08,
    /the write that crosses the edge setting the first-class `resume_of` handoff field to `code-reviewer`, naming that exact target role/,
    "the original resume_of mechanism sentence must survive unweakened",
  );
});

test("E16-02: const-08 §3.1 charter names a FRESH judge dispatch as sanctioned, not only a mid-chain resume", () => {
  assert.match(
    CONST08,
    /a PM-sanctioned FRESH dispatch of the judge alone \(`code-reviewer`\) on an evidence-only ticket/,
    "charter must explicitly sanction a FRESH single-role judge dispatch on an evidence-only ticket (E433 D11: the judge is code-reviewer only; test-only work runs the main chain)",
  );
  assert.match(
    CONST08,
    /not only a mid-chain resume of a previously stranded role/,
    "charter must explicitly contrast the new door against the narrower pre-existing 'stranded role resume' shape",
  );
});

test("E16-03: const-08 §3.1 charter carries the same attestation-only trust mechanics as the pre-existing edge", () => {
  assert.match(
    CONST08,
    /same trust mechanics \(whether the ticket is genuinely judge-only is the PM's honest attestation; the server still checks only field⟺target consistency\)/,
    "charter must state the trust boundary is unchanged: PM attestation, server checks field<->target shape only",
  );
});

test("E16-04: const-08 §3.1 charter states judge roles only — no edge opened to any build role", () => {
  assert.match(
    CONST08,
    /judge only: the field opens no edge to any build role/,
    "charter must explicitly restrict the broadened door to the judge (code-reviewer) only",
  );
});

test("E16-05: const-08 §3.1 charter's no-build-role-edge sentence forecloses a code-bearing flow from skipping code-reviewer/qa-engineer", () => {
  assert.match(
    CONST08,
    /so a code-bearing forward flow can never use it to skip code-reviewer or qa-engineer/,
    "charter must explicitly state a normal code-bearing flow can never use this door to bypass the judges",
  );
});

test("E16-06: coord-03 Amend-Resume relay escalation row points to the Constitution §3.1 charter (pointer-only, no duplicated mechanism)", () => {
  assert.match(
    COORD03,
    /\*\*Amend-Resume relay\*\*/,
    "the Amend-Resume relay escalation row must still exist",
  );
  assert.match(
    COORD03,
    /The same edge also carries a PM-sanctioned fresh dispatch of the judge alone \(`code-reviewer`\) on an evidence-only ticket — charter: Constitution §3\.1/,
    "the relay row must carry the exact pointer sentence naming Constitution §3.1 as the charter's home",
  );
  assert.ok(
    !COORD03.includes("field⟺target consistency"),
    "coord-03 must NOT duplicate the const-08 trust-mechanics sentence — pointer only, single-sourced in the constitution",
  );
});

test("E16-07 (E435): const-08 §3.1 ledger gate is the Non-Judge Completed-Tasks Gate quoting NON_JUDGE_COMPLETED_TASKS_REJECTED", () => {
  const bullet = CONST08.split("\n").find((l) => l.includes("completed_tasks") && l.includes("COMPLETED_TASKS_REJECTED"));
  assert.ok(bullet, "const-08 keeps its ledger-gate bullet");
  assert.ok(bullet.startsWith("- **Non-Judge Completed-Tasks Gate"), "bullet label names the judge (architecture T-33 row)");
  assert.ok(bullet.includes("`NON_JUDGE_COMPLETED_TASKS_REJECTED`"), "bullet quotes the new code");
  for (const old of ["Non-QA Completed-Tasks Gate", "NON_QA_COMPLETED_TASKS_REJECTED", "REVIEWER_COMPLETED_TASKS_REJECTED"]) {
    assert.ok(!CONST08.includes(old), `const-08 no longer carries ${old}`);
  }
});
