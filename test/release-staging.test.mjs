import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync, execSync, spawnSync } from "node:child_process";
import * as os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { getTsConfigSourceDirs } from "../dist/lib/tsconfig-source-dirs.js";
import { composeConstitution } from "../dist/prompts/build.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONST15 = fs.readFileSync(
  path.join(ROOT, "content", "const-15-core-tail.md"),
  "utf-8",
);

const RELEASE_PATH = path.join(ROOT, ".claude", "skills", "agc-release-engineer", "scripts", "release.mjs");
const REL = await import(pathToFileURL(RELEASE_PATH).href).catch((e) => new Proxy({}, { get: (_, k) => { if (k === "then") return undefined; throw e; } }));
const RELEASE_SRC = fs.existsSync(RELEASE_PATH) ? fs.readFileSync(RELEASE_PATH, "utf-8") : "";
const fnSrc = (name) => {
  const i = RELEASE_SRC.search(new RegExp(`^(export )?(async )?function ${name}\\(`, "m"));
  assert.ok(i >= 0, `scripts/release.mjs defines function ${name}`);
  return RELEASE_SRC.slice(i, RELEASE_SRC.indexOf("\n}\n", i) + 3);
};

const FEATURE_DIRS = ["lib/", "tools/", "schema/", "guards/", "gates/", "prompts/", "bin/", "scripts/", "content/", "templates/", "specs/", "test/", "qa_reports/", "review_reports/", "docs/", "research/", "multi-agent-scripts/", ".github/", "transport/"];

const NON_SOURCE_DIRS = [
  "dist/",
  "node_modules/",
  ".current/",
  ".claude/",
];

const METADATA_PATHS = ["tsconfig.json", "package.json", "package-lock.json", "index.ts", "CHANGELOG.md", "README.md", "dist/"];
const E65_METADATA_PATHS = [".current/.config.json", "docs/backlog.md", "CLAUDE.md", "AGENTS.md", ".antigravityrules"];
const E94_METADATA_PATHS = ["CONTRIBUTING.md", "tasks.md"];
const E198B_METADATA_PATHS = [".current/_primary/tasks.md"];

function simulatePreCommitVerify(gitStatusShort, gitDiffCachedStat) {
  const changedDirs = FEATURE_DIRS.filter((d) => gitStatusShort.includes(d));
  const stagedDirs = FEATURE_DIRS.filter((d) => gitDiffCachedStat.includes(d));
  const missing = changedDirs.filter((d) => !stagedDirs.includes(d));
  return { pass: missing.length === 0, missing };
}

function scopeDecisionWhyRecordsMiniChain(scopeDecisionWhy) {
  if (!scopeDecisionWhy) return false;
  return (
    /mini-chain/i.test(scopeDecisionWhy) &&
    /pm(\s*\/\s*|\s+)?arch(itect)?\s*(skip|skipped)/i.test(scopeDecisionWhy)
  );
}

const MINI_CHAIN_SCOPE_WHY =
  "Backlog rows ARE the spec -> mini-chain sr-engineer -> code-reviewer -> qa-engineer, PM/ARCH skipped (E35-E38/E45/E46 pattern).";

const FULL_CHAIN_SCOPE_WHY =
  "Full PM/architect chain authored specs/some-feature.md; scope decision: single-feature, straightforward addition.";

const AC4_REQUIRE_STOP =
  "Release commit incomplete: specs/<active_feature>.md is absent from the release range <prev-tag>..HEAD. Stage the missing files and re-run.";

const AC4_UNCLASSIFIABLE_STOP =
  "AC4 unclassifiable: no specs/<active_feature>.md in the tree, pending_notes does not record a multi-feature release, and scope_decision_why does not record a backlog-row-as-spec mini-chain — record the dispatch shape in scope_decision_why (or author specs/<active_feature>.md) and re-run.";

const deriveRangeSpecs = (gitDiffRange) => REL.deriveRangeSpecs(gitDiffRange);
function simulatePostCommitCheck(
  gitDiffRange,
  activeFeature,
  specExistsInTree,
  scopeDecisionWhy,
  pendingNotes = "",
  multiFeatureSpecsInTree = {},
) {
  const r = REL.classifySpecCheck({
    feature: activeFeature,
    unionFiles: gitDiffRange,
    specExists: (n) => (n in multiFeatureSpecsInTree ? Boolean(multiFeatureSpecsInTree[n]) : n === activeFeature && specExistsInTree),
    scopeWhy: scopeDecisionWhy ?? "",
    pendingNotes,
  });
  return { pass: r.pass, branch: r.branch, rangeDerived: r.rangeDerived, errorMsg: r.errorMsg };
}

test("AC1: the staging list lives in .claude/skills/agc-release-engineer/scripts/release.mjs STAGE_PATHS — every required directory and metadata path, set-equal to this file's lists (AC-S6)", () => {
  const sp = REL.STAGE_PATHS;
  assert.deepEqual([...sp.featureDirs].sort(), [...FEATURE_DIRS].sort(), "STAGE_PATHS.featureDirs must equal FEATURE_DIRS");
  assert.deepEqual(
    [...sp.metadataPaths].sort(),
    [...METADATA_PATHS, ...E65_METADATA_PATHS, ...E94_METADATA_PATHS, ...E198B_METADATA_PATHS].sort(),
    "STAGE_PATHS.metadataPaths must equal the four metadata arrays",
  );
  const everyChange = [...sp.featureDirs.map((d) => `${d}x.txt`), ...sp.metadataPaths];
  assert.deepEqual([...REL.planStage({ changed: everyChange, exists: () => true })].sort(), [...sp.featureDirs, ...sp.metadataPaths].sort());
});

test("AC2: the pre-commit staging verify is the script's checkStagingCompleteness — metadata-only staging FAILs for every FEATURE_DIR with pending edits (AC-S6)", () => {
  for (const dir of FEATURE_DIRS) {
    const bad = REL.checkStagingCompleteness({ changed: [`${dir}a.txt`, "package.json"], staged: ["package.json"] });
    assert.equal(bad.pass, false, `metadata-only staging with a pending ${dir} edit must FAIL`);
    assert.deepEqual(bad.missing, [dir], `the missing directory must be named: ${dir}`);
    const ok = REL.checkStagingCompleteness({ changed: [`${dir}a.txt`, "package.json"], staged: [`${dir}a.txt`, "package.json"] });
    assert.equal(ok.pass, true, `complete staging must pass for ${dir}`);
  }
  assert.match(RELEASE_SRC, /\$\{verdict\.problems\.join\("; "\)\} — stage them and re-run/);
});

test("AC2 (E94): root-file completeness — the script's two leftover commands, EXECUTED, discriminate the v3.104.2 escape from a correct release across four workspace shapes (adopter repo with no .current/, source outside FEATURE_DIRS, .current/ dirty, escape/PASS pair) (AC-S6)", () => {
  const calls = [...fnSrc("step8aStage").matchAll(/leftovers\(\[([^\]]*)\]\)/g)].map((m) => JSON.parse(`[${m[1]}]`));
  assert.equal(calls.length, 2, "step8aStage runs exactly two leftover commands (tracked-unstaged, untracked-never-staged)");
  const [diffArgs, lsArgs] = calls;
  assert.deepEqual(diffArgs.slice(0, 2), ["diff", "--name-only"]);
  assert.deepEqual(lsArgs.slice(0, 3), ["ls-files", "--others", "--exclude-standard"], "ls-files must pass --exclude-standard (else node_modules/ would be listed)");
  assert.ok(diffArgs.includes(":!.current") && lsArgs.includes(":!.current"), "both commands exclude .current/ via the documented pathspec");

  const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
  const runBoth = (cwd) => ({
    diff: git(cwd, diffArgs).split("\0").filter(Boolean),
    lsFiles: git(cwd, lsArgs).split("\0").filter(Boolean),
  });
  const initRepo = (dir) => {
    git(dir, ["init", "-q"]);
    git(dir, ["config", "user.email", "a@b.c"]);
    git(dir, ["config", "user.name", "t"]);
    git(dir, ["config", "commit.gpgsign", "false"]);
  };
  const verdictOf = (r) => REL.checkStagingCompleteness({ changed: [], staged: [], unstaged: r.diff, untracked: r.lsFiles });

  {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "e94-adopter-"));
    initRepo(tmp);
    fs.mkdirSync(path.join(tmp, "src"));
    fs.writeFileSync(path.join(tmp, "src", "app.ts"), "x");
    fs.writeFileSync(path.join(tmp, "CONTRIBUTING.md"), "x");
    git(tmp, ["add", "--", "src", "CONTRIBUTING.md"]);
    git(tmp, ["commit", "-q", "-m", "init"]);
    fs.writeFileSync(path.join(tmp, "src", "app.ts"), "x2");
    fs.writeFileSync(path.join(tmp, "CONTRIBUTING.md"), "x2");
    const r = runBoth(tmp);
    assert.deepEqual([...r.diff].sort(), ["CONTRIBUTING.md", "src/app.ts"], "surfaces the root file and a source dir outside FEATURE_DIRS (enumeration-free)");
    const v = verdictOf(r);
    assert.equal(v.pass, false);
    assert.ok(v.problems.some((x) => x.includes("CONTRIBUTING.md") && x.includes("src/app.ts")), "the stop names both paths");
  }
  {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "e94-current-"));
    initRepo(tmp);
    fs.mkdirSync(path.join(tmp, ".current"));
    fs.writeFileSync(path.join(tmp, ".current", "handoff.md"), "x");
    fs.writeFileSync(path.join(tmp, "NOTES-local.txt"), "x");
    git(tmp, ["add", "--", ".current"]);
    git(tmp, ["commit", "-q", "-m", "init"]);
    fs.writeFileSync(path.join(tmp, ".current", "handoff.md"), "x2");
    const r = runBoth(tmp);
    assert.deepEqual(r.diff, [], ".current/ is excluded from the tracked-unstaged output even while dirty");
    assert.deepEqual(r.lsFiles, ["NOTES-local.txt"], "an untracked stray root file is surfaced");
    assert.equal(verdictOf(r).pass, false);
  }
  {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "e94-escape-"));
    initRepo(tmp);
    fs.mkdirSync(path.join(tmp, "tools"));
    fs.writeFileSync(path.join(tmp, "tools", "a.ts"), "x");
    fs.writeFileSync(path.join(tmp, "CONTRIBUTING.md"), "x");
    git(tmp, ["add", "--", "tools", "CONTRIBUTING.md"]);
    git(tmp, ["commit", "-q", "-m", "init"]);
    fs.writeFileSync(path.join(tmp, "tools", "a.ts"), "x2");
    fs.writeFileSync(path.join(tmp, "CONTRIBUTING.md"), "x2");
    git(tmp, ["add", "--", "tools"]);
    const escape = runBoth(tmp);
    assert.deepEqual(escape.diff, ["CONTRIBUTING.md"]);
    assert.equal(verdictOf(escape).pass, false, "ESCAPE case must STOP");
    git(tmp, ["add", "--", "CONTRIBUTING.md"]);
    const pass = runBoth(tmp);
    assert.deepEqual([pass.diff, pass.lsFiles], [[], []], "PASS case must be silent once everything is staged");
    assert.equal(verdictOf(pass).pass, true);
  }
});

test("AC3: failure-mode wording is inverted — source dirs are EXPECTED, only UNRELATED paths STOP, with the verbatim message (AC-S6, UNRELATED_CHANGES)", () => {
  for (const dir of FEATURE_DIRS) assert.equal(REL.checkScope([`${dir}some-file`]), null, `a change under ${dir} is EXPECTED, never a STOP`);
  assert.equal(
    REL.checkScope(["stray/file.txt"]),
    "Pre-existing uncommitted changes found in stray/file.txt — this path is unrelated to the active feature. Commit or stash it first.",
    "the verbatim AC3 stop-condition string, with the path filled in",
  );
});

test("AC4 (E44/E142(b)): the spec-class check is conditional on dispatch shape — REQUIRE/MULTI-FEATURE/SKIP/UNCLASSIFIABLE, evaluated by the script BEFORE the commit over PREV_TAG..HEAD plus the stage plan, with the REQUIRE remedy 'Stage the missing files and re-run.' (AC-S4, AC-S6)", () => {
  const req = REL.classifySpecCheck({ feature: "f", unionFiles: [], specExists: () => true, prevTag: "v1.0.0" });
  assert.equal(req.branch, "REQUIRE");
  assert.equal(req.classId, "SPEC_REQUIRE");
  assert.equal(req.errorMsg, AC4_REQUIRE_STOP.replace("<active_feature>", "f"));
  assert.ok(AC4_REQUIRE_STOP.endsWith("Stage the missing files and re-run."));
  assert.ok(!/amend/i.test(req.errorMsg), "no commit exists at this check, so the remedy must not say amend");
  const unc = REL.classifySpecCheck({ feature: "f", unionFiles: [], specExists: () => false, scopeWhy: "", prevTag: "v1.0.0" });
  assert.equal(unc.branch, "UNCLASSIFIABLE");
  assert.equal(unc.classId, "SPEC_UNCLASSIFIABLE");
  assert.equal(unc.errorMsg, AC4_UNCLASSIFIABLE_STOP);
  assert.notEqual(AC4_REQUIRE_STOP, AC4_UNCLASSIFIABLE_STOP);
  const skip = REL.classifySpecCheck({ feature: "f", unionFiles: [], specExists: () => false, scopeWhy: MINI_CHAIN_SCOPE_WHY, prevTag: "v1.0.0" });
  assert.equal(skip.branch, "SKIP");
  assert.ok(skip.logs.some((l) => l.startsWith("AC4: SKIP branch")), "SKIP logs a line naming itself");
  const multi = REL.classifySpecCheck({ feature: "f", unionFiles: [], specExists: () => false, pendingNotes: ["Multi-feature release: a, b."], prevTag: "v1.0.0" });
  assert.equal(multi.branch, "MULTI-FEATURE");
  assert.ok(multi.pass);
  assert.ok(multi.logs.some((l) => l.startsWith("AC4: MULTI-FEATURE branch") && l.includes("logged and skipped by design")));
  const r = REL.classifySpecCheck({ feature: "f", unionFiles: ["specs/f.md", "specs/g.md"], specExists: () => true, prevTag: "v1.0.0" });
  assert.equal(r.branch, "MULTI-FEATURE");
  const none = REL.classifySpecCheck({ feature: "f", unionFiles: ["specs/f.md"], specExists: () => true, prevTag: "v1.0.0" });
  assert.equal(none.branch, "REQUIRE", "neither M nor R: the single-feature branches decide");
  assert.ok(req.logs.concat(skip.logs, multi.logs).length > 0);
  assert.ok(!RELEASE_SRC.includes("HEAD~1"), "the script never measures a single-commit proxy");
  assert.match(RELEASE_SRC, /`\$\{prevTag\}\.\.HEAD`/, "the range is PREV_TAG..HEAD");
  const stepOrder = RELEASE_SRC.match(/const PHASES = \{\s*prepare: \[([^\]]*)\]/)[1].split(",").map((x) => x.trim());
  assert.ok(stepOrder.indexOf("step8aSpecs") > -1 && stepOrder.indexOf("step8aSpecs") < stepOrder.indexOf("step8aCommitPushPr"), "AC4 classes are evaluated before the commit");
});

test("Fixture A (AC2, AC6): metadata-only staged output triggers FAIL when source dirs have changes", () => {

  const gitStatusShort = [
    " M content/skill-release-engineer.md",
    " M specs/release-engineer-complete-staging.md",
    " M templates/claude-code-agents/release-engineer.md",
    " M package.json",
    " M index.ts",
    " M CHANGELOG.md",
    " M dist/index.js",
  ].join("\n");

  const gitDiffCachedStat = [
    " package.json         |  2 +-",
    " index.ts             |  2 +-",
    " CHANGELOG.md         |  8 ++++++++",
    " README.md            |  4 ++--",
    " dist/index.js        | 10 +++++-----",
    " 5 files changed, 14 insertions(+), 6 deletions(-)",
  ].join("\n");

  const result = simulatePreCommitVerify(gitStatusShort, gitDiffCachedStat);
  assert.equal(result.pass, false, "Fixture A: metadata-only staging must produce FAIL");
  assert.ok(result.missing.includes("content/"), "Fixture A: content/ must be in missing list");
  assert.ok(result.missing.includes("specs/"), "Fixture A: specs/ must be in missing list");
  assert.ok(result.missing.includes("templates/"), "Fixture A: templates/ must be in missing list");
  assert.equal(result.missing.length, 3, "Fixture A: exactly 3 source dirs must be flagged as missing");
});

test("Fixture B (AC1, AC3, AC6): complete staging passes pre-commit verify", () => {

  const gitStatusShort = [
    " M content/skill-release-engineer.md",
    " M templates/claude-code-agents/release-engineer.md",
    " M specs/release-engineer-complete-staging.md",
    " M test/release-staging.test.mjs",
    " M qa_reports/review_T460-T462.md",
    " M package.json",
    " M index.ts",
    " M CHANGELOG.md",
    " M dist/index.js",
  ].join("\n");

  const gitDiffCachedStat = [
    " content/skill-release-engineer.md    | 18 ++++++++++--------",
    " templates/claude-code-agents/release-engineer.md |  3 +++",
    " specs/release-engineer-complete-staging.md | 117 ++++++++++++++",
    " test/release-staging.test.mjs        | 210 +++++++++++++++++++++++",
    " qa_reports/review_T460-T462.md       |  42 +++++",
    " package.json                         |   2 +-",
    " index.ts                             |   2 +-",
    " CHANGELOG.md                         |   8 +++++++",
    " dist/index.js                        |  10 ++++--",
    " 9 files changed, 399 insertions(+), 15 deletions(-)",
  ].join("\n");

  const result = simulatePreCommitVerify(gitStatusShort, gitDiffCachedStat);
  assert.equal(result.pass, true, "Fixture B: complete staging must produce PASS");
  assert.equal(result.missing.length, 0, "Fixture B: no feature dirs should be flagged as missing");
});

test("Fixture I (AC2, E64): an unstaged gates/ change is now CAUGHT — the exact scenario that nearly shipped during v3.100.0 and was only caught by AC2's manual step", () => {
  const gitStatusShort = [" M gates/registry.ts", " M package.json"].join("\n");
  const gitDiffCachedStat = [" package.json | 2 +-", " 1 file changed, 1 insertion(+), 1 deletion(-)"].join("\n");

  const result = simulatePreCommitVerify(gitStatusShort, gitDiffCachedStat);
  assert.equal(result.pass, false, "Fixture I: an unstaged gates/ change must produce FAIL");
  assert.ok(result.missing.includes("gates/"), "Fixture I: gates/ must be in the missing list");
  assert.equal(result.missing.length, 1, "Fixture I: exactly one dir (gates/) must be flagged as missing");
});

test("Fixture C (AC4/REQUIRE, AC6): REQUIRE branch fires with verbatim AC4 error when spec exists in tree but is absent from the commit", () => {

  const activeFeature = "release-engineer-complete-staging";
  const gitDiffHeadNameOnly = [
    "CHANGELOG.md",
    "README.md",
    "dist/index.js",
    "index.ts",
    "package.json",
  ].join("\n");

  const result = simulatePostCommitCheck(gitDiffHeadNameOnly, activeFeature, true, "");
  assert.equal(result.pass, false, "Fixture C: missing spec file must produce FAIL");
  assert.equal(result.branch, "REQUIRE", "Fixture C: spec-in-tree must select the REQUIRE branch");
  assert.equal(
    result.errorMsg,
    "Release commit incomplete: specs/release-engineer-complete-staging.md is absent from the release range <prev-tag>..HEAD. Stage the missing files and re-run.",
    "Fixture C: error message must match verbatim AC4 error string",
  );
});

test("Fixture D (AC4/REQUIRE, AC6): REQUIRE branch passes silently when spec file exists in tree and is present in the commit", () => {

  const activeFeature = "release-engineer-complete-staging";
  const gitDiffHeadNameOnly = [
    "CHANGELOG.md",
    "README.md",
    "content/skill-release-engineer.md",
    "dist/index.js",
    "index.ts",
    "package.json",
    "qa_reports/review_T460-T462.md",
    "specs/release-engineer-complete-staging.md",
    "templates/claude-code-agents/release-engineer.md",
    "test/release-staging.test.mjs",
  ].join("\n");

  const result = simulatePostCommitCheck(gitDiffHeadNameOnly, activeFeature, true, "");
  assert.equal(result.pass, true, "Fixture D: spec file present must produce PASS");
  assert.equal(result.branch, "REQUIRE", "Fixture D: spec-in-tree must select the REQUIRE branch");
  assert.equal(result.errorMsg, null, "Fixture D: no error message when spec file is present");
});

test("Fixture E (AC4/SKIP, AC6): SKIP branch passes when no spec exists in the tree and scope_decision_why records a mini-chain", () => {
  const activeFeature = "e44-e49-release-sop-conditional-checks";
  const gitDiffHeadNameOnly = ["CHANGELOG.md", "content/skill-release-engineer.md", "index.ts", "package.json"].join("\n");

  const result = simulatePostCommitCheck(gitDiffHeadNameOnly, activeFeature, false, MINI_CHAIN_SCOPE_WHY);
  assert.equal(result.pass, true, "Fixture E: no spec in tree + mini-chain scope_decision_why must produce PASS");
  assert.equal(result.branch, "SKIP", "Fixture E: must select the SKIP branch");
  assert.equal(result.errorMsg, null, "Fixture E: SKIP branch never emits a STOP error message");
});

test("Fixture F (AC4/UNCLASSIFIABLE, AC6): UNCLASSIFIABLE branch fires with the verbatim string when scope_decision_why is empty", () => {
  const activeFeature = "some-untracked-feature";
  const gitDiffHeadNameOnly = ["CHANGELOG.md", "index.ts", "package.json"].join("\n");

  const result = simulatePostCommitCheck(gitDiffHeadNameOnly, activeFeature, false, "");
  assert.equal(result.pass, false, "Fixture F: no spec in tree + empty scope_decision_why must produce FAIL");
  assert.equal(result.branch, "UNCLASSIFIABLE", "Fixture F: must select the UNCLASSIFIABLE branch");
  assert.equal(
    result.errorMsg,
    AC4_UNCLASSIFIABLE_STOP,
    "Fixture F: error message must match the verbatim UNCLASSIFIABLE string, including the F6 remedy clause",
  );
});

test("Fixture G (AC4/UNCLASSIFIABLE, AC6): UNCLASSIFIABLE branch also fires when scope_decision_why is non-empty but does not record a mini-chain", () => {
  const activeFeature = "some-untracked-feature";
  const gitDiffHeadNameOnly = ["CHANGELOG.md", "index.ts", "package.json"].join("\n");

  const result = simulatePostCommitCheck(gitDiffHeadNameOnly, activeFeature, false, FULL_CHAIN_SCOPE_WHY);
  assert.equal(result.pass, false, "Fixture G: no spec in tree + non-mini-chain scope_decision_why must produce FAIL");
  assert.equal(result.branch, "UNCLASSIFIABLE", "Fixture G: must select the UNCLASSIFIABLE branch");
  assert.equal(
    result.errorMsg,
    AC4_UNCLASSIFIABLE_STOP,
    "Fixture G: error message must match the verbatim UNCLASSIFIABLE string even with non-empty, non-mini-chain scope_decision_why text",
  );
});

test("Fixture H (AC4/REQUIRE non-weakening, F6): spec-in-tree wins over SKIP even when scope_decision_why records a mini-chain", () => {
  const activeFeature = "release-engineer-complete-staging";
  const gitDiffHeadNameOnly = ["CHANGELOG.md", "index.ts", "package.json"].join("\n");

  const result = simulatePostCommitCheck(gitDiffHeadNameOnly, activeFeature, true, MINI_CHAIN_SCOPE_WHY);
  assert.equal(result.pass, false, "Fixture H: spec-in-tree + missing-from-commit must still FAIL even with mini-chain scope_decision_why");
  assert.equal(result.branch, "REQUIRE", "Fixture H: spec-in-tree must win over SKIP regardless of scope_decision_why");
  assert.equal(
    result.errorMsg,
    "Release commit incomplete: specs/release-engineer-complete-staging.md is absent from the release range <prev-tag>..HEAD. Stage the missing files and re-run.",
    "Fixture H: the STOP string must be byte-identical to the current AC4 wording — unweakened by the mini-chain signal",
  );
});

const V3113_PENDING_NOTES =
  "Multi-feature release: e109-workspace-feature-anchoring (E109+E146), e145-md-tables-cited-donemark, e148-stamp-provenance-test-flake.";
const V3113_SPECS_IN_TREE = { "e109-workspace-feature-anchoring": true };

test("Fixture I (AC4/MULTI-FEATURE, AC5): named features with no spec file are logged-and-skipped by design (E142(b) Decision) — the real v3.113.0 shape passes", () => {
  const gitDiffRange = ["CHANGELOG.md", "specs/e109-workspace-feature-anchoring.md", "content/coord-03-core-fallback.md"].join("\n");
  const result = simulatePostCommitCheck(
    gitDiffRange,
    "e148-stamp-provenance-test-flake",
    false,
    "",
    V3113_PENDING_NOTES,
    V3113_SPECS_IN_TREE,
  );
  assert.equal(result.pass, true, "Fixture I: e109's spec is present in range, e145/e148 have no spec to check — must PASS");
  assert.equal(result.branch, "MULTI-FEATURE", "Fixture I: pending_notes recording a multi-feature release must select MULTI-FEATURE");
  assert.equal(result.errorMsg, null, "Fixture I: no STOP when every existing named spec is present in range");
});

test("Fixture J (AC4/MULTI-FEATURE, AC5): a named feature whose spec DOES exist but is absent from the range STOPs, naming that feature's spec path", () => {
  const gitDiffRange = ["CHANGELOG.md", "content/coord-03-core-fallback.md"].join("\n");
  const result = simulatePostCommitCheck(
    gitDiffRange,
    "e148-stamp-provenance-test-flake",
    false,
    "",
    V3113_PENDING_NOTES,
    V3113_SPECS_IN_TREE,
  );
  assert.equal(result.pass, false, "Fixture J: e109's spec exists in the tree but is absent from the range — must FAIL");
  assert.equal(result.branch, "MULTI-FEATURE");
  assert.equal(
    result.errorMsg,
    "Release commit incomplete: specs/e109-workspace-feature-anchoring.md is absent from the release range <prev-tag>..HEAD. Stage the missing files and re-run.",
    "Fixture J: STOP must name the offending named feature's spec path, same message shape as REQUIRE",
  );
});

test("Fixture K (AC4/MULTI-FEATURE non-weakening): MULTI-FEATURE fires regardless of the active feature's own specExistsInTree or scope_decision_why", () => {
  const gitDiffRange = ["CHANGELOG.md", "specs/e109-workspace-feature-anchoring.md"].join("\n");
  for (const [specExistsInTree, scopeDecisionWhy] of [
    [true, ""],
    [true, MINI_CHAIN_SCOPE_WHY],
    [false, MINI_CHAIN_SCOPE_WHY],
    [false, ""],
  ]) {
    const result = simulatePostCommitCheck(
      gitDiffRange,
      "some-active-feature",
      specExistsInTree,
      scopeDecisionWhy,
      V3113_PENDING_NOTES,
      V3113_SPECS_IN_TREE,
    );
    assert.equal(
      result.branch,
      "MULTI-FEATURE",
      `MULTI-FEATURE must fire regardless of specExistsInTree=${specExistsInTree}/scope_decision_why=${JSON.stringify(scopeDecisionWhy)}`,
    );
  }
});

test("Fixture L (AC-E152-2, the E152 defect): two feature specs in the range and NO pending_notes line -> MULTI-FEATURE, both specs reported, pass", () => {
  const gitDiffRange = ["CHANGELOG.md", "specs/e-active.md", "specs/e-sibling.md"].join("\n");
  const result = simulatePostCommitCheck(gitDiffRange, "e-active", true, "", "");
  assert.equal(result.branch, "MULTI-FEATURE", "range carrying a second feature spec must select MULTI-FEATURE without the pending_notes line");
  assert.equal(result.pass, true);
  assert.equal(result.errorMsg, null);
  assert.deepEqual(
    [...result.rangeDerived].sort(),
    ["specs/e-active.md", "specs/e-sibling.md"],
    "both spec paths must be reported as verified",
  );
});

test("Fixture M (AC-E152-3, R without M): active spec in tree but absent from the range -> STOP with the byte-identical REQUIRE string", () => {
  const gitDiffRange = ["CHANGELOG.md", "specs/e-sibling.md"].join("\n");
  const result = simulatePostCommitCheck(gitDiffRange, "e-active", true, "");
  assert.equal(result.pass, false);
  assert.equal(
    result.errorMsg,
    AC4_REQUIRE_STOP.replace("specs/<active_feature>.md", "specs/e-active.md"),
    "R-only must not weaken the active feature's REQUIRE check",
  );
});

test("Fixture N (AC-E152-3, R without M): no active spec and no mini-chain record -> STOP with the verbatim UNCLASSIFIABLE string", () => {
  const gitDiffRange = ["CHANGELOG.md", "specs/e-sibling.md"].join("\n");
  const result = simulatePostCommitCheck(gitDiffRange, "e-active", false, "");
  assert.equal(result.pass, false);
  assert.equal(result.errorMsg, AC4_UNCLASSIFIABLE_STOP);
});

test("Fixture O (AC-E152-3, R without M): no active spec and a mini-chain record -> pass", () => {
  const gitDiffRange = ["CHANGELOG.md", "specs/e-sibling.md"].join("\n");
  const result = simulatePostCommitCheck(gitDiffRange, "e-active", false, MINI_CHAIN_SCOPE_WHY);
  assert.equal(result.pass, true);
  assert.equal(result.branch, "MULTI-FEATURE");
  assert.equal(result.errorMsg, null);
});

test("Fixture P (AC-E152-6): fanout-*, *-architecture and nested specs are excluded from the derived set, so R is false and the check stays single-feature", () => {
  const gitDiffRange = [
    "specs/fanout-x.md",
    "specs/e-active-architecture.md",
    "specs/e-active.md",
    "specs/abandoned/lane/e-other.md",
  ].join("\n");
  assert.deepEqual(deriveRangeSpecs(gitDiffRange), ["specs/e-active.md"]);
  const result = simulatePostCommitCheck(gitDiffRange, "e-active", true, "");
  assert.equal(result.branch, "REQUIRE", "R false -> exactly the pre-E152 single-feature REQUIRE branch");
  assert.equal(result.pass, true);
});

test("AC4 branch exhaustiveness: exactly one of REQUIRE/MULTI-FEATURE/SKIP/UNCLASSIFIABLE fires for every (specExistsInTree x recordsMultiFeature x rangeCarriesOtherSpec x recordsMiniChain) combination (16)", () => {
  const activeFeature = "exhaustiveness-check-feature";
  const combos = [];
  for (const S of [true, false]) {
    for (const M of [true, false]) {
      for (const R of [true, false]) {
        for (const W of [true, false]) {
          const expectedBranch = M || R ? "MULTI-FEATURE" : S ? "REQUIRE" : W ? "SKIP" : "UNCLASSIFIABLE";
          combos.push({ S, M, R, W, expectedBranch });
        }
      }
    }
  }
  assert.equal(combos.length, 16);
  const seenBranches = new Set();
  for (const { S, M, R, W, expectedBranch } of combos) {
    const pendingNotes = M ? V3113_PENDING_NOTES : "";
    const range = [];
    if (S) range.push(`specs/${activeFeature}.md`);
    if (M) range.push("specs/e109-workspace-feature-anchoring.md");
    if (R) range.push("specs/some-other-feature.md");
    const result = simulatePostCommitCheck(
      range.join("\n"),
      activeFeature,
      S,
      W ? MINI_CHAIN_SCOPE_WHY : "",
      pendingNotes,
      V3113_SPECS_IN_TREE,
    );
    assert.equal(
      result.branch,
      expectedBranch,
      `S=${S}, M=${M}, R=${R}, W=${W} must yield branch=${expectedBranch}, got ${result.branch}`,
    );
    seenBranches.add(result.branch);
  }
  assert.deepEqual(
    [...seenBranches].sort(),
    ["MULTI-FEATURE", "REQUIRE", "SKIP", "UNCLASSIFIABLE"],
    "all four branches must be reachable, and exactly one must fire per combination (total + mutually exclusive)",
  );
});

test("AC-B5.5: every repo source directory appears in FEATURE_DIRS or metadata list", () => {
  const tsconfigPath = path.join(ROOT, "tsconfig.json");
  const tsconfigDirs = getTsConfigSourceDirs(tsconfigPath);

  const tsconfigDirsWithSlash = tsconfigDirs.map((d) => `${d}/`);

  const missing = tsconfigDirsWithSlash.filter((d) => !FEATURE_DIRS.includes(d));
  assert.deepEqual(
    missing,
    [],
    `Source directories from tsconfig.json missing from FEATURE_DIRS: ${missing.join(", ")}. ` +
    `Add them to FEATURE_DIRS in this test and to the git add enumeration in content/skill-release-engineer.md.`,
  );

  const knownDirs = ["tools/", "guards/", "prompts/", "schema/", "transport/", "lib/"];
  for (const d of knownDirs) {
    assert.ok(
      tsconfigDirsWithSlash.includes(d),
      `getTsConfigSourceDirs must return '${d}' (present in tsconfig.json include at B6 authoring time)`,
    );
  }
});

test("Partition (E66, T-E66-02): every top-level repo directory is classified in exactly one of FEATURE_DIRS / NON_SOURCE_DIRS", () => {
  const trackedTopDirs = execSync("git ls-files", { cwd: ROOT, encoding: "utf-8" })
    .split("\n")
    .filter(Boolean)
    .filter((p) => p.includes("/"))
    .map((p) => `${p.split("/")[0]}/`);
  const diskDirs = new Set(trackedTopDirs);

  if (fs.existsSync(path.join(ROOT, "node_modules"))) {
    diskDirs.add("node_modules/");
  }

  const overlap = FEATURE_DIRS.filter((d) => NON_SOURCE_DIRS.includes(d));
  assert.deepEqual(
    overlap,
    [],
    `FEATURE_DIRS and NON_SOURCE_DIRS must be disjoint; found in both: ${JSON.stringify(overlap)}`,
  );

  const partition = new Set([...FEATURE_DIRS, ...NON_SOURCE_DIRS]);
  const uncovered = [...diskDirs].filter((d) => !partition.has(d));
  assert.deepEqual(
    uncovered,
    [],
    `every top-level tracked repo directory must be classified in FEATURE_DIRS or NON_SOURCE_DIRS; ` +
    `uncovered: ${JSON.stringify(uncovered)} — classify it in test/release-staging.test.mjs and, if it is ` +
    `feature source, add it to the three SOP enumeration sites in content/skill-release-engineer.md`,
  );
});

test("D10-AC1: a push rejection or collision STOPs and the allow-list refuses destructive git recovery (reset, rebase, checkout --force, clean) (AC-P4, AC-S3)", () => {
  for (const args of [["reset", "--hard", "HEAD~1"], ["rebase", "main"], ["checkout", "--force", "main"], ["clean", "-fd"]]) {
    assert.equal(REL.isAllowed("git", args, { branch: "release/v1.0.0" }), false, `git ${args.join(" ")} must be refused by the script's allow-list`);
  }
});

test("D10-AC2: a rejected push is a Blocked write with the branch and local sha, handing back (never self-recovery); the script names both in its stop (AC-P4, AC-P6)", () => {
  assert.match(fnSrc("failedAt"), /on \$\{ctx\.runner\.branch\} at \$\{head\}/, "the script's stop names the branch and the local head sha");
});

test("Expected vs unrelated scope rule (E64, T-E645-03 point 3): the script's checkScope accepts every FEATURE_DIR including gates/ and stops on a stray top-level path (AC-S6)", () => {
  for (const dir of FEATURE_DIRS) assert.equal(REL.checkScope([`${dir}a/b.txt`]), null, `${dir} is in the scope rule's own enumeration (E64)`);
  assert.equal(REL.checkScope(["gates/x.ts"]), null, "gates/ is named (E64)");
  assert.notEqual(REL.checkScope(["src/app.ts"]), null, "a directory outside the enumeration is unrelated");
  assert.notEqual(REL.checkScope(["notes.txt"]), null, "a stray root file is unrelated");
});

test("E7-AC1: content/const-15-core-tail.md §6 carries the sanctioned-git-ops whitelist bullet — sanctioned verbs, forbidden verbs, and the STOP/Blocked/hand-back phrase, all in the same bullet (spec AC1)", () => {
  const bulletMatch = CONST15.match(/- \*\*Sanctioned git operations \(ALL roles\)\*\*:.*$/m);
  assert.ok(bulletMatch, "must carry the 'Sanctioned git operations (ALL roles)' bullet in const-15-core-tail.md §6");
  const bullet = bulletMatch[0];

  for (const verb of ["`git add`", "`git commit`", "fast-forward `git push`"]) {
    assert.ok(bullet.includes(verb), `sanctioned-git-ops bullet must whitelist ${verb} (E7-AC1)`);
  }
  assert.ok(!bullet.includes("`git tag`"), "E615: the sanctioned-git-ops bullet no longer whitelists `git tag`");

  for (const verb of ["`git reset`", "`git rebase`", "`git clean`", "force-push (`git push --force`)", "`git checkout --force`"]) {
    assert.ok(bullet.includes(verb), `sanctioned-git-ops bullet must forbid ${verb} (E7-AC1)`);
  }
  assert.ok(bullet.includes("FORBIDDEN"), "forbidden verbs must be flagged FORBIDDEN (E7-AC1)");

  assert.ok(bullet.includes("STOP immediately"), "must instruct immediate STOP on a wall (E7-AC1)");
  assert.ok(bullet.includes("`status: Blocked`"), "must instruct writing status: Blocked (E7-AC1)");
  assert.ok(
    bullet.includes("git state (branch, local commit SHA, what triggered the STOP)") && bullet.includes("`pending_notes`"),
    "must instruct capturing branch/local SHA/trigger in pending_notes (E7-AC1)",
  );
  assert.ok(bullet.includes("hand back to the coordinator/human"), "must instruct handing back to the coordinator/human (E7-AC1)");
  assert.ok(bullet.includes("never run a destructive fix unsupervised"), "must forbid unsupervised destructive fixes (E7-AC1)");

  assert.ok(
    bullet.includes("Read-only git (`diff`, `log`, `status`, `show`) is always permitted"),
    "must explicitly permit read-only git ops (E7-AC1)",
  );
});

test("E7-AC3: content/const-15-core-tail.md is tagged 'core' in prompts/constitution-manifest.ts, so the new bullet ships on every dispatch arm (spec AC3)", () => {
  const manifestSrc = fs.readFileSync(path.join(ROOT, "prompts", "constitution-manifest.ts"), "utf-8");
  const fragmentEntry = manifestSrc.match(/\{[^{}]*file:\s*"const-15-core-tail\.md"[^{}]*\}/s);
  assert.ok(fragmentEntry, "const-15-core-tail.md must have a fragment entry in prompts/constitution-manifest.ts (E7-AC3)");
  assert.match(
    fragmentEntry[0],
    /tag:\s*"core"/,
    "const-15-core-tail.md's manifest entry must be tag: \"core\" so includeSegment(\"core\", ...) ships it on every dispatch arm (E7-AC3)",
  );
});

test("E7-AC1/AC3: the sanctioned-git-ops bullet reaches the COMPOSED (not raw) constitution text on both the tightest (lite, non-design) and broadest (full-chain, design-armed) dispatch arms (spec AC1's composed-text requirement, AC3)", () => {
  const lite = composeConstitution({ chain: false, design: false });
  const full = composeConstitution({ chain: true, design: true });
  assert.ok(
    lite.includes("**Sanctioned git operations (ALL roles)**"),
    "composeConstitution({chain:false, design:false}) (lite, tightest arm) must carry the sanctioned-git-ops bullet (E7-AC1/AC3)",
  );
  assert.ok(
    full.includes("**Sanctioned git operations (ALL roles)**"),
    "composeConstitution({chain:true, design:true}) (full-chain, design-armed, broadest arm) must carry the sanctioned-git-ops bullet (E7-AC1/AC3)",
  );
});

function listMarkdownFilesRecursive(dir) {
  return fs
    .readdirSync(dir, { recursive: true })
    .filter((entry) => typeof entry === "string" && entry.endsWith(".md"))
    .map((entry) => path.join(dir, entry));
}

test("E59: the abolished 'waived' dependency-audit escape does not reappear anywhere in content/ (structural, tree-wide sweep)", () => {
  const trees = [path.join(ROOT, "content")];
  const offenders = [];
  for (const tree of trees) {
    for (const file of listMarkdownFilesRecursive(tree)) {
      const body = fs.readFileSync(file, "utf-8");
      if (/\bwaived\b/i.test(body)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `no file under content/ may contain the word "waived" — that exact verb was the only form the abolished §6 escape ever took ("waived in the PR description[, with rationale]", "unwaived", "no / waived"); the retained "waive the rule" sentence and the new "NOT a waiver" clause both use different words (E59). Found it reintroduced in: ${offenders.join(", ")}`,
  );
});

test("E59: the §6 dependency-audit bullet names the dependency-advisory record and no waiver", () => {
  const bullet = CONST15.match(/- \*\*Dependency audit at build gate\*\*:.*$/m)?.[0];
  assert.ok(bullet, "content/const-15-core-tail.md §6 holds the dependency-audit bullet");
  assert.match(bullet, /dependency-advisory record/, "a finding passes only with a disposition on the record");
  assert.doesNotMatch(bullet, /\bwaived\b/i, "the abolished waiver is not back");
});

test("E548 step-order pin (L:E65): in `prepare`, step 7a runs before the stage and the commit, so its removals land IN the release commit, and it reads nothing of that commit", () => {
  const order = RELEASE_SRC.match(/const PHASES = \{\s*prepare: \[([^\]]*)\]/)[1].split(",").map((x) => x.trim());
  const at = (n) => order.indexOf(n);
  assert.ok(at("step7a") > -1 && at("step8aStage") > -1 && at("step8aCommitPushPr") > -1, "prepare runs step7a, step8aStage and step8aCommitPushPr");
  assert.ok(at("step7a") < at("step8aStage") && at("step8aStage") < at("step8aCommitPushPr"), "7a's removals precede the stage and the commit");
  const s7a = fnSrc("step7a");
  assert.ok(!/HEAD~1/.test(s7a), "step 7a must not reference the release commit's own diff (HEAD~1) — F2 regression class");
  assert.ok(!/"show"/.test(s7a), "step 7a must not read the release commit via `git show` (F2 regression class)");
});

test("E65: the five newly-staged metadata paths are STAGE_PATHS members (AC-S6, L:E65)", () => {
  for (const p of E65_METADATA_PATHS) assert.ok(REL.STAGE_PATHS.metadataPaths.includes(p), `STAGE_PATHS stages '${p}' (E65)`);
});

test("E65: the adapter-stamp step names all three deployed adapter files and requires `agc check` to exit 0 (AC-S5, L:E65)", () => {
  assert.deepEqual(REL.ADAPTER_STAMPS.map((x) => x.path).sort(), [".antigravityrules", "AGENTS.md", "CLAUDE.md"]);
  const s7d = fnSrc("step7d");
  assert.ok(s7d.includes('["bin/agc-init.mjs", "check"]'), "step 7d runs `agc check`");
  assert.match(s7d, /res\.status !== 0\) \{\s*throw new ReleaseStop\("ADAPTER_STAMP"/, "a non-zero agc check is an ADAPTER_STAMP stop");
});

test("E65: step 7b (driftBaselineIds), 7c (backlog done-marking) and 7d (adapter-stamp bump) all run before the release commit, in that relative order — order is the whole defect (AC-S5, L:E65)", () => {
  const order = RELEASE_SRC.match(/const PHASES = \{\s*prepare: \[([^\]]*)\]/)[1].split(",").map((x) => x.trim());
  const at = (n) => order.indexOf(n);
  for (const n of ["step7a", "step7b", "step7c", "step7d", "step8aStage", "step8aCommitPushPr"]) assert.ok(at(n) > -1, `prepare runs ${n}`);
  assert.ok(at("step7a") < at("step7b") && at("step7b") < at("step7c") && at("step7c") < at("step7d"), "7a, 7b, 7c, 7d in their numbering order");
  assert.ok(at("step7d") < at("step8aStage") && at("step8aStage") < at("step8aCommitPushPr"), "all bookkeeping lands before the stage and the commit");
});

const which = (bin) => {
  try {
    return execSync(`command -v ${bin}`, { encoding: "utf-8", shell: "/bin/sh" }).trim() || null;
  } catch {
    return null;
  }
};

test("E71(a): STAGE_PATHS holds exactly 34 paths (19 directories + 15 metadata), set-equal to FEATURE_DIRS/METADATA_PATHS/E65_METADATA_PATHS/E94_METADATA_PATHS/E198B_METADATA_PATHS (AC-S6)", () => {
  const sp = REL.STAGE_PATHS;
  const expected = [...FEATURE_DIRS, ...METADATA_PATHS, ...E65_METADATA_PATHS, ...E94_METADATA_PATHS, ...E198B_METADATA_PATHS];
  assert.equal(expected.length, 34, "sanity: the five lists total 34");
  assert.equal(sp.featureDirs.length, 19, "19 directories");
  assert.equal(sp.metadataPaths.length, 15, "15 metadata paths");
  assert.deepEqual([...sp.featureDirs, ...sp.metadataPaths].sort(), [...expected].sort());
});

test("E71(a): the existence pre-filter stages exactly the existing paths, and the script's `git add` is an argv array, so no shell can swallow a missing pathspec (AC-S3, AC-S6, L:E71a)", () => {
  const present = new Set(["lib/", "tools/", "docs/", "package.json", "index.ts"]);
  const changed = ["lib/a.ts", "tools/b.ts", "docs/c.md", "package.json", "index.ts"];
  assert.deepEqual(REL.planStage({ changed, exists: (m) => present.has(m) }), ["lib/", "tools/", "docs/", "index.ts", "package.json"].sort((x, y) => {
    const order = [...REL.STAGE_PATHS.featureDirs, ...REL.STAGE_PATHS.metadataPaths];
    return order.indexOf(x) - order.indexOf(y);
  }), "exactly the 5 existing paths, in STAGE_PATHS order, none of the 29 missing ones");
  assert.deepEqual(REL.planStage({ changed: ["schema/x.ts"], exists: () => false }), [], "a changed path whose member is absent is not planned");
  assert.ok(RELEASE_SRC.includes('["add", "--update", "--", ...plan]'), "git add takes the plan as one argv array");
  assert.ok(RELEASE_SRC.includes('["add", "--", ...paths]'), "git add takes the named untracked paths as one argv array");
  assert.ok(!/shell\s*:\s*true/.test(RELEASE_SRC) && !/["'](bash|zsh|sh)["']/.test(RELEASE_SRC.replace(/\/\/.*$/gm, "")), "the script never spawns a shell");
  assert.ok(!REL.ALLOWED.some((r) => ["bash", "zsh", "sh"].includes(r.cmd)), "no shell is on the allow-list");
});

test("E71(b) [E548 re-pin]: step 7a is NOMATCH-safe by construction — no shell, no glob, and no covers: sweep left to mis-match a name (AC-S3, AC-S6, L:E71b)", () => {
  assert.equal(REL.planArchiveMoves, undefined, "the covers: sweep is gone with the archive");
  assert.ok(!/["'](bash|zsh|sh)["']/.test(RELEASE_SRC.replace(/\/\/.*$/gm, "")), "no shell child anywhere: zsh NOMATCH cannot occur");
});

test("E71(c): the scope rule treats .current/** (incl. .config.json, which IS staged) and tasks.md as non-STOP exclusions (AC-S6, L:E71c)", () => {
  assert.equal(REL.checkScope([".current/handoff.md", ".current/telemetry.jsonl", "tasks.md"]), null, ".current/** and tasks.md never STOP");
  assert.equal(REL.checkScope([".current/.config.json"]), null);
  assert.ok(REL.STAGE_PATHS.metadataPaths.includes(".current/.config.json"), ".config.json is carved out of the exclusion: it IS staged");
  assert.notEqual(REL.checkScope([".currentish/x"]), null, "only the .current/ directory is excluded");
});

test("T-E76-02 (class assertion, closes F1): step 7a is ONE function in ONE process — no fragment can reach for an outer-shell variable, and no child shell exists (AC-S3, L:E76)", () => {
  const s7a = fnSrc("step7a");
  assert.ok(s7a.length > 50, "sanity: step 7a is a real function body (E548: the removal is shorter than the old archive derivation)");
  assert.ok(!/\bprocess\.env\b/.test(s7a), "step 7a reads no ambient environment variable (the old F1 shape: a var left in the outer shell)");
  assert.ok(!REL.ALLOWED.some((r) => ["bash", "zsh", "sh"].includes(r.cmd)), "no shell command is on the allow-list");
  assert.ok(!/shell\s*:\s*true/.test(RELEASE_SRC), "spawn never uses a shell");
});

test("T-E76-02 [E548 re-pin] (class assertion, fragment 3 retired): step 7a derives no code set at all, so the empty-derivation hazard the single call guarded cannot return (AC-S6, L:E76)", () => {
  const s7a = fnSrc("step7a");
  assert.ok(!/deriveCodes\(|<CODES>|codeFromBasename/.test(s7a), "step 7a derives and logs no <CODES>: the removal takes every root file, whatever its name");
  assert.equal(REL.deriveCodes, undefined, "the derivation is not exported for a second caller either");
});

test("T-E76-02 (single-invocation property, F2 regression guard): every process call is an argv array through one runner — no `bash -c`, no heredoc, nothing a quote can break (AC-S3, L:E76)", () => {
  const code = RELEASE_SRC.replace(/\/\/.*$/gm, "");
  assert.ok(!/bash -c|<<'?[A-Z]+'?/.test(code), "no `bash -c` and no heredoc in the script");
  assert.match(code, /spawn\(bin, argv, \{ cwd: root/, "the runner spawns with an argv array");
  const r = REL.createRunner({ dryRun: true, out: () => {}, err: () => {} });
  assert.throws(() => r.read("bash", ["-c", "echo hi"], { step: "t" }), /not on the allow-list/, "a shell call is refused by the runner");
});
