// Coded by @qa-engineer
// E614 (docs/tickets/E614.md S1-S4): this repository's release tooling moves into its own release skill
// .claude/skills/agc-release-engineer/ (R16), the runner stops making governed state writes (R8), and the record
// and close-out phases go (R22).
//
// WHY: agc no longer governs releases (R7). The runner's opening write would hit the `release-engineer` agent id
// E615 removes, so `start` must read the judge's PASS and write nothing to the handoff; a whole release must still
// run start, prepare and publish from the moved script; and the deleted phases must be usage stops, not silent
// no-ops a stale workflow could call.
//
// Harness (S2, S4): the e405 runner harness — real git in a throwaway repo under os.tmpdir() with a local bare
// `origin`; gh, npm, npx and the absorbed node scripts are canned per argv through the injected `spawn`; the
// orchestrator is a recording stub that counts every load and call. No network, no real GitHub, no real npm.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import yaml from "js-yaml";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_SCRIPTS = ".claude/skills/agc-release-engineer/scripts";
const SCRIPT = path.join(REPO, SKILL_SCRIPTS, "release.mjs");
// A missing module fails each test that reads it with the load error instead of failing the file at load.
const rel = await import(pathToFileURL(SCRIPT).href).catch((e) => new Proxy({}, { get: (_, k) => { if (k === "then") return undefined; throw e; } }));
const parseMod = await import(pathToFileURL(path.join(REPO, "dist", "tools", "handoff-parse.js")).href);

const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

const sha = (b) => createHash("sha256").update(b).digest("hex");
const lastLine = (s) => String(s).trim().split("\n").filter(Boolean).pop() ?? "";
const GIT_ENV = {
  ...process.env, GIT_AUTHOR_NAME: "QA Fixture", GIT_AUTHOR_EMAIL: "qa@example.com", GIT_COMMITTER_NAME: "QA Fixture", GIT_COMMITTER_EMAIL: "qa@example.com",
  GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: os.devNull, GIT_TERMINAL_PROMPT: "0",
};
const G = (cwd, ...a) => {
  const r = spawnSync("git", a, { cwd, encoding: "utf-8", env: GIT_ENV });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

// ---------------------------------------------------------------- fixture (the e405 runner fixture)

const PASS_HANDOFF = '---\nschema_version: 15\nactive_feature: "feat"\nstatus: "PASS"\nlast_updated: "2026-11-04T00:00:07.123Z"\nlast_agent: "code-reviewer"\n---\n# Handoff State\n\n## Pending & Handoff Notes\n- code-reviewer: PASS\n';
const CHANGELOG = "# Changelog\n\n## [Unreleased]\n\n### Added\n- feat (E7)\n\n## [1.2.3] - 2026-10-01\n\n- older\n";
const BACKLOG = "# Backlog\n\n| id | desc |\n|---|---|\n| E7 | **DONE** feature seven, not yet released |\n| E8 | open thing, not yet released |\n";
const CI_PASSED = { status: 0, stdout: "check:release — CI-CHECK PASSED (0123456789ab)\n", stderr: "" };

function mkFixture() {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e614-")));
  cleanup.push(base);
  const origin = path.join(base, "origin.git"), root = path.join(base, "repo");
  spawnSync("git", ["init", "-q", "--bare", "-b", "main", origin], { env: GIT_ENV });
  fs.mkdirSync(root);
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  put("package.json", JSON.stringify({ name: "fx", version: "1.2.3", dependencies: { x: "^1.0.0" } }, null, 2) + "\n");
  put("package-lock.json", JSON.stringify({ name: "fx", version: "1.2.3", lockfileVersion: 3, packages: { "": { name: "fx", version: "1.2.3" }, "node_modules/x": { version: "1.0.0" } } }, null, 2) + "\n");
  put("index.ts", 'const server = new Server({\n  name: "fx",\n  version: "1.2.3",\n});\n');
  put("README.md", "Install: npx github:o/r#v1.2.3\n");
  put("docs/install.md", "# Install\n\nnpx github:o/r#v1.2.3\n");
  put("CHANGELOG.md", CHANGELOG);
  put("docs/backlog.md", BACKLOG);
  put("docs/dependency-advisories.md", "# Advisories\n\n| id | row |\n|---|---|\n");
  put("CLAUDE.md", "<!-- agc-version: 1.2.3 -->\n"); put("AGENTS.md", "# agc-version: 1.2.3\n"); put(".antigravityrules", "# agc-version: 1.2.3\n");
  put(".current/_primary/handoff.md", PASS_HANDOFF);
  put(".current/_primary/events.jsonl", "{\"n\":1}\n");
  put("tasks.md", "# Tasks\n- [x] T-E7-01\n");
  G(root, "init", "-q", "-b", "main"); G(root, "config", "commit.gpgsign", "false"); G(root, "config", "tag.gpgsign", "false");
  G(root, "add", "-A"); G(root, "commit", "-q", "-m", "init"); G(root, "tag", "-a", "v1.2.3", "-m", "v1.2.3");
  put("specs/feat.md", "# feat\n");
  put("qa_reports/review_T-E7-01.md", "review\n");
  G(root, "add", "-A"); G(root, "commit", "-q", "-m", "feat evidence");
  G(root, "remote", "add", "origin", origin); G(root, "push", "-q", "-u", "origin", "main", "v1.2.3");
  return { base, root, origin, work: path.join(base, "work"), stopFile: path.join(base, "stop-line.txt"), ghPrs: {}, calls: [] };
}

// gh, npm, npx and the node scripts are canned; git is real.
function mkSpawn(fx) {
  return (bin, argv, opts) => {
    const isNode = bin === process.execPath, name = isNode ? path.basename(argv[0]) : null;
    fx.calls.push({ bin: isNode ? "node" : bin, args: isNode ? [path.relative(fx.root, argv[0]), ...argv.slice(1)] : [...argv] });
    const res = (o) => ({ status: 0, stdout: "", stderr: "", ...o });
    if (bin === "gh") {
      const k = argv.slice(0, 2).join(" ");
      if (k === "--version") return res({ stdout: "gh version 2.40.0 (2023-12-07)\n" });
      if (k === "auth status") return res({});
      if (k === "pr view") { const pr = fx.ghPrs[argv[2]]; return pr ? res({ stdout: JSON.stringify(pr) }) : res({ status: 1, stderr: "no pull requests found" }); }
      if (k === "release view") return res({ status: 1, stderr: "release not found" });
      return res({ stdout: "pr-or-release-url\n" });
    }
    if (bin === "npm" || bin === "npx") {
      const key = `${bin} ${argv.join(" ")}`;
      if (key === "npm audit --audit-level=high --json") return res({ stdout: JSON.stringify({ vulnerabilities: {} }) });
      if (key === "npm install --package-lock-only") {
        const pkg = JSON.parse(fs.readFileSync(path.join(opts.cwd, "package.json"), "utf-8"));
        const lock = JSON.parse(fs.readFileSync(path.join(opts.cwd, "package-lock.json"), "utf-8"));
        lock.version = pkg.version; lock.packages[""].version = pkg.version;
        fs.writeFileSync(path.join(opts.cwd, "package-lock.json"), JSON.stringify(lock, null, 2) + "\n");
        return res({});
      }
      if (key === "npx tsc") return res({});
      if (key === "npm test") return res({ stdout: "# pass 9\n# fail 0\n" });
      return res({ status: 99, stderr: `unexpected ${key}` });
    }
    if (isNode) {
      if (name === "verify-release.mjs") return argv.includes("--ci-check") ? res(CI_PASSED) : res({ stdout: "OK\n" });
      return res({ stdout: "OK\n" });
    }
    return spawnSync(bin, argv, opts);
  };
}

// A recording stand-in for dist/tools/handoff-orchestrator.js: every load and every call is recorded.
function mkOrch() {
  const o = { imports: 0, calls: [] };
  o.load = async () => {
    o.imports++;
    return {
      handleGetState: async (a) => { o.calls.push(["tw_get_state", a]); return { content: [{ type: "text", text: JSON.stringify({ active_feature: "feat", last_agent: "code-reviewer", status: "PASS" }) }] }; },
      handleUpdateState: async (a) => { o.calls.push(["tw_update_state", a]); return { content: [{ type: "text", text: "State updated" }] }; },
    };
  };
  return o;
}

async function run(fx, argv, orch = mkOrch()) {
  const out = [], err = [];
  const code = await rel.main(argv, {
    root: fx.root, spawn: mkSpawn(fx), out: (s) => out.push(s), err: (s) => err.push(s), sleep: async () => {},
    env: { ...process.env, AGC_RELEASE_STOP_FILE: fx.stopFile, AGC_VERIFY_CI_WAIT_SECONDS: "900", AGC_RELEASE_MERGE_WAIT_SECONDS: "0" },
    importLanePaths: async () => ({ resolveCurrentLane: () => "_primary" }), importHandoffParse: async () => parseMod,
    importOrchestrator: orch.load, now: () => new Date("2026-11-04T08:00:00Z"),
  });
  return { code, out: out.join(""), err: err.join(""), orch };
}
const startArgs = (fx) => ["start", "--bump", "patch", "--tickets", "E7", "--work-dir", fx.work];

// ---------------------------------------------------------------- S1

test("S1 — The release tooling lives in the release skill", () => {
  // WHY (R16, R20): the tooling is this repository's own, not agc's; the workflow must run it from the skill.
  for (const old of ["scripts/release.mjs", "scripts/verify-release.mjs", "scripts/gh-compat.mjs", "docs/release-cd.md"]) {
    assert.equal(fs.existsSync(path.join(REPO, old)), false, `${old} no longer exists`);
  }
  for (const name of ["release.mjs", "verify-release.mjs", "gh-compat.mjs"]) {
    assert.ok(fs.statSync(path.join(REPO, SKILL_SCRIPTS, name), { throwIfNoEntry: false })?.isFile(), `${SKILL_SCRIPTS}/${name} exists`);
  }
  const wf = yaml.load(fs.readFileSync(path.join(REPO, ".github", "workflows", "release.yml"), "utf-8"));
  const runs = Object.values(wf.jobs).flatMap((j) => j.steps ?? []).map((s) => s.run ?? "");
  const targets = runs.flatMap((r) => [...r.matchAll(/(?:^|[\s;&|(])node\s+(\S+)/g)].map((m) => m[1]));
  assert.ok(targets.length > 0, "the workflow runs at least one node command");
  for (const t of targets) assert.ok(t.startsWith(`${SKILL_SCRIPTS}/`), `the workflow's node command runs ${t}, not a script under ${SKILL_SCRIPTS}/`);
});

// ---------------------------------------------------------------- S2

test("S2 — The start phase writes no governed state", async () => {
  // WHY (R8): start keeps the judge's (code-reviewer, PASS) precondition but makes no tw_update_state call, so the
  // release-engineer agent id E615 removes is never written and the handoff stays as the judge left it.
  const fx = mkFixture(), handoff = path.join(fx.root, ".current", "_primary", "handoff.md");
  const before = fs.readFileSync(handoff), orch = mkOrch();
  const r = await run(fx, startArgs(fx), orch);
  assert.equal(r.code, 0, `start exits 0: ${lastLine(r.err)}`);
  assert.match(lastLine(r.out), /^release: start OK \(v1\.2\.4\)/);
  assert.deepEqual(fs.readFileSync(path.join(fx.work, "state.md")), before, "the precondition was read: the PASS handoff is copied to the work dir");
  assert.deepEqual(orch.calls.filter(([op]) => op === "tw_update_state"), [], "the orchestrator stub records no tw_update_state call");
  assert.deepEqual(orch.calls, [], "the orchestrator stub records no call at all");
  assert.ok(!/tw_update_state/.test(r.out), "no state write is printed");
  assert.equal(sha(fs.readFileSync(handoff)), sha(before), "the handoff file is byte-identical");
});

// ---------------------------------------------------------------- S3

test("S3 — The record and close-out phases are gone", () => {
  // WHY (R8, R22): a deleted phase must be a usage stop, never a silent success a stale workflow step could rely on.
  for (const phase of ["record", "close-out"]) {
    const r = spawnSync(process.execPath, [SCRIPT, phase, "--version", "1.2.3"], { cwd: REPO, encoding: "utf-8", env: { ...process.env, AGC_RELEASE_STOP_FILE: "" } });
    assert.equal(r.status, 2, `${phase} exits 2 (stderr: ${lastLine(r.stderr)})`);
    assert.match(lastLine(r.stderr), /^RELEASE_STOP USAGE: /, `${phase}: the last stderr line is the USAGE stop`);
  }
  assert.deepEqual([...rel.RUNNER_PHASES], ["start"]);
  const codes = rel.EXIT_CLASSES.map((c) => c.code);
  for (const gone of [50, 52, 53, 54, 55, 56, 61, 62]) assert.ok(!codes.includes(gone), `EXIT_CLASSES has no ${gone}`);
});

// ---------------------------------------------------------------- S4

test("S4 — A whole release still runs start, prepare and publish", async () => {
  // WHY: moving the runner must not break the phases the Release workflow keeps; prepare and publish read the tree a
  // real start produced, so the chain is exercised end to end from the moved script.
  const fx = mkFixture();
  const s = await run(fx, startArgs(fx));
  assert.equal(s.code, 0, `start: ${lastLine(s.err)}`);
  assert.match(lastLine(s.out), /^release: start OK \(v1\.2\.4\)/);
  const p = await run(fx, ["prepare", "--version", "1.2.4", "--state", path.join(fx.work, "state.md"), "--tickets", "E7", "--message-file", path.join(fx.work, "message.txt"), "--dry-run"]);
  assert.equal(p.code, 0, `prepare --dry-run: ${lastLine(p.err)}`);
  assert.match(lastLine(p.out), /^release: prepare DRY-RUN OK \(v1\.2\.4\)/);
  // The release commit, branch push and pull request a real prepare makes, staged by hand for publish to find.
  G(fx.root, "add", "-A");
  G(fx.root, "commit", "-q", "-F", path.join(fx.work, "message.txt"));
  G(fx.root, "push", "-q", "-u", "origin", "release/v1.2.4");
  fx.ghPrs["release/v1.2.4"] = { number: 9, state: "OPEN", mergeable: "MERGEABLE", mergeStateStatus: "CLEAN", statusCheckRollup: [{ conclusion: "SUCCESS" }], mergeCommit: null, headRefOid: G(fx.root, "rev-parse", "HEAD") };
  const u = await run(fx, ["publish", "--version", "1.2.4", "--dry-run"]);
  assert.equal(u.code, 0, `publish --dry-run: ${lastLine(u.err)}`);
  assert.match(lastLine(u.out), /^release: publish DRY-RUN OK \(v1\.2\.4\)/);
});
