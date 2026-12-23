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

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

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

function initialisedRepo() {
  const ws = makeRepo();
  const r = agc(ws, ["init"]);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!Object.hasOwn(readConfig(ws), "prAutoMerge"), "plain agc init writes no prAutoMerge key");
  return ws;
}

const COPY = {
  recorded: (value) => `agc init — prAutoMerge ${value} recorded`,
  badValue: (value) => `agc init: --pr-auto-merge must be "true" or "false" (got "${value}")`,
};

async function loadConfigFor(extra) {
  const { loadConfig } = await import(pathToFileURL(CONFIG_JS).href);
  const ws = mkTmp("e498-cfg-");
  writeConfig(ws, { schema_version: 2, ...extra });
  return loadConfig(ws);
}

test("S1: loadConfig surfaces prAutoMerge false and true, drops the string false and adds no key when absent", async () => {
  const no = await loadConfigFor({ prAutoMerge: false });
  assert.ok(Object.hasOwn(no, "prAutoMerge"), "false is a recorded answer, not an absence");
  assert.equal(no.prAutoMerge, false);
  const yes = await loadConfigFor({ prAutoMerge: true });
  assert.equal(yes.prAutoMerge, true);
  const str = await loadConfigFor({ prAutoMerge: "false" });
  assert.ok(!Object.hasOwn(str, "prAutoMerge"), "a string is not surfaced, not even \"false\"");
  const absent = await loadConfigFor({});
  assert.ok(!Object.hasOwn(absent, "prAutoMerge"), "no default is filled");
});

test("Copy loadConfig filter: null, 0, 1, \"true\", [] and {} are dropped — only a JSON boolean is surfaced", async () => {
  for (const value of [null, 0, 1, "true", [], {}]) {
    const cfg = await loadConfigFor({ prAutoMerge: value });
    assert.ok(!Object.hasOwn(cfg, "prAutoMerge"), `prAutoMerge ${JSON.stringify(value)} is not surfaced`);
  }
});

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
