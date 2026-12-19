// Coded by @qa-engineer
// Tests pinning the release scripts' CI-wait/tag order and the lite-coordinator / PM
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

const COORDINATOR_LITE = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
// E615: content/skill-release-engineer.md is deleted (agc no longer governs releases); its SOP-text assertions are
// gone and the script assertions stay (R12).
// E614: the release scripts moved into this repository's release skill (R16); a missing file reds each reader, not the file.
const skillScript = (name) => { const p = path.join(ROOT, ".claude", "skills", "agc-release-engineer", "scripts",  name); return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : ""; };
const RELEASE_SCRIPT = skillScript("release.mjs");

// ---------------------------------------------------------------------------
// AC1: step 8b — first attempt with normal budget; after first host silent
// kill, re-run with AGC_VERIFY_CI_WAIT_SECONDS below host timeout; a hung run
// then ends in a printed strict FAIL.
// ---------------------------------------------------------------------------

test("AC1 [E394 re-pin AC-P4/AC-P10]: a hung run ends in a printed strict FAIL, not another silent kill (the script's bounded poll prints CI-CHECK FAILED)", () => {
  const verify = skillScript("verify-release.mjs");
  assert.ok(verify.includes("DEFAULT_WAIT_SECONDS") && verify.includes("AGC_VERIFY_CI_WAIT_SECONDS"), "the script must bound its CI poll with a named, env-overridable budget");
  assert.ok(RELEASE_SCRIPT.includes('"CI_GATE_FAILED"'), "a failed gate is a printed CI_GATE_FAILED stop");
});

// ---------------------------------------------------------------------------
// AC4: 8c separates `git tag -a` (local/reversible, permitted after step 8a
// completes, before 8b) from `git push origin vX.Y.Z` (only after CI-CHECK
// PASSED); step labels 8a/8b/8c/9/9a present and unrenumbered.
// ---------------------------------------------------------------------------

test("AC4 (E297 re-pin) [E394 re-pin AC-S7/AC-P10]: the tag follows the merge on the pulled merge commit (SOP publish step + script order)", () => {
  const publish = RELEASE_SCRIPT.slice(RELEASE_SCRIPT.indexOf("async function stepPublish("));
  assert.ok(publish.indexOf("pullMain(ctx") < publish.indexOf('["tag", "-a", tag'), "script: pull main before tagging");
});

test("AC4 [E394 re-pin AC-S7/AC-P10]: the tag push is gated strictly on CI-CHECK PASSED (SOP + script order)", () => {
  const publish = RELEASE_SCRIPT.slice(RELEASE_SCRIPT.indexOf("async function stepPublish("));
  assert.ok(publish.indexOf('"CI-CHECK PASSED"') > -1 && publish.indexOf('"CI-CHECK PASSED"') < publish.indexOf('["push", "origin", tag]'), "script: the CI-CHECK PASSED check precedes the tag push");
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
