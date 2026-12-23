import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import { parseHandoff } from "../dist/tools/handoff.js";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");
const HOOK = path.join(PROJECT_ROOT, "bin", "agent-governance-context.mjs");

function mkTmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runInit(cwd, args = ["init"]) {
  return spawnSync(process.execPath, [AGC_INIT, ...args], {
    cwd,
    encoding: "utf-8",
  });
}

function runHook(cwd, env = {}) {
  return spawnSync(process.execPath, [HOOK], {
    cwd,
    env: { ...process.env, CLAUDE_PROJECT_DIR: cwd, ...env },
    encoding: "utf-8",
  });
}

test("AC1: agc init creates .config.json + tasks.md with expected templates, no handoff.md (re-pinned E34)", () => {
  const ws = mkTmp("agc-init-ac1-");
  const r = runInit(ws);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.match(r.stdout, /Created: \.current\/\.config\.json, tasks\.md/);
  assert.doesNotMatch(r.stdout, /handoff\.md/, "stdout must never mention handoff.md — init no longer scaffolds it (E34)");

  assert.equal(
    fs.existsSync(path.join(ws, ".current", "handoff.md")),
    false,
    "agc init must NOT create .current/handoff.md (E34 — a seeded prev tuple dead-ends ALLOWED_TRANSITIONS)",
  );

  const cfg = JSON.parse(fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8"));
  assert.deepEqual(cfg, { schema_version: 2, host: "claude-code", artifacts: "local" });

  const tasks = fs.readFileSync(path.join(ws, "tasks.md"), "utf-8");
  assert.match(tasks, /^# Tasks/m);
  assert.match(tasks, /## Completed/);
});

test("AC2: agc init leaves .config.json and tasks.md byte-for-byte unchanged on re-run of a FRESH init (re-pinned E34; scope narrowed by E100 — see companion below)", () => {
  const ws = mkTmp("agc-init-ac2-");
  assert.equal(runInit(ws).status, 0);

  const cfgPath = path.join(ws, ".current", ".config.json");
  const tasksPath = path.join(ws, "tasks.md");
  const cfgBefore = fs.readFileSync(cfgPath);
  const tasksBefore = fs.readFileSync(tasksPath);

  const r = runInit(ws);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Skipped \(already exists\): \.current\/\.config\.json, tasks\.md/);
  assert.doesNotMatch(r.stdout, /handoff\.md/, "re-run stdout must never mention handoff.md (E34)");

  assert.deepEqual(fs.readFileSync(cfgPath), cfgBefore, ".config.json unchanged");
  assert.deepEqual(fs.readFileSync(tasksPath), tasksBefore, "tasks.md unchanged");
  assert.equal(
    fs.existsSync(path.join(ws, ".current", "handoff.md")),
    false,
    "re-run must still not create handoff.md",
  );
});

test("AC2-companion (E100): a pre-existing host-less .config.json (pre-E100 shape) is CHANGED on re-run — host added, schema_version + every other key preserved", () => {
  const ws = mkTmp("agc-init-ac2-companion-hostless-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const preE100Config = '{\n  "schema_version": 1,\n  "cutApprovalAutoTier": {}\n}\n';
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), preE100Config);

  const r = runInit(ws);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.match(
    r.stdout,
    /Updated: \.current\/\.config\.json/,
    "a host-less pre-existing config must be reported under Updated:, not Skipped",
  );

  const after = fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8");
  assert.notEqual(
    after,
    preE100Config,
    "content MUST change on re-run — this is the E100 self-heal, deliberately the opposite of AC2's byte-identical claim for a fresh config",
  );
  assert.deepEqual(
    JSON.parse(after),
    { schema_version: 1, cutApprovalAutoTier: {}, host: "claude-code", artifacts: "local" },
    "host must be added, artifacts defaulted to local, and every pre-existing key preserved",
  );
});

test("AC3: agc init leaves handoff.md absent — parseHandoff returns null post-init (re-pinned E34)", () => {
  const ws = mkTmp("agc-init-ac3-");
  assert.equal(runInit(ws).status, 0);

  const state = parseHandoff(ws);
  assert.equal(state, null, "parseHandoff must return null — no handoff.md is the sanctioned fresh-workspace tuple (E34)");
});

test("AC4: package.json bin.agc maps to bin/agc-init.mjs and the file is executable", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "package.json"), "utf-8"));
  assert.equal(pkg.bin.agc, "./bin/agc-init.mjs", "bin.agc points at agc-init.mjs");
  assert.ok(fs.existsSync(AGC_INIT), "agc-init.mjs exists");
  const mode = fs.statSync(AGC_INIT).mode;
  assert.ok((mode & 0o100) !== 0, "agc-init.mjs has owner execute bit");
});

test("AC5: hook without AGC_DEFAULT_SKILL injects coordinator-lite skill + Coordinator-Lite prose", () => {
  const ws = mkTmp("agc-hook-ac5-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const env = { ...process.env };
  delete env.AGC_DEFAULT_SKILL;
  const r = spawnSync(process.execPath, [HOOK], {
    cwd: ws,
    env: { ...env, CLAUDE_PROJECT_DIR: ws },
    encoding: "utf-8",
  });
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout);
  const ctx = out.hookSpecificOutput.additionalContext;
  assert.match(ctx, /Coordinator-Lite mode/, "intro prose names Coordinator-Lite");
  assert.match(ctx, /# Skill: coordinator-lite/, "injects lite skill body");
  assert.doesNotMatch(ctx, /# Skill: coordinator\n/, "does NOT inject full coordinator skill");
});

test("AC6: hook with AGC_DEFAULT_SKILL=full injects full coordinator skill + Coordinator mode prose", () => {
  const ws = mkTmp("agc-hook-ac6-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const r = runHook(ws, { AGC_DEFAULT_SKILL: "full" });
  assert.equal(r.status, 0);
  const ctx = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(ctx, /currently in Coordinator mode/, "intro prose names full Coordinator");
  assert.match(ctx, /# Skill: coordinator\n/, "injects full coordinator skill body");
  assert.doesNotMatch(ctx, /# Skill: coordinator-lite/, "does NOT inject lite skill");
});

test("security smoke: agc with no subcommand exits non-zero and prints usage to stderr", () => {
  const ws = mkTmp("agc-init-usage-");
  const r = runInit(ws, []);
  assert.notEqual(r.status, 0, "exits non-zero");
  assert.match(r.stderr, /Usage: agc <command>/);
  assert.match(r.stderr, /\binit\b/);
  assert.match(r.stderr, /\bcheck\b/);
  assert.equal(fs.existsSync(path.join(ws, ".current")), false);
  assert.equal(fs.existsSync(path.join(ws, "tasks.md")), false);
});

test("security smoke: hook in a non-managed workspace exits 0 silently", () => {
  const ws = mkTmp("agc-hook-silent-");
  const r = runHook(ws);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "", "no stdout emitted");
});
