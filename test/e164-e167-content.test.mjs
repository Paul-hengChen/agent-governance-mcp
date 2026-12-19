// Coded by @qa-engineer
// Tests pinning the release-engineer SOP CI-wait/tag wording and the lite-coordinator / PM
// cut-list wording (feature e164-e167-content-wave45; docs/backlog.md rows E164/E167),
// independent of review_reports/archive/e164-e167-content-wave45/review_T-E164-01.md.
// Case names are prefixed AC<N>; AC5 (one edit pass) is not test-assertable, see
// qa_reports/archive/e164-e167-content-wave45/review_T-E164-02.md.
// Rationale: specs/e260f-comment-rationale.md (test/e164-e167-content.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

const RELEASE_ENGINEER = fs.readFileSync(path.join(ROOT, "content", "skill-release-engineer.md"), "utf-8");
const COORDINATOR_LITE = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
// E394 re-pin: the rewritten SOP states each rule once and delegates the mechanics to scripts/release.mjs. Rule
// assertions run against the SOP and the script.
// E614: the release scripts moved into this repository's release skill (R16); a missing file reds each reader, not the file.
const skillScript = (name) => { const p = path.join(ROOT, ".claude", "skills", "agc-release-engineer", "scripts",  name); return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : ""; };
const RELEASE_SCRIPT = skillScript("release.mjs");
const HOST_KILL = RELEASE_ENGINEER.slice(
  RELEASE_ENGINEER.indexOf("**Host kill**"),
  RELEASE_ENGINEER.indexOf("## Escalation Routes"),
);
const PUBLISH_STEP = RELEASE_ENGINEER.match(/^13\. Publish:.*$/m)?.[0] ?? "";
assert.ok(HOST_KILL.length > 20 && PUBLISH_STEP.length > 0, "the rewritten SOP must carry the Host kill paragraph and the publish step");

// ---------------------------------------------------------------------------
// AC1: step 8b — first attempt with normal budget; after first host silent
// kill, re-run with AGC_VERIFY_CI_WAIT_SECONDS below host timeout; a hung run
// then ends in a printed strict FAIL.
// ---------------------------------------------------------------------------

test("AC1 [E394 re-pin AC-P4/AC-P10]: the first CI-gate attempt uses the normal budget — the SOP lowers the budget only after the first kill", () => {
  assert.match(HOST_KILL, /After the first kill, set `AGC_VERIFY_CI_WAIT_SECONDS`/, "SOP: the budget is lowered only after the first kill, never pre-emptively");
  assert.ok(!/pre-emptive|before the first/i.test(PUBLISH_STEP), "SOP step 13 must not pre-emptively lower the budget");
});

test("AC1 [E394 re-pin AC-P4/AC-P10]: AGC_VERIFY_CI_WAIT_SECONDS is lowered below the host timeout only after the first silent kill (SOP Host kill rule)", () => {
  assert.match(
    HOST_KILL,
    /a phase killed before it printed `release: <phase> OK` or a `RELEASE_STOP` line is silence, not a result — re-run the same command\. After the first kill, set `AGC_VERIFY_CI_WAIT_SECONDS` and `AGC_RELEASE_MERGE_WAIT_SECONDS` below the host timeout/,
    "SOP: a silent kill is no result; re-run, and set the budgets below the host timeout only after the first kill",
  );
});

test("AC1 [E394 re-pin AC-P4/AC-P10]: a hung run ends in a printed strict FAIL, not another silent kill (the script's bounded poll prints CI-CHECK FAILED)", () => {
  const verify = skillScript("verify-release.mjs");
  assert.ok(verify.includes("DEFAULT_WAIT_SECONDS") && verify.includes("AGC_VERIFY_CI_WAIT_SECONDS"), "the script must bound its CI poll with a named, env-overridable budget");
  assert.ok(RELEASE_SCRIPT.includes('"CI_GATE_FAILED"') && /\| exit 41 CI_GATE_FAILED \| Blocked \|/.test(RELEASE_ENGINEER), "a failed gate is a printed CI_GATE_FAILED stop with its own Blocked row");
});

// ---------------------------------------------------------------------------
// AC2: silent-kill re-runs bounded by the NAMED fix_try cap (no bare number)
// -> Blocked/human; Escalation Routes 8b row consistent; 8b STOP deletes the
// unpushed local tag before the Blocked write (C2 / L-CONTENT-NEW-5).
// ---------------------------------------------------------------------------

test("AC2 [E394 re-pin AC-P4]: consecutive silent-kill re-runs are bounded by the named fix_try cap, not a bare number (SOP)", () => {
  assert.match(HOST_KILL, /At the `fix_try` cap use row \*host-killed phase\*/, "SOP: the cap is the named fix_try, routed to the host-killed-phase row");
  assert.ok(!/\bcap (?:of|is|=|:)\s*\d+/i.test(HOST_KILL), "SOP: the fix_try cap must not be restated as a bare number");
});

test("AC2 [E394 re-pin AC-P4]: the Escalation Routes rows are consistent with the fix_try-capped, sequenced re-run wording (SOP: host-killed-phase row hands back to the human)", () => {
  const sopRow = RELEASE_ENGINEER.match(/^\| host-killed phase at the `fix_try` cap \| Blocked \| .*\| — \|$/m);
  assert.ok(sopRow, "the SOP must carry a host-killed-phase-at-the-fix_try-cap Blocked row (no next_role: hands back to the human)");
  assert.match(sopRow[0], /killed by the host <n> times, no result printed/, "the SOP row must name the no-result cap condition");
});

test("AC2 (E297 re-pin) [E394 re-pin AC-S7]: 8b STOPs carry no local-tag cleanup — no tag exists before the merge (SOP has no tag deletion; the script tags only after the gate and merge)", () => {
  assert.ok(!RELEASE_ENGINEER.includes("delete any local tag") && !RELEASE_ENGINEER.includes("deleting any unpushed local tag"), "the SOP must carry no tag-deletion clause");
  assert.match(RELEASE_ENGINEER, /tags are immutable \(never move, delete or re-create one/, "SOP: tags are never deleted or re-created");
});

// ---------------------------------------------------------------------------
// AC3: 9a carries the budget note, names DEFAULT_WAIT_SECONDS, and contains no
// "480" literal in that note.
// ---------------------------------------------------------------------------

test("AC3 [E394 re-pin AC-P10]: the SOP shares one Host kill rule across the CI poll and the merge wait", () => {
  assert.match(HOST_KILL, /\(steps 12, 13, 16\)/, "SOP: one host-kill rule covers prepare, publish and close-out");
});

test("AC3 [E394 re-pin AC-P10]: the SOP's budget text contains no bare '480' literal", () => {
  assert.ok(!HOST_KILL.includes("480") && !PUBLISH_STEP.includes("480"), "the SOP must not restate the DEFAULT_WAIT_SECONDS figure");
});

// ---------------------------------------------------------------------------
// AC4: 8c separates `git tag -a` (local/reversible, permitted after step 8a
// completes, before 8b) from `git push origin vX.Y.Z` (only after CI-CHECK
// PASSED); step labels 8a/8b/8c/9/9a present and unrenumbered.
// ---------------------------------------------------------------------------

test("AC4 (E297 re-pin) [E394 re-pin AC-S7/AC-P10]: the tag follows the merge on the pulled merge commit (SOP publish step + script order)", () => {
  assert.match(PUBLISH_STEP, /merges with `--auto --merge`, pulls `main`, tags the merge commit, pushes the tag/, "SOP: publish merges, pulls main, then tags the merge commit, then pushes the tag");
  const publish = RELEASE_SCRIPT.slice(RELEASE_SCRIPT.indexOf("async function stepPublish("));
  assert.ok(publish.indexOf("pullMain(ctx") < publish.indexOf('["tag", "-a", tag'), "script: pull main before tagging");
});

test("AC4 [E394 re-pin AC-S7/AC-P10]: the tag push is gated strictly on CI-CHECK PASSED (SOP + script order)", () => {
  assert.match(PUBLISH_STEP, /only `CI-CHECK PASSED` continues/, "SOP: only CI-CHECK PASSED lets publish continue");
  const publish = RELEASE_SCRIPT.slice(RELEASE_SCRIPT.indexOf("async function stepPublish("));
  assert.ok(publish.indexOf('"CI-CHECK PASSED"') > -1 && publish.indexOf('"CI-CHECK PASSED"') < publish.indexOf('["push", "origin", tag]'), "script: the CI-CHECK PASSED check precedes the tag push");
});

test("AC4 [E394 re-pin AC-P3/AC-P10]: the rewritten SOP has contiguous step labels 1..17 (renumbered whole)", () => {
  const nums = [...RELEASE_ENGINEER.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
  assert.deepEqual(nums, Array.from({ length: 17 }, (_, i) => i + 1), "SOP step labels must be 1..17, in order, none skipped or duplicated");
});

// ---------------------------------------------------------------------------
// AC6: content/skill-coordinator-lite.md contains no `id | desc |` column list
// and points to skill-pm's Cut-Approval Gate.
// ---------------------------------------------------------------------------

test("AC6: skill-coordinator-lite.md no longer inlines an `id | desc |` cut-header column list", () => {
  assert.ok(!COORDINATOR_LITE.includes("id | desc |"), "lite must not restate a stale inline cut-header column list");
});

test("AC6: skill-coordinator-lite.md points at skill-pm's Cut-Approval Gate for the cut header", () => {
  assert.match(
    COORDINATOR_LITE,
    /header per skill-pm \*Cut-Approval Gate\*/,
    "lite's cut-approval halt bullet must point at skill-pm's Cut-Approval Gate rather than restate the header",
  );
});

// ---------------------------------------------------------------------------
// AC7: content/skill-pm.md `touches` definition excludes tasks.md, .current/**,
// qa_reports/**, review_reports/**.
// ---------------------------------------------------------------------------

test("AC7: skill-pm.md `touches` definition excludes governance bookkeeping paths", () => {
  const touchesMatch = SKILL_PM.match(/`touches` = the actual repo paths\/globs the ticket writes[^\n]*\n/);
  assert.ok(touchesMatch, "skill-pm.md must retain the `touches` definition line");
  const line = touchesMatch[0];
  assert.match(line, /excluding governance bookkeeping/, "the touches definition must state the governance-bookkeeping exclusion");
  for (const excluded of ["`tasks.md`", "`.current/\\*\\*`", "`qa_reports/\\*\\*`", "`review_reports/\\*\\*`"]) {
    assert.match(line, new RegExp(excluded), `touches exclusion must name ${excluded}`);
  }
});
