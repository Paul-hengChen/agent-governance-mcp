import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");
const PR_HOST_JS = path.join(ROOT, "dist", "tools", "pr-host.js");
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

async function prHostModule() {
  return import(pathToFileURL(PR_HOST_JS).href);
}

const HTTPS = "https" + ":" + "//";
const AZ_DEV_HTTPS = HTTPS + "org@" + "dev.azure.com" + "/org/proj/_git/app";
const AZ_SSH = "git@ssh.dev.azure.com:v3/org/proj/app";
const AZ_VS_HTTPS = HTTPS + "org" + ".visualstudio.com" + "/proj/_git/app";
const AZ_VS_SSH = "org@vs-ssh" + ".visualstudio.com" + ":v3/org/proj/app";
const GH_HTTPS = HTTPS + "github.com/o/r.git";
const GH_SCP = "git@github.com:o/r.git";
const GH_SSH = "ssh://git@github.com/o/r.git";
const GITLAB_HTTPS = HTTPS + "gitlab.example.com/o/r.git";

function fakeGit(originUrl) {
  const calls = [];
  const run = (args, cwd) => {
    calls.push({ args: [...args], cwd });
    const isGetUrl = args.length === 3 && args[0] === "remote" && args[1] === "get-url" && args[2] === "origin";
    if (isGetUrl && originUrl !== null) return { status: 0, stdout: `${originUrl}\n`, stderr: "" };
    if (isGetUrl) return { status: 2, stdout: "", stderr: "error: No such remote 'origin'\n" };
    return { status: 1, stdout: "", stderr: `fatal: unexpected git call in test: ${args.join(" ")}\n` };
  };
  run.calls = calls;
  return run;
}

const PRIMARY = "/nonexistent-e489-primary";

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
const agc = (cwd, args, script = AGC_INIT) =>
  spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf-8" });
const configAbs = (ws) => path.join(ws, ".current", ".config.json");
const readConfig = (ws) => JSON.parse(fs.readFileSync(configAbs(ws), "utf-8"));
const writeConfig = (ws, obj) => {
  fs.mkdirSync(path.dirname(configAbs(ws)), { recursive: true });
  fs.writeFileSync(configAbs(ws), `${JSON.stringify(obj, null, 2)}\n`);
};

function makeRepo(origin = null) {
  const r = mkTmp("e489-");
  git(r, ["init", "-q", "-b", "main"]);
  git(r, ["config", "user.email", "qa@example.com"]);
  git(r, ["config", "user.name", "QA Sentinel"]);
  git(r, ["config", "commit.gpgsign", "false"]);
  fs.writeFileSync(path.join(r, "README.md"), "x\n");
  git(r, ["add", "-A"]);
  git(r, ["commit", "-qm", "init"]);
  if (origin !== null) git(r, ["remote", "add", "origin", origin]);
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

const stdoutLines = (r) => r.stdout.split("\n");

const COPY = {
  hintNotSet: (host, originHost) =>
    `prHost not set — detected ${host} from origin (${originHost}); run agc init --pr-host=${host} to record it`,
  initDetected: (host, originHost) =>
    `agc init — detected ${host} from origin (${originHost}); run agc init --pr-host=${host} to record it`,
  initNoRemote: "agc init — no origin remote: detected none; run agc init --pr-host=none to record it",
  initUnknown: (originHost) =>
    `agc init — cannot tell the pull-request host from origin (${originHost}); run agc init --pr-host=github|azure-devops|none to record it`,
  initRecorded: (value) => `agc init — prHost ${value} recorded`,
  initBadValue: (value) => `agc init: --pr-host must be "github", "azure-devops" or "none" (got "${value}")`,
  usageInit: "  init [--artifacts=local|repo] [--adapter=shared|local] [--knowledge=local|repo] [--pr-host=github|azure-devops|none] [--pr-auto-merge=true|false]\n",
  usagePrHost: "  pr-host          print the pull-request host this workspace resolves to\n",
  prHostConfig: (host) => `${host} (from .current/.config.json)`,
  prHostOrigin: (host, originHost) => `${host} (detected from origin ${originHost}; prHost not set)`,
  prHostNone: "none (no origin remote; prHost not set)",
  prHostUnknown: (originHost) => `unknown (origin ${originHost}; prHost not set)`,
};

const PR_HOST_INIT_PREFIXES = [
  "agc init — detected ",
  "agc init — no origin remote",
  "agc init — cannot tell the pull-request host",
  "agc init — prHost ",
];
const prHostInitLines = (r) => stdoutLines(r).filter((l) => PR_HOST_INIT_PREFIXES.some((p) => l.startsWith(p)));

test("S1: the prHost config key wins over a dev.azure.com origin — host github, source config", async () => {
  const { resolvePrHost } = await prHostModule();
  const r = resolvePrHost(PRIMARY, { prHost: "github" }, fakeGit(AZ_DEV_HTTPS));
  assert.equal(r.host, "github");
  assert.equal(r.source, "config");
});

test("S2: GitHub https and scp-like origins resolve to github from origin, origin host github.com", async () => {
  const { resolvePrHost } = await prHostModule();
  for (const url of [GH_HTTPS, GH_SCP]) {
    const g = fakeGit(url);
    const r = resolvePrHost(PRIMARY, {}, g);
    assert.equal(r.host, "github", url);
    assert.equal(r.source, "origin", url);
    assert.equal(r.originHost, "github.com", url);
    assert.ok(g.calls.some((c) => c.cwd === PRIMARY), "git seam called with cwd = primary");
  }
});

test("S3: dev.azure.com https, ssh.dev.azure.com scp-like and <org>.visualstudio.com origins resolve to azure-devops from origin", async () => {
  const { resolvePrHost } = await prHostModule();
  const cases = [
    [AZ_DEV_HTTPS, "dev.azure.com"],
    [AZ_SSH, "ssh.dev.azure.com"],
    [AZ_VS_HTTPS, "org.visualstudio.com"],
  ];
  for (const [url, originHost] of cases) {
    const r = resolvePrHost(PRIMARY, {}, fakeGit(url));
    assert.equal(r.host, "azure-devops", originHost);
    assert.equal(r.source, "origin", originHost);
    assert.equal(r.originHost, originHost, "origin host is the URL's host part");
  }
});

test("S4: no origin remote resolves to none; an origin on gitlab.example.com resolves to unknown with that origin host", async () => {
  const { resolvePrHost } = await prHostModule();
  const none = resolvePrHost(PRIMARY, {}, fakeGit(null));
  assert.equal(none.host, "none");
  assert.equal(none.source, "origin");

  const unknown = resolvePrHost(PRIMARY, {}, fakeGit(GITLAB_HTTPS));
  assert.equal(unknown.host, "unknown");
  assert.equal(unknown.source, "origin");
  assert.equal(unknown.originHost, "gitlab.example.com");
});

test("Copy host table: ssh:// GitHub, vs-ssh.visualstudio.com, a local path and a file:// URL", async () => {
  const { resolvePrHost, prHostFromOriginUrl } = await prHostModule();
  const cases = [
    [GH_SSH, "github", "github.com"],
    [AZ_VS_SSH, "azure-devops", "vs-ssh.visualstudio.com"],
    ["../upstream/r.git", "unknown", "local path"],
    ["file://" + "/repos/r.git", "unknown", "local path"],
  ];
  for (const [url, host, originHost] of cases) {
    const r = resolvePrHost(PRIMARY, {}, fakeGit(url));
    assert.deepEqual([r.host, r.source, r.originHost], [host, "origin", originHost], url);
    assert.deepEqual(prHostFromOriginUrl(url), { host, originHost }, `prHostFromOriginUrl(${url})`);
  }
});

test("Copy hint.not-set: prHostNotSetHint(host, originHost) is the exact sentence E490 prints", async () => {
  const { prHostNotSetHint } = await prHostModule();
  assert.equal(prHostNotSetHint("azure-devops", "dev.azure.com"), COPY.hintNotSet("azure-devops", "dev.azure.com"));
  assert.equal(prHostNotSetHint("github", "github.com"), COPY.hintNotSet("github", "github.com"));
});

test("S5: loadConfig surfaces prHost azure-devops, drops bitbucket and adds no prHost when absent", async () => {
  const { loadConfig } = await import(pathToFileURL(CONFIG_JS).href);
  const mk = (extra) => {
    const ws = mkTmp("e489-cfg-");
    writeConfig(ws, { schema_version: 2, ...extra });
    return ws;
  };
  const az = loadConfig(mk({ prHost: "azure-devops" }));
  assert.equal(az.prHost, "azure-devops");
  const bad = loadConfig(mk({ prHost: "bitbucket" }));
  assert.ok(!Object.hasOwn(bad, "prHost"), "an unknown value is not surfaced");
  const absent = loadConfig(mk({}));
  assert.ok(!Object.hasOwn(absent, "prHost"), "no default is filled");
});

test("S6: agc init without --pr-host reports what it detected on stdout and writes no prHost key", () => {
  const az = makeRepo(AZ_DEV_HTTPS);
  const r1 = agc(az, ["init"]);
  assert.equal(r1.status, 0, r1.stderr);
  assert.ok(stdoutLines(r1).includes(COPY.initDetected("azure-devops", "dev.azure.com")), r1.stdout);
  assert.ok(!r1.stderr.includes("agc init — detected"), "init.* lines go to stdout, not stderr");
  assert.ok(!Object.hasOwn(readConfig(az), "prHost"), "no prHost written without the flag");

  const bare = makeRepo(null);
  const r2 = agc(bare, ["init"]);
  assert.equal(r2.status, 0, r2.stderr);
  assert.ok(stdoutLines(r2).includes(COPY.initNoRemote), r2.stdout);
  assert.ok(!/No such remote|fatal:/.test(r2.stderr), `the origin probe writes nothing to stderr: ${r2.stderr}`);
  assert.ok(!Object.hasOwn(readConfig(bare), "prHost"));

  const gl = makeRepo(GITLAB_HTTPS);
  const r3 = agc(gl, ["init"]);
  assert.equal(r3.status, 0, r3.stderr);
  assert.ok(stdoutLines(r3).includes(COPY.initUnknown("gitlab.example.com")), r3.stdout);
  assert.ok(!Object.hasOwn(readConfig(gl), "prHost"));

  const set = makeRepo(AZ_DEV_HTTPS);
  writeConfig(set, { schema_version: 2, host: "claude-code", artifacts: "local", prHost: "github" });
  const r4 = agc(set, ["init"]);
  assert.equal(r4.status, 0, r4.stderr);
  assert.deepEqual(prHostInitLines(r4), [], r4.stdout);
  assert.equal(readConfig(set).prHost, "github");
});

test("S7: agc init --pr-host=azure-devops records the key; --pr-host=bitbucket exits 2 with init.bad-value before writing anything", () => {
  const ws = makeRepo(AZ_DEV_HTTPS);
  assert.equal(agc(ws, ["init"]).status, 0);
  assert.ok(!Object.hasOwn(readConfig(ws), "prHost"));

  const r = agc(ws, ["init", "--pr-host=azure-devops"]);
  assert.equal(r.status, 0, r.stderr);
  const cfg = readConfig(ws);
  assert.equal(cfg.prHost, "azure-devops");
  assert.equal(cfg.schema_version, 2, "the other keys survive the upsert");
  assert.equal(cfg.host, "claude-code");
  assert.ok(stdoutLines(r).includes(COPY.initRecorded("azure-devops")), r.stdout);

  const over = agc(ws, ["init", "--pr-host=none"]);
  assert.equal(over.status, 0, over.stderr);
  assert.equal(readConfig(ws).prHost, "none");
  assert.ok(stdoutLines(over).includes(COPY.initRecorded("none")), over.stdout);

  for (const dir of [ws, makeRepo(AZ_DEV_HTTPS)]) {
    const before = snapshot(dir);
    const bad = agc(dir, ["init", "--pr-host=bitbucket"]);
    assert.equal(bad.status, 2, bad.stderr);
    assert.ok(bad.stderr.includes(COPY.initBadValue("bitbucket")), bad.stderr);
    assert.deepEqual(snapshot(dir), before, "a rejected value writes nothing");
  }
});

test("S11: agc init --pr-host=github on a fresh repo creates a config holding prHost github and schema_version 2", () => {
  const ws = makeRepo(GH_HTTPS);
  assert.ok(!fs.existsSync(configAbs(ws)));
  const r = agc(ws, ["init", "--pr-host=github"]);
  assert.equal(r.status, 0, r.stderr);
  const cfg = readConfig(ws);
  assert.equal(cfg.prHost, "github");
  assert.equal(cfg.schema_version, 2);
  assert.ok(stdoutLines(r).includes(COPY.initRecorded("github")), r.stdout);
});

test("S8: agc pr-host prints pr-host.config / .origin / .none / .unknown, exits 0 and writes nothing", () => {
  const keyed = makeRepo(AZ_DEV_HTTPS);
  writeConfig(keyed, { schema_version: 2, host: "claude-code", prHost: "github" });
  const cases = [
    [keyed, COPY.prHostConfig("github")],
    [makeRepo(AZ_DEV_HTTPS), COPY.prHostOrigin("azure-devops", "dev.azure.com")],
    [makeRepo(null), COPY.prHostNone],
    [makeRepo(GITLAB_HTTPS), COPY.prHostUnknown("gitlab.example.com")],
  ];
  for (const [dir, line] of cases) {
    const before = snapshot(dir);
    const r = agc(dir, ["pr-host"]);
    assert.equal(r.status, 0, `${line}: ${r.stderr}`);
    assert.equal(r.stdout, `${line}\n`, "exactly the one resolution line on stdout");
    assert.ok(!/No such remote|fatal:/.test(r.stderr), `git's error text stays hidden: ${r.stderr}`);
    assert.deepEqual(snapshot(dir), before, "agc pr-host is read-only");
  }
});

test("Interface: agc pr-host exits 1 naming dist/tools/pr-host.js when the module cannot be loaded", () => {
  const pkg = mkTmp("e489-sandbox-");
  fs.mkdirSync(path.join(pkg, "bin"));
  fs.copyFileSync(AGC_INIT, path.join(pkg, "bin", "agc-init.mjs"));
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(pkg, "package.json"));
  const ws = makeRepo(GH_HTTPS);
  const r = agc(ws, ["pr-host"], path.join(pkg, "bin", "agc-init.mjs"));
  assert.equal(r.status, 1, r.stderr);
  assert.ok(r.stderr.startsWith("agc pr-host: "), r.stderr);
  assert.ok(r.stderr.includes("dist/tools/pr-host.js"), r.stderr);
  assert.equal(r.stdout, "");
});

test("Copy usage.init / usage.pr-host: the usage text names --pr-host and the pr-host subcommand", () => {
  const r = spawnSync(process.execPath, [AGC_INIT], { encoding: "utf-8" });
  assert.ok(r.stderr.includes(COPY.usageInit), r.stderr);
  assert.ok(r.stderr.includes(COPY.usagePrHost), r.stderr);
});
