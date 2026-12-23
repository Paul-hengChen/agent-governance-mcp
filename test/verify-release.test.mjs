import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync, execFileSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const SKILL_SCRIPTS = path.join(".claude", "skills", "agc-release-engineer", "scripts");
const VERIFY_PATH = path.join(ROOT, SKILL_SCRIPTS, "verify-release.mjs");
const REAL_VERIFY_SCRIPT = fs.existsSync(VERIFY_PATH) ? fs.readFileSync(VERIFY_PATH, "utf-8") : "";
const REAL_CHECK_VERSION_SCRIPT = fs.readFileSync(
  path.join(ROOT, "scripts", "check-version.mjs"),
  "utf-8",
);

const assertFixtureShape = () => assert.ok(
  REAL_VERIFY_SCRIPT.includes('name:\\s*"agent-governance-mcp",\\s*version:\\s*"([^"]+)"'),
  `fixture assumes verify-release.mjs's committed-dist Server() literal regex at ${VERIFY_PATH}; update fixtures if this changes`,
);

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "QA Fixture",
  GIT_AUTHOR_EMAIL: "qa-fixture@example.com",
  GIT_COMMITTER_NAME: "QA Fixture",
  GIT_COMMITTER_EMAIL: "qa-fixture@example.com",
  GIT_CONFIG_NOSYSTEM: "1",
};

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf-8", env: GIT_ENV }).trim();
}

function writeFixtureFiles(root, { version, indexVersion, distVersion, distContent, changelog }) {
  assertFixtureShape();
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(root, SKILL_SCRIPTS), { recursive: true });
  fs.writeFileSync(path.join(root, SKILL_SCRIPTS, "verify-release.mjs"), REAL_VERIFY_SCRIPT);
  fs.writeFileSync(path.join(root, "scripts", "check-version.mjs"), REAL_CHECK_VERSION_SCRIPT);
  fs.writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({ name: "agent-governance-mcp", version }, null, 2),
  );
  fs.writeFileSync(
    path.join(root, "index.ts"),
    `new Server({ name: "agent-governance-mcp", version: "${indexVersion}" });\n`,
  );
  if (changelog !== null) {
    fs.writeFileSync(path.join(root, "CHANGELOG.md"), changelog);
  }
  if (distContent !== null) {
    fs.mkdirSync(path.join(root, "dist"), { recursive: true });
    fs.writeFileSync(
      path.join(root, "dist", "index.js"),
      distContent ??
        `new Server({ name: "agent-governance-mcp", version: "${distVersion ?? version}" });\n`,
    );
  }
}

function defaultChangelog(version) {
  return `# Changelog\n\n## [${version}] - 2026-01-01\n### Added\n- fixture entry\n`;
}

function mkFixtureRepo({
  version = "1.0.0",
  indexVersion = version,
  distVersion = version,
  distContent = undefined,
  changelog = defaultChangelog(version),
  tag = "at-head",
  origin = "pushed",
  distUncommitted = false,
} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "verify-release-"));
  const remote = fs.mkdtempSync(path.join(os.tmpdir(), "verify-release-remote-"));

  git(["init", "-q"], root);
  git(["checkout", "-q", "-b", "main"], root);
  git(["config", "commit.gpgsign", "false"], root);

  writeFixtureFiles(root, { version, indexVersion, distVersion, distContent, changelog });
  git(["add", "-A"], root);
  git(["commit", "-q", "-m", "init"], root);

  const firstCommitSha = git(["rev-parse", "HEAD"], root);

  if (origin !== "none") {
    git(["init", "-q", "--bare"], remote);
    const originUrl = origin === "unreachable" ? path.join(remote, "does-not-exist") : remote;
    git(["remote", "add", "origin", originUrl], root);
  }

  if (origin === "pushed") {
    git(["push", "-q", "-u", "origin", "main"], root);
  } else if (origin === "not-pushed") {
    git(["push", "-q", "-u", "origin", "main"], root);
    fs.writeFileSync(path.join(root, "NOTES.md"), "local-only change\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "local only"], root);
  }

  if (tag === "behind-head") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, "src"), { recursive: true });
    fs.writeFileSync(path.join(root, "src", "real-change.js"), "// real change after tag\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "after tag: real change"], root);
  } else if (tag === "behind-head-bookkeeping") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "handoff.md"), "status: PASS\n");
    fs.writeFileSync(path.join(root, ".current", "metrics.jsonl"), "{}\n");
    fs.writeFileSync(path.join(root, "tasks.md"), "- [x] done\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping"], root);
  } else if (tag === "behind-head-bookkeeping-delete") {
    fs.mkdirSync(path.join(root, ".current"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "telemetry.jsonl"), "{}\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "add telemetry sidecar"], root);
    git(["tag", `v${version}`], root);
    git(["rm", "-q", ".current/telemetry.jsonl"], root);
    git(["commit", "-q", "-m", "chore(governance): drop stale telemetry sidecar"], root);
  } else if (tag === "behind-head-bookkeeping-lane") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "_primary"), { recursive: true });
    fs.mkdirSync(path.join(root, ".current", "e174a"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "_primary", "handoff.md"), "status: PASS\n");
    fs.writeFileSync(path.join(root, ".current", "_primary", "telemetry.jsonl"), "{}\n");
    fs.writeFileSync(path.join(root, ".current", "e174a", "dispatch.jsonl"), "{}\n");
    fs.writeFileSync(path.join(root, ".current", "e174a", "usage.jsonl"), "{}\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (lane-scoped)"], root);
  } else if (tag === "behind-head-bookkeeping-archived-lane") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "archived"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "archived", "handoff.md"), "status: PASS\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (archived lane)"], root);
  } else if (tag === "behind-head-bookkeeping-tasks-primary") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "_primary"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "_primary", "tasks.md"), "- [x] done\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (_primary tasks.md)"], root);
  } else if (tag === "behind-head-bookkeeping-tasks-lane") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "e126x"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "e126x", "tasks.md"), "- [x] done\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (lane tasks.md)"], root);
  } else if (tag === "behind-head-bookkeeping-archive-dir") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "archive", "2026-01", "e001"), { recursive: true });
    fs.writeFileSync(
      path.join(root, ".current", "archive", "2026-01", "e001", "handoff.md"),
      "status: PASS\n",
    );
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (archive dir)"], root);
  } else if (tag === "behind-head-bookkeeping-history-dir") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "history", "2026-01", "e001"), { recursive: true });
    fs.writeFileSync(
      path.join(root, ".current", "history", "2026-01", "e001", "handoff.md"),
      "status: PASS\n",
    );
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (history dir)"], root);
  } else if (tag === "behind-head-a1-nested-lane") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "a", "b"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "a", "b", "handoff.md"), "status: PASS\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (nested path)"], root);
  } else if (tag === "behind-head-a1-dot-lane") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", ".x"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", ".x", "handoff.md"), "status: PASS\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (dot lane)"], root);
  } else if (tag === "behind-head-a1-config") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", ".config.json"), "{}\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (config)"], root);
  } else if (tag === "behind-head-a1-feature-split") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current", "_primary"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "_primary", "feature-split.md"), "# split\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): post-release bookkeeping (feature-split)"], root);
  } else if (tag === "behind-head-nonascii") {
    git(["tag", `v${version}`], root);
    fs.mkdirSync(path.join(root, ".current"), { recursive: true });
    fs.writeFileSync(path.join(root, ".current", "métrics.jsonl"), "{}\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "chore(governance): add metrics sidecar (non-ascii name)"], root);
  } else if (tag === "diverged") {
    git(["checkout", "-q", "-b", "release-branch"], root);
    fs.writeFileSync(path.join(root, "RELEASE-ONLY.md"), "tagged on a side branch\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "release commit on side branch"], root);
    git(["tag", `v${version}`], root);
    git(["checkout", "-q", "main"], root);
    fs.writeFileSync(path.join(root, "MAIN-ONLY.md"), "main moved on without the tag\n");
    git(["add", "-A"], root);
    git(["commit", "-q", "-m", "main diverges"], root);
  } else if (tag === "at-head") {
    git(["tag", `v${version}`], root);
  }

  if (distUncommitted) {
    fs.writeFileSync(
      path.join(root, "dist", "index.js"),
      `new Server({ name: "agent-governance-mcp", version: "${distVersion}" });\n// dirty working-tree edit\n`,
    );
  }

  return { root, remote, firstCommitSha };
}

function runVerify(root, args = []) {
  return spawnSync(
    process.execPath,
    [path.join(root, SKILL_SCRIPTS, "verify-release.mjs"), ...args],
    { cwd: root, encoding: "utf-8" },
  );
}

function mkGhShim(scriptBody) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gh-shim-"));
  const ghPath = path.join(dir, "gh");
  fs.writeFileSync(ghPath, scriptBody);
  fs.chmodSync(ghPath, 0o755);
  return dir;
}

function resolveOnPath(bin) {
  const exts = process.platform === "win32" ? [".exe", ".cmd", ""] : [""];
  const dirs = (process.env.PATH || "").split(path.delimiter);
  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = path.join(dir, bin + ext);
      try {
        fs.accessSync(candidate, fs.constants.X_OK);
        return candidate;
      } catch {
      }
    }
  }
  throw new Error(`resolveOnPath: could not find '${bin}' on PATH=${process.env.PATH}`);
}

let _noGhSystemPathDir;
function noGhSystemPath() {
  if (_noGhSystemPathDir) return _noGhSystemPathDir;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "no-gh-path-"));
  for (const bin of ["git", "cat"]) {
    fs.symlinkSync(resolveOnPath(bin), path.join(dir, bin));
  }
  _noGhSystemPathDir = dir;
  return dir;
}

function runVerifyWithPath(root, pathValue, args = [], extraEnv = {}) {
  return spawnSync(
    process.execPath,
    [path.join(root, SKILL_SCRIPTS, "verify-release.mjs"), ...args],
    { cwd: root, encoding: "utf-8", env: { ...process.env, PATH: pathValue, ...extraEnv } },
  );
}

function ghJsonShim(json) {
  return `#!/bin/sh\ncat <<'EOF'\n${json}\nEOF\n`;
}

function mkGhSequenceShim(jsons) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gh-shim-seq-"));
  const counterPath = path.join(dir, "counter");
  fs.writeFileSync(counterPath, "0");
  jsons.forEach((json, i) => {
    fs.writeFileSync(path.join(dir, `resp-${i}`), json);
  });
  const lastIndex = jsons.length - 1;
  fs.writeFileSync(
    path.join(dir, "gh"),
    `#!/bin/sh\nN=$(cat "${counterPath}")\ncat "${dir}/resp-$N"\nif [ "$N" -lt ${lastIndex} ]; then\n  echo $((N + 1)) > "${counterPath}"\nfi\n`,
  );
  fs.chmodSync(path.join(dir, "gh"), 0o755);
  return dir;
}

function mkGhCallCounterShim(json) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gh-shim-count-"));
  const counterPath = path.join(dir, "calls");
  fs.writeFileSync(counterPath, "0");
  fs.writeFileSync(
    path.join(dir, "gh"),
    `#!/bin/sh\nN=$(cat "${counterPath}")\necho $((N + 1)) > "${counterPath}"\ncat <<'EOF'\n${json}\nEOF\n`,
  );
  fs.chmodSync(path.join(dir, "gh"), 0o755);
  return { dir, counterPath };
}

test("VR-1 (AC1): tag does not exist -> exit non-zero, failure line names the tag and says it does not exist", () => {
  const { root } = mkFixtureRepo({ version: "1.2.3", tag: "none" });
  const result = runVerify(root, ["v1.2.3"]);
  assert.notEqual(result.status, 0, "missing tag must fail the run");
  assert.match(
    result.stderr,
    /FAIL: tag v1\.2\.3 does not exist/,
    "failure line must name the tag and state it does not exist",
  );
});

test("VR-2 (AC2/AC3): tag exists but HEAD moved on with a REAL (non-bookkeeping) commit -> exit non-zero, failure line names both commits, sha, and offending path; no tolerance note fires", () => {
  const { root, firstCommitSha } = mkFixtureRepo({ version: "2.0.0", tag: "behind-head" });
  const headSha = git(["rev-parse", "HEAD"], root);
  assert.notEqual(firstCommitSha, headSha, "sanity: HEAD must have moved past the tagged commit");

  const result = runVerify(root, ["v2.0.0"]);
  assert.notEqual(result.status, 0, "a non-bookkeeping commit after the tag must still fail the run");
  assert.match(
    result.stderr,
    /FAIL: tag v2\.0\.0 \([0-9a-f]+\) does not point at HEAD \([0-9a-f]+\)/,
    "failure line must name both the tag's commit and HEAD's commit",
  );
  assert.ok(result.stderr.includes(firstCommitSha.slice(0, 7)) || result.stderr.includes(firstCommitSha));
  assert.match(
    result.stderr,
    /commit\(s\) in range touch non-bookkeeping paths:.*src\/real-change\.js/,
    "AC3: the FAIL must name the offending path, not just say 'does not point at HEAD'",
  );
  assert.doesNotMatch(
    result.stdout,
    /NOTE: tag-at-HEAD — tolerated/,
    "a real source change must never fire the E141 tolerance note",
  );
});

test("VR-3 (AC3): no upstream tracking branch configured -> exit non-zero, reports 'no upstream tracking branch configured'", () => {
  const { root } = mkFixtureRepo({ version: "3.0.0", tag: "at-head", origin: "no-upstream" });
  const result = runVerify(root, ["v3.0.0"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FAIL: no upstream tracking branch configured/);
});

test("VR-3 (AC3): local commits not pushed -> exit non-zero, reports both SHAs and 'local commits not pushed'", () => {
  const { root } = mkFixtureRepo({ version: "3.0.1", tag: "at-head", origin: "not-pushed" });
  const headSha = git(["rev-parse", "HEAD"], root);
  const upstreamSha = git(["rev-parse", "@{u}"], root);
  assert.notEqual(headSha, upstreamSha, "sanity: HEAD must have diverged from upstream");

  const result = runVerify(root, ["v3.0.1"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /local commits not pushed/);
  assert.ok(result.stderr.includes(headSha), "failure line must name HEAD's SHA");
  assert.ok(result.stderr.includes(upstreamSha), "failure line must name upstream's SHA");
});

test("VR-3 (AC3): git fetch origin failure (unreachable remote) is itself a FAIL, not silently skipped", () => {
  const { root } = mkFixtureRepo({ version: "3.0.2", tag: "at-head", origin: "unreachable" });
  const result = runVerify(root, ["v3.0.2"]);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /FAIL: could not verify against origin:/,
    "an unreachable origin (fetch failure) must be reported as a FAIL, mirroring never silently skipping the push check",
  );
});

test("VR-3 (AC3): no origin remote configured at all -> exit non-zero (fetch fails, no push check silently skipped)", () => {
  const { root } = mkFixtureRepo({ version: "3.0.3", tag: "at-head", origin: "none" });
  const result = runVerify(root, ["v3.0.3"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FAIL: could not verify against origin:/);
});

test("VR-4 (AC4): check-version.mjs failing (package.json/index.ts mismatch) -> non-zero exit, its stderr surfaced verbatim, not re-implemented", () => {
  const { root } = mkFixtureRepo({
    version: "4.0.0",
    indexVersion: "4.0.1",
    tag: "at-head",
    origin: "pushed",
  });
  const result = runVerify(root, ["v4.0.0"]);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /FAIL: check-version\.mjs failed: check:version — version mismatch: package\.json=4\.0\.0 index\.ts=4\.0\.1/,
    "verify-release.mjs must surface check-version.mjs's own stderr verbatim, not a re-derived message",
  );
});

test("VR-5 (AC5): CHANGELOG.md missing entirely -> exit non-zero, failure line names the missing version", () => {
  const { root } = mkFixtureRepo({ version: "5.0.0", changelog: null, tag: "at-head" });
  const result = runVerify(root, ["v5.0.0"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FAIL: CHANGELOG\.md has no entry for v5\.0\.0/);
});

test("VR-5 (AC5): CHANGELOG.md present but has no heading for the target version -> exit non-zero, names the missing version", () => {
  const { root } = mkFixtureRepo({
    version: "5.0.1",
    changelog: "# Changelog\n\n## [4.9.0] - 2025-12-01\n### Added\n- older entry\n",
    tag: "at-head",
  });
  const result = runVerify(root, ["v5.0.1"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FAIL: CHANGELOG\.md has no entry for v5\.0\.1/);
});

test("VR-6 (AC6): dist/ has uncommitted changes -> exit non-zero, says dist must be rebuilt and committed; AC7 sub-check still runs independently and reports OK", () => {
  const { root } = mkFixtureRepo({
    version: "6.0.0",
    distVersion: "6.0.0",
    tag: "at-head",
    distUncommitted: true,
  });
  const porcelain = git(["status", "--porcelain", "--", "dist/"], root);
  assert.notEqual(porcelain, "", "sanity: dist/ must show as dirty in git status");

  const result = runVerify(root, ["v6.0.0"]);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /FAIL: dist\/ has uncommitted changes — rebuild and commit before releasing/,
  );
  assert.ok(
    !result.stderr.includes("committed dist/index.js version"),
    "AC6 failing must not also emit an AC7 mismatch line when the committed artifact itself matches — the two sub-checks are independent",
  );
});

test("VR-7 (AC7): committed dist/index.js at HEAD has a stale version -> exit non-zero, failure line names both versions", () => {
  const { root } = mkFixtureRepo({
    version: "7.0.0",
    distVersion: "6.9.9",
    tag: "at-head",
  });
  const porcelain = git(["status", "--porcelain", "--", "dist/"], root);
  assert.equal(porcelain, "", "sanity: working tree must be clean (isolating this to the AC7 sub-check)");

  const result = runVerify(root, ["v7.0.0"]);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /FAIL: committed dist\/index\.js version \(6\.9\.9\) != target v7\.0\.0/,
  );
  assert.ok(
    !result.stderr.includes("dist/ has uncommitted changes"),
    "a clean working tree must not also trip the AC6 uncommitted-changes line — independent sub-checks",
  );
});

test("VR-7 (AC7): dist/index.js absent at HEAD (never committed) -> exit non-zero, distinct message", () => {
  const { root } = mkFixtureRepo({ version: "7.0.1", distContent: null, tag: "at-head" });
  const result = runVerify(root, ["v7.0.1"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FAIL: dist\/index\.js not found at HEAD — was it committed\?/);
});

test("VR-8 (AC8): all 6 checks report OK -> one OK line per check, final ALL CHECKS PASSED line, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "8.0.0", tag: "at-head", origin: "pushed" });
  const result = runVerify(root, ["v8.0.0"]);
  assert.equal(result.status, 0, `expected exit 0; stderr: ${result.stderr}`);
  for (const name of [
    "tag-at-HEAD",
    "pushed-to-origin",
    "check-version",
    "CHANGELOG entry",
    "dist committed+parity",
    "CI ground-truth",
  ]) {
    assert.match(result.stdout, new RegExp(`OK: ${name.replace(/[+]/g, "\\+")}`), `expected an OK line for '${name}'`);
  }
  assert.match(result.stdout, /check:release — ALL CHECKS PASSED \(v8\.0\.0\)/);
  assert.equal(
    result.stderr,
    "",
    "a fully passing run must not print anything to stderr — Check 6's graceful degradation warns on stdout only (VR-8 pin)",
  );
  assert.match(
    result.stdout,
    /WARN: CI ground-truth —/,
    "sanity: this fixture has no real GitHub remote, so Check 6 is expected to WARN-degrade even on an all-OK run",
  );
});

test("VR-8 (AC8): multi-cause failure surfaces every FAIL in one run (no short-circuit)", () => {
  const { root } = mkFixtureRepo({
    version: "8.1.0",
    tag: "none",
    changelog: null,
    distUncommitted: true,
    origin: "no-upstream",
  });
  const result = runVerify(root, ["v8.1.0"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FAIL: tag v8\.1\.0 does not exist/);
  assert.match(result.stderr, /FAIL: no upstream tracking branch configured/);
  assert.match(result.stderr, /FAIL: CHANGELOG\.md has no entry for v8\.1\.0/);
  assert.match(result.stderr, /FAIL: dist\/ has uncommitted changes — rebuild and commit before releasing/);
  assert.match(result.stdout, /OK: check-version/, "an unrelated passing check must still report OK in the same run");
  assert.match(result.stderr, /check:release — FAILED \(4 check\(s\) failed\)/);
});

test("VR-11 (E14): shimmed gh reports a red completed run AT the release commit -> exit non-zero, FAIL names conclusion+headSha+url, other 5 checks still OK", () => {
  const { root } = mkFixtureRepo({ version: "10.0.0", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "failure",
          headSha: releaseSha,
          url: "https://example.com/actions/runs/2",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ]),
    ),
  );
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.0"]);
  assert.notEqual(result.status, 0, "a red completed CI run at the release commit must FAIL the release self-check");
  const escapedHeadPrefix = releaseSha.slice(0, 12);
  assert.match(
    result.stderr,
    new RegExp(`FAIL: latest completed CI run on main concluded "failure" \\(head ${escapedHeadPrefix}\\) — https://example\\.com/actions/runs/2`),
    "FAIL line must name the conclusion, the (truncated) head SHA of the release commit, and the run URL",
  );
  for (const name of ["tag-at-HEAD", "pushed-to-origin", "check-version", "CHANGELOG entry", "dist committed+parity"]) {
    assert.match(
      result.stdout,
      new RegExp(`OK: ${name.replace(/[+]/g, "\\+")}`),
      `Check 6 failing must not prevent '${name}' from running and reporting OK`,
    );
  }
  assert.match(result.stderr, /check:release — FAILED \(1 check\(s\) failed\)/);
});

test("VR-12 (E14): shimmed gh reports a successful completed run AT the release commit -> OK line, exit 0, no WARN emitted, empty stderr", () => {
  const { root } = mkFixtureRepo({ version: "10.0.1", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "success",
          headSha: releaseSha,
          url: "https://example.com/actions/runs/1",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ]),
    ),
  );
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.1"]);
  assert.equal(result.status, 0, `expected exit 0; stderr: ${result.stderr}`);
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.ok(
    !result.stdout.includes("WARN: CI ground-truth"),
    "a genuinely green completed run at the release commit must not also degrade — WARN is reserved for cannot-obtain-ground-truth paths",
  );
  assert.match(result.stdout, /check:release — ALL CHECKS PASSED \(v10\.0\.1\)/);
  assert.equal(result.stderr, "", "a fully passing run (including a real green Check 6) must not print to stderr");
});

test("VR-17 (E78): shimmed gh reports a green completed run at a DIFFERENT commit -> WARN (stale-green, v3.102.2 regression), never OK, exit 0, empty stderr", () => {
  const { root } = mkFixtureRepo({ version: "10.0.6", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const otherSha = "3333333333333333333333333333333333333333";
  assert.notEqual(otherSha, releaseSha, "sanity: the shimmed run's headSha must differ from the release commit");
  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "success",
          headSha: otherSha,
          url: "https://example.com/actions/runs/3",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ]),
    ),
  );
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.6"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `a stale green run from a different commit must never fail the release; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    new RegExp(`WARN: CI ground-truth — this commit's CI has not completed yet \\(head ${releaseSha.slice(0, 12)} not found among the last 1 completed run\\(s\\) on main\\); continuing without CI verification \\(graceful degradation, E14\\)`),
    "a green run at an unrelated commit must degrade via WARN, naming THIS commit's head, not be accepted as ground truth",
  );
  assert.match(result.stdout, /OK: CI ground-truth/, "the check itself still reports OK — WARN is a degradation, not a failure");
  assert.equal(result.stderr, "", "a WARN-only degradation must not print to stderr");
});

test("VR-18 (E78): shimmed gh reports a red completed run at a DIFFERENT commit -> WARN, does not block, exit 0, empty stderr", () => {
  const { root } = mkFixtureRepo({ version: "10.0.7", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const otherSha = "4444444444444444444444444444444444444444";
  assert.notEqual(otherSha, releaseSha, "sanity: the shimmed run's headSha must differ from the release commit");
  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "failure",
          headSha: otherSha,
          url: "https://example.com/actions/runs/4",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ]),
    ),
  );
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.7"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `a red run belonging to an unrelated commit must never fail THIS release; stderr: ${result.stderr}`);
  assert.match(result.stdout, /WARN: CI ground-truth — this commit's CI has not completed yet/, "an unrelated commit's red run degrades exactly like any other cannot-obtain-ground-truth path");
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.equal(result.stderr, "");
});

test("VR-19 (E78): a matching red run found deep in the 10-run window (position 8 of 10) still FAILs", () => {
  const { root } = mkFixtureRepo({ version: "10.0.8", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const decoys = Array.from({ length: 7 }, (_, i) => ({
    conclusion: "success",
    headSha: `${i}`.repeat(40),
    url: `https://example.com/actions/runs/decoy-${i}`,
    updatedAt: "2026-01-01T00:00:00Z",
  }));
  const runs = [
    ...decoys,
    {
      conclusion: "failure",
      headSha: releaseSha,
      url: "https://example.com/actions/runs/deep",
      updatedAt: "2026-01-01T00:00:00Z",
    },
    { conclusion: "success", headSha: "8".repeat(40), url: "https://example.com/actions/runs/decoy-8", updatedAt: "2026-01-01T00:00:00Z" },
    { conclusion: "success", headSha: "9".repeat(40), url: "https://example.com/actions/runs/decoy-9", updatedAt: "2026-01-01T00:00:00Z" },
  ];
  assert.equal(runs.length, 10, "sanity: exactly 10 runs, matching --limit 10");
  assert.equal(runs.indexOf(runs.find((r) => r.headSha === releaseSha)), 7, "sanity: the matching run sits at index 7 (position 8 of 10), not runs[0]");
  const shimDir = mkGhShim(ghJsonShim(JSON.stringify(runs)));
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.8"]);
  assert.notEqual(result.status, 0, "a matching red run buried in the window must still FAIL, proving runs[0] alone is not what's checked");
  assert.match(result.stderr, /FAIL: latest completed CI run on main concluded "failure"/);
  assert.match(result.stderr, /check:release — FAILED \(1 check\(s\) failed\)/);
});

test("VR-20 (E80): sha absent on the first gh call, present+success on a later call -> OK, no WARN, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.9", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const notFoundJson = JSON.stringify([
    {
      conclusion: "success",
      headSha: "5".repeat(40),
      url: "https://example.com/actions/runs/decoy-first-call",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ]);
  const foundJson = JSON.stringify([
    {
      conclusion: "success",
      headSha: releaseSha,
      url: "https://example.com/actions/runs/found-second-call",
      updatedAt: "2026-01-01T00:00:05Z",
    },
  ]);
  const shimDir = mkGhSequenceShim([notFoundJson, foundJson]);
  const start = Date.now();
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.9"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "5",
  });
  const elapsedMs = Date.now() - start;
  assert.equal(result.status, 0, `expected exit 0; stderr: ${result.stderr}`);
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.ok(
    !result.stdout.includes("WARN: CI ground-truth"),
    "a sha that resolves before the budget expires must report a genuine OK, never a WARN",
  );
  assert.match(result.stdout, /check:release — ALL CHECKS PASSED \(v10\.0\.9\)/);
  assert.equal(result.stderr, "", "a run that resolves mid-poll must not print to stderr");
  assert.ok(elapsedMs < 15000, `poll-then-resolve must complete well within the 5s budget + overhead; took ${elapsedMs}ms`);
});

test("VR-21 (E80): poll budget expires with the sha still absent -> byte-identical pre-E80 WARN text, check green, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.10", tag: "at-head", origin: "pushed" });
  const releaseSha = git(["rev-parse", "HEAD"], root);
  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "success",
          headSha: "6".repeat(40),
          url: "https://example.com/actions/runs/decoy-never-matches",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ]),
    ),
  );
  const start = Date.now();
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.10"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "2",
  });
  const elapsedMs = Date.now() - start;
  assert.equal(result.status, 0, `budget expiry must never fail the release; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    new RegExp(`WARN: CI ground-truth — this commit's CI has not completed yet \\(head ${releaseSha.slice(0, 12)} not found among the last 1 completed run\\(s\\) on main\\); continuing without CI verification \\(graceful degradation, E14\\)`),
    "budget expiry must emit the SAME WARN text as the pre-E80 immediate-miss branch — E78's contract preserved, not inverted, and no new FAIL mode",
  );
  assert.match(result.stdout, /OK: CI ground-truth/, "the check itself still reports OK — budget expiry is a degradation, not a failure");
  assert.equal(result.stderr, "", "a WARN-only degradation must not print to stderr");
  assert.ok(elapsedMs >= 2000, "the poll must actually have waited out the 2s budget, not returned on the first miss");
  assert.ok(elapsedMs < 15000, `budget expiry must not run long past the configured 2s budget; took ${elapsedMs}ms`);
});

test("VR-22 (E80): AGC_VERIFY_CI_WAIT_SECONDS=0 performs exactly one gh call and no wall-clock wait", () => {
  const { root } = mkFixtureRepo({ version: "10.0.11", tag: "at-head", origin: "pushed" });
  const notFoundJson = JSON.stringify([
    {
      conclusion: "success",
      headSha: "7".repeat(40),
      url: "https://example.com/actions/runs/decoy-wait-zero",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ]);
  const { dir: shimDir, counterPath } = mkGhCallCounterShim(notFoundJson);
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.11"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `expected exit 0; stderr: ${result.stderr}`);
  assert.match(result.stdout, /WARN: CI ground-truth — this commit's CI has not completed yet/);
  assert.equal(
    fs.readFileSync(counterPath, "utf-8").trim(),
    "1",
    "wait=0 must call gh exactly once, never enter the poll loop",
  );
});

test("VR-13 (E14 degradation): gh binary not on PATH -> WARN on stdout naming gh unavailability, check still OK, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.2", tag: "at-head", origin: "pushed" });
  const result = runVerifyWithPath(root, noGhSystemPath(), ["v10.0.2"]);
  assert.equal(result.status, 0, `a missing gh binary must never fail the release; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /WARN: CI ground-truth — gh CLI unavailable \(ENOENT\); continuing without CI verification \(graceful degradation, E14\)/,
  );
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.equal(result.stderr, "", "a WARN-only degradation must not print to stderr");
});

test("VR-14 (E14 degradation): gh exits non-zero (API/auth error) -> WARN on stdout with gh's error surfaced, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.3", tag: "at-head", origin: "pushed" });
  const shimDir = mkGhShim(
    "#!/bin/sh\necho 'gh: authentication required, run `gh auth login`' 1>&2\nexit 1\n",
  );
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.3"]);
  assert.equal(result.status, 0, `a gh API/auth error must never fail the release; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /WARN: CI ground-truth — gh run list failed: gh: authentication required, run `gh auth login`; continuing without CI verification \(graceful degradation, E14\)/,
  );
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.equal(result.stderr, "");
});

test("VR-15 (E14 degradation): zero completed CI runs on main -> WARN on stdout, never a FAIL, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.4", tag: "at-head", origin: "pushed" });
  const shimDir = mkGhShim(ghJsonShim("[]"));
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.4"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `zero completed CI runs must never fail the release; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /WARN: CI ground-truth — no completed CI runs found on origin\/main; continuing without CI verification \(graceful degradation, E14\)/,
  );
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.equal(result.stderr, "");
});

test("VR-16 (E14 degradation, bonus): unparseable gh output -> WARN on stdout, never a FAIL, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.5", tag: "at-head", origin: "pushed" });
  const shimDir = mkGhShim("#!/bin/sh\necho 'not json at all'\n");
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.5"]);
  assert.equal(result.status, 0, `unparseable gh output must never fail the release; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /WARN: CI ground-truth — could not parse gh run list output; continuing without CI verification \(graceful degradation, E14\)/,
  );
  assert.match(result.stdout, /OK: CI ground-truth/);
  assert.equal(result.stderr, "");
});

test("VR-SEC-1: no version argument -> defaults to package.json's version, still runs all checks", () => {
  const { root } = mkFixtureRepo({ version: "9.0.0", tag: "at-head" });
  const result = runVerify(root, []);
  assert.equal(result.status, 0, `expected default-version resolution to succeed; stderr: ${result.stderr}`);
  assert.match(result.stdout, /target version v9\.0\.0/);
});

test("VR-SEC-2: empty-string version argument -> falsy CLI arg falls back to package.json's version (same branch as omitted), not a crash or an injection surface", () => {
  const { root } = mkFixtureRepo({ version: "9.0.1", tag: "at-head" });
  const result = runVerify(root, [""]);
  assert.equal(result.status, 0, `expected fallback-to-default to succeed; stderr: ${result.stderr}`);
  assert.match(result.stdout, /target version v9\.0\.1/);
});

test("VR-SEC-3: version argument with shell metacharacters -> rejected by regex validation, never reaches a shell (execFileSync/spawnSync array-argv, no injection)", () => {
  const { root } = mkFixtureRepo({ version: "9.0.2", tag: "at-head" });
  const marker = path.join(root, "INJECTED");
  const result = runVerify(root, [`1.0.0; touch ${marker}`]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /invalid target version/);
  assert.ok(!fs.existsSync(marker), "a shell-metacharacter payload must never execute as a shell command");
});

test("VR-SEC-4: oversized version argument -> rejected by regex validation, exits cleanly without crashing", () => {
  const { root } = mkFixtureRepo({ version: "9.0.3", tag: "at-head" });
  const oversized = "9".repeat(100_000);
  const result = runVerify(root, [oversized]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /invalid target version/);
});

test("VR-23 (AC1, E82): AGC_VERIFY_CI_WAIT_SECONDS unset -> first poll line reports ~480s left in budget, never ~600s", async () => {
  const { root } = mkFixtureRepo({ version: "10.0.12", tag: "at-head", origin: "pushed" });
  const decoyJson = JSON.stringify([
    {
      conclusion: "success",
      headSha: "9".repeat(40),
      url: "https://example.com/actions/runs/decoy-default-budget",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ]);
  const shimDir = mkGhShim(ghJsonShim(decoyJson));
  const env = { ...process.env, PATH: `${shimDir}:${noGhSystemPath()}` };
  delete env.AGC_VERIFY_CI_WAIT_SECONDS;

  const child = spawn(
    process.execPath,
    [path.join(root, SKILL_SCRIPTS, "verify-release.mjs"), "v10.0.12"],
    { cwd: root, env },
  );

  let stdout = "";
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });

  let remainingSeconds;
  try {
    remainingSeconds = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(
          new Error(
            `timed out waiting for the first poll-progress line; stdout so far: ${stdout}; stderr: ${stderr}`,
          ),
        );
      }, 15_000);
      child.stdout.on("data", (chunk) => {
        stdout += chunk;
        const m = stdout.match(/polling again in \d+s \(~(\d+)s left in budget\)/);
        if (m) {
          clearTimeout(timer);
          resolve(Number(m[1]));
        }
      });
      child.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });
  } finally {
    child.kill("SIGKILL");
  }

  assert.ok(
    remainingSeconds >= 470 && remainingSeconds <= 480,
    `expected the default poll budget to be ~480s (the E82 fix), never ~600s (the pre-fix default); observed ~${remainingSeconds}s left after the first gh call`,
  );
});

test("VR-27 (AC2, E141): one post-tag commit touching only .current/handoff.md + .current/*.jsonl + tasks.md -> Check 1 OK with tolerance NOTE, exit 0 (v3.111.0 shape)", () => {
  const { root } = mkFixtureRepo({ version: "3.111.0", tag: "behind-head-bookkeeping" });
  const tagSha = git(["rev-list", "-n", "1", "v3.111.0"], root);
  const headSha = git(["rev-parse", "HEAD"], root);
  assert.notEqual(tagSha, headSha, "sanity: the bookkeeping commit must move HEAD past the tag");
  git(["push", "-q", "origin", "main"], root);

  const result = runVerify(root, ["v3.111.0"]);
  assert.equal(result.status, 0, `bookkeeping-only range must pass; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\) ahead of tag v3\.111\.0/,
    "a tolerated pass must say so explicitly and name the tolerated count",
  );
  assert.match(result.stdout, /OK: tag-at-HEAD/);
  assert.equal(result.stderr, "", "a tolerated pass must not print anything to stderr");
});

test("VR-28 (AC1, E141): tag == HEAD -> plain 'OK: tag-at-HEAD', no tolerance note, byte-identical to pre-E141 behaviour", () => {
  const { root } = mkFixtureRepo({ version: "4.0.0", tag: "at-head" });

  const result = runVerify(root, ["v4.0.0"]);
  assert.equal(result.status, 0, `stderr: ${result.stderr}`);
  assert.match(result.stdout, /^OK: tag-at-HEAD$/m);
  assert.doesNotMatch(
    result.stdout,
    /NOTE: tag-at-HEAD/,
    "the equality path is not the tolerance path — it must never emit the NOTE",
  );
});

test("VR-29 (AC4, E141): tag is NOT an ancestor of HEAD (diverged branch) -> original FAIL preserved, no range enumeration, no tolerance note", () => {
  const { root } = mkFixtureRepo({ version: "5.0.0", tag: "diverged" });
  const tagSha = git(["rev-list", "-n", "1", "v5.0.0"], root);
  const headSha = git(["rev-parse", "HEAD"], root);

  const isAncestor = spawnSync("git", ["merge-base", "--is-ancestor", tagSha, headSha], {
    cwd: root,
  });
  assert.notEqual(isAncestor.status, 0, "sanity: the fixture's tag must NOT be an ancestor of HEAD");

  const result = runVerify(root, ["v5.0.0"]);
  assert.notEqual(result.status, 0, "a non-ancestor tag must still fail the run");
  assert.match(
    result.stderr,
    new RegExp(`FAIL: tag v5\\.0\\.0 \\(${tagSha}\\) does not point at HEAD \\(${headSha}\\)`),
  );
  assert.doesNotMatch(
    result.stderr,
    /commit\(s\) in range/,
    "AC4: ancestry precondition failing must never fall through to range enumeration",
  );
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-30 (AC5, E141): genuinely unpushed bookkeeping commit -> Check 1 tolerates it (OK+NOTE) but Check 2 still FAILs 'local commits not pushed'", () => {
  const { root } = mkFixtureRepo({
    version: "6.0.0",
    tag: "behind-head-bookkeeping",
    origin: "pushed",
  });
  const headSha = git(["rev-parse", "HEAD"], root);
  const upstreamSha = git(["rev-parse", "origin/main"], root);
  assert.notEqual(headSha, upstreamSha, "sanity: the bookkeeping commit must be unpushed");

  const result = runVerify(root, ["v6.0.0"]);
  assert.notEqual(result.status, 0, "an unpushed bookkeeping commit must still fail the overall run");
  assert.match(
    result.stdout,
    /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\)/,
    "Check 1 must tolerate the bookkeeping commit and say so",
  );
  assert.match(result.stdout, /OK: tag-at-HEAD/);
  assert.match(
    result.stderr,
    /FAIL:.*local commits not pushed/,
    "Check 2 must independently FAIL — the tolerance must never mask an unpushed release",
  );
});

test("VR-31 (E141, observation 4 pin): a post-tag commit deleting an allowlisted bookkeeping file is tolerated -> Check 1 OK with tolerance NOTE", () => {
  const { root } = mkFixtureRepo({ version: "7.0.0", tag: "behind-head-bookkeeping-delete" });
  git(["push", "-q", "origin", "main"], root);

  const result = runVerify(root, ["v7.0.0"]);
  assert.equal(result.status, 0, `deleting a bookkeeping path must be tolerated; stderr: ${result.stderr}`);
  assert.match(result.stdout, /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\)/);
});

test("VR-32 (E141, observation 5 pin): a non-ASCII allowlisted filename fails CLOSED -> Check 1 FAIL naming the offending (quoted) path, no tolerance note", () => {
  const { root } = mkFixtureRepo({ version: "8.0.0", tag: "behind-head-nonascii" });

  const result = runVerify(root, ["v8.0.0"]);
  assert.notEqual(result.status, 0, "a non-ASCII bookkeeping-shaped filename must fail closed, not pass");
  assert.match(
    result.stderr,
    /commit\(s\) in range touch non-bookkeeping paths:.*current/,
    "the FAIL must name the offending (quoted) path rather than silently passing",
  );
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-39 (E174a): a post-tag commit touching only .current/_primary/{handoff.md,telemetry.jsonl} + .current/e174a/{dispatch.jsonl,usage.jsonl} -> Check 1 OK with tolerance NOTE", () => {
  const { root } = mkFixtureRepo({ version: "11.0.0", tag: "behind-head-bookkeeping-lane" });
  git(["push", "-q", "origin", "main"], root);

  const result = runVerify(root, ["v11.0.0"]);
  assert.equal(result.status, 0, `lane-scoped bookkeeping-only range must pass; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\) ahead of tag v11\.0\.0/,
    "a tolerated pass must say so explicitly, same as the flat-path shape",
  );
  assert.match(result.stdout, /OK: tag-at-HEAD/);
  assert.equal(result.stderr, "", "a tolerated pass must not print anything to stderr");
});

test("VR-40 (E174a): a lane literally named 'archived' is tolerated (distinct from the excluded 'archive' directory)", () => {
  const { root } = mkFixtureRepo({ version: "11.1.0", tag: "behind-head-bookkeeping-archived-lane" });
  git(["push", "-q", "origin", "main"], root);

  const result = runVerify(root, ["v11.1.0"]);
  assert.equal(result.status, 0, `the 'archived' lane must be tolerated; stderr: ${result.stderr}`);
  assert.match(result.stdout, /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\)/);
  assert.match(result.stdout, /OK: tag-at-HEAD/);
});

test("VR-41 (E174a): a post-tag commit touching .current/archive/... is NOT tolerated -> Check 1 FAIL", () => {
  const { root } = mkFixtureRepo({ version: "11.2.0", tag: "behind-head-bookkeeping-archive-dir" });

  const result = runVerify(root, ["v11.2.0"]);
  assert.notEqual(result.status, 0, "a commit touching .current/archive/... must fail, not be tolerated");
  assert.match(
    result.stderr,
    /commit\(s\) in range touch non-bookkeeping paths:.*archive/,
    "the FAIL must name the offending .current/archive/... path",
  );
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-42 (E174a): a post-tag commit touching .current/history/... is NOT tolerated -> Check 1 FAIL", () => {
  const { root } = mkFixtureRepo({ version: "11.3.0", tag: "behind-head-bookkeeping-history-dir" });

  const result = runVerify(root, ["v11.3.0"]);
  assert.notEqual(result.status, 0, "a commit touching .current/history/... must fail, not be tolerated");
  assert.match(
    result.stderr,
    /commit\(s\) in range touch non-bookkeeping paths:.*history/,
    "the FAIL must name the offending .current/history/... path",
  );
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-43 (A1): .current/a/b/handoff.md (two-segment path, never a lane) is NOT tolerated -> Check 1 FAIL", () => {
  const { root } = mkFixtureRepo({ version: "12.0.0", tag: "behind-head-a1-nested-lane" });

  const result = runVerify(root, ["v12.0.0"]);
  assert.notEqual(result.status, 0, ".current/a/b/handoff.md must fail, not be tolerated");
  assert.match(result.stderr, /commit\(s\) in range touch non-bookkeeping paths:.*current\/a\/b/);
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-44 (A1): .current/.x/handoff.md (dot-prefixed lane name, not a safe path segment) is NOT tolerated -> Check 1 FAIL", () => {
  const { root } = mkFixtureRepo({ version: "12.1.0", tag: "behind-head-a1-dot-lane" });

  const result = runVerify(root, ["v12.1.0"]);
  assert.notEqual(result.status, 0, ".current/.x/handoff.md must fail, not be tolerated");
  assert.match(result.stderr, /commit\(s\) in range touch non-bookkeeping paths:.*current\/\.x/);
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-45 (A1): .current/.config.json is NOT tolerated -> Check 1 FAIL (it is explicitly not a lane file)", () => {
  const { root } = mkFixtureRepo({ version: "12.2.0", tag: "behind-head-a1-config" });

  const result = runVerify(root, ["v12.2.0"]);
  assert.notEqual(result.status, 0, ".current/.config.json must fail, not be tolerated");
  assert.match(result.stderr, /commit\(s\) in range touch non-bookkeeping paths:.*config\.json/);
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-46 (A1): .current/_primary/feature-split.md is NOT tolerated -> Check 1 FAIL (not a LANE_FILES entry)", () => {
  const { root } = mkFixtureRepo({ version: "12.3.0", tag: "behind-head-a1-feature-split" });

  const result = runVerify(root, ["v12.3.0"]);
  assert.notEqual(result.status, 0, ".current/_primary/feature-split.md must fail, not be tolerated");
  assert.match(
    result.stderr,
    /commit\(s\) in range touch non-bookkeeping paths:.*feature-split\.md/,
  );
  assert.doesNotMatch(result.stdout, /NOTE: tag-at-HEAD/);
});

test("VR-47 (A2): verify-release.mjs's LANE_SEGMENT_RE_SRC + archive/history exclusion stay mirrored to dist/tools/lane-paths.js isSafeLaneName / NON_LANE_DIRS", async () => {
  const { isSafeLaneName, NON_LANE_DIRS } = await import("../dist/tools/lane-paths.js");

  const declMatch = REAL_VERIFY_SCRIPT.match(/const LANE_SEGMENT_RE_SRC = "[^\n]*";/);
  assert.ok(
    declMatch,
    "scripts/verify-release.mjs must define LANE_SEGMENT_RE_SRC as a single-line string const — update this test's extraction if the declaration shape changes",
  );
  const laneSegSrc = new Function(`${declMatch[0]}\nreturn LANE_SEGMENT_RE_SRC;`)();

  const lookaheadMatch = laneSegSrc.match(/^\(\?!\(\?:([A-Za-z|]+)\)\\\/\)/);
  assert.ok(
    lookaheadMatch,
    "LANE_SEGMENT_RE_SRC must open with a (?!(?:<names>)\\/) exclusion lookahead — update this test's extraction if the shape changes",
  );
  const excludedInScript = new Set(lookaheadMatch[1].split("|"));
  assert.deepStrictEqual(
    [...excludedInScript].sort(),
    [...NON_LANE_DIRS].sort(),
    "verify-release.mjs's excluded-directory names must set-equal dist/tools/lane-paths.js's NON_LANE_DIRS — either side changing alone must turn this red",
  );

  const scriptRe = new RegExp(`^\\.current\\/${laneSegSrc}\\/handoff\\.md$`);
  const scriptAccepts = (candidate) => scriptRe.test(`.current/${candidate}/handoff.md`);
  const distAccepts = (candidate) => isSafeLaneName(candidate) && !NON_LANE_DIRS.has(candidate);

  const probes = [
    "_primary",
    "e174a",
    "archive",
    "history",
    "archived",
    "historyx",
    "Archive",
    "HISTORY",
    "archiv",
    "-x",
    ".x",
    "a.b",
    "a b",
    "",
    "a/b",
    "_",
    "9",
    "e1-2",
    "x\n",
    "a_b-2",
    "9-abc",
    "___",
    "e123b9",
  ];
  for (const candidate of probes) {
    assert.equal(
      scriptAccepts(candidate),
      distAccepts(candidate),
      `LANE_SEGMENT_RE_SRC and isSafeLaneName()+NON_LANE_DIRS disagree on ${JSON.stringify(candidate)}`,
    );
  }
});

test("VR-33 (AC1, E147): tag at commit A, bookkeeping-only commit B on top (HEAD) -> Check 6 resolves/matches against A, never polls or matches B", () => {
  const { root, firstCommitSha } = mkFixtureRepo({
    version: "10.1.0",
    tag: "behind-head-bookkeeping",
    origin: "pushed",
  });
  const releaseTagSha = git(["rev-list", "-n", "1", "v10.1.0"], root);
  const headSha = git(["rev-parse", "HEAD"], root);
  assert.equal(releaseTagSha, firstCommitSha, "sanity: the tag names commit A");
  assert.notEqual(headSha, firstCommitSha, "sanity: HEAD (B, the bookkeeping commit) must have moved past A");
  git(["push", "-q", "origin", "main"], root);

  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "success",
          headSha: firstCommitSha,
          url: "https://example.com/actions/runs/100",
          updatedAt: "2026-01-01T00:00:00Z",
        },
        {
          conclusion: "failure",
          headSha,
          url: "https://example.com/actions/runs/101",
          updatedAt: "2026-01-02T00:00:00Z",
        },
      ]),
    ),
  );

  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.1.0"]);
  assert.equal(
    result.status,
    0,
    `Check 6 must resolve/match against tag commit A, not HEAD (B); stderr: ${result.stderr}`,
  );
  assert.match(
    result.stdout,
    /OK: CI ground-truth/,
    "a green run recorded against the release tag's own commit must report OK",
  );
  assert.ok(
    !result.stdout.includes("WARN: CI ground-truth"),
    "the matching run for A exists in the shimmed list — this must not degrade to WARN",
  );
  assert.doesNotMatch(
    result.stderr,
    /FAIL: latest completed CI run/,
    "Check 6 must never surface B's fabricated red run — B is not the commit being released",
  );
  assert.match(result.stdout, /check:release — ALL CHECKS PASSED \(v10\.1\.0\)/);
});

test("VR-34 (AC2, E147): no tag exists yet -> Check 6's releaseSha falls back to HEAD (unchanged), matches a green run recorded against HEAD's own sha", () => {
  const { root } = mkFixtureRepo({ version: "10.2.0", tag: "none", origin: "pushed" });
  const headSha = git(["rev-parse", "HEAD"], root);

  const shimDir = mkGhShim(
    ghJsonShim(
      JSON.stringify([
        {
          conclusion: "success",
          headSha,
          url: "https://example.com/actions/runs/200",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ]),
    ),
  );

  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.2.0"]);
  assert.match(result.stderr, /FAIL: tag v10\.2\.0 does not exist/);
  assert.match(
    result.stdout,
    /OK: CI ground-truth/,
    "the pre-tag fallback (HEAD) must still match a run recorded against HEAD's own sha",
  );
  assert.ok(!result.stdout.includes("WARN: CI ground-truth"));
});

function mkGhArgvCaptureShim() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gh-shim-argv-"));
  const argvPath = path.join(dir, "argv");
  fs.writeFileSync(
    path.join(dir, "gh"),
    `#!/bin/sh\necho "$@" > "${argvPath}"\necho '[]'\n`,
  );
  fs.chmodSync(path.join(dir, "gh"), 0o755);
  return { dir, argvPath };
}

test("VR-35 (E165): non-main fixture branch -> gh run list receives --branch <that branch> AND --workflow CI", () => {
  const { root } = mkFixtureRepo({ version: "10.3.0", tag: "none", origin: "pushed" });
  git(["checkout", "-q", "-b", "release/10.3.x"], root);
  git(["push", "-q", "-u", "origin", "release/10.3.x"], root);

  const { dir, argvPath } = mkGhArgvCaptureShim();
  const result = runVerifyWithPath(root, `${dir}:${noGhSystemPath()}`, ["--ci-check"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `stderr: ${result.stderr}`);
  const argv = fs.readFileSync(argvPath, "utf-8").trim();
  assert.match(argv, /(^|\s)--branch release\/10\.3\.x(\s|$)/, `gh must be queried for the checkout's own branch; argv: ${argv}`);
  assert.match(argv, /(^|\s)--workflow CI(\s|$)/, `gh must still be scoped to the CI workflow (E165 non-negotiable AC); argv: ${argv}`);
});

test("VR-36 (E165): detached HEAD, lenient -> gh is NEVER invoked, WARN on stdout, exit 0, empty stderr", () => {
  const { root } = mkFixtureRepo({ version: "10.3.1", tag: "none", origin: "pushed" });
  git(["checkout", "-q", "--detach"], root);

  const { dir, argvPath } = mkGhArgvCaptureShim();
  const result = runVerifyWithPath(root, `${dir}:${noGhSystemPath()}`, ["--ci-check"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `a detached HEAD must never fail the lenient CI check; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /WARN: CI ground-truth — detached HEAD — no branch to query CI runs for; continuing without CI verification \(graceful degradation, E14\)/,
  );
  assert.equal(result.stderr, "", "a WARN-only degradation must not print to stderr");
  assert.equal(
    fs.existsSync(argvPath),
    false,
    "gh must not be invoked at all when no branch can be derived (detached HEAD)",
  );
});

test("VR-37 (E165): detached HEAD, --ci-check --strict -> gh is NEVER invoked, FAIL on stderr, exit 1", () => {
  const { root } = mkFixtureRepo({ version: "10.3.2", tag: "none", origin: "pushed" });
  git(["checkout", "-q", "--detach"], root);

  const { dir, argvPath } = mkGhArgvCaptureShim();
  const result = runVerifyWithPath(root, `${dir}:${noGhSystemPath()}`, ["--ci-check", "--strict"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 1, "detached HEAD must FAIL the strict pre-tag gate, not degrade");
  assert.match(
    result.stderr,
    /FAIL: CI ground-truth — detached HEAD — no branch to query CI runs for — refusing to proceed under the strict pre-tag gate/,
  );
  assert.equal(
    fs.existsSync(argvPath),
    false,
    "gh must not be invoked at all when no branch can be derived (detached HEAD), even under --strict",
  );
});

test("VR-38 (E165): no upstream tracking configured -> falls back to the current local branch name for the CI query", () => {
  const { root } = mkFixtureRepo({ version: "10.3.3", tag: "none", origin: "no-upstream" });
  git(["checkout", "-q", "-b", "hotfix/local-only"], root);

  const { dir, argvPath } = mkGhArgvCaptureShim();
  const result = runVerifyWithPath(root, `${dir}:${noGhSystemPath()}`, ["--ci-check"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, `stderr: ${result.stderr}`);
  const argv = fs.readFileSync(argvPath, "utf-8").trim();
  assert.match(
    argv,
    /(^|\s)--branch hotfix\/local-only(\s|$)/,
    `gh must be queried for the current local branch when no upstream is configured; argv: ${argv}`,
  );
  assert.match(argv, /(^|\s)--workflow CI(\s|$)/, `argv: ${argv}`);
});

test("VR-48 (E126 AC10): a post-tag commit touching only .current/_primary/tasks.md -> Check 1 OK with tolerance NOTE", () => {
  const { root } = mkFixtureRepo({ version: "13.0.0", tag: "behind-head-bookkeeping-tasks-primary" });
  git(["push", "-q", "origin", "main"], root);

  const result = runVerify(root, ["v13.0.0"]);
  assert.equal(result.status, 0, `_primary/tasks.md-only range must pass; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\) ahead of tag v13\.0\.0/,
    "a tolerated pass must say so explicitly, same as the handoff.md/*.jsonl shapes",
  );
  assert.match(result.stdout, /OK: tag-at-HEAD/);
  assert.equal(result.stderr, "", "a tolerated pass must not print anything to stderr");
});

test("VR-49 (E126 AC10): a post-tag commit touching only .current/<lane>/tasks.md -> Check 1 OK with tolerance NOTE", () => {
  const { root } = mkFixtureRepo({ version: "13.1.0", tag: "behind-head-bookkeeping-tasks-lane" });
  git(["push", "-q", "origin", "main"], root);

  const result = runVerify(root, ["v13.1.0"]);
  assert.equal(result.status, 0, `lane-scoped tasks.md-only range must pass; stderr: ${result.stderr}`);
  assert.match(
    result.stdout,
    /NOTE: tag-at-HEAD — tolerated 1 governance-bookkeeping commit\(s\) ahead of tag v13\.1\.0/,
    "a tolerated pass must say so explicitly, same as the lane-scoped handoff.md/*.jsonl shape",
  );
  assert.match(result.stdout, /OK: tag-at-HEAD/);
  assert.equal(result.stderr, "", "a tolerated pass must not print anything to stderr");
});

test("E326 AC-E326-7: Check 6 with [] and a non-zero budget polls (>= 2 gh calls), then the unchanged WARN, exit 0", () => {
  const { root } = mkFixtureRepo({ version: "10.0.40", tag: "at-head", origin: "pushed" });
  const { dir: shimDir, counterPath } = mkGhCallCounterShim("[]");
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.40"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "2",
  });
  assert.equal(result.status, 0, `lenient Check 6 must never fail; stderr: ${result.stderr}`);
  assert.ok(Number(fs.readFileSync(counterPath, "utf-8").trim()) >= 2, "empty list must be re-polled inside the budget");
  assert.match(result.stdout, /no completed CI runs on origin\/main yet; polling again in/);
  assert.match(
    result.stdout,
    /WARN: CI ground-truth — no completed CI runs found on origin\/main; continuing without CI verification \(graceful degradation, E14\)/,
  );
});

test("E326 AC-E326-7: Check 6 with [] and budget 0 makes exactly one gh call", () => {
  const { root } = mkFixtureRepo({ version: "10.0.41", tag: "at-head", origin: "pushed" });
  const { dir: shimDir, counterPath } = mkGhCallCounterShim("[]");
  const result = runVerifyWithPath(root, `${shimDir}:${noGhSystemPath()}`, ["v10.0.41"], {
    AGC_VERIFY_CI_WAIT_SECONDS: "0",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(counterPath, "utf-8").trim(), "1");
});
