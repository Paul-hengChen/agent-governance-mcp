// Coded by @qa-engineer
// E498 (docs/tickets/E498.md, specs/e489-pr-auto-merge.md): whether a pull request may merge without
// a person is a property of the repository, not of its host. A repository records it once in the
// `prAutoMerge` config key (a JSON boolean), written only by `agc init --pr-auto-merge=<true|false>`
// and documented in docs/config.md; agc never writes the key on its own. What the integrator does
// with the key is E492 and is not tested here. Test titles start with the ticket scenario id
// (S1..S5) or name the Copy / Strings row or the interface detail they pin. S6 is the `npm test`
// command and has no test.
//
// Fixture repos are scratch git repos under os.tmpdir(); agc runs as the CLI.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");
const CONFIG_JS = path.join(ROOT, "dist", "tools", "config.js");
const VERSIONS_JS = path.join(ROOT, "dist", "schema", "versions.js");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

// ---------------------------------------------------------------- CLI helpers
const GH_HTTPS = "https" + ":" + "//" + "github.com/o/r.git";
const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
const agc = (cwd, args) => spawnSync(process.execPath, [AGC_INIT, ...args], { cwd, encoding: "utf-8" });
const configAbs = (ws) => path.join(ws, ".current", ".config.json");
const readConfigText = (ws) => fs.readFileSync(configAbs(ws), "utf-8");
const readConfig = (ws) => JSON.parse(readConfigText(ws));
const writeConfig = (ws, obj) => {
  fs.mkdirSync(path.dirname(configAbs(ws)), { recursive: true });
  fs.writeFileSync(configAbs(ws), `${JSON.stringify(obj, null, 2)}\n`);
};
const stdoutLines = (r) => r.stdout.split("\n");

// Scratch repo with one commit on main, a GitHub origin and no agc files.
function makeRepo() {
  const r = mkTmp("e498-");
  git(r, ["init", "-q", "-b", "main"]);
  git(r, ["config", "user.email", "qa@example.com"]);
  git(r, ["config", "user.name", "QA Sentinel"]);
  git(r, ["config", "commit.gpgsign", "false"]);
  fs.writeFileSync(path.join(r, "README.md"), "x\n");
  git(r, ["add", "-A"]);
  git(r, ["commit", "-qm", "init"]);
  git(r, ["remote", "add", "origin", GH_HTTPS]);
  return r;
}

// Every file under the repo except .git/ internals, plus the two .git files agc may touch
// (info/exclude, config), as rel -> base64 bytes: "nothing written" means this map is unchanged.
function snapshot(root) {
  const out = {};
  const walk = (dir, rel) => {
    for (const name of fs.readdirSync(dir)) {
      if (rel === "" && name === ".git") continue;
      const abs = path.join(dir, name);
      const r = rel === "" ? name : `${rel}/${name}`;
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) out[r] = `-> ${fs.readlinkSync(abs)}`;
      else if (st.isDirectory()) walk(abs, r);
      else out[r] = fs.readFileSync(abs).toString("base64");
    }
  };
  walk(root, "");
  for (const g of [".git/info/exclude", ".git/config"]) {
    const abs = path.join(root, g);
    out[g] = fs.existsSync(abs) ? fs.readFileSync(abs).toString("base64") : null;
  }
  return out;
}

// A workspace that ran plain `agc init` once: an existing config with no prAutoMerge key.
function initialisedRepo() {
  const ws = makeRepo();
  const r = agc(ws, ["init"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!Object.hasOwn(readConfig(ws), "prAutoMerge"), "plain agc init writes no prAutoMerge key");
  return ws;
}

// ---------------------------------------------------------------- Copy / Strings
const COPY = {
  recorded: (value) => `agc init — prAutoMerge ${value} recorded`,
  badValue: (value) => `agc init: --pr-auto-merge must be "true" or "false" (got "${value}")`,
  docsHeading: "### `prAutoMerge` — whether the integrator arms auto-merge (optional)",
};

async function loadConfigFor(extra) {
  const { loadConfig } = await import(pathToFileURL(CONFIG_JS).href);
  const ws = mkTmp("e498-cfg-");
  writeConfig(ws, { schema_version: 2, ...extra });
  return loadConfig(ws);
}

// ============================================================================
// loadConfig: S1 + the Copy filter row.
// WHY: the integrator (E492) branches on this key; only a real boolean is a recorded answer —
// any other value reads as "not recorded" (ask the human), never as a guess and never an error.
// ============================================================================

test("S1: loadConfig surfaces prAutoMerge false and true, drops the string \"false\" and adds no key when absent; config schema_version stays 2", async () => {
  const { CURRENT_VERSIONS } = await import(pathToFileURL(VERSIONS_JS).href);
  const no = await loadConfigFor({ prAutoMerge: false });
  assert.ok(Object.hasOwn(no, "prAutoMerge"), "false is a recorded answer, not an absence");
  assert.equal(no.prAutoMerge, false);
  const yes = await loadConfigFor({ prAutoMerge: true });
  assert.equal(yes.prAutoMerge, true);
  const str = await loadConfigFor({ prAutoMerge: "false" });
  assert.ok(!Object.hasOwn(str, "prAutoMerge"), "a string is not surfaced, not even \"false\"");
  const absent = await loadConfigFor({});
  assert.ok(!Object.hasOwn(absent, "prAutoMerge"), "no default is filled");
  assert.equal(CURRENT_VERSIONS.config, 2, "no config schema bump");
});

test("Copy loadConfig filter: null, 0, 1, \"true\", [] and {} are dropped — only a JSON boolean is surfaced", async () => {
  for (const value of [null, 0, 1, "true", [], {}]) {
    const cfg = await loadConfigFor({ prAutoMerge: value });
    assert.ok(!Object.hasOwn(cfg, "prAutoMerge"), `prAutoMerge ${JSON.stringify(value)} is not surfaced`);
  }
});

// ============================================================================
// agc init: S2, S3, S4 + interface details.
// WHY: the human records the answer once with the flag; without the flag agc never decides it,
// and a typo never leaves a partial write behind.
// ============================================================================

test("S2: agc init --pr-auto-merge=false then --pr-auto-merge=true records false then true and prints init.auto-merge-recorded each time", () => {
  const ws = initialisedRepo();

  const r1 = agc(ws, ["init", "--pr-auto-merge=false"]);
  assert.equal(r1.status, 0, r1.stderr);
  assert.equal(readConfig(ws).prAutoMerge, false, "the JSON boolean false, not a string");
  assert.ok(stdoutLines(r1).includes(COPY.recorded("false")), r1.stdout);
  assert.ok(!r1.stderr.includes("prAutoMerge"), "the recorded line goes to stdout, not stderr");

  const r2 = agc(ws, ["init", "--pr-auto-merge=true"]);
  assert.equal(r2.status, 0, r2.stderr);
  const cfg = readConfig(ws);
  assert.equal(cfg.prAutoMerge, true, "an existing value is overwritten");
  assert.equal(cfg.schema_version, 2, "the other keys survive the upsert");
  assert.equal(cfg.host, "claude-code");
  assert.ok(stdoutLines(r2).includes(COPY.recorded("true")), r2.stdout);
});

test("S3: agc init --pr-auto-merge=yes exits 2 with init.auto-merge-bad-value and leaves .current/.config.json unchanged", () => {
  const ws = initialisedRepo();
  const before = snapshot(ws);
  const r = agc(ws, ["init", "--pr-auto-merge=yes"]);
  assert.equal(r.status, 2, r.stderr);
  assert.ok(r.stderr.includes(COPY.badValue("yes")), r.stderr);
  assert.deepEqual(snapshot(ws), before, "a rejected value writes nothing");
});

test("S4: agc init without --pr-auto-merge keeps prAutoMerge false and prints no prAutoMerge line", () => {
  const ws = makeRepo();
  writeConfig(ws, { schema_version: 2, host: "claude-code", artifacts: "local", prAutoMerge: false });
  const r = agc(ws, ["init"]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readConfig(ws).prAutoMerge, false, "the key is left as it is");
  assert.ok(!r.stdout.includes("prAutoMerge"), `no prAutoMerge line on stdout: ${r.stdout}`);
  assert.ok(!r.stderr.includes("prAutoMerge"), `no prAutoMerge line on stderr: ${r.stderr}`);
});

test("Interface: agc init --pr-auto-merge=false on a fresh repo creates a config holding the JSON boolean false", () => {
  // The new-config template path: false is a value to write, not an absence.
  const ws = makeRepo();
  assert.ok(!fs.existsSync(configAbs(ws)));
  const r = agc(ws, ["init", "--pr-auto-merge=false"]);
  assert.equal(r.status, 0, r.stderr);
  const cfg = readConfig(ws);
  assert.ok(Object.hasOwn(cfg, "prAutoMerge"), "the key is in the new config");
  assert.equal(cfg.prAutoMerge, false);
  assert.equal(cfg.schema_version, 2);
  assert.ok(stdoutLines(r).includes(COPY.recorded("false")), r.stdout);
});

test("Interface: --pr-auto-merge true (space form) records true; a re-run with the value already recorded prints init.auto-merge-recorded again", () => {
  const ws = initialisedRepo();
  const r1 = agc(ws, ["init", "--pr-auto-merge", "true"]);
  assert.equal(r1.status, 0, r1.stderr);
  assert.equal(readConfig(ws).prAutoMerge, true);
  assert.ok(stdoutLines(r1).includes(COPY.recorded("true")), r1.stdout);

  const r2 = agc(ws, ["init", "--pr-auto-merge=true"]);
  assert.equal(r2.status, 0, r2.stderr);
  assert.equal(readConfig(ws).prAutoMerge, true);
  assert.ok(stdoutLines(r2).includes(COPY.recorded("true")), `same value: line printed either way: ${r2.stdout}`);
});

test("Interface: an empty value, TRUE, 1 and a bare trailing --pr-auto-merge exit 2 with init.auto-merge-bad-value and write nothing", () => {
  // Boundary inputs: the two values are case-sensitive words; the bare flag with nothing after it
  // reads as the empty value (as --pr-host does).
  const cases = [
    [["--pr-auto-merge="], ""],
    [["--pr-auto-merge=TRUE"], "TRUE"],
    [["--pr-auto-merge=1"], "1"],
    [["--pr-auto-merge"], ""],
  ];
  for (const dir of [initialisedRepo(), makeRepo()]) {
    for (const [args, got] of cases) {
      const before = snapshot(dir);
      const r = agc(dir, ["init", ...args]);
      assert.equal(r.status, 2, `${args.join(" ")}: ${r.stderr}`);
      assert.ok(r.stderr.includes(COPY.badValue(got)), r.stderr);
      assert.deepEqual(snapshot(dir), before, `${args.join(" ")} writes nothing`);
    }
  }
});

test("Interface: a malformed config warns could not add \"prAutoMerge\", prints no recorded line and stays byte-identical", () => {
  const ws = makeRepo();
  fs.mkdirSync(path.dirname(configAbs(ws)), { recursive: true });
  const broken = "{ \"schema_version\": 2, \"host\": \"claude-code\",\n";
  fs.writeFileSync(configAbs(ws), broken);
  const r = agc(ws, ["init", "--pr-auto-merge=false"]);
  assert.ok(
    r.stderr.includes(
      "agc init — warning: .current/.config.json: could not add \"prAutoMerge\" — left untouched " +
        "(not valid JSON, or the \"prAutoMerge\" key could not be rewritten unambiguously)"
    ),
    r.stderr
  );
  assert.ok(!stdoutLines(r).includes(COPY.recorded("false")), "no recorded line when nothing was recorded");
  assert.equal(readConfigText(ws), broken, "the malformed config is left untouched");
});

// ============================================================================
// Docs: S5.
// WHY: the key is a repository-level choice an adopter makes by hand; docs/config.md is where
// every key is documented, next to prHost, the other pull-request key.
// ============================================================================

test("S5: docs/config.md holds the prAutoMerge section right after the prHost section's closing ---", () => {
  const doc = fs.readFileSync(path.join(ROOT, "docs", "config.md"), "utf-8").split("\n");
  const prHost = doc.findIndex((l) => l.startsWith("### `prHost`"));
  assert.ok(prHost >= 0, "prHost section present");
  const prHostEnd = doc.findIndex((l, i) => i > prHost && l === "---");
  assert.ok(prHostEnd > prHost, "prHost closing ---");
  assert.equal(doc[prHostEnd + 1], "", "blank line after the prHost closing ---");
  assert.equal(doc[prHostEnd + 2], COPY.docsHeading, "docs.pr-auto-merge heading right after the prHost section");
  const start = prHostEnd + 2;
  const end = doc.findIndex((l, i) => i > start && l === "---");
  assert.ok(end > start, "the prAutoMerge section closes with its own ---");
  assert.ok(
    doc.slice(end + 1).find((l) => l !== "").startsWith("### Conductor — what it reads"),
    "the Conductor section follows the prAutoMerge section"
  );
  assert.equal(doc.filter((l) => l.startsWith("### `prAutoMerge`")).length, 1, "one prAutoMerge section");
  const body = doc.slice(start + 1, end).join("\n");
  // The facts the ticket lists, by the literals it fixes; the prose around them is free.
  for (const needle of [
    "true",
    "false",
    "waveDoneAt",
    '"merged"',
    "agc init --pr-auto-merge",
    ".current/.config.json",
    "primary checkout",
    "schema",
  ]) {
    assert.ok(body.includes(needle), `prAutoMerge section mentions ${needle}`);
  }
});
