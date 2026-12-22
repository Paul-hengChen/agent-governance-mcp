#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..", "..", "..");

const EXEC_OPTS = {
  cwd: root,
  encoding: "utf-8",
  stdio: ["ignore", "pipe", "pipe"],
  maxBuffer: 32 * 1024 * 1024,
};

function git(args) {
  return execFileSync("git", args, EXEC_OPTS).trim();
}

const argv = process.argv.slice(2);
const ciCheck = argv.includes("--ci-check");
const ciCheckStrict = argv.includes("--strict");
const shaFlagIdx = argv.indexOf("--sha");
let shaOverride;
if (shaFlagIdx !== -1) {
  const shaValue = argv[shaFlagIdx + 1];
  if (shaValue === undefined || shaValue.startsWith("--")) {
    console.error(
      `check:release — --sha requires a value (got ${JSON.stringify(shaValue ?? null)}) — refusing to silently fall back to HEAD`
    );
    process.exit(1);
  }
  shaOverride = shaValue;
}

function resolveShaOverride(value) {
  const unresolved = (why) => {
    console.error(
      `FAIL: CI ground-truth — --sha ${JSON.stringify(value)} could not be resolved to a commit in this checkout (${why}) — refusing to report a verdict for an unidentified commit`
    );
    console.error(`check:release — CI-CHECK FAILED (${String(value).slice(0, 12)})`);
    process.exit(1);
  };
  if (value === "" || value.startsWith("-")) {
    unresolved("not a commit id");
  }
  try {
    return git(["rev-parse", "--verify", "--quiet", `${value}^{commit}`]);
  } catch {
    unresolved("git rev-parse --verify found no such commit");
  }
}

const failedChecks = [];

function runCheck(name, fn) {
  const fails = [];
  try {
    fn(fails);
  } catch (err) {
    fails.push(`FAIL: ${name} — unexpected error: ${err?.message ?? err}`);
  }
  if (fails.length === 0) {
    console.log(`OK: ${name}`);
  } else {
    for (const line of fails) console.error(line);
    failedChecks.push(name);
  }
}

if (ciCheck) {
  const sha = shaOverride !== undefined ? resolveShaOverride(shaOverride) : git(["rev-parse", "HEAD"]);
  console.log(
    `check:release — CI-only check (${ciCheckStrict ? "strict" : "lenient"}) for ${sha.slice(0, 12)}`
  );
  runCheck("CI ground-truth", (fails) => {
    evaluateCIGroundTruth({ sha, strict: ciCheckStrict, fails, byCommit: shaOverride !== undefined });
  });
  if (failedChecks.length === 0) {
    console.log(`check:release — CI-CHECK PASSED (${sha.slice(0, 12)})`);
    process.exit(0);
  } else {
    console.error(`check:release — CI-CHECK FAILED (${sha.slice(0, 12)})`);
    process.exit(1);
  }
}

const rawArg = argv[0];
const version = rawArg
  ? rawArg.replace(/^v/, "")
  : JSON.parse(readFileSync(path.join(root, "package.json"), "utf-8")).version;

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(
    `check:release — invalid target version ${JSON.stringify(rawArg ?? version)} (expected vX.Y.Z)`
  );
  process.exit(1);
}

console.log(`check:release — target version v${version}`);

const LANE_SEGMENT_RE_SRC = "(?!(?:archive|history)\\/)[A-Za-z0-9_][A-Za-z0-9_-]*";
const BOOKKEEPING_PATH_RES = [
  /^\.current\/handoff\.md$/,
  /^\.current\/[^/]+\.jsonl$/,
  /^tasks\.md$/,
  new RegExp(`^\\.current\\/${LANE_SEGMENT_RE_SRC}\\/handoff\\.md$`),
  new RegExp(`^\\.current\\/${LANE_SEGMENT_RE_SRC}\\/[^/]+\\.jsonl$`),
  /^\.current\/_primary\/tasks\.md$/,
  new RegExp(`^\\.current\\/${LANE_SEGMENT_RE_SRC}\\/tasks\\.md$`),
];

function isBookkeepingPath(p) {
  return BOOKKEEPING_PATH_RES.some((re) => re.test(p));
}

runCheck("tag-at-HEAD", (fails) => {
  const tag = `v${version}`;
  let tagSha;
  try {
    git(["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`]);
    tagSha = git(["rev-list", "-n", "1", tag]);
  } catch {
    fails.push(`FAIL: tag ${tag} does not exist`);
    return;
  }
  const headSha = git(["rev-parse", "HEAD"]);
  if (tagSha === headSha) {
    return;
  }

  const pointsAtHeadFail = `FAIL: tag ${tag} (${tagSha}) does not point at HEAD (${headSha})`;

  let isAncestor = false;
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", tagSha, headSha], EXEC_OPTS);
    isAncestor = true;
  } catch {
    isAncestor = false;
  }
  if (!isAncestor) {
    fails.push(pointsAtHeadFail);
    return;
  }

  let commits;
  try {
    commits = git(["rev-list", `${tagSha}..${headSha}`])
      .split("\n")
      .filter(Boolean);
  } catch (err) {
    fails.push(`${pointsAtHeadFail} — could not enumerate commits in range: ${err?.message ?? err}`);
    return;
  }

  if (commits.length === 0) {
    fails.push(
      `${pointsAtHeadFail} — git rev-list enumerated no commits in ${tag}..HEAD — refusing to tolerate an empty range`
    );
    return;
  }

  const offenders = [];
  for (const sha of commits) {
    let files;
    try {
      files = git(["diff-tree", "-m", "--no-commit-id", "--name-only", "-r", sha])
        .split("\n")
        .filter(Boolean);
    } catch (err) {
      offenders.push(`${sha} (could not list changed paths: ${err?.message ?? err})`);
      continue;
    }
    if (files.length === 0) {
      offenders.push(
        `${sha.slice(0, 12)} lists no changed paths (an empty commit cannot be judged bookkeeping-only)`
      );
      continue;
    }
    const badPaths = [...new Set(files.filter((f) => !isBookkeepingPath(f)))];
    if (badPaths.length > 0) {
      offenders.push(`${sha.slice(0, 12)} touches ${badPaths.join(", ")}`);
    }
  }

  if (offenders.length > 0) {
    fails.push(
      `${pointsAtHeadFail} — ${offenders.length} of ${commits.length} commit(s) in range touch non-bookkeeping paths: ${offenders.join("; ")}`
    );
    return;
  }

  console.log(
    `NOTE: tag-at-HEAD — tolerated ${commits.length} governance-bookkeeping commit(s) ahead of tag ${tag} (${tagSha.slice(0, 12)}..${headSha.slice(0, 12)})`
  );
});

runCheck("pushed-to-origin", (fails) => {
  try {
    execFileSync("git", ["fetch", "origin"], EXEC_OPTS);
  } catch (err) {
    const detail = (err?.stderr ? String(err.stderr).trim() : "") || err?.message || String(err);
    fails.push(`FAIL: could not verify against origin: ${detail}`);
    return;
  }
  let upstreamRef;
  try {
    upstreamRef = git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
  } catch {
    fails.push("FAIL: no upstream tracking branch configured");
    return;
  }
  const headSha = git(["rev-parse", "HEAD"]);
  const upstreamSha = git(["rev-parse", "@{u}"]);
  if (headSha !== upstreamSha) {
    fails.push(
      `FAIL: HEAD (${headSha}) != upstream ${upstreamRef} (${upstreamSha}) — local commits not pushed`
    );
  }
});

runCheck("check-version", (fails) => {
  const res = spawnSync(process.execPath, [path.join(root, "scripts", "check-version.mjs")], {
    cwd: root,
    encoding: "utf-8",
  });
  if (res.status !== 0) {
    const stderr =
      (res.stderr || "").trim() || (res.error ? String(res.error.message) : "(no stderr)");
    fails.push(`FAIL: check-version.mjs failed: ${stderr}`);
  }
});

runCheck("CHANGELOG entry", (fails) => {
  let changelog;
  try {
    changelog = readFileSync(path.join(root, "CHANGELOG.md"), "utf-8");
  } catch {
    fails.push(`FAIL: CHANGELOG.md has no entry for v${version}`);
    return;
  }
  const escaped = version.replace(/\./g, "\\.");
  if (!new RegExp(`^##\\s+\\[${escaped}\\]`, "m").test(changelog)) {
    fails.push(`FAIL: CHANGELOG.md has no entry for v${version}`);
  }
});

runCheck("dist committed+parity", (fails) => {
  const porcelain = git(["status", "--porcelain", "--", "dist/"]);
  if (porcelain !== "") {
    fails.push("FAIL: dist/ has uncommitted changes — rebuild and commit before releasing");
  }

  let committedDist;
  try {
    committedDist = execFileSync("git", ["show", "HEAD:dist/index.js"], EXEC_OPTS);
  } catch {
    fails.push("FAIL: dist/index.js not found at HEAD — was it committed?");
    return;
  }
  const dm = committedDist.match(/name:\s*"agent-governance-mcp",\s*version:\s*"([^"]+)"/);
  if (!dm) {
    fails.push("FAIL: could not find Server() version literal in committed dist/index.js");
  } else if (dm[1] !== version) {
    fails.push(`FAIL: committed dist/index.js version (${dm[1]}) != target v${version}`);
  }
});

function evaluateCIGroundTruth({ sha: releaseSha, strict, fails, byCommit = false }) {
  const warn = (reason) => {
    if (strict) {
      fails.push(
        `FAIL: CI ground-truth — ${reason} — refusing to proceed under the strict pre-tag gate (no graceful degradation here: an unresolved CI status is not consent to publish an immutable tag)`
      );
      return;
    }
    console.log(`WARN: CI ground-truth — ${reason}; continuing without CI verification (graceful degradation, E14)`);
  };

  const POLL_INTERVAL_SECONDS = 20;
  const DEFAULT_WAIT_SECONDS = 480;
  const rawBudget = process.env.AGC_VERIFY_CI_WAIT_SECONDS;
  const parsedBudget = rawBudget === undefined || rawBudget === "" ? NaN : Number(rawBudget);
  const waitBudgetSeconds =
    Number.isFinite(parsedBudget) && parsedBudget >= 0 ? parsedBudget : DEFAULT_WAIT_SECONDS;

  function deriveCIBranch() {
    let current;
    try {
      current = git(["rev-parse", "--abbrev-ref", "HEAD"]);
    } catch {
      warn("could not determine the current branch (git rev-parse --abbrev-ref HEAD failed)");
      return null;
    }
    if (current === "" || current === "HEAD") {
      warn("detached HEAD — no branch to query CI runs for");
      return null;
    }

    let upstream = "";
    try {
      upstream = git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"]);
    } catch {
      upstream = "";
    }

    let branch = current;
    let label = current;
    if (upstream !== "") {
      let remote = "";
      try {
        remote = git(["config", "--get", `branch.${current}.remote`]);
      } catch {
        remote = "";
      }
      if (remote === ".") {
        branch = upstream;
      } else if (remote !== "" && upstream.startsWith(`${remote}/`)) {
        branch = upstream.slice(remote.length + 1);
      } else {
        const slash = upstream.indexOf("/");
        branch = slash === -1 ? upstream : upstream.slice(slash + 1);
      }
      label = upstream;
    }

    if (branch === "" || branch.startsWith("-")) {
      warn(`could not derive a usable branch name for the CI query (got ${JSON.stringify(branch)})`);
      return null;
    }
    return { branch, label };
  }

  let ciBranch;
  let ciBranchLabel;
  if (!byCommit) {
    const derived = deriveCIBranch();
    if (derived === null) return;
    ({ branch: ciBranch, label: ciBranchLabel } = derived);
  }

  function listCompletedRuns() {
    const scope = byCommit ? ["--commit", releaseSha] : ["--branch", ciBranch];
    return spawnSync(
      "gh",
      [
        "run",
        "list",
        ...scope,
        "--workflow",
        "CI",
        "--status",
        "completed",
        "--limit",
        "10",
        "--json",
        byCommit ? "conclusion,headSha,headBranch,url,updatedAt" : "conclusion,headSha,url,updatedAt",
      ],
      { cwd: root, encoding: "utf-8" }
    );
  }

  function sleepSync(ms) {
    if (ms <= 0) return;
    const view = new Int32Array(new SharedArrayBuffer(4));
    Atomics.wait(view, 0, 0, ms);
  }

  const deadline = Date.now() + waitBudgetSeconds * 1000;

  for (;;) {
    const res = listCompletedRuns();

    if (res.error) {
      warn(`gh CLI unavailable (${res.error.code ?? res.error.message})`);
      return;
    }
    if (res.status !== 0) {
      const detail = (res.stderr || "").trim().split("\n")[0] || `gh exited ${res.status}`;
      warn(`gh run list failed: ${detail}`);
      return;
    }

    let runs;
    try {
      runs = JSON.parse(res.stdout);
    } catch {
      warn("could not parse gh run list output");
      return;
    }
    if (byCommit) {
      if (!Array.isArray(runs)) {
        warn("could not parse gh run list output");
        return;
      }
    } else if (!Array.isArray(runs)) {
      warn(`no completed CI runs found on ${ciBranchLabel}`);
      return;
    }
    const emptyBranchList = !byCommit && runs.length === 0;

    const matched = runs.find((r) => r.headSha === releaseSha);
    if (matched) {
      const { conclusion, headSha, url } = matched;
      if (conclusion !== "success") {
        fails.push(
          byCommit
            ? `FAIL: CI ground-truth — latest completed CI run for ${releaseSha.slice(0, 12)} (branch ${matched.headBranch ?? "unknown"}) concluded "${conclusion}" — ${url ?? "no url"}`
            : `FAIL: latest completed CI run on ${ciBranch} concluded "${conclusion}" (head ${String(headSha).slice(0, 12)}) — ${url ?? "no url"}`
        );
      }
      return;
    }

    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      if (byCommit) {
        fails.push(
          `FAIL: CI ground-truth — no completed CI run for ${releaseSha.slice(0, 12)} found on any branch within the ${waitBudgetSeconds}s poll budget (gh run list --commit) — cannot verify this commit`
        );
        return;
      }
      if (emptyBranchList) {
        warn(`no completed CI runs found on ${ciBranchLabel}`);
        return;
      }
      warn(
        `this commit's CI has not completed yet (head ${releaseSha.slice(0, 12)} not found among the last ${runs.length} completed run(s) on ${ciBranch})`
      );
      return;
    }

    const sleepMs = Math.min(POLL_INTERVAL_SECONDS * 1000, remainingMs);
    console.log(
      emptyBranchList
        ? `check:release — CI ground-truth: no completed CI runs on ${ciBranchLabel} yet; polling again in ${Math.round(sleepMs / 1000)}s (~${Math.round(remainingMs / 1000)}s left in budget)`
        : `check:release — CI ground-truth: head ${releaseSha.slice(0, 12)} not found among the last ${runs.length} completed run(s) yet; polling again in ${Math.round(sleepMs / 1000)}s (~${Math.round(remainingMs / 1000)}s left in budget)`
    );
    sleepSync(sleepMs);
  }
}

runCheck("CI ground-truth", (fails) => {
  let releaseSha;
  try {
    git(["rev-parse", "--verify", "--quiet", `refs/tags/v${version}`]);
    releaseSha = git(["rev-list", "-n", "1", `v${version}`]);
  } catch {
    releaseSha = git(["rev-parse", "HEAD"]);
  }
  evaluateCIGroundTruth({ sha: releaseSha, strict: false, fails });
});

if (failedChecks.length === 0) {
  console.log(`check:release — ALL CHECKS PASSED (v${version})`);
} else {
  console.error(`check:release — FAILED (${failedChecks.length} check(s) failed)`);
  process.exit(1);
}
