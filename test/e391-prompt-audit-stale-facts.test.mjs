// E391 — prompt-audit stale facts. Pins AC-G2-02..AC-G2-26: the removed stale
// strings stay gone and the new pointers resolve. Reads only content/**
// (no fanout manifest, no fixed base sha, no line numbers), so it
// stays valid as the files grow. Why: these facts are prose that silently rots;
// a pointer that names a label/heading must keep resolving to a real target.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const count = (text, s) => text.split(s).length - 1;

const C = (f) => read(`content/${f}`);

test("AC-G2-02: release-engineer names GATE_REGISTRY, no gate count", () => {
  const t = C("skill-release-engineer.md");
  assert.equal(count(t, "33 gate definitions"), 0);
  assert.equal(count(t, "`gates/registry.ts` (`GATE_REGISTRY`)"), 1);
});

test("AC-G2-04: rationale names fix_try/read/hop caps, no numbers", () => {
  const t = C("constitution-rationale.md");
  assert.doesNotMatch(t, /max 10 role transitions|max 2 consecutive auto-fix|max 3 reads per target/);
  assert.equal(count(t, "the `fix_try`, `read`, and `hop` caps"), 1);
});

test("AC-G2-05: design-auditor hard limits point at caps; const-01 Limits rows still exist", () => {
  // E612 re-pin (docs/tickets/E612.md changes 1 and 5): content/skill-design-auditor.md and its `pass_budget`
  // Limits row are deleted; the caps the deleted SOP pointed at stay.
  assert.ok(!fs.existsSync(path.join(ROOT, "content", "skill-design-auditor.md")), "the design-auditor SOP is deleted");
  const c1 = C("const-01-core-head.md");
  assert.doesNotMatch(c1, /pass_budget/, "the pass_budget row is gone");
  assert.match(c1, /\| `hop` cap \|/);
  assert.match(c1, /\| `fix_try` cap \|/);
  assert.match(c1, /\| `read` cap \|/);
});

test("AC-G2-06: const-08 names the writer-obligation label, which exists in coord-03", () => {
  const c8 = C("const-08-chain-31-mid.md");
  assert.equal(count(c8, "stop-condition 6"), 0);
  assert.equal(count(c8, "`skill-coordinator` *Cut-approval gate writer obligation*"), 1);
  assert.equal(count(C("coord-03-core-fallback.md"), "**Cut-approval gate writer obligation**"), 1);
});

test("AC-G2-07: design-auditor cites skill-pm Gate Summary; the row exists", () => {
  // E612 re-pin: the citing SOP (content/skill-design-auditor.md) is deleted; the cited row stays.
  assert.equal(count(C("skill-pm.md"), "| **Geometric-Density Split Gate** |"), 1);
});

test("AC-G2-08: constitution file names are const-*.md; doc-writer lists coord-*.md too", () => {
  for (const f of ["constitution-rationale.md", "skill-doc-writer.md"]) {
    assert.equal(count(C(f), "content/constitution.md"), 0, f);
  }
  const r = C("constitution-rationale.md");
  assert.equal(count(r, "Rationale target"), 0);
  assert.equal(count(C("skill-doc-writer.md"), "`content/const-*.md`, `content/coord-*.md`"), 1);
});

test("AC-G2-11: lite says tw_update_state / tw_complete_task server-rejected, the other write tools SOP-forbidden", () => {
  const t = C("skill-coordinator-lite.md");
  assert.equal(count(t, "will be rejected"), 0);
  assert.equal(count(t, "`tw_update_state` / `tw_complete_task`: server-rejected; `tw_add_task` / `tw_rollback_task` / `tw_void_task` / `tw_switch_role`: SOP-forbidden."), 1);
  assert.equal(count(t, "`tw_rollback_task`: server-rejected; `tw_switch_role`: SOP-forbidden."), 0);
});

test("AC-G2-12: the judge and its visual sub-skill reference each other as <agc install>/content/... (E434 re-pin)", () => {
  const qe = C("skill-qa-engineer.md");
  const cr = C("skill-code-reviewer.md");
  const rv = C("skill-reviewer-visual.md");
  // E434: the visual sub-skill is code-reviewer's (skill-reviewer-visual.md); code-reviewer step 6a loads it by
  // the install-relative path, and every <agc install>/content/ cross-reference it carries resolves to a
  // shipped content file. qa-engineer (test author since E433) names neither the old nor the new file name
  // as something to load.
  assert.equal(count(qe, "skill-qa-visual"), 0);
  assert.equal(count(cr, "`<agc install>/content/skill-reviewer-visual.md`"), 1);
  assert.equal(count(rv, "`<agc install>/content/skill-qa-engineer.md`"), 0, "the old qa-SOP pointer moved to skill-code-reviewer");
  for (const m of rv.matchAll(/`<agc install>\/content\/([^`]+)`/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, "content", m[1])), `rv cross-reference resolves: ${m[1]}`);
  }
  for (const t of [qe, cr, rv]) {
    assert.doesNotMatch(t, /`content\/skill-(qa-visual|reviewer-visual|qa-engineer|code-reviewer)\.md`/);
  }
  assert.ok(Buffer.byteLength(qe) <= 18500, "skill-qa-engineer.md byte cap");
});

test("AC-G2-18: bare skill names in const-08 / lite; const-08 review_round cap names the cap (E393: no bare Round 4)", () => {
  assert.doesNotMatch(C("const-08-chain-31-mid.md"), /`skill-(coordinator|pm)\.md`/);
  assert.equal(count(C("skill-coordinator-lite.md"), "`skill-coordinator.md`"), 0);
  // E393 (AC-C03): the bare "(Round 4 of `review_round`)" restatement became a named cap.
  assert.equal(count(C("const-08-chain-31-mid.md"), "(Round 4 of `review_round`)"), 0);
  assert.equal(count(C("const-08-chain-31-mid.md"), "cap of code-reviewer FAILs is exhausted"), 1);
});

test("AC-G2-26: const-15 points at Escalation Routes, an H2 in coord-03", () => {
  assert.equal(count(C("const-15-core-tail.md"), "§Auto-Routing"), 0);
  assert.equal(count(C("const-15-core-tail.md"), "Stop conditions: `skill-coordinator` §Escalation Routes."), 1);
  assert.match(C("coord-03-core-fallback.md"), /^## Escalation Routes$/m);
});
