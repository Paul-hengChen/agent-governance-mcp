// Coded by @qa-engineer
// Tests for specs/e297-main-protected-sop.md (ticket E297). Pins the AC1-AC10 grep proofs as
// content assertions: a protected default branch moves only by pull request merge, so the
// integrator Stage 6, release-engineer 8a-8c/13a-13b and Constitution section 6 must say so,
// and the integrator must run on the fable tier. AC6 (verify-release.mjs unchanged) and AC11
// (full suite green) are git/suite checks run by QA, not content tests.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");
const INTEGRATOR = read("content", "skill-integrator.md");
// E615: content/skill-release-engineer.md is deleted; its SOP-text assertions are gone (R12).
const CONST15 = read("content", "const-15-core-tail.md");
const COORD03 = read("content", "coord-03-core-fallback.md");

// Slice from a `## ` heading to the next `## ` heading (or EOF).
function section(text, headingPrefix) {
  const start = text.indexOf(headingPrefix);
  assert.ok(start > -1, `heading not found: ${headingPrefix}`);
  const rest = text.slice(start + headingPrefix.length);
  const next = rest.search(/\n## /);
  return headingPrefix + (next === -1 ? rest : rest.slice(0, next));
}

test("AC1: integrator Stage 6 lands the wave by pull request — all six patterns sit inside ## Stage 6", () => {
  const stage6 = section(INTEGRATOR, "## Stage 6");
  for (const pattern of [
    "finish <lane> --shipped --base integ/<feature>",
    "git push -u origin integ/<feature>",
    "gh pr merge --auto --merge",
    "gh pr view <n> --json state,mergeCommit",
    "git -c pull.rebase=false pull --ff-only",
    "git branch -d integ/<feature>",
  ]) {
    assert.ok(stage6.includes(pattern), `Stage 6 must contain: ${pattern}`);
  }
});

test("AC2: no sentence in the integrator SOP still says main is fast-forwarded or pushed", () => {
  for (const stale of ["fast-forward `main`", "`main` fast-forwarded", "merge --ff-only", "`git push` (fast-forward only)"]) {
    assert.ok(!INTEGRATOR.includes(stale), `retired fast-forward-main wording must be gone: ${stale}`);
  }
  assert.equal(INTEGRATOR.split("6. Bookkeeping, main, teardown").length - 1, 1, "the stage-table row is renamed exactly once");
});

// E614: the runner moved into this repository's release skill (R16); a missing file reds each reader, not the file.
const RELEASE_SCRIPT_PATH = [".claude", "skills", "agc-release-engineer", "scripts", "release.mjs"];
const RELEASE_SCRIPT = fs.existsSync(path.join(ROOT, ...RELEASE_SCRIPT_PATH)) ? read(...RELEASE_SCRIPT_PATH) : "";

test("AC3 [E394 re-pin AC-S7/AC-P3]: release-engineer opens, merges and syncs through a release/vX.Y.Z pull request (SOP prose + .claude/skills/agc-release-engineer/scripts/release.mjs)", () => {
  // Script: the release branch push, the auto-merge, and the PR state/merge-commit read.
  for (const pattern of [
    '["push", "-u", "origin", rel]',
    '"pr merge", true, "pr merge <n> --auto --merge"',
    '"--json", "number,state,mergeable,mergeStateStatus,statusCheckRollup,mergeCommit,headRefOid"',
    'git", ["-c", "pull.rebase=false", "pull", "--ff-only"]',
  ]) {
    assert.ok(RELEASE_SCRIPT.includes(pattern), `scripts/release.mjs must contain: ${pattern}`);
  }
});

test("AC4 [E394 re-pin AC-S7/AC-P4]: the host-kill budget advice survives (first attempt normal, lower only after a kill) and no pre-gate tag exists: the script tags only after the CI gate and merge", () => {
  // Order inside stepPublish: CI gate -> merge -> pull main -> tag. No tag before the gate.
  const publish = RELEASE_SCRIPT.slice(RELEASE_SCRIPT.indexOf("async function stepPublish("));
  const at = (needle) => publish.indexOf(needle);
  assert.ok(at('"--ci-check", "--strict"') > -1 && at('["tag", "-a", tag') > -1, "stepPublish must hold both the strict CI gate and the tag");
  assert.ok(at('"--ci-check", "--strict"') < at("autoMerge(ctx, rel, pr"), "the strict CI gate must precede the merge");
  assert.ok(at("autoMerge(ctx, rel, pr") < at('["tag", "-a", tag'), "the merge must precede the tag");
});

test("AC5 [E614 re-pin]: the SOP still describes close-out (E615 deletes the SOP), but the script has no close-out: no bookkeeping branch, no CLOSE-OUT PASSED", () => {
  // E614 (R22): close-out only committed the runner's governed writes, which are gone (R8).
  assert.ok(RELEASE_SCRIPT.length > 0, "the release skill's release.mjs exists");
  assert.ok(!RELEASE_SCRIPT.includes("-bookkeeping`"), "the script names no bookkeeping branch");
  assert.ok(!RELEASE_SCRIPT.includes("CLOSE-OUT PASSED"), "the script neither requires nor prints CLOSE-OUT PASSED");
});

test("AC7: Constitution section 6 — grant names gh pr create/merge, namespaces, pinned sentence and FORBIDDEN list unchanged", () => {
  assert.ok(CONST15.includes("gh pr create"));
  assert.ok(CONST15.includes("gh pr merge --auto --merge"));
  // Re-pinned by E491 (specs/e486-e491-target-branch.md const.pull): the base list also pulls the fan-out's target branch; was "on `main` is on the base list".
  assert.ok(CONST15.includes("`git -c pull.rebase=false pull --ff-only` on `main` or the fan-out's target branch is on the base list as read-plus-ff"));
  // E615 (R17): the release-engineer `release/*` namespace and `git tag` are gone; one namespace, the coordinator's, stays.
  assert.ok(!CONST15.includes("release-engineer"), "no release-engineer namespace");
  assert.ok(CONST15.includes("One namespace sits beside it: the coordinator, limited to `docs/*`, shares"), "coordinator namespace");
  // Pinned base-list sentence — byte-identical, so the base list cannot widen by accident.
  assert.ok(
    CONST15.includes(
      "The only sanctioned git mutations are `git add`, `git commit`, fast-forward `git push`, and `git stash` / `git stash pop`",
    ),
  );
  assert.ok(
    CONST15.includes(
      "`git reset`, `git rebase`, `git clean`, force-push (`git push --force`), `git checkout --force`, `git checkout -- <file>` (irreversibly discards uncommitted edits — `git stash` achieves the same working-tree effect reversibly), `git stash drop`, and `git stash clear` (irreversibly discard stashed content) are FORBIDDEN",
    ),
    "FORBIDDEN list unchanged",
  );
  assert.ok(CONST15.includes("`git commit --amend` is FORBIDDEN for all roles"));
});

test("AC8: coord-03 states bookkeeping never lands on local main, inside ## Backlog Intake Loop", () => {
  const loop = section(COORD03, "## Backlog Intake Loop");
  assert.ok(loop.includes("**Bookkeeping never lands on local `main`**"));
  assert.ok(loop.includes("docs/<date>-<slug>"));
  assert.equal(COORD03.split("\n").filter((l) => l.includes("docs/<date>-<slug>")).length, 1, "exactly one line carries it (AC proof prints one hit), inside the loop");
});

test("AC9: fable is a valid tier and the integrator SOP recommends opus", async () => {
  const mod = await import(path.join(ROOT, "dist", "tools", "skill-frontmatter.js"));
  assert.deepEqual([...mod.MODEL_TIERS], ["opus", "sonnet", "haiku", "fable"]);
  assert.equal(mod.parseSkillFile(INTEGRATOR).frontmatter.recommended_model, "opus");
});

test("AC10: Stage 6 tells the integrator it cannot reach main, inside ## Stage 6", () => {
  // Re-pinned by E491 (specs/e486-e491-target-branch.md sop.target-rule): Stage 6 step 4 names `<target>`; was "cannot reach `main`".
  assert.ok(section(INTEGRATOR, "## Stage 6").includes("cannot reach `<target>`"));
});
