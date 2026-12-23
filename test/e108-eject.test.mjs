import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

const ARTIFACT_EXCLUDE_RULES = ["/.current/", "/tasks.md", "/qa_reports/", "/review_reports/"];
const LANE_EXCLUDE_RULES = [".env", "/node_modules", "/.current/**/base-sha"];

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
test.after(() => {
  for (const dir of TMP_DIRS) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
    }
  }
});

function mkTmpHome() {
  return mkTmp("agc-eject-home-");
}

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

function mkGitRepoWithCommit(prefix) {
  const repo = mkGitRepo(prefix);
  fs.writeFileSync(path.join(repo, "README.md"), "seed\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "seed"]);
  return repo;
}

function runAgc(cwd, args, { home } = {}) {
  const HOME = home ?? mkTmpHome();
  return spawnSync(process.execPath, [AGC_INIT, ...args], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, HOME },
    timeout: 15000,
  });
}

function readExclude(repo) {
  try {
    return fs.readFileSync(path.join(repo, ".git", "info", "exclude"), "utf-8");
  } catch {
    return "";
  }
}

function readConfig(ws) {
  return JSON.parse(fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8"));
}

function gitStatusShort(repo) {
  return git(repo, ["status", "--short"])
    .split("\n")
    .filter((l) => l.length > 0);
}

function snapshotTree(root) {
  const out = {};
  function walk(dir, rel) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name === ".git") continue;
      const abs = path.join(dir, entry.name);
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(abs, relPath);
      } else if (entry.isFile()) {
        out[relPath] = fs.readFileSync(abs, "utf-8");
      }
    }
  }
  walk(root, "");
  return out;
}

function initWorkspace(ws, artifactsFlag, opts) {
  const args = artifactsFlag ? ["init", `--artifacts=${artifactsFlag}`] : ["init"];
  const r = runAgc(ws, args, opts);
  assert.equal(r.status, 0, `agc init failed: ${r.stderr}`);
  return r;
}

function addProcessEvidence(ws) {
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "qa_reports", "review_T-1.md"), "# QA review\npass\n");
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "review_reports", "review_T-1.md"), "# Code review\napproved\n");
}

function addDomainKnowledge(ws) {
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(path.join(ws, "design", "feature.md"), "# design notes\n");
  fs.mkdirSync(path.join(ws, "specs"), { recursive: true });
  fs.writeFileSync(path.join(ws, "specs", "feature.md"), "# spec\n");
  fs.mkdirSync(path.join(ws, "docs"), { recursive: true });
  fs.writeFileSync(path.join(ws, "docs", "backlog.md"), "# Backlog\n- E1 something\n");
}

function ejectCannotDoRe() {
  return /agc eject cannot do the following — review and act on these yourself:/;
}

test("AC1: dry-run prints the full four-class plan, touches nothing", () => {
  const repo = mkGitRepo("e108-ac1-");
  initWorkspace(repo, "local");
  addProcessEvidence(repo);
  addDomainKnowledge(repo);
  git(repo, ["add", "design", "specs"]);
  git(repo, ["commit", "-q", "-m", "tracked design/specs"]);

  const before = snapshotTree(repo);
  const excludeBefore = readExclude(repo);

  const r = runAgc(repo, ["eject"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.match(r.stdout, /agc eject — plan for .* \(dry-run; re-run with --yes to apply\):/);
  assert.match(r.stdout, /\(i\) machine state — \.current\/: DELETE/);
  assert.match(r.stdout, /\(ii-b\) process evidence — tasks\.md: DELETE/);
  assert.match(r.stdout, /\(ii-b\) process evidence — qa_reports\/: DELETE/);
  assert.match(r.stdout, /\(ii-b\) process evidence — review_reports\/: DELETE/);
  assert.match(
    r.stdout,
    /\(ii-a\) domain knowledge — docs\/backlog\.md: KEPT \(pass --purge-knowledge to remove; never the default\) — may be this project's plan/,
  );
  assert.match(
    r.stdout,
    /\(ii-a\) domain knowledge — design\/: KEPT \(pass --purge-knowledge to remove; never the default\)\n/,
  );
  assert.match(
    r.stdout,
    /\(ii-a\) domain knowledge — specs\/: KEPT \(pass --purge-knowledge to remove; never the default\)\n/,
  );
  assert.match(r.stdout, /\(iii\) host traces — CLAUDE\.md: REMOVE adapter block/);
  assert.match(r.stdout, /\(iii\) host traces — AGENTS\.md: DELETE \(matches the installed template\)/);
  assert.match(r.stdout, /\(iii\) host traces — \.antigravityrules: DELETE \(matches the installed template\)/);
  assert.match(r.stdout, /\(iii\) host traces — \.git\/info\/exclude: REMOVE 4 artifact exclude line\(s\)/);
  assert.match(r.stdout, ejectCannotDoRe());

  assert.deepEqual(snapshotTree(repo), before, "dry-run must not touch any file");
  assert.equal(readExclude(repo), excludeBefore, "dry-run must not touch .git/info/exclude");
});

test("AC2: --yes executes exactly the AC1 plan", () => {
  const repo = mkGitRepo("e108-ac2-");
  initWorkspace(repo, "local");
  addProcessEvidence(repo);
  addDomainKnowledge(repo);
  git(repo, ["add", "design", "specs"]);
  git(repo, ["commit", "-q", "-m", "tracked design/specs"]);
  const backlogBefore = fs.readFileSync(path.join(repo, "docs", "backlog.md"), "utf-8");
  const designBefore = fs.readFileSync(path.join(repo, "design", "feature.md"), "utf-8");
  const specsBefore = fs.readFileSync(path.join(repo, "specs", "feature.md"), "utf-8");

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.equal(fs.existsSync(path.join(repo, ".current")), false, ".current/ must be gone");
  assert.equal(fs.existsSync(path.join(repo, "tasks.md")), false, "tasks.md must be gone");
  assert.equal(fs.existsSync(path.join(repo, "qa_reports")), false, "qa_reports/ must be gone");
  assert.equal(fs.existsSync(path.join(repo, "review_reports")), false, "review_reports/ must be gone");

  assert.equal(fs.readFileSync(path.join(repo, "docs", "backlog.md"), "utf-8"), backlogBefore);
  assert.equal(fs.readFileSync(path.join(repo, "design", "feature.md"), "utf-8"), designBefore);
  assert.equal(fs.readFileSync(path.join(repo, "specs", "feature.md"), "utf-8"), specsBefore);

  assert.equal(fs.existsSync(path.join(repo, "CLAUDE.md")), false, "CLAUDE.md (block-only) must be deleted");
  assert.equal(fs.existsSync(path.join(repo, "AGENTS.md")), false, "AGENTS.md must be deleted");
  assert.equal(fs.existsSync(path.join(repo, ".antigravityrules")), false, ".antigravityrules must be deleted");

  const excludeLines = readExclude(repo)
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.ok(!excludeLines.includes(rule), `exclude rule ${rule} must be gone`);
  }

  assert.match(r.stdout, ejectCannotDoRe());
});

test("AC3: --purge-knowledge alone is still a dry-run and reports design/specs as tracked", () => {
  const repo = mkGitRepo("e108-ac3-");
  initWorkspace(repo, "local");
  addProcessEvidence(repo);
  addDomainKnowledge(repo);
  git(repo, ["add", "design", "specs"]);
  git(repo, ["commit", "-q", "-m", "tracked design/specs"]);

  const before = snapshotTree(repo);

  const r = runAgc(repo, ["eject", "--purge-knowledge"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.match(r.stdout, /agc eject — plan for .* \(dry-run; re-run with --yes to apply\):/);
  assert.match(r.stderr, /The following are tracked and were left untouched \(agc does not run git rm\):/);
  assert.match(r.stderr, /^  design\/$/m, `stderr=${r.stderr}`);
  assert.match(r.stderr, /^  specs\/$/m, `stderr=${r.stderr}`);
  assert.match(r.stderr, /git rm -r design specs\b/);
  assert.match(r.stderr, /Note: history still contains these files after that command\./);

  assert.deepEqual(snapshotTree(repo), before, "--purge-knowledge without --yes must not touch any file");
});

test("AC4: --yes --purge-knowledge prints git rm for tracked design/specs, does not delete them", () => {
  const repo = mkGitRepo("e108-ac4-");
  initWorkspace(repo, "local");
  addProcessEvidence(repo);
  addDomainKnowledge(repo);
  git(repo, ["add", "design", "specs"]);
  git(repo, ["commit", "-q", "-m", "tracked design/specs"]);

  const r = runAgc(repo, ["eject", "--yes", "--purge-knowledge"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.match(r.stderr, /git rm -r design specs\b/);
  assert.match(r.stderr, /Note: history still contains these files after that command\./);
  assert.ok(fs.existsSync(path.join(repo, "design", "feature.md")), "design/ must NOT be deleted (tracked)");
  assert.ok(fs.existsSync(path.join(repo, "specs", "feature.md")), "specs/ must NOT be deleted (tracked)");

  assert.equal(fs.existsSync(path.join(repo, ".current")), false);
  assert.equal(fs.existsSync(path.join(repo, "tasks.md")), false);
  assert.equal(fs.existsSync(path.join(repo, "qa_reports")), false);
  assert.equal(fs.existsSync(path.join(repo, "review_reports")), false);
  assert.equal(fs.existsSync(path.join(repo, "CLAUDE.md")), false);
  assert.equal(fs.existsSync(path.join(repo, "AGENTS.md")), false);
  assert.equal(fs.existsSync(path.join(repo, ".antigravityrules")), false);
});

test("AC5: repo-mode tracked artifacts get a git rm command, never a delete", () => {
  const repo = mkGitRepo("e108-ac5-");
  initWorkspace(repo, "repo");
  addProcessEvidence(repo);
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "-m", "everything tracked under repo mode"]);

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  for (const rel of [".current", "tasks.md", "qa_reports", "review_reports"]) {
    assert.ok(fs.existsSync(path.join(repo, rel)), `${rel} must still be on disk`);
  }
  const tracked = git(repo, ["ls-files", "--", ".current", "tasks.md", "qa_reports", "review_reports"])
    .trim()
    .split("\n")
    .filter(Boolean);
  assert.ok(tracked.some((f) => f.startsWith(".current/")));
  assert.ok(tracked.includes("tasks.md"));
  assert.ok(tracked.some((f) => f.startsWith("qa_reports/")));
  assert.ok(tracked.some((f) => f.startsWith("review_reports/")));

  assert.match(r.stderr, /git rm -r \.current tasks\.md qa_reports review_reports\b/);
  assert.doesNotMatch(r.stderr, /run from the repository root/, "root workspace must not print the subdir qualifier");
  assert.match(r.stderr, /Note: history still contains these files after that command\./);
  const gitRmMatches = r.stderr.match(/git rm -r /g) ?? [];
  assert.equal(gitRmMatches.length, 1, `expected exactly one git rm -r line, stderr=${r.stderr}`);

  assert.equal(fs.existsSync(path.join(repo, "CLAUDE.md")), false, "tracked CLAUDE.md (block-only) still deleted");
  assert.equal(fs.existsSync(path.join(repo, "AGENTS.md")), false, "tracked AGENTS.md still deleted");
  assert.equal(fs.existsSync(path.join(repo, ".antigravityrules")), false, "tracked .antigravityrules still deleted");

  assert.match(r.stdout, /\(iii\) host traces — \.git\/info\/exclude: nothing to remove/);
});

test("AC6: disposition is per-path on actual tracked state, independent of the declared artifacts value", () => {
  const repo = mkGitRepoWithCommit("e108-ac6-");
  fs.mkdirSync(path.join(repo, ".current"), { recursive: true });
  fs.writeFileSync(path.join(repo, ".current", ".config.json"), JSON.stringify({ schema_version: 2, host: "claude-code" }, null, 2) + "\n");
  fs.writeFileSync(path.join(repo, ".current", "seed.txt"), "untracked machine state\n");
  fs.mkdirSync(path.join(repo, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(repo, "qa_reports", "review_T-1.md"), "untracked evidence\n");
  fs.writeFileSync(path.join(repo, "tasks.md"), "# Tasks\n");
  git(repo, ["add", "tasks.md"]);
  git(repo, ["commit", "-q", "-m", "tracked tasks.md, legacy state"]);

  const tasksBefore = fs.readFileSync(path.join(repo, "tasks.md"), "utf-8");
  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.equal(fs.existsSync(path.join(repo, ".current")), false, ".current/ (untracked) must be deleted");
  assert.equal(fs.existsSync(path.join(repo, "qa_reports")), false, "qa_reports/ (untracked) must be deleted");
  assert.ok(fs.existsSync(path.join(repo, "tasks.md")), "tasks.md (tracked) must be left untouched");
  assert.equal(fs.readFileSync(path.join(repo, "tasks.md"), "utf-8"), tasksBefore);
  assert.match(r.stderr, /git rm -r tasks\.md\b/);
  assert.match(r.stdout, /declared artifacts mode: undeclared/);
});

test("AC7: docs/backlog.md is kept by default and handled as domain knowledge under --purge-knowledge", () => {
  {
    const repo = mkGitRepo("e108-ac7a-");
    initWorkspace(repo, "local");
    addDomainKnowledge(repo);
    const before = fs.readFileSync(path.join(repo, "docs", "backlog.md"), "utf-8");
    const r1 = runAgc(repo, ["eject"]);
    assert.equal(r1.status, 0);
    assert.match(
      r1.stdout,
      /\(ii-a\) domain knowledge — docs\/backlog\.md: KEPT \(pass --purge-knowledge to remove; never the default\) — may be this project's plan/,
    );
    const r2 = runAgc(repo, ["eject", "--yes"]);
    assert.equal(r2.status, 0);
    assert.ok(fs.existsSync(path.join(repo, "docs", "backlog.md")), "backlog.md must survive plain --yes");
    assert.equal(fs.readFileSync(path.join(repo, "docs", "backlog.md"), "utf-8"), before);
  }
  {
    const repo = mkGitRepo("e108-ac7b-");
    initWorkspace(repo, "local");
    fs.mkdirSync(path.join(repo, "docs"), { recursive: true });
    fs.writeFileSync(path.join(repo, "docs", "backlog.md"), "# Backlog\n");
    const r = runAgc(repo, ["eject", "--yes", "--purge-knowledge"]);
    assert.equal(r.status, 0, `stderr=${r.stderr}`);
    assert.equal(fs.existsSync(path.join(repo, "docs", "backlog.md")), false, "untracked backlog.md must be deleted");
  }
  {
    const repo = mkGitRepo("e108-ac7c-");
    initWorkspace(repo, "local");
    fs.mkdirSync(path.join(repo, "docs"), { recursive: true });
    fs.writeFileSync(path.join(repo, "docs", "backlog.md"), "# Backlog\n");
    git(repo, ["add", "docs/backlog.md"]);
    git(repo, ["commit", "-q", "-m", "tracked backlog"]);
    const r = runAgc(repo, ["eject", "--yes", "--purge-knowledge"]);
    assert.equal(r.status, 0, `stderr=${r.stderr}`);
    assert.ok(fs.existsSync(path.join(repo, "docs", "backlog.md")), "tracked backlog.md must not be deleted");
    assert.match(r.stderr, /git rm -r .*docs\/backlog\.md/);
  }
});

test("AC8: CLAUDE.md with user prose keeps the prose, loses only the marked block", () => {
  const repo = mkGitRepo("e108-ac8-");
  initWorkspace(repo, "local");
  const original = fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8");
  const withProse = "# My own notes\nsome prose before\n\n" + original + "\n\nsome prose after\n";
  fs.writeFileSync(path.join(repo, "CLAUDE.md"), withProse);

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.ok(fs.existsSync(path.join(repo, "CLAUDE.md")), "CLAUDE.md must be kept, not deleted");
  const after = fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8");
  assert.match(after, /^# My own notes\nsome prose before\n/);
  assert.match(after, /some prose after\n?$/);
  assert.doesNotMatch(after, /BEGIN agc-adapter/, "the marked block itself must be gone");
  assert.doesNotMatch(after, /END agc-adapter/);
  assert.match(r.stdout, /\(iii\) host traces — CLAUDE\.md: adapter block removed \(file kept, other content preserved\)/);
});

test("AC9: CLAUDE.md holding only the block is deleted entirely", () => {
  const repo = mkGitRepo("e108-ac9-");
  initWorkspace(repo, "local");

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.equal(fs.existsSync(path.join(repo, "CLAUDE.md")), false, "CLAUDE.md must be deleted, not left empty");
  assert.match(
    r.stdout,
    /\(iii\) host traces — CLAUDE\.md: adapter block removed \(file deleted, held only the block\)/,
  );
});

test("AC10: CLAUDE.md absent or unmarked is silently skipped", () => {
  {
    const repo = mkGitRepo("e108-ac10a-");
    initWorkspace(repo, "local");
    fs.rmSync(path.join(repo, "CLAUDE.md"), { force: true });
    const r = runAgc(repo, ["eject"]);
    assert.equal(r.status, 0);
    assert.doesNotMatch(r.stdout, /CLAUDE\.md/);
  }
  {
    const repo = mkGitRepo("e108-ac10b-");
    initWorkspace(repo, "local");
    fs.writeFileSync(path.join(repo, "CLAUDE.md"), "# just my own project notes\nnothing agc-related here\n");
    const before = fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8");
    const r = runAgc(repo, ["eject"]);
    assert.equal(r.status, 0, `stderr=${r.stderr}`);
    assert.equal(fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8"), before, "must not touch an unmarked file");
    assert.match(r.stdout, /CLAUDE\.md: no adapter block found — nothing to do/);
    assert.doesNotMatch(r.stdout, /alarming|error|WARNING/i);
  }
});

test("AC11: template-identical AGENTS.md/.antigravityrules are deleted", () => {
  const repo = mkGitRepo("e108-ac11-");
  initWorkspace(repo, "local");
  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.equal(fs.existsSync(path.join(repo, "AGENTS.md")), false);
  assert.equal(fs.existsSync(path.join(repo, ".antigravityrules")), false);
  assert.match(r.stdout, /\(iii\) host traces — AGENTS\.md: deleted \(matched the installed template\)/);
  assert.match(r.stdout, /\(iii\) host traces — \.antigravityrules: deleted \(matched the installed template\)/);
});

test("AC12: a non-template-matching AGENTS.md/.antigravityrules is flagged, never deleted", () => {
  const repo = mkGitRepo("e108-ac12-");
  initWorkspace(repo, "local");
  fs.appendFileSync(path.join(repo, "AGENTS.md"), "\n\n# adopter-added section\n");
  const before = fs.readFileSync(path.join(repo, "AGENTS.md"), "utf-8");

  for (const args of [["eject"], ["eject", "--yes"], ["eject", "--yes", "--purge-knowledge"]]) {
    const r = runAgc(repo, args);
    assert.equal(r.status, 0, `exit code for ${args.join(" ")} (stderr=${r.stderr})`);
    assert.ok(fs.existsSync(path.join(repo, "AGENTS.md")), `AGENTS.md must survive ${args.join(" ")}`);
    assert.equal(fs.readFileSync(path.join(repo, "AGENTS.md"), "utf-8"), before);
    assert.match(
      r.stdout,
      /\(iii\) host traces — AGENTS\.md: KEPT — may hold content beyond agc's own template; review and remove by hand/,
    );
  }
  assert.equal(fs.existsSync(path.join(repo, ".antigravityrules")), false);
});

test("AC13: absent adapter files are silently skipped", () => {
  const repo = mkGitRepo("e108-ac13-");
  fs.mkdirSync(path.join(repo, ".current"), { recursive: true });
  fs.writeFileSync(
    path.join(repo, ".current", ".config.json"),
    JSON.stringify({ schema_version: 2, host: "claude-code", artifacts: "repo" }, null, 2) + "\n",
  );
  const r = runAgc(repo, ["eject"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.doesNotMatch(r.stdout, /AGENTS\.md/);
  assert.doesNotMatch(r.stdout, /antigravityrules/);
  assert.doesNotMatch(r.stdout, /CLAUDE\.md/);
});

test("AC14: exclude-line removal never touches LANE_EXCLUDE_RULES or unrelated lines", () => {
  const repo = mkGitRepo("e108-ac14-");
  initWorkspace(repo, "local");
  fs.mkdirSync(path.join(repo, ".git", "info"), { recursive: true });
  const excludeContent =
    [...LANE_EXCLUDE_RULES, "# mine", ...ARTIFACT_EXCLUDE_RULES].join("\n") + "\n";
  fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), excludeContent);

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  const after = readExclude(repo);
  for (const line of [...LANE_EXCLUDE_RULES, "# mine"]) {
    assert.match(after, new RegExp(`^${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"), `line ${line} must survive`);
  }
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.doesNotMatch(after, new RegExp(`^${rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  }
});

test("AC7 (E243): eject skips the exclude-line plan entry cleanly on a wildcard or backslash workspace, same shape for both", (t) => {
  if (process.platform === "win32") {
    t.skip(
      'a literal backslash can never survive inside one path segment on win32 (path.sep is "\\\\") — see test/e239-init-subdir-exclude.test.mjs AC15 for the platform-behavior proof',
    );
    return;
  }
  for (const [label, name] of [
    ["wildcard", "weird[dir]"],
    ["backslash", "a\\b"],
  ]) {
    const repo = mkGitRepoWithCommit(`e108-e243-ac7-${label}-`);
    const sub = path.join(repo, name);
    fs.mkdirSync(sub, { recursive: true });
    fs.mkdirSync(path.join(sub, ".current"), { recursive: true });
    fs.writeFileSync(
      path.join(sub, ".current", ".config.json"),
      JSON.stringify({ schema_version: 2, host: "claude-code", artifacts: "local" }, null, 2) + "\n",
    );

    const r = runAgc(sub, ["eject"]);
    assert.equal(r.status, 0, `${label}: exit code (stderr=${r.stderr})`);
    assert.doesNotMatch(
      r.stdout,
      /host traces — \.git\/info\/exclude/,
      `${label}: no exclude-line plan entry — init never had a chance to write rules there`,
    );
    assert.match(r.stdout, /agc eject — plan for /, `${label}: plan still prints normally, no crash`);
    assert.match(r.stdout, ejectCannotDoRe(), `${label}: cannot-do block still present, unaffected`);
  }
});

test("AC15: subdirectory eject never touches a sibling root workspace's artifacts", () => {
  const repo = mkGitRepo("e108-ac15-");
  initWorkspace(repo, "local");
  addProcessEvidence(repo);

  const sub = path.join(repo, "sub");
  fs.mkdirSync(sub, { recursive: true });
  initWorkspace(sub, "local");
  fs.mkdirSync(path.join(sub, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(sub, "qa_reports", "review_T-1.md"), "sub evidence\n");
  fs.mkdirSync(path.join(sub, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(sub, "review_reports", "review_T-1.md"), "sub review\n");

  const rootSnapshotBefore = {
    config: fs.readFileSync(path.join(repo, ".current", ".config.json"), "utf-8"),
    tasks: fs.readFileSync(path.join(repo, "tasks.md"), "utf-8"),
    claude: fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8"),
    agents: fs.readFileSync(path.join(repo, "AGENTS.md"), "utf-8"),
    antigravity: fs.readFileSync(path.join(repo, ".antigravityrules"), "utf-8"),
  };
  const excludeBefore = readExclude(repo);

  const r = runAgc(sub, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.equal(fs.existsSync(path.join(sub, ".current")), false);
  assert.equal(fs.existsSync(path.join(sub, "tasks.md")), false);
  assert.equal(fs.existsSync(path.join(sub, "qa_reports")), false);
  assert.equal(fs.existsSync(path.join(sub, "review_reports")), false);
  assert.equal(fs.existsSync(path.join(sub, "CLAUDE.md")), false);

  assert.equal(fs.readFileSync(path.join(repo, ".current", ".config.json"), "utf-8"), rootSnapshotBefore.config);
  assert.equal(fs.readFileSync(path.join(repo, "tasks.md"), "utf-8"), rootSnapshotBefore.tasks);
  assert.equal(fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8"), rootSnapshotBefore.claude);
  assert.equal(fs.readFileSync(path.join(repo, "AGENTS.md"), "utf-8"), rootSnapshotBefore.agents);
  assert.equal(fs.readFileSync(path.join(repo, ".antigravityrules"), "utf-8"), rootSnapshotBefore.antigravity);
  assert.ok(fs.existsSync(path.join(repo, "qa_reports")), "root qa_reports/ must survive");
  assert.ok(fs.existsSync(path.join(repo, "review_reports")), "root review_reports/ must survive");

  const excludeAfter = readExclude(repo);
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.match(excludeAfter, new RegExp(`^${rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"), `root rule ${rule} must survive`);
  }
  for (const rule of ARTIFACT_EXCLUDE_RULES) {
    assert.doesNotMatch(excludeAfter, new RegExp(`^/sub${rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  }
  assert.notEqual(excludeAfter, excludeBefore, "sub/'s own lines must actually have been removed");
});

test("AC16: eject refuses inside a linked worktree, same as feature start/finish", () => {
  const repo = mkGitRepoWithCommit("e108-ac16-");
  const lane = mkTmp("e108-ac16-lane-");
  git(repo, ["worktree", "add", lane, "-b", "feat/e108-ac16"]);

  const before = snapshotTree(lane);
  const r = runAgc(lane, ["eject", "--yes"]);
  assert.equal(r.status, 1, `expected exit 1 (stdout=${r.stdout} stderr=${r.stderr})`);
  assert.match(r.stderr, /refusing to run from inside a linked git worktree/);
  const canonicalRepo = fs.realpathSync(repo);
  assert.match(r.stderr, new RegExp(`run it from the primary checkout \\(${canonicalRepo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`));
  assert.doesNotMatch(r.stdout, /agc eject — (plan|applying)/, "no plan may be printed before the refusal");
  assert.deepEqual(snapshotTree(lane), before, "zero filesystem changes on refusal");
});

test("AC17: outside a git repo, plain deletion still runs and exclude cleanup is skipped with a note", () => {
  const ws = mkTmp("e108-ac17-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", "seed.txt"), "x\n");
  fs.writeFileSync(path.join(ws, "tasks.md"), "# Tasks\n");
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "qa_reports", "review_T-1.md"), "x\n");
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "review_reports", "review_T-1.md"), "x\n");

  const r = runAgc(ws, ["eject", "--yes"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.equal(fs.existsSync(path.join(ws, ".current")), false);
  assert.equal(fs.existsSync(path.join(ws, "tasks.md")), false);
  assert.equal(fs.existsSync(path.join(ws, "qa_reports")), false);
  assert.equal(fs.existsSync(path.join(ws, "review_reports")), false);
  assert.doesNotMatch(r.stderr, /git rm/, "no possible tracked state outside git — never printed");
  assert.match(r.stdout, /deleted \(no git repo — nothing to check-ignore\)/);
  assert.match(r.stdout, /\(iii\) host traces — \.git\/info\/exclude: skipped \(not inside a git repository\)/);
});

test("AC18: idempotent second run reports nothing to eject", () => {
  const repo = mkGitRepo("e108-ac18-");
  initWorkspace(repo, "local");
  const r1 = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r1.status, 0, `first run (stderr=${r1.stderr})`);

  const before = snapshotTree(repo);
  const excludeBefore = readExclude(repo);
  const r2 = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r2.status, 0, `second run (stderr=${r2.stderr})`);
  assert.match(r2.stdout, /^agc eject — nothing to eject\.$/m);
  assert.match(r2.stdout, ejectCannotDoRe());
  assert.deepEqual(snapshotTree(repo), before, "second run must make no changes");
  assert.equal(readExclude(repo), excludeBefore);

  const r3 = runAgc(repo, ["eject"]);
  assert.equal(r3.status, 0);
  assert.match(r3.stdout, /^agc eject — nothing to eject\.$/m);
});

test("AC19: the cannot-do block is always present, in both dry-run and --yes output", () => {
  const cases = [[], ["--yes"], ["--purge-knowledge"], ["--yes", "--purge-knowledge"]];
  for (const flags of cases) {
    const repo = mkGitRepo(`e108-ac19-${flags.join("").replace(/-/g, "")}-`);
    initWorkspace(repo, "local");
    const home = mkTmpHome();
    const r = runAgc(repo, ["eject", ...flags], { home });
    assert.equal(r.status, 0, `flags=${flags.join(" ")} stderr=${r.stderr}`);
    assert.match(r.stdout, /agc eject cannot do the following — review and act on these yourself:/);
    assert.match(r.stdout, /1\. Rewrite git history:/);
    assert.match(r.stdout, /2\. Edit code comments:/);
    assert.match(r.stdout, /3\. Edit your host's MCP\/settings registration:/);
    assert.match(r.stdout, /claude mcp remove -s user agent-governance-mcp/);
    assert.match(r.stdout, /4\. Remove the machine-wide subagent templates in ~\/\.claude\/agents\/:/);
    assert.match(r.stdout, /Present:\n\s+\(none\)\n/);
  }
});

test("cannot-do item 4: installed machine-wide subagent templates are listed with the rm command", () => {
  const repo = mkGitRepo("e108-cannotdo4-");
  initWorkspace(repo, "local");
  const home = mkTmpHome();
  const agentsDir = path.join(home, ".claude", "agents");
  fs.mkdirSync(agentsDir, { recursive: true });
  const templatesDir = path.join(PROJECT_ROOT, "templates", "claude-code-agents");
  const templateNames = fs.readdirSync(templatesDir).filter((n) => n.endsWith(".md")).sort();
  assert.ok(templateNames.length > 0, "fixture precondition: shipped templates must exist");
  const first = templateNames[0];
  fs.writeFileSync(path.join(agentsDir, first), "# a real installed subagent template\n");
  fs.writeFileSync(path.join(agentsDir, "my-own-agent.md"), "# not agc's\n");

  const r = runAgc(repo, ["eject"], { home });
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  const expectedPath = path.join(agentsDir, first);
  assert.match(r.stdout, new RegExp(`Present:\\n\\s+${expectedPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n`));
  assert.doesNotMatch(r.stdout, /my-own-agent\.md/, "an adopter's own, non-shipped agent file must never be listed");
  assert.match(r.stdout, new RegExp(`rm ${expectedPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
});

test("AC20: eject never prompts, runs to completion with stdin closed", () => {
  const repo = mkGitRepo("e108-ac20-");
  initWorkspace(repo, "local");
  for (const args of [["eject"], ["eject", "--yes"]]) {
    const r = spawnSync(process.execPath, [AGC_INIT, ...args], {
      cwd: repo,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, HOME: mkTmpHome() },
      timeout: 10000,
    });
    assert.equal(r.error, undefined, `must not error/hang for ${args.join(" ")}: ${r.error}`);
    assert.notEqual(r.status, null, `must not time out for ${args.join(" ")} (signal=${r.signal})`);
  }
});

test("AC21: an unknown flag is a usage error, exit 2, no changes", () => {
  const repo = mkGitRepo("e108-ac21-");
  initWorkspace(repo, "local");
  const before = snapshotTree(repo);

  const r = runAgc(repo, ["eject", "--bogus-flag"]);
  assert.equal(r.status, 2, `stdout=${r.stdout} stderr=${r.stderr}`);
  assert.match(r.stderr, /agc eject: unknown option --bogus-flag/);
  assert.match(r.stderr, /Usage:/);
  assert.match(r.stderr, /eject \[--yes\] \[--purge-knowledge\]/);
  assert.deepEqual(snapshotTree(repo), before, "an unknown flag must make zero filesystem changes");
});

test("AC24: plan header reports the declared artifacts mode and the no-recovery note", () => {
  const repo = mkGitRepo("e108-ac24-");
  initWorkspace(repo, "local");
  git(repo, ["add", "-f", "tasks.md"]);
  git(repo, ["commit", "-q", "-m", "tasks.md tracked despite local mode"]);

  const r = runAgc(repo, ["eject"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stdout, /declared artifacts mode: local/);
  assert.match(r.stdout, /note: local mode was not in effect for the tracked path\(s\) listed below/);
  assert.match(r.stdout, /untracked paths marked DELETE have no git recovery — once deleted they are gone/);

  const repo2 = mkGitRepo("e108-ac24b-");
  initWorkspace(repo2, "repo");
  const r2 = runAgc(repo2, ["eject"]);
  assert.equal(r2.status, 0);
  assert.match(r2.stdout, /declared artifacts mode: repo/);
  assert.doesNotMatch(r2.stdout, /local mode was not in effect/);
});

test("AC25: --yes refuses while linked worktrees exist; dry-run warns", () => {
  const repo = mkGitRepoWithCommit("e108-ac25-");
  initWorkspace(repo, "local");
  const lane = mkTmp("e108-ac25-lane-");
  git(repo, ["worktree", "add", lane, "-b", "feat/e108-ac25"]);
  const canonicalLane = fs.realpathSync(lane);

  const before = snapshotTree(repo);
  const rYes = runAgc(repo, ["eject", "--yes"]);
  assert.equal(rYes.status, 1, `stdout=${rYes.stdout} stderr=${rYes.stderr}`);
  assert.match(rYes.stderr, /agc eject: refusing --yes — linked worktree\(s\) still exist and would be stranded:/);
  assert.match(rYes.stderr, new RegExp(`^  ${canonicalLane.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(rYes.stderr, /Finish or remove them first \(agc feature finish\)\./);
  assert.deepEqual(snapshotTree(repo), before, "refusal must make zero filesystem changes");

  const rDry = runAgc(repo, ["eject"]);
  assert.equal(rDry.status, 0, `stderr=${rDry.stderr}`);
  assert.match(rDry.stderr, /warning: linked worktree\(s\) still exist and would be stranded:/);
  assert.match(rDry.stderr, new RegExp(`^  ${canonicalLane.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
  assert.match(rDry.stdout, /agc eject — plan for/, "dry-run still prints the plan after the warning");
});

test("tracked host-trace: all three tracked, CLAUDE.md block-only — listed as deleted", () => {
  const repo = mkGitRepo("e108-htA-");
  initWorkspace(repo, "local");
  git(repo, ["add", "CLAUDE.md", "AGENTS.md", ".antigravityrules"]);
  git(repo, ["commit", "-q", "-m", "tracked host traces"]);

  const rDry = runAgc(repo, ["eject"]);
  assert.equal(rDry.status, 0, `stderr=${rDry.stderr}`);
  assert.match(rDry.stdout, /will change tracked file\(s\) — uncommitted until you commit:/);
  assert.match(rDry.stdout, /^  CLAUDE\.md \(deleted\)$/m, `stdout=${rDry.stdout}`);
  assert.match(rDry.stdout, /^  AGENTS\.md \(deleted\)$/m);
  assert.match(rDry.stdout, /^  \.antigravityrules \(deleted\)$/m);

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(
    r.stdout,
    /Tracked host-trace file\(s\) were changed in the working tree — this is uncommitted; review and commit it yourself:\n/,
  );
  assert.match(r.stdout, /^  CLAUDE\.md \(deleted\)$/m);
  assert.match(r.stdout, /^  AGENTS\.md \(deleted\)$/m);
  assert.match(r.stdout, /^  \.antigravityrules \(deleted\)$/m);

  const status = gitStatusShort(repo).sort();
  assert.deepEqual(status, [" D .antigravityrules", " D AGENTS.md", " D CLAUDE.md"]);
});

test("tracked host-trace: tracked CLAUDE.md with prose — listed as edited", () => {
  const repo = mkGitRepo("e108-htB-");
  initWorkspace(repo, "local");
  const original = fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8");
  fs.writeFileSync(path.join(repo, "CLAUDE.md"), "# prose\n\n" + original);
  git(repo, ["add", "CLAUDE.md", "AGENTS.md", ".antigravityrules"]);
  git(repo, ["commit", "-q", "-m", "tracked CLAUDE.md with prose"]);

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stdout, /^  CLAUDE\.md \(edited\)$/m, `stdout=${r.stdout}`);
  assert.match(r.stdout, /^  AGENTS\.md \(deleted\)$/m);
  assert.match(r.stdout, /^  \.antigravityrules \(deleted\)$/m);

  const status = gitStatusShort(repo).sort();
  assert.deepEqual(status, [" D .antigravityrules", " D AGENTS.md", " M CLAUDE.md"]);
  assert.match(fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf-8"), /^# prose\n/);
});

test("tracked host-trace: untracked host-trace files — no uncommitted-change list printed", () => {
  const repo = mkGitRepo("e108-htC-");
  initWorkspace(repo, "local");
  for (const args of [["eject"], ["eject", "--yes"]]) {
    const r = runAgc(repo, args);
    assert.equal(r.status, 0, `args=${args.join(" ")} stderr=${r.stderr}`);
    assert.doesNotMatch(r.stdout, /uncommitted/i, `args=${args.join(" ")}`);
    assert.doesNotMatch(r.stdout, /will change tracked file/);
  }
});

test("tracked host-trace: subdirectory workspace — uncommitted list uses subdir-prefixed paths", () => {
  const repo = mkGitRepo("e108-htD-");
  const sub = path.join(repo, "sub");
  fs.mkdirSync(sub, { recursive: true });
  initWorkspace(sub, "local");
  git(repo, ["add", "sub/CLAUDE.md", "sub/AGENTS.md", "sub/.antigravityrules"]);
  git(repo, ["commit", "-q", "-m", "tracked sub host traces"]);

  const r = runAgc(sub, ["eject", "--yes"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stdout, /^  sub\/CLAUDE\.md \(deleted\)$/m, `stdout=${r.stdout}`);
  assert.match(r.stdout, /^  sub\/AGENTS\.md \(deleted\)$/m);
  assert.match(r.stdout, /^  sub\/\.antigravityrules \(deleted\)$/m);
  assert.doesNotMatch(r.stdout, /^  CLAUDE\.md \(deleted\)$/m, "must never print the un-prefixed display form");
});

test("tracked host-trace: no-op branches (no block, KEPT-advisory) never appear in the change list", () => {
  const repo = mkGitRepo("e108-htG-");
  initWorkspace(repo, "local");
  fs.writeFileSync(path.join(repo, "CLAUDE.md"), "# plain notes, no agc block\n");
  fs.appendFileSync(path.join(repo, "AGENTS.md"), "\n# adopter addition\n");
  git(repo, ["add", "CLAUDE.md", "AGENTS.md", ".antigravityrules"]);
  git(repo, ["commit", "-q", "-m", "mixed host-trace states"]);

  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stdout, /^  \.antigravityrules \(deleted\)$/m, `stdout=${r.stdout}`);
  assert.doesNotMatch(r.stdout, /^  CLAUDE\.md \(/m, "the no-block no-op must not appear in the change list");
  assert.doesNotMatch(r.stdout, /^  AGENTS\.md \(/m, "the KEPT-advisory file must not appear in the change list");

  const status = gitStatusShort(repo);
  assert.deepEqual(status, [" D .antigravityrules"]);
});

test("git rm -r line: root workspace never prints the subdirectory qualifier (see AC5/AC6)", () => {
  const repo = mkGitRepoWithCommit("e108-gitrmroot-");
  fs.mkdirSync(path.join(repo, ".current"), { recursive: true });
  fs.writeFileSync(
    path.join(repo, ".current", ".config.json"),
    JSON.stringify({ schema_version: 2, host: "claude-code" }, null, 2) + "\n",
  );
  fs.writeFileSync(path.join(repo, "tasks.md"), "# Tasks\n");
  git(repo, ["add", "tasks.md"]);
  git(repo, ["commit", "-q", "-m", "tracked tasks.md at root"]);
  const r = runAgc(repo, ["eject", "--yes"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stderr, /git rm -r tasks\.md\b/);
  assert.doesNotMatch(r.stderr, /run from the repository root/);
});

test("git rm -r line: subdirectory workspace includes the repository-root qualifier", () => {
  const repo = mkGitRepoWithCommit("e108-gitrmsub-");
  const sub = path.join(repo, "sub");
  fs.mkdirSync(sub, { recursive: true });
  fs.mkdirSync(path.join(sub, ".current"), { recursive: true });
  fs.writeFileSync(
    path.join(sub, ".current", ".config.json"),
    JSON.stringify({ schema_version: 2, host: "claude-code" }, null, 2) + "\n",
  );
  fs.writeFileSync(path.join(sub, "tasks.md"), "# Tasks\n");
  git(repo, ["add", "sub/tasks.md"]);
  git(repo, ["commit", "-q", "-m", "tracked sub/tasks.md"]);

  const r = runAgc(sub, ["eject", "--yes"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.match(r.stderr, /Remove them \(from the index and the working tree\) with \(run from the repository root\):/);
  assert.match(r.stderr, /git rm -r sub\/tasks\.md\b/);
});

test("boundary: an empty-string argument is an unknown-option usage error", () => {
  const repo = mkGitRepo("e108-boundary-empty-");
  initWorkspace(repo, "local");
  const before = snapshotTree(repo);
  const r = runAgc(repo, ["eject", ""]);
  assert.equal(r.status, 2, `stderr=${r.stderr}`);
  assert.match(r.stderr, /agc eject: unknown option/);
  assert.deepEqual(snapshotTree(repo), before);
});

test("boundary: a very long garbage flag is rejected cleanly, no crash or hang", () => {
  const repo = mkGitRepo("e108-boundary-long-");
  initWorkspace(repo, "local");
  const garbage = "--" + "x".repeat(5000);
  const r = runAgc(repo, ["eject", garbage]);
  assert.equal(r.status, 2, `stderr length=${r.stderr.length}`);
  assert.match(r.stderr, /agc eject: unknown option/);
});

test("boundary: a flag-shaped argument carrying embedded whitespace/newlines is rejected, not parsed as a real flag", () => {
  const repo = mkGitRepo("e108-boundary-ws-");
  initWorkspace(repo, "local");
  const before = snapshotTree(repo);
  const r = runAgc(repo, ["eject", "--yes\n--purge-knowledge"]);
  assert.equal(r.status, 2, `stderr=${r.stderr}`);
  assert.match(r.stderr, /agc eject: unknown option/);
  assert.deepEqual(snapshotTree(repo), before, "a malformed combined flag must never be silently accepted");
});
