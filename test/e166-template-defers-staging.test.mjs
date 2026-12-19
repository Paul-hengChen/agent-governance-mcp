// Coded by @qa-engineer
// Tests that the release-engineer agent template defers to the skill's staging list instead
// of restating it (docs/backlog.md row E166, Wave 4.5 L-RELTOOL; no spec file). Contract:
// templates/claude-code-agents/release-engineer.md drops its own path list and defers to
// content/skill-release-engineer.md step 8a ("Stage explicitly") and its "Pre-commit
// verify" sub-step. Cases T-E166-01a/b/c.
// Rationale: specs/e260f-comment-rationale.md (test/e166-template-defers-staging.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

// E615: templates/claude-code-agents/release-engineer.md and content/skill-release-engineer.md are deleted (agc no
// longer governs releases); the template and SOP text pins are gone and the release script's staging contract stays.

test("T-E166-01c [E394 re-pin AC-S6/AC-P3]: the staging contract the template defers to now lives in the `prepare` phase — SOP step 12 delegates it, .claude/skills/agc-release-engineer/scripts/release.mjs holds the single normative list and the pre-commit verify", () => {
  // E614: the runner moved into this repository's release skill (R16).
  const script = fs.readFileSync(path.join(ROOT, ".claude", "skills", "agc-release-engineer", "scripts",  "release.mjs"), "utf-8");
  // "Stage explicitly": one normative, existence-pre-filtered list, staged by explicit pathspec, never from memory.
  assert.match(script, /export const STAGE_PATHS = Object\.freeze\(/, "the script must hold the single normative staging list (T-E166-01)");
  assert.match(script, /export function planStage\(\{ changed, exists \}\)[\s\S]*?exists\(m\)/, "the list must be existence-pre-filtered (T-E166-01)");
  // E614: the close-out stager (the only `["add", "--", ...plan]` site) is deleted; the surviving prepare-phase stager
  // adds the existence-pre-filtered plan with `--update` and the named untracked paths, both as argv arrays.
  assert.match(script, /\["add", "--update", "--", \.\.\.plan\]/, "staging must be by explicit pathspec list (T-E166-01)");
  assert.match(script, /\["add", "--", \.\.\.paths\]/, "named untracked paths must be staged by explicit pathspec list (T-E166-01)");
  // "Pre-commit verify": the staged set is checked for completeness before the commit; a miss stops.
  assert.match(script, /export function checkStagingCompleteness\(/, "the pre-commit verify must exist as checkStagingCompleteness (T-E166-01)");
  assert.match(script, /throw new ReleaseStop\("STAGING_INCOMPLETE", `\$\{verdict\.problems\.join/, "an incomplete stage must STOP before the commit (T-E166-01)");
});
