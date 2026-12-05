// Coded by @qa-engineer
// Tests for `agc init --help` / `-h` and the unknown-argument usage error (ticket E502,
// specs/e502-init-help.md). Each test title names its scenario id. The contract under test:
// reading the help, or mistyping an argument, must never modify the user's repository —
// help and the usage error are both decided before anything is written. Scratch repos are
// real git repos under os.tmpdir() with a local identity and an isolated HOME, never this
// checkout. "Nothing created or changed" is proved by a byte snapshot of the repo tree
// (every path outside .git/, directories included) taken before and after the run.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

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
      // best effort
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

const FAKE_HOME = mkTmp("e502-home-");

function runInit(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, "init", ...args], {
    cwd,
    encoding: "utf-8",
    env: { ...process.env, HOME: FAKE_HOME, USERPROFILE: FAKE_HOME },
  });
}

// Map of every path under root except .git/ → file bytes (base64) or "<dir>".
function snapshot(root) {
  const out = {};
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      const rel = path.relative(root, abs);
      if (rel === ".git") continue;
      if (ent.isDirectory()) {
        out[rel + "/"] = "<dir>";
        walk(abs);
      } else {
        out[rel] = fs.readFileSync(abs).toString("base64");
      }
    }
  };
  walk(root);
  return out;
}

// The usage text the CLI prints, extracted verbatim from the STR_USAGE string literal
// (the same literal-extraction convention as test/e351-lane-protocol-gaps.test.mjs
// constText, but without collapsing whitespace, so the comparison is exact).
function usageText() {
  const src = fs.readFileSync(AGC_INIT, "utf-8");
  const start = src.indexOf("const STR_USAGE =");
  assert.ok(start >= 0, "STR_USAGE found in bin/agc-init.mjs");
  const end = src.indexOf(";\n", start);
  const pieces = [...src.slice(start, end).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => JSON.parse(`"${x[1]}"`));
  const text = pieces.join("");
  assert.ok(text.startsWith("Usage: agc <command>\n"), "extracted usage has its stable leading line");
  return text;
}
const USAGE = usageText();

function fmt(r) {
  return `status=${r.status}\n--- stdout ---\n${r.stdout}\n--- stderr ---\n${r.stderr}`;
}

test("S1: agc init --help prints the usage on stdout, exits 0, and creates or changes nothing", () => {
  const repo = mkGitRepo("e502-s1-");
  const before = snapshot(repo);
  const r = runInit(repo, ["--help"]);
  assert.equal(r.status, 0, fmt(r));
  assert.ok(r.stdout.includes(USAGE), `stdout holds the usage text\n${fmt(r)}`);
  assert.deepEqual(snapshot(repo), before, "help must not create or change any file or directory");
});

test("S2: agc init --artifacts=local -h in an initialised repo prints usage, exits 0, CLAUDE.md and .current/ unchanged", () => {
  const repo = mkGitRepo("e502-s2-");
  const first = runInit(repo, ["--artifacts=local"]);
  assert.equal(first.status, 0, `setup: first agc init succeeds\n${fmt(first)}`);
  assert.ok(fs.existsSync(path.join(repo, "CLAUDE.md")), "setup: CLAUDE.md exists after init");
  assert.ok(fs.existsSync(path.join(repo, ".current")), "setup: .current/ exists after init");
  const pick = (snap) =>
    Object.fromEntries(Object.entries(snap).filter(([k]) => k === "CLAUDE.md" || k.startsWith(".current/")));
  const before = snapshot(repo);
  const r = runInit(repo, ["--artifacts=local", "-h"]);
  assert.equal(r.status, 0, fmt(r));
  assert.ok(r.stdout.includes(USAGE), `stdout holds the usage text\n${fmt(r)}`);
  const afterSnap = snapshot(repo);
  assert.deepEqual(pick(afterSnap), pick(before), "CLAUDE.md and .current/ must be byte-identical after -h");
  assert.deepEqual(afterSnap, before, "-h must not change any file in the repo");
});

test("S2b: help wins over a bad value and is never taken as an option value", async (t) => {
  for (const args of [
    ["--artifacts=bogus", "--help"],
    ["--pr-host", "--help"],
  ]) {
    await t.test(`S2b: agc init ${args.join(" ")}`, () => {
      const repo = mkGitRepo("e502-s2b-");
      const before = snapshot(repo);
      const r = runInit(repo, args);
      assert.equal(r.status, 0, fmt(r));
      assert.ok(r.stdout.includes(USAGE), `stdout holds the usage text\n${fmt(r)}`);
      assert.deepEqual(snapshot(repo), before, "nothing may be created");
    });
  }
});

test("S3: an unknown argument is a usage error (exit 2) before anything is written", async (t) => {
  for (const arg of ["--bogus", "-x", ".", "--", "-"]) {
    await t.test(`S3: agc init ${arg}`, () => {
      const repo = mkGitRepo("e502-s3-");
      const before = snapshot(repo);
      const r = runInit(repo, [arg]);
      assert.equal(r.status, 2, fmt(r));
      assert.ok(
        r.stderr.startsWith(`agc init: unknown option ${arg}\n`),
        `stderr starts with the unknown-option line naming ${JSON.stringify(arg)}\n${fmt(r)}`,
      );
      assert.ok(r.stderr.includes(USAGE), `stderr holds the usage text\n${fmt(r)}`);
      assert.deepEqual(snapshot(repo), before, "nothing may be created");
    });
  }
});

test("S4: agc init --artifacts=local --pr-host none still scaffolds and exits 0", () => {
  const repo = mkGitRepo("e502-s4-");
  const r = runInit(repo, ["--artifacts=local", "--pr-host", "none"]);
  assert.equal(r.status, 0, fmt(r));
  for (const rel of [".current/.config.json", "tasks.md", "CLAUDE.md", "AGENTS.md", ".antigravityrules"]) {
    assert.ok(fs.existsSync(path.join(repo, rel)), `${rel} scaffolded\n${fmt(r)}`);
  }
  const cfg = JSON.parse(fs.readFileSync(path.join(repo, ".current", ".config.json"), "utf-8"));
  assert.equal(cfg.artifacts, "local", "--artifacts=local recorded");
  assert.equal(cfg.prHost, "none", "--pr-host none recorded");
});
