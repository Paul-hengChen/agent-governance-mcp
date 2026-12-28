import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(REPO, ".claude", "skills", "agc-release-engineer", "scripts", "release.mjs");
const { main } = await import(pathToFileURL(SCRIPT).href);
const parseMod = await import(pathToFileURL(path.join(REPO, "dist", "tools", "handoff-parse.js")).href);

const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

const lastLine = (s) => String(s).trim().split("\n").filter(Boolean).pop() ?? "";
const BASE_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|AGC_|GH_TOKEN$|GITHUB_TOKEN$)/.test(k)));
const ENV = {
  ...BASE_ENV, GIT_AUTHOR_NAME: "QA Fixture", GIT_AUTHOR_EMAIL: "qa@example.com", GIT_COMMITTER_NAME: "QA Fixture", GIT_COMMITTER_EMAIL: "qa@example.com",
  GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: os.devNull, GIT_TERMINAL_PROMPT: "0",
};
const G = (cwd, ...a) => {
  const r = spawnSync("git", a, { cwd, encoding: "utf-8", env: ENV, timeout: 60_000 });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

const VERSION = "1.2.4";
const BRANCH = `release/v${VERSION}`;
const REHEARSED = `release: prepare OK (v${VERSION}) — committed, not pushed`;
const HANDOFF = '---\nschema_version: 15\nactive_feature: "feat"\nstatus: "PASS"\nlast_updated: "2026-11-04T00:00:07.123Z"\nlast_agent: "code-reviewer"\n---\n# Handoff State\n\n## Pending & Handoff Notes\n- code-reviewer: PASS\n';

function mkFixture({ cites = "docs/feat.md" } = {}) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e732-prepare-")));
  cleanup.push(base);
  const origin = path.join(base, "origin.git"), root = path.join(base, "repo");
  G(base, "init", "-q", "--bare", "-b", "main", origin);
  fs.mkdirSync(root);
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  put("package.json", JSON.stringify({ name: "fx", version: "1.2.3" }, null, 2) + "\n");
  put("package-lock.json", JSON.stringify({ name: "fx", version: "1.2.3", lockfileVersion: 3, packages: { "": { name: "fx", version: "1.2.3" } } }, null, 2) + "\n");
  put("index.ts", 'const server = new Server({\n  name: "fx",\n  version: "1.2.3",\n});\n');
  put("README.md", "Install: npx github:o/r#v1.2.3\n");
  put("docs/install.md", "# Install\n\nnpx github:o/r#v1.2.3\n");
  put("docs/untouched.md", "same in both versions\n");
  put("CHANGELOG.md", `# Changelog\n\n## [Unreleased]\n\n### Added\n- feat (E7), see \`${cites}\`\n\n## [1.2.3] - 2026-10-01\n\n- older\n`);
  put("docs/backlog.md", "# Backlog\n\n| id | desc |\n|---|---|\n| E7 | **DONE** feature seven, not yet released |\n");
  put("docs/dependency-advisories.md", "# Advisories\n\n| id | row |\n|---|---|\n");
  put("CLAUDE.md", "<!-- agc-version: 1.2.3 -->\n");
  put("AGENTS.md", "# agc-version: 1.2.3\n");
  put(".antigravityrules", "# agc-version: 1.2.3\n");
  put(".current/_primary/handoff.md", HANDOFF);
  put(".current/_primary/events.jsonl", "{\"n\":1}\n");
  put("tasks.md", "# Tasks\n- [x] T-E7-01\n");
  G(root, "init", "-q", "-b", "main");
  G(root, "add", "-A");
  G(root, "commit", "-q", "-m", "init");
  G(root, "tag", "-a", "v1.2.3", "-m", "v1.2.3");
  put("specs/feat.md", "# feat\n");
  put("docs/feat.md", "# feat\n");
  put("qa_reports/review_T-E7-01.md", "review\n");
  G(root, "add", "-A");
  G(root, "commit", "-q", "-m", "feat evidence");
  G(root, "remote", "add", "origin", origin);
  G(root, "push", "-q", "-u", "origin", "main", "v1.2.3");
  return { base, root, origin, work: path.join(base, "work"), calls: [] };
}

function mkSpawn(fx) {
  return (bin, argv, opts) => {
    const isNode = bin === process.execPath;
    fx.calls.push([isNode ? "node" : bin, ...(isNode ? [path.relative(fx.root, argv[0]), ...argv.slice(1)] : argv)].join(" "));
    const res = (o) => ({ status: 0, stdout: "", stderr: "", ...o });
    if (bin === "gh") {
      const k = argv.slice(0, 2).join(" ");
      if (k === "--version") return res({ stdout: "gh version 2.40.0 (2023-12-07)\n" });
      if (k === "auth status") return res({});
      if (k === "pr view") return res({ status: 1, stderr: "no pull requests found" });
      if (k === "release view") return res({ status: 1, stderr: "release not found" });
      if (k === "pr create") return res({ stdout: "host.invalid/o/r/pull/9\n" });
      return res({ status: 99, stderr: `unexpected gh ${k}` });
    }
    if (bin === "npm" || bin === "npx") {
      const key = `${bin} ${argv.join(" ")}`;
      if (key === "npm audit --audit-level=high --json") return res({ stdout: JSON.stringify({ vulnerabilities: {} }) });
      if (key === "npm install --package-lock-only") {
        const file = path.join(opts.cwd, "package-lock.json"), lock = JSON.parse(fs.readFileSync(file, "utf-8"));
        lock.version = lock.packages[""].version = JSON.parse(fs.readFileSync(path.join(opts.cwd, "package.json"), "utf-8")).version;
        fs.writeFileSync(file, JSON.stringify(lock, null, 2) + "\n");
        return res({});
      }
      if (key === "npx tsc") return res({});
      if (key === "npm test") return res({ stdout: "# pass 9\n# fail 0\n" });
      return res({ status: 99, stderr: `unexpected ${key}` });
    }
    if (isNode) return res({ stdout: argv.includes("--ci-check") ? "check:release — CI-CHECK PASSED (0123456789ab)\n" : "OK\n" });
    return spawnSync(bin, argv, { ...opts, timeout: 60_000 });
  };
}

async function run(fx, argv) {
  const out = [], err = [];
  fx.calls = [];
  const code = await main(argv, {
    root: fx.root, spawn: mkSpawn(fx), out: (s) => out.push(s), err: (s) => err.push(s), sleep: async () => {},
    env: { ...ENV, AGC_RELEASE_STOP_FILE: path.join(fx.base, "stop-line.txt"), AGC_RELEASE_MERGE_WAIT_SECONDS: "0" },
    importLanePaths: async () => ({ resolveCurrentLane: () => "_primary" }), importHandoffParse: async () => parseMod,
    now: () => new Date("2026-11-04T08:00:00Z"),
  });
  return { code, out: out.join(""), err: err.join(""), calls: fx.calls };
}

const prepareArgs = (fx) => ["prepare", "--version", VERSION, "--state", path.join(fx.work, "state.md"), "--tickets", "E7", "--message-file", path.join(fx.work, "message.txt")];
const startArgs = (fx) => ["start", "--bump", "patch", "--tickets", "E7", "--work-dir", fx.work];
const head = (fx) => G(fx.root, "rev-parse", "HEAD");
const remoteBranch = (fx) => G(fx.root, "ls-remote", "--heads", "origin", BRANCH);
const outward = (calls) => calls.filter((c) => /^git (-c \S+ )?push\b|^gh pr\b/.test(c));

async function started(options) {
  const fx = mkFixture(options), s = await run(fx, startArgs(fx));
  assert.equal(s.code, 0, `start: ${lastLine(s.err)}`);
  assert.ok(lastLine(s.out).startsWith(`release: start OK (v${VERSION})`), lastLine(s.out));
  return fx;
}
async function rehearsed() {
  const fx = await started(), r = await run(fx, [...prepareArgs(fx), "--no-push"]);
  assert.equal(r.code, 0, `prepare --no-push: ${lastLine(r.err)}`);
  assert.equal(lastLine(r.out), REHEARSED);
  return { fx, commit: head(fx) };
}

test("S3 — prepare --no-push makes the release commit and stops before the push", async () => {
  const fx = await started(), before = head(fx);
  const r = await run(fx, [...prepareArgs(fx), "--no-push"]);
  assert.equal(r.code, 0, lastLine(r.err));
  assert.match(G(fx.root, "log", "-1", "--format=%s"), /^chore\(release\): v1\.2\.4 — /);
  assert.equal(G(fx.root, "rev-parse", "HEAD^"), before, "one commit was made");
  assert.deepEqual(outward(r.calls), [], "no git push and no gh pr command");
  assert.equal(remoteBranch(fx), "", "the remote has no release branch");
  assert.equal(lastLine(r.out), REHEARSED);
});

test("S4 — A stop of prepare is the same stop with the switch", async () => {
  const plain = await started({ cites: "docs/untouched.md" }), fx = await started({ cites: "docs/untouched.md" });
  const want = await run(plain, prepareArgs(plain));
  assert.equal(want.code, 31, "the fixture stops prepare without the switch");
  const r = await run(fx, [...prepareArgs(fx), "--no-push"]);
  assert.equal(r.code, 31, lastLine(r.err));
  assert.match(lastLine(r.err), /^RELEASE_STOP CHANGELOG_CITATION: /);
  assert.equal(lastLine(r.err), lastLine(want.err), "the stop line is the one of prepare without the switch");
  assert.doesNotMatch(G(fx.root, "log", "-1", "--format=%s"), /^chore\(release\)/);
});

test("S5 — prepare without the switch goes on from the commit of a rehearsal", async () => {
  const { fx, commit } = await rehearsed();
  const r = await run(fx, prepareArgs(fx));
  assert.equal(r.code, 0, lastLine(r.err));
  assert.equal(head(fx), commit, "no second commit");
  assert.equal(r.calls.filter((c) => c === `git push -u origin ${BRANCH}`).length, 1);
  assert.equal(r.calls.filter((c) => c.startsWith("gh pr create ")).length, 1);
  assert.equal(remoteBranch(fx).split(/\s/)[0], commit, "the remote branch is the rehearsed commit");
  assert.ok(lastLine(r.out).startsWith(`release: prepare OK (v${VERSION}) — pull request #`), lastLine(r.out));
});

test("S6 — The switch belongs to prepare, and not to a dry run of the script", async () => {
  const fx = await started();
  for (const argv of [
    [...startArgs(fx), "--no-push"],
    ["publish", "--version", VERSION, "--no-push"],
    [...prepareArgs(fx), "--no-push", "--dry-run"],
    [...prepareArgs(fx), "--dry-run", "--no-push"],
  ]) {
    const r = await run(fx, argv), label = `${argv[0]} ${argv.slice(-2).join(" ")}`;
    assert.equal(r.code, 2, label);
    assert.match(lastLine(r.err), /^RELEASE_STOP USAGE: /, label);
    assert.deepEqual(r.calls, [], `${label}: no command ran`);
  }
  const help = await run(fx, ["--help"]);
  assert.equal(help.code, 0);
  const lines = help.out.split("\n").filter((l) => l.includes("--no-push"));
  assert.equal(lines.length, 1, "one usage line names the switch");
  assert.match(lines[0], /release\.mjs prepare .*--message-file <file> \[--no-push\] \[--dry-run\]$/);
});

test("S14 — A second rehearsal in the same checkout ends at the same line", async () => {
  const { fx, commit } = await rehearsed();
  const r = await run(fx, [...prepareArgs(fx), "--no-push"]);
  assert.equal(r.code, 0, lastLine(r.err));
  assert.equal(head(fx), commit, "no second commit");
  assert.deepEqual(outward(r.calls), [], "no git push and no gh pr command");
  assert.equal(remoteBranch(fx), "", "the remote has no release branch");
  assert.equal(lastLine(r.out), REHEARSED);
});

test("S26 — --no-push given twice is a wrong command line", async () => {
  const fx = await started(), before = head(fx);
  const r = await run(fx, [...prepareArgs(fx), "--no-push", "--no-push"]);
  assert.equal(r.code, 2, lastLine(r.err));
  assert.match(lastLine(r.err), /^RELEASE_STOP USAGE: /);
  assert.deepEqual(r.calls, [], "no command ran");
  assert.equal(head(fx), before);
});
