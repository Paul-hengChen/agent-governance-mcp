import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { loadConfig } from "../dist/tools/config.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

const ARTIFACT_EXCLUDE_RULES = ["/.current/", "/tasks.md", "/qa_reports/", "/review_reports/"];

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const dir of TMP_DIRS) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
    }
  }
});

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf-8" });
}

function mkGitRepo(prefix) {
  const repo = mkTmp(prefix);
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  return repo;
}

function runAgc(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, ...args], { cwd, encoding: "utf-8" });
}

function readConfig(ws) {
  return JSON.parse(fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8"));
}

function readConfigRaw(ws) {
  return fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8");
}

function readExclude(repo) {
  return fs.readFileSync(path.join(repo, ".git", "info", "exclude"), "utf-8");
}

function seedConfig(ws, obj) {
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(obj, null, 2) + "\n");
}

test("AC1: no flag defaults to local when nothing is tracked", () => {
  const repo = mkGitRepo("e106-ac1-");
  const r = runAgc(repo, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.deepEqual(readConfig(repo), { schema_version: 2, host: "claude-code", artifacts: "local" });
  const exclude = readExclude(repo);
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.ok(exclude.includes(rule), `expected ${rule} in .git/info/exclude`);
  }
});

test("AC2: --artifacts=bogus exits 2, usage error, no partial write", () => {
  const repo = mkGitRepo("e106-ac2-");
  const r = runAgc(repo, ["init", "--artifacts=bogus"]);
  assert.equal(r.status, 2, `expected exit 2 (stderr=${r.stderr})`);
  assert.match(r.stderr, /agc init: --artifacts must be "local" or "repo" \(got "bogus"\)/);
  assert.match(r.stderr, /local\|repo/, "usage text must name the two valid values");
  assert.ok(!fs.existsSync(path.join(repo, ".current")), "no partial scaffold — not even .current/ — on a rejected flag");
});

test("AC3: fresh local writes exclude rules + config key", () => {
  const repo = mkGitRepo("e106-ac3-");
  const r = runAgc(repo, ["init", "--artifacts=local"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  const exclude = readExclude(repo);
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.ok(exclude.includes(rule), `expected ${rule} in .git/info/exclude`);
  }
  assert.deepEqual(readConfig(repo), { schema_version: 2, host: "claude-code", artifacts: "local" });
});

test("AC4: fresh repo writes config key only, no exclude write", () => {
  const repo = mkGitRepo("e106-ac4-");
  const before = readExclude(repo);
  const r = runAgc(repo, ["init", "--artifacts=repo"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.equal(readExclude(repo), before, ".git/info/exclude must be byte-identical — repo mode writes nothing there");
  assert.deepEqual(readConfig(repo), { schema_version: 2, host: "claude-code", artifacts: "repo" });
});

test("AC5: existing config upserts artifacts key, preserves other keys (untracked case)", () => {
  const repo = mkGitRepo("e106-ac5-");
  seedConfig(repo, { schema_version: 2, host: "claude-code", driftBaselineIds: ["T1", "T2"] });
  const r = runAgc(repo, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.match(r.stdout, /Updated:.*\.current\/\.config\.json/);
  const cfg = readConfig(repo);
  assert.deepEqual(
    cfg,
    {
      schema_version: 2,
      host: "claude-code",
      driftBaselineIds: ["T1", "T2"],
      artifacts: "local",
    },
    "every pre-existing key must be preserved; artifacts defaults to local when the flag is omitted and nothing is tracked",
  );
  const raw = readConfigRaw(repo);
  assert.ok(raw.includes('"T1"') && raw.includes('"T2"'), "array entries must survive verbatim");
});

test("AC6: re-run without flag is a no-op when already declared", () => {
  const repo = mkGitRepo("e106-ac6-");
  seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "repo" });
  const before = readConfigRaw(repo);
  const r = runAgc(repo, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.equal(readConfigRaw(repo), before, "file must stay byte-identical");
  assert.match(
    r.stdout,
    /Skipped \(already exists\):.*\.current\/\.config\.json/,
    "must report under the existing skip bucket, mirroring the host has-host skip path",
  );
  assert.doesNotMatch(r.stdout, /Updated:.*\.current\/\.config\.json/);
});

test("AC7: already-tracked paths are detected and printed, never executed", () => {
  const repo = mkGitRepo("e106-ac7-");
  fs.mkdirSync(path.join(repo, ".current"), { recursive: true });
  fs.writeFileSync(path.join(repo, ".current", "handoff.md"), "seed\n");
  fs.writeFileSync(path.join(repo, "tasks.md"), "# Tasks\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "pre-existing tracked artifacts"]);

  const r = runAgc(repo, ["init", "--artifacts=local"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  const exclude = readExclude(repo);
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.ok(exclude.includes(rule), `expected ${rule} in .git/info/exclude`);
  }
  assert.equal(readConfig(repo).artifacts, "local");

  assert.match(r.stderr, /already tracked in this repo/);
  assert.match(r.stderr, /\.current\//);
  assert.match(r.stderr, /tasks\.md/);
  assert.match(r.stderr, /git rm -r --cached/);
  assert.match(r.stderr, /history still contains these files/);

  const tracked = git(repo, ["ls-files", "--", ".current", "tasks.md"]).trim().split("\n").filter(Boolean);
  assert.ok(tracked.includes(".current/handoff.md"), ".current/handoff.md must still be tracked after the run");
  assert.ok(tracked.includes("tasks.md"), "tasks.md must still be tracked after the run");
});

test("AC8: omitted flag on an already-tracked tree leaves the key undeclared and tells the user to choose", () => {
  const repo = mkGitRepo("e106-ac8-");
  fs.writeFileSync(path.join(repo, "tasks.md"), "# Tasks\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "pre-existing tracked tasks.md"]);

  const before = readExclude(repo);
  const r = runAgc(repo, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  const cfg = readConfig(repo);
  assert.equal(cfg.artifacts, undefined, "artifacts must stay undeclared, not silently default to local");
  assert.ok(!Object.prototype.hasOwnProperty.call(cfg, "artifacts"), "the key itself must be absent, not present-but-undefined");
  assert.equal(readExclude(repo), before, "no exclude rules written when the flag is omitted on a tracked tree");

  assert.match(r.stderr, /already tracked in this repo/);
  assert.match(r.stderr, /tasks\.md/);
  assert.match(r.stderr, /re-run with --artifacts=local or --artifacts=repo to choose explicitly/);

  const tracked = git(repo, ["ls-files", "--", "tasks.md"]).trim();
  assert.equal(tracked, "tasks.md", "tasks.md must still be tracked");
});

test("AC9: agc check reports local-mode drift, exit 0", () => {
  {
    const repo = mkGitRepo("e106-ac9a-");
    seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "local" });
    const r = runAgc(repo, ["check"]);
    assert.equal(r.status, 0);
    assert.match(
      r.stderr,
      /artifacts drift: config declares "local" but exclude rules are missing from \.git\/info\/exclude/,
    );
  }
  {
    const repo = mkGitRepo("e106-ac9b-");
    seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "local" });
    git(repo, ["add", "-A"]);
    git(repo, ["commit", "-q", "-m", "tracks .config.json"]);
    fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
    fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ARTIFACT_EXCLUDE_RULES.join("\n") + "\n");
    const r = runAgc(repo, ["check"]);
    assert.equal(r.status, 0);
    assert.match(
      r.stderr,
      /artifacts drift: config declares "local" but \.current\/ is tracked despite local mode/,
    );
  }
});

test("AC10: agc check reports repo-mode drift when an artifact exclude rule is present, exit 0", () => {
  const repo = mkGitRepo("e106-ac10-");
  seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "repo" });
  fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
  fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), "/.current/\n");
  const r = runAgc(repo, ["check"]);
  assert.equal(r.status, 0);
  assert.match(
    r.stderr,
    /artifacts drift: config declares "repo" but an artifact exclude rule is present in \.git\/info\/exclude despite repo mode/,
  );
});

test("AC11: agc check does not confuse LANE_EXCLUDE_RULES entries for artifact drift", () => {
  const repo = mkGitRepo("e106-ac11-");
  seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "repo" });
  fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
  fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ".env\n/node_modules\n/.current/**/base-sha\n");
  const r = runAgc(repo, ["check"]);
  assert.equal(r.status, 0);
  assert.doesNotMatch(
    r.stderr,
    /artifacts drift/,
    "lane-bootstrap exclude entries (agc feature start) must never trip the artifacts-drift check",
  );
});

function withoutHygieneLines(stderr) {
  return stderr
    .split("\n")
    .filter((l) => !l.startsWith("agc check — hygiene"))
    .join("\n");
}

test("AC12: agc check prints the undeclared-artifacts advisory, exit 0", () => {
  const ws = mkTmp("e106-ac12-");
  seedConfig(ws, { schema_version: 2, host: "claude-code" });
  const r = runAgc(ws, ["check"]);
  assert.equal(r.status, 0);
  r.stderr = withoutHygieneLines(r.stderr);
  assert.equal(r.stderr, "agc check — artifacts undeclared — run agc init --artifacts=local|repo\n");
});

test("AC13: no drift line when declared+actual truly agree (local or repo)", () => {
  {
    const repo = mkGitRepo("e106-ac13-local-");
    seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "local" });
    fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
    fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ARTIFACT_EXCLUDE_RULES.join("\n") + "\n");
    const r = runAgc(repo, ["check"]);
    assert.equal(r.status, 0);
    assert.doesNotMatch(r.stderr, /artifacts (drift|undeclared)/);
  }
  {
    const repo = mkGitRepo("e106-ac13-repo-");
    seedConfig(repo, { schema_version: 2, host: "claude-code", artifacts: "repo" });
    const r = runAgc(repo, ["check"]);
    assert.equal(r.status, 0);
    assert.doesNotMatch(r.stderr, /artifacts (drift|undeclared)/);
  }
});

test("AC14: local outside a git repo skips the exclude write and notes it, no error", () => {
  const ws = mkTmp("e106-ac14-");
  assert.ok(!fs.existsSync(path.join(ws, ".git")), "sanity: fixture really is outside git");
  const r = runAgc(ws, ["init", "--artifacts=local"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.deepEqual(readConfig(ws), { schema_version: 2, host: "claude-code", artifacts: "local" });
  assert.match(
    r.stderr,
    /agc init — note: not inside a git repository — skipped \.git\/info\/exclude; recorded "artifacts": "local" in \.current\/\.config\.json/,
  );
});

test("AC16 (CLI end-to-end): loadConfig() surfaces the artifacts value agc init just wrote", () => {
  const repoLocal = mkGitRepo("e106-ac16-local-");
  assert.equal(runAgc(repoLocal, ["init", "--artifacts=local"]).status, 0);
  assert.equal(loadConfig(repoLocal).artifacts, "local");

  const repoRepo = mkGitRepo("e106-ac16-repo-");
  assert.equal(runAgc(repoRepo, ["init", "--artifacts=repo"]).status, 0);
  assert.equal(loadConfig(repoRepo).artifacts, "repo");
});

test("boundary: --artifacts with an empty value is rejected like any other invalid value", () => {
  const repo = mkGitRepo("e106-boundary-empty-");
  const r = runAgc(repo, ["init", "--artifacts="]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /agc init: --artifacts must be "local" or "repo" \(got ""\)/);
});

test("boundary: --artifacts as the last argv token with no value attached is rejected, never crashes", () => {
  const repo = mkGitRepo("e106-boundary-noval-");
  const r = runAgc(repo, ["init", "--artifacts"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /agc init: --artifacts must be "local" or "repo" \(got ""\)/);
});

test("AC3 regression (E239): root cwd emits no subdir-qualifier text and no prefixed rule strings", () => {
  const repo = mkGitRepo("e106-e239-ac3-");
  fs.mkdirSync(path.join(repo, ".current"), { recursive: true });
  fs.writeFileSync(path.join(repo, ".current", "handoff.md"), "seed\n");
  fs.writeFileSync(path.join(repo, "tasks.md"), "# Tasks\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "pre-existing tracked artifacts at root"]);

  const r = runAgc(repo, ["init", "--artifacts=local"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.doesNotMatch(r.stderr, /run from the repository root/);
  assert.match(r.stderr, /Untrack them with:\n  git rm -r --cached \.current tasks\.md\n/);

  const exclude = readExclude(repo);
  const nonCommentLines = new Set(
    exclude
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith("#")),
  );
  assert.deepEqual(
    nonCommentLines,
    new Set(ARTIFACT_EXCLUDE_RULES),
    "root cwd must write exactly the four un-prefixed rules, byte-identical to pre-E239 behavior",
  );
});
