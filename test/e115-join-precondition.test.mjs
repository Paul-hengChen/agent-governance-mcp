import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  checkLaneAncestry,
  checkDeclaredVsActualLaneIdentity,
  renderJoinPreconditionReport,
} from "../dist/tools/join-precondition.js";
import { writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const SOURCE = fs.readFileSync(
  path.join(PROJECT_ROOT, "tools", "join-precondition.ts"),
  "utf-8",
);
const DTS = fs.readFileSync(
  path.join(PROJECT_ROOT, "dist", "tools", "join-precondition.d.ts"),
  "utf-8",
);

function mkGitRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "e115-repo-"));
  execFileSync("git", ["-c", "init.defaultBranch=main", "init", "-q"], { cwd: root });
  execFileSync("git", ["config", "user.email", "a@b.c"], { cwd: root });
  execFileSync("git", ["config", "user.name", "t"], { cwd: root });
  execFileSync("git", ["config", "commit.gpgsign", "false"], { cwd: root });
  fs.writeFileSync(path.join(root, "README.md"), "init\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: root });
  return root;
}

function mkWs(prefix = "e115-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeSplit(ws, content) {
  fs.writeFileSync(path.join(ws, ".current", "feature-split.md"), content);
}

async function writeHandoff(ws, activeFeature) {
  resetSession();
  markStateRead(ws);
  return writeHandoffState({
    workspacePath: ws,
    activeFeature,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "sr-engineer",
  });
}

test("AC1: ancestry check distinguishes merged vs unmerged branches", () => {
  const root = mkGitRepo();

  execFileSync("git", ["checkout", "-q", "-b", "merged-branch"], { cwd: root });
  fs.writeFileSync(path.join(root, "merged.txt"), "x\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["commit", "-q", "-m", "merged work"], { cwd: root });
  execFileSync("git", ["checkout", "-q", "main"], { cwd: root });
  execFileSync("git", ["merge", "-q", "--no-ff", "-m", "merge it", "merged-branch"], {
    cwd: root,
  });

  execFileSync("git", ["checkout", "-q", "-b", "unmerged-branch"], { cwd: root });
  fs.writeFileSync(path.join(root, "unmerged.txt"), "y\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["commit", "-q", "-m", "unmerged work"], { cwd: root });
  execFileSync("git", ["checkout", "-q", "main"], { cwd: root });

  const results = checkLaneAncestry(["merged-branch", "unmerged-branch"], root);

  assert.deepEqual(
    results.find((r) => r.branch === "merged-branch"),
    { branch: "merged-branch", isAncestor: true },
    "a branch actually merged into HEAD must report isAncestor:true with no error",
  );

  const unmerged = results.find((r) => r.branch === "unmerged-branch");
  assert.equal(unmerged.isAncestor, false, "an unmerged-but-existing branch must NOT report isAncestor:true");
  assert.equal(
    unmerged.error,
    undefined,
    "a clean git exit-1 negative (branch exists, simply not merged) must NOT populate error — only a real failure does",
  );
});

test("AC1: naming which branch(es) are unmerged — one result per branch, not a single pass/fail bit", () => {
  const root = mkGitRepo();
  execFileSync("git", ["checkout", "-q", "-b", "lane-a"], { cwd: root });
  fs.writeFileSync(path.join(root, "a.txt"), "a\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["commit", "-q", "-m", "a"], { cwd: root });
  execFileSync("git", ["checkout", "-q", "main"], { cwd: root });
  execFileSync("git", ["merge", "-q", "--no-ff", "-m", "merge a", "lane-a"], { cwd: root });

  execFileSync("git", ["checkout", "-q", "-b", "lane-b"], { cwd: root });
  fs.writeFileSync(path.join(root, "b.txt"), "b\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["commit", "-q", "-m", "b"], { cwd: root });
  execFileSync("git", ["checkout", "-q", "main"], { cwd: root });

  const results = checkLaneAncestry(["lane-a", "lane-b"], root);
  assert.equal(results.length, 2, "one result per input branch");
  assert.equal(results[0].branch, "lane-a");
  assert.equal(results[0].isAncestor, true);
  assert.equal(results[1].branch, "lane-b");
  assert.equal(results[1].isAncestor, false, "lane-b must be named as the one NOT yet merged");
});

test("AC2: unknown branch degrades to isAncestor:false + populated error, does not throw", () => {
  const root = mkGitRepo();

  let results;
  assert.doesNotThrow(() => {
    results = checkLaneAncestry(["this-branch-never-existed"], root);
  }, "an unknown branch must never throw out of checkLaneAncestry");

  assert.equal(results.length, 1);
  assert.equal(results[0].isAncestor, false, "unknown branch must never be coerced to true");
  assert.equal(typeof results[0].error, "string", "unknown branch must carry a populated error string");
  assert.ok(results[0].error.length > 0);
});

test("AC2: bogus repoRoot (not a git repo) also degrades to false+error, does not throw", () => {
  const notARepo = fs.mkdtempSync(path.join(os.tmpdir(), "e115-notrepo-"));
  let results;
  assert.doesNotThrow(() => {
    results = checkLaneAncestry(["whatever"], notARepo);
  });
  assert.equal(results[0].isAncestor, false);
  assert.equal(typeof results[0].error, "string");
  assert.ok(results[0].error.length > 0);
});

test("AC2: empty branch list never throws and returns an empty array", () => {
  const root = mkGitRepo();
  assert.doesNotThrow(() => {
    const results = checkLaneAncestry([], root);
    assert.deepEqual(results, []);
  });
});

test("AC3: actual present in one declared row of a multi-row Split Table -> satisfied, mismatches: []", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    [
      "# Feature Split",
      "",
      "| lane | feature id | status |",
      "|---|---|---|",
      "| 0 | shared-foundation | done |",
      "| 1 | e115-join-precondition-check | in-progress |",
      "| 2 | some-other-lane | not-started |",
      "",
    ].join("\n"),
  );
  await writeHandoff(ws, "e115-join-precondition-check");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.deepEqual(
    result.mismatches,
    [],
    "actual present in ANY declared row must be satisfied — sibling rows declaring something else are expected, not mismatches",
  );
});

test("AC3: matching row carrying status:done is still satisfied — no status-column special-casing", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    [
      "| lane | feature id | status |",
      "|---|---|---|",
      "| 0 | e115-join-precondition-check | done |",
      "| 1 | some-other-lane | in-progress |",
    ].join("\n"),
  );
  await writeHandoff(ws, "e115-join-precondition-check");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.deepEqual(
    result.mismatches,
    [],
    "a matching row with status:done must still satisfy membership — the function reads no status column at all",
  );
});

test("AC3: actual absent from every declared row -> exactly ONE finding naming the full declared set + actual", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    [
      "| lane | feature id |",
      "|---|---|",
      "| 0 | source-list-mock |",
      "| 1 | source-list-contract-docs |",
    ].join("\n"),
  );
  await writeHandoff(ws, "source-list-mock-contract");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.equal(
    result.mismatches.length,
    1,
    "absence from every declared row must produce EXACTLY ONE finding for the whole check, never one per non-matching row",
  );
  const [finding] = result.mismatches;
  assert.equal(finding.actual, "source-list-mock-contract");
  assert.deepEqual(
    finding.declaredFeatureIds,
    ["source-list-mock", "source-list-contract-docs"],
    "the single finding must name the FULL declared set",
  );
});

test("AC3: five declared rows, none matching, still yields mismatches.length === 1", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    [
      "| feature id |",
      "|---|",
      "| lane-a |",
      "| lane-b |",
      "| lane-c |",
      "| lane-d |",
      "| lane-e |",
    ].join("\n"),
  );
  await writeHandoff(ws, "lane-z-not-declared-anywhere");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.mismatches.length, 1, "count must be asserted, not just presence");
  assert.equal(result.mismatches[0].declaredFeatureIds.length, 5);
});

test("AC4: missing .current/feature-split.md degrades to compared:false + reason", () => {
  const ws = mkWs();
  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, false);
  assert.equal(typeof result.reason, "string");
  assert.ok(result.reason.length > 0);
  assert.deepEqual(result.mismatches, []);
});

test("AC4: unrecognizable column (no feature id / active_feature header) degrades honestly", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| lane | owner |", "|---|---|", "| 0 | alice |", "| 1 | bob |"].join("\n"),
  );
  await writeHandoff(ws, "whatever-feature");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, false, "no recognizable feature-identity column must never fabricate a verdict");
  assert.equal(typeof result.reason, "string");
  assert.deepEqual(result.mismatches, []);
});

test("AC4: unparseable handoff.md (malformed YAML frontmatter) degrades to compared:false, never throws", () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| feature id |", "|---|", "| e115-join-precondition-check |"].join("\n"),
  );
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    "---\nactive_feature: [unterminated\n---\n# Handoff State\n",
  );

  let result;
  assert.doesNotThrow(() => {
    result = checkDeclaredVsActualLaneIdentity(ws);
  }, "an unparseable handoff must never throw out of checkDeclaredVsActualLaneIdentity");
  assert.equal(result.compared, false);
  assert.equal(typeof result.reason, "string");
  assert.deepEqual(result.mismatches, []);
});

test("AC4: parseable handoff with no active_feature recorded degrades honestly", () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| feature id |", "|---|", "| some-feature |"].join("\n"),
  );
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    '---\nstatus: "In_Progress"\n---\n# Handoff State\n',
  );

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, false);
  assert.equal(typeof result.reason, "string");
});

test("AC5: exported function signatures (emitted .d.ts) take no second workspace-path argument", () => {
  assert.match(
    DTS,
    /export declare function checkLaneAncestry\(branches: string\[\], repoRoot: string, ref: string\): LaneAncestryResult\[\];/,
    "checkLaneAncestry must take exactly (branches, repoRoot, ref) — no additional workspace-path arg",
  );
  assert.match(
    DTS,
    /export declare function checkDeclaredVsActualLaneIdentity\(repoRoot: string\): LaneIdentityCheckResult;/,
    "checkDeclaredVsActualLaneIdentity must take exactly (repoRoot) — no additional workspace-path arg",
  );
  assert.match(
    DTS,
    /export declare function renderJoinPreconditionReport\(\s*ancestry: LaneAncestryResult\[\],\s*identity: LaneIdentityCheckResult,?\s*\): string;/,
    "renderJoinPreconditionReport must take only the two result objects — no path argument at all",
  );
});

test("AC5: no read/exec call in tools/join-precondition.ts is parameterized outside repoRoot / repoRoot/.current/**", () => {
  const readSites = [...SOURCE.matchAll(/fs\.readFileSync\(([^)]*)\)/g)].map((m) => m[1]);
  const execSites = [...SOURCE.matchAll(/execFileSync\(([^)]*(?:\([^)]*\)[^)]*)*)\)/g)].map(
    (m) => m[1],
  );
  assert.ok(readSites.length > 0, "sanity: source must contain at least one readFileSync call to check");
  for (const site of readSites) {
    assert.match(
      site,
      /splitPath|repoRoot/,
      `fs.readFileSync call must be anchored to repoRoot/.current path, got: ${site}`,
    );
  }
  for (const site of execSites) {
    assert.match(site, /repoRoot/, `execFileSync call must pin cwd to repoRoot, got: ${site}`);
  }
  assert.doesNotMatch(SOURCE, /workspacePath\d|otherRoot|siblingRoot|laneRoot/);
});

test("AC9: a **feature id** (bold-decorated) header is recognized, not degraded to compared:false", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| lane | **feature id** |", "|---|---|", "| 0 | e115-join-precondition-check |"].join(
      "\n",
    ),
  );
  await writeHandoff(ws, "e115-join-precondition-check");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(
    result.compared,
    true,
    "a markdown-decorated header must still be recognized as the feature-identity column",
  );
  assert.deepEqual(result.mismatches, []);
});

test("AC9: a backtick-quoted declared value normalizes before matching (no false mismatch)", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| feature id |", "|---|", "| `e115-join-precondition-check` |"].join("\n"),
  );
  await writeHandoff(ws, "e115-join-precondition-check");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.deepEqual(
    result.mismatches,
    [],
    "a backtick-decorated declared value equal to actual after stripping must NOT be reported as a mismatch",
  );
});

test("AC9: an internal underscore in a feature id round-trips unchanged (only leading/trailing decoration is stripped)", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| feature id |", "|---|", "| e115_join |", "| other-lane |"].join("\n"),
  );
  await writeHandoff(ws, "e115_join");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.deepEqual(
    result.mismatches,
    [],
    "an internal underscore is not decoration and must survive the strip unchanged so it still matches actual",
  );
});

test("AC9: internal underscore mismatch is still correctly reported (strip does not over-normalize into a false match)", async () => {
  const ws = mkWs();
  writeSplit(ws, ["| feature id |", "|---|", "| e115_join |"].join("\n"));
  await writeHandoff(ws, "e115-totally-different");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.equal(result.mismatches.length, 1);
  assert.deepEqual(result.mismatches[0].declaredFeatureIds, ["e115_join"]);
});

test("AC9: a decoration-only cell (e.g. '***') is dropped, never becomes an empty declared member", async () => {
  const ws = mkWs();
  writeSplit(
    ws,
    ["| feature id |", "|---|", "| *** |", "| e115-join-precondition-check |"].join("\n"),
  );
  await writeHandoff(ws, "e115-join-precondition-check");

  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(result.compared, true);
  assert.deepEqual(
    result.mismatches,
    [],
    "the decoration-only row must not pollute the declared set, and the real matching row must still satisfy membership",
  );
});

test("AC9: a Split Table whose ONLY rows are decoration-only cells degrades honestly (compared:false), never an empty-set fabricated verdict", () => {
  const ws = mkWs();
  writeSplit(ws, ["| feature id |", "|---|", "| *** |", "| ``` |"].join("\n"));
  const result = checkDeclaredVsActualLaneIdentity(ws);
  assert.equal(
    result.compared,
    false,
    "a declared set that collapses to nothing after stripping must degrade honestly, not fabricate a verdict",
  );
  assert.deepEqual(result.mismatches, []);
});
