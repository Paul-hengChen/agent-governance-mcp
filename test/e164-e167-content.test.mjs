import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

const COORDINATOR_LITE = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
const skillScript = (name) => { const p = path.join(ROOT, ".claude", "skills", "agc-release-engineer", "scripts",  name); return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : ""; };
const RELEASE_SCRIPT = skillScript("release.mjs");

test("AC1 [E394 re-pin AC-P4/AC-P10]: a hung run ends in a printed strict FAIL, not another silent kill (the script's bounded poll prints CI-CHECK FAILED)", () => {
  const verify = skillScript("verify-release.mjs");
  assert.ok(verify.includes("DEFAULT_WAIT_SECONDS") && verify.includes("AGC_VERIFY_CI_WAIT_SECONDS"), "the script must bound its CI poll with a named, env-overridable budget");
  assert.ok(RELEASE_SCRIPT.includes('"CI_GATE_FAILED"'), "a failed gate is a printed CI_GATE_FAILED stop");
});

test("AC6: skill-coordinator-lite.md no longer inlines an `id | desc |` cut-header column list", () => {
  assert.ok(!COORDINATOR_LITE.includes("id | desc |"), "lite must not restate a stale inline cut-header column list");
});

test("AC7: skill-pm.md `touches` definition excludes governance bookkeeping paths", () => {
  const touchesMatch = SKILL_PM.match(/`touches` = the actual repo paths\/globs the ticket writes[^\n]*\n/);
  assert.ok(touchesMatch, "skill-pm.md must retain the `touches` definition line");
  const line = touchesMatch[0];
  assert.match(line, /excluding governance bookkeeping/, "the touches definition must state the governance-bookkeeping exclusion");
  for (const excluded of ["`tasks.md`", "`.current/\\*\\*`", "`qa_reports/\\*\\*`", "`review_reports/\\*\\*`"]) {
    assert.match(line, new RegExp(excluded), `touches exclusion must name ${excluded}`);
  }
});
