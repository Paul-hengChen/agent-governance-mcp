import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILL_SCRIPTS = path.join(".claude", "skills", "agc-release-engineer", "scripts");
const release = await import(pathToFileURL(path.join(REPO, SKILL_SCRIPTS, "release.mjs")).href);
const handoffParser = await import(pathToFileURL(path.join(REPO, "dist", "tools", "handoff-parse.js")).href);

const UNCHECKED = "stopped — awaiting manual verification";
const NOT_CHECKED_YET = `status is "${UNCHECKED}" — a person has not checked it yet`;
const [OLD, NEW] = ["1.2.3", "1.2.4"];
const RELEASE_BRANCH = `release/v${NEW}`;
const DONE_MARK_EXIT = 22;

const cleanup = [];
after(() => { for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true }); });
const tempDir = (label) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `e696-${label}-`)));
  cleanup.push(dir);
  return dir;
};

const ENV = {
  ...process.env, GIT_AUTHOR_NAME: "QA Fixture", GIT_AUTHOR_EMAIL: "qa@example.com", GIT_COMMITTER_NAME: "QA Fixture", GIT_COMMITTER_EMAIL: "qa@example.com",
  GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: os.devNull, GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file",
  AGC_RELEASE_MERGE_WAIT_SECONDS: "0", AGC_RELEASE_GH_RETRY_SECONDS: "0",
};
delete ENV.AGC_RELEASE_STOP_FILE;

function git(cwd, ...args) {
  const r = spawnSync("git", args, { cwd, encoding: "utf-8", env: ENV });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}
const lastLine = (text) => text.trim().split("\n").pop();
function writeAll(root, files) {
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
}
function commitAll(root, message) {
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", message);
}

const ticket = (id, status) => [
  "---", `id: ${id}`, `title: fixture ticket ${id}`, "priority: P2", "depends on: []", "allowed paths: [src/fixture.ts]",
  "needs device or person: yes", `status: ${status}`, "---", "", "## Scenarios", "", "### S1 — a person looks at it", "",
  "- Given a starting point", "- When something happens", "- Then a result shows", "- Verification: device-or-person: look at the result", "",
].join("\n");

const HANDOFF = `---\nschema_version: 15\nactive_feature: "feat"\nstatus: "PASS"\nlast_updated: "2026-11-04T00:00:07.123Z"\nlast_agent: "code-reviewer"\n---\n# Handoff State\n\n## Pending & Handoff Notes\n- code-reviewer: PASS\n`;

const versionFiles = (v) => ({
  "package.json": `${JSON.stringify({ name: "fx", version: v }, null, 2)}\n`,
  "package-lock.json": `${JSON.stringify({ name: "fx", version: v, lockfileVersion: 3, packages: { "": { name: "fx", version: v } } }, null, 2)}\n`,
  "index.ts": `const server = new Server({\n  name: "fx",\n  version: "${v}",\n});\n`,
  "README.md": `Install: npx github:o/r#v${v}\n`,
  "docs/install.md": `Install: npx github:o/r#v${v}\n`,
});

function repoOnMain(files = {}) {
  const base = tempDir("repo"), root = path.join(base, "repo"), origin = path.join(base, "origin.git");
  fs.mkdirSync(root);
  writeAll(root, {
    ...versionFiles(OLD),
    "CHANGELOG.md": `# Changelog\n\n## [Unreleased]\n\n### Added\n- feature seven\n\n## [${OLD}] - 2026-01-01\n\n- initial\n`,
    "docs/backlog.md": "# Backlog\n\n| id | desc |\n|---|---|\n| E7 | **DONE** feature seven, not yet released |\n",
    "CLAUDE.md": `<!-- agc-version: ${OLD} -->\n`, "AGENTS.md": `# agc-version: ${OLD}\n`, ".antigravityrules": `# agc-version: ${OLD}\n`,
    ".current/_primary/handoff.md": HANDOFF,
    "tasks.md": "# Tasks\n- [x] T-E7-01\n",
  });
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "commit.gpgsign", "false");
  git(root, "config", "tag.gpgsign", "false");
  commitAll(root, "init");
  git(root, "tag", "-a", `v${OLD}`, "-m", `v${OLD}`);
  writeAll(root, { "specs/feat.md": "# feat\n", "qa_reports/review_T-E7-01.md": "review\n", ...files });
  commitAll(root, "feature seven");
  git(base, "init", "-q", "--bare", "-b", "main", origin);
  git(root, "remote", "add", "origin", origin);
  git(root, "push", "-q", "-u", "origin", "main", `v${OLD}`);
  return { base, root, origin, work: path.join(base, "work"), calls: [] };
}

function repoPreparedByHand(files = {}) {
  const fx = repoOnMain(files);
  git(fx.root, "switch", "-q", "-c", RELEASE_BRANCH);
  writeAll(fx.root, {
    ...versionFiles(NEW),
    "CHANGELOG.md": `# Changelog\n\n## [Unreleased]\n\n## [${NEW}] - 2026-01-02\n\n### Added\n- feature seven\n\n## [${OLD}] - 2026-01-01\n\n- initial\n`,
    "docs/backlog.md": `# Backlog\n\n| id | desc |\n|---|---|\n| E7 | **DONE** feature seven, shipped v${NEW} |\n`,
  });
  return fx;
}

function commitOnOriginOnly(fx, files) {
  const clone = path.join(fx.base, "other-clone");
  git(fx.base, "clone", "-q", fx.origin, clone);
  git(clone, "config", "commit.gpgsign", "false");
  writeAll(clone, files);
  commitAll(clone, "newer commit on origin");
  git(clone, "push", "-q", "origin", "main");
  return git(clone, "rev-parse", "HEAD");
}

const stubbedSpawn = (fx) => (bin, argv, opts) => {
  const name = bin === process.execPath ? `node ${path.basename(argv[0])}` : bin;
  const args = bin === process.execPath ? argv.slice(1) : argv;
  const call = [name, ...args].join(" ");
  fx.calls.push(call);
  const answer = (over = {}) => ({ status: 0, stdout: "", stderr: "", ...over });
  if (bin === "git") return spawnSync("git", argv, opts);
  if (call === "gh --version") return answer({ stdout: "gh version 2.40.0 (2023-12-07)\n" });
  if (call === "gh auth status") return answer();
  if (call.startsWith("gh pr view ")) return answer({ status: 1, stderr: "no pull requests found for branch\n" });
  if (call.startsWith("gh pr create ")) return answer({ stdout: "https://github.com/o/r/pull/1\n" });
  if (call === "npm audit --audit-level=high --json") return answer({ stdout: JSON.stringify({ vulnerabilities: {} }) });
  if (call === "npm install --package-lock-only") {
    const { version } = JSON.parse(fs.readFileSync(path.join(opts.cwd, "package.json"), "utf-8"));
    writeAll(opts.cwd, { "package-lock.json": versionFiles(version)["package-lock.json"] });
    return answer();
  }
  if (call === "npx tsc" || call === "npm test") return answer();
  if (["node check-version.mjs", "node check-transitions-sync.mjs", "node check-bookkeeping.mjs", "node verify-release.mjs", "node agc-init.mjs"].includes(name)) return answer({ stdout: "OK\n" });
  return answer({ status: 99, stderr: `the fixture refuses: ${call}\n` });
};

async function run(fx, argv, script = release) {
  const out = [], err = [];
  const code = await script.main(argv, {
    root: fx.root, env: ENV, spawn: stubbedSpawn(fx), sleep: async () => {}, out: (s) => out.push(s), err: (s) => err.push(s),
    now: () => new Date("2026-11-04T08:00:00Z"),
    importLanePaths: async () => ({ resolveCurrentLane: () => "_primary" }), importHandoffParse: async () => handoffParser,
  });
  return { code, out: out.join(""), stop: err.length > 0 ? lastLine(err.join("")) : "" };
}
const start = (fx, { dry = false, script } = {}) => run(fx, ["start", "--bump", "patch", "--tickets", "E7", "--work-dir", fx.work, ...(dry ? ["--dry-run"] : [])], script);
function prepare(fx) {
  const state = path.join(fx.base, "state.md"), message = path.join(fx.base, "message.txt");
  fs.writeFileSync(state, HANDOFF);
  fs.writeFileSync(message, `chore(release): v${NEW} — feature seven\n\nBody line.\n`);
  return run(fx, ["prepare", "--version", NEW, "--state", state, "--tickets", "E7", "--message-file", message]);
}

function snapshot(fx) {
  const files = fs.readdirSync(fx.root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath ?? e.path, e.name))
    .filter((p) => !path.relative(fx.root, p).startsWith(`.git${path.sep}`))
    .map((p) => `${path.relative(fx.root, p)} ${createHash("sha256").update(fs.readFileSync(p)).digest("hex")}`)
    .sort();
  return {
    files, index: git(fx.root, "ls-files", "-s"), status: git(fx.root, "status", "--porcelain=v1", "-uall"),
    branch: git(fx.root, "rev-parse", "--abbrev-ref", "HEAD"), refs: git(fx.root, "for-each-ref", "refs/heads", "refs/tags"), originRefs: git(fx.origin, "for-each-ref"),
  };
}

function assertStopsOn(r, ids, label) {
  assert.equal(r.code, DONE_MARK_EXIT, `${label}: exits with the DONE_MARK code; last error line: ${r.stop || "(none)"}`);
  assert.ok(r.stop.startsWith("RELEASE_STOP DONE_MARK: "), `${label}: the stop class is DONE_MARK: ${r.stop}`);
  for (const id of ids) assert.match(r.stop, new RegExp(`\\b${id}\\b`), `${label}: the stop names ${id}`);
  assert.ok(r.stop.includes(NOT_CHECKED_YET), `${label}: the stop says that a person has not checked it yet: ${r.stop}`);
}
const releaseWork = (fx) => fx.calls.filter((c) => /^(npx|npm (install|test)|git (switch|add|commit|tag|push)|gh (pr create|pr merge|release create))\b/.test(c));

test("E696 S1: release start stops with DONE_MARK on an unchecked ticket before it changes anything", async () => {
  const cases = [
    ["one unchecked ticket", { "docs/tickets/E901.md": ticket("E901", UNCHECKED), "docs/tickets/E902.md": ticket("E902", "done") }, ["E901"], {}],
    ["two unchecked tickets", { "docs/tickets/E901.md": ticket("E901", UNCHECKED), "docs/tickets/E903.md": ticket("E903", `'${UNCHECKED}'`) }, ["E901", "E903"], {}],
    ["configured ticket directory", { ".current/.config.json": "{\"ticketDir\":\"work/items\"}\n", "work/items/E901.md": ticket("E901", UNCHECKED) }, ["E901"], {}],
    ["dry run", { "docs/tickets/E901.md": ticket("E901", UNCHECKED) }, ["E901"], { dry: true }],
  ];
  for (const [label, files, ids, options] of cases) {
    const fx = repoOnMain(files);
    const before = snapshot(fx);
    const r = await start(fx, options);
    assertStopsOn(r, ids, label);
    assert.doesNotMatch(r.stop, /\bE902\b/, `${label}: a done ticket is not named`);
    assert.deepEqual(snapshot(fx), before, `${label}: files, index, branches and origin are as they were`);
    assert.deepEqual(fx.calls.filter((c) => /^(npm|npx|node|git (-c|fetch|switch))\b/.test(c)), [], `${label}: it stops before the audit, the CI check, the pull and the build`);
  }
});

test("E696 S2: release prepare stops with DONE_MARK on an unchecked ticket and makes no commit", async () => {
  const fx = repoPreparedByHand({ "docs/tickets/E901.md": ticket("E901", UNCHECKED), "docs/tickets/E902.md": ticket("E902", "done") });
  const before = snapshot(fx);
  const r = await prepare(fx);
  assertStopsOn(r, ["E901"], "prepare");
  assert.doesNotMatch(r.stop, /\bE902\b/, "a done ticket is not named");
  assert.deepEqual(snapshot(fx), before, "no commit, and no file removed, written or staged");
  assert.deepEqual(releaseWork(fx), [], "nothing is staged, committed, pushed or opened as a pull request");
});

test("E696 S3: tickets with any other status, or no ticket directory, stop neither release start nor release prepare", async () => {
  const others = {
    "docs/tickets/E911.md": ticket("E911", "done"),
    "docs/tickets/E912.md": ticket("E912", "not started"),
    "docs/tickets/E913.md": ticket("E913", "stopped — which of the two formats is wanted"),
    "docs/tickets/E914.md": ticket("E914", "stopped — waiting on E913"),
    "docs/tickets/E915.md": ticket("E915", `${UNCHECKED} of the vendor firmware`),
    "docs/tickets/README.md": ticket("E916", UNCHECKED),
  };
  for (const [label, files] of [["other statuses", others], ["no ticket directory", {}]]) {
    const onMain = repoOnMain(files);
    const started = await start(onMain);
    assert.equal(started.code, 0, `${label}: start goes on to the end: ${started.stop}`);
    assert.equal(git(onMain.root, "rev-parse", "--abbrev-ref", "HEAD"), RELEASE_BRANCH, `${label}: start created the release branch`);

    const byHand = repoPreparedByHand(files);
    const prepared = await prepare(byHand);
    assert.equal(prepared.code, 0, `${label}: prepare goes on to the end: ${prepared.stop}`);
    assert.equal(git(byHand.root, "log", "-1", "--format=%s"), `chore(release): v${NEW} — feature seven`, `${label}: prepare made the release commit`);
  }
});

test("E696 S8: release start stops with DONE_MARK on an unchecked ticket that only the pulled commits hold", async () => {
  const fx = repoOnMain({ "docs/tickets/E902.md": ticket("E902", "done") });
  const newer = commitOnOriginOnly(fx, { "docs/tickets/E901.md": ticket("E901", UNCHECKED) });
  assert.notEqual(git(fx.root, "rev-parse", "main"), newer, "fixture: the local main is behind origin/main");
  assert.equal(fs.existsSync(path.join(fx.root, "docs", "tickets", "E901.md")), false, "fixture: the local tree has no unchecked ticket");
  const r = await start(fx);
  assertStopsOn(r, ["E901"], "start after the pull");
  assert.equal(git(fx.root, "rev-parse", "HEAD"), newer, "the tree it looked at is the one it pulled");
  assert.equal(git(fx.root, "rev-parse", "--abbrev-ref", "HEAD"), "main", "it is still on main");
  assert.equal(git(fx.root, "for-each-ref", "--format=%(refname)", "refs/heads/release"), "", "no local release branch");
  assert.equal(git(fx.origin, "for-each-ref", "--format=%(refname)", "refs/heads/release"), "", "no release branch on origin");
  assert.equal(git(fx.root, "status", "--porcelain=v1", "-uall"), "", "no version bump or other change in the tree");
  assert.deepEqual(releaseWork(fx), [], "no branch, bump, build or test was started");
});

test("E696 S10: release start stops when the ticket reader cannot be loaded, and needs no reader without a ticket directory", async () => {
  const unbuilt = tempDir("unbuilt");
  fs.mkdirSync(path.join(unbuilt, SKILL_SCRIPTS), { recursive: true });
  for (const name of ["release.mjs", "gh-compat.mjs"]) fs.copyFileSync(path.join(REPO, SKILL_SCRIPTS, name), path.join(unbuilt, SKILL_SCRIPTS, name));
  const script = await import(pathToFileURL(path.join(unbuilt, SKILL_SCRIPTS, "release.mjs")).href);

  const noTickets = await start(repoOnMain(), { script });
  assert.equal(noTickets.code, 0, `without a ticket directory the script needs no build output: ${noTickets.stop}`);

  const fx = repoOnMain({ "docs/tickets/E901.md": ticket("E901", UNCHECKED) });
  const before = snapshot(fx);
  const r = await start(fx, { script });
  assert.notEqual(r.code, 0, "tickets that cannot be read are not taken as checked");
  assert.match(r.stop, /^RELEASE_STOP [A-Z_]+: .+/, "it stops with a stop record");
  assert.deepEqual(snapshot(fx), before, "no branch, version bump or other change");
});
