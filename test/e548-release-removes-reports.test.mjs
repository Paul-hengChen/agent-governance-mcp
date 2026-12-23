import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = await import(pathToFileURL(path.join(REPO, ".claude", "skills", "agc-release-engineer", "scripts", "release.mjs")).href)
  .catch((e) => new Proxy({}, { get: (_, k) => { if (k === "then") return undefined; throw e; } }));

const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

const GIT_ENV = {
  ...process.env, GIT_AUTHOR_NAME: "QA Fixture", GIT_AUTHOR_EMAIL: "qa@example.com", GIT_COMMITTER_NAME: "QA Fixture", GIT_COMMITTER_EMAIL: "qa@example.com",
  GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: os.devNull, GIT_TERMINAL_PROMPT: "0",
};
const G = (cwd, ...a) => {
  const r = spawnSync("git", a, { cwd, encoding: "utf-8", env: GIT_ENV });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const lastLine = (s) => String(s).trim().split("\n").filter(Boolean).pop() ?? "";
const lines = (s) => s.split("\n").filter(Boolean);

const [BASE_V, NEW_V] = ["1.2.3", "1.2.4"];
const REL_BRANCH = `release/v${NEW_V}`;

function mkRepo({ archive = {}, reports = {}, tag = true } = {}) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e548-")));
  cleanup.push(base);
  const root = path.join(base, "repo"), origin = path.join(base, "origin.git"), inputs = path.join(base, "inputs");
  for (const d of [root, inputs]) fs.mkdirSync(d);
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  put("package.json", JSON.stringify({ name: "fx", version: BASE_V }, null, 2) + "\n");
  put("index.ts", `const v = "${BASE_V}";\n`);
  put("README.md", `Install: npm i github:o/r#v${BASE_V}\n`);
  put("docs/install.md", `Install: npm i github:o/r#v${BASE_V}\n`);
  put("CHANGELOG.md", `# Changelog\n\n## [${BASE_V}] - 2026-01-01\n- initial\n`);
  put("docs/backlog.md", "# Backlog\n\n| id | desc |\n|---|---|\n| E7 | feature seven |\n| E8 | other feature |\n");
  put("CLAUDE.md", `# Claude\n<!-- agc-version: ${BASE_V} -->\n`);
  put("AGENTS.md", `# Agents\n# agc-version: ${BASE_V}\n`);
  put(".antigravityrules", `# rules\n# agc-version: ${BASE_V}\n`);
  put("tasks.md", "# Tasks\n- [x] T-E7-01\n");
  put("content/foo.md", "base\n");
  for (const [p, t] of Object.entries(archive)) put(p, t);
  G(root, "init", "-q", "-b", "main"); G(root, "config", "commit.gpgsign", "false"); G(root, "config", "tag.gpgsign", "false");
  G(root, "add", "-A"); G(root, "commit", "-q", "-m", "init");
  if (tag) G(root, "tag", "-a", `v${BASE_V}`, "-m", `v${BASE_V}`);
  if (Object.keys(reports).length > 0) {
    for (const [p, t] of Object.entries(reports)) put(p, t);
    G(root, "add", "-A"); G(root, "commit", "-q", "-m", "feature reports");
  }
  spawnSync("git", ["init", "-q", "--bare", "-b", "main", origin], { env: GIT_ENV });
  G(root, "remote", "add", "origin", origin);
  G(root, "push", "-q", "-u", "origin", "main", ...(tag ? [`v${BASE_V}`] : []));
  G(root, "switch", "-q", "-c", REL_BRANCH);
  put("package.json", JSON.stringify({ name: "fx", version: NEW_V }, null, 2) + "\n");
  put("index.ts", `const v = "${NEW_V}";\n`);
  put("README.md", `Install: npm i github:o/r#v${NEW_V}\n`);
  put("docs/install.md", `Install: npm i github:o/r#v${NEW_V}\n`);
  put("CHANGELOG.md", `# Changelog\n\n## [${NEW_V}] - 2026-01-02\n\n### Added\n- Thing in \`content/foo.md\`.\n\n## [${BASE_V}] - 2026-01-01\n- initial\n`);
  put("content/foo.md", "foo\n");
  put("specs/feat.md", "# feat\n");
  put("docs/backlog.md", `# Backlog\n\n| id | desc |\n|---|---|\n| E7 | **DONE v${NEW_V}**: feature seven |\n| E8 | other feature |\n`);
  const state = path.join(inputs, "state.json"), msg = path.join(inputs, "msg.txt");
  fs.writeFileSync(state, JSON.stringify({ last_agent: "code-reviewer", status: "PASS", active_feature: "feat", completed_tasks: ["T-E7-01"], scope_decision_why: "", pending_notes: [] }));
  fs.writeFileSync(msg, `chore(release): v${NEW_V} — add the thing\n\nBody line.\n`);
  return { root, origin, args: (dry) => ["prepare", "--version", NEW_V, "--state", state, "--tickets", "E7", "--message-file", msg, ...(dry ? ["--dry-run"] : [])] };
}

function fakeSpawn(bin, argv, opts) {
  const ok = (o = {}) => ({ status: 0, stdout: "", stderr: "", ...o });
  if (bin === "gh") {
    const k = argv.slice(0, 2).join(" ");
    if (k === "--version") return ok({ stdout: "gh version 2.40.0 (2023-12-07)\nhttps://github.com/cli/cli/releases/tag/v2.40.0\n" });
    if (k === "pr view") return ok({ status: 1, stderr: "no pull requests found for branch\n" });
    if (k === "pr create") return ok({ stdout: "https://github.com/o/r/pull/1\n" });
    return ok();
  }
  if (bin === process.execPath) return ok({ stdout: "OK\n" });
  return spawnSync(bin, argv, opts);
}

async function prepare(fx, { dry = false } = {}) {
  const out = [], err = [];
  const code = await rel.main(fx.args(dry), {
    root: fx.root, env: { ...GIT_ENV, AGC_RELEASE_MERGE_WAIT_SECONDS: "0" }, spawn: fakeSpawn, sleep: async () => {},
    out: (s) => out.push(s), err: (s) => err.push(s), importLanePaths: async () => ({ resolveCurrentLane: () => "_primary" }),
  });
  return { code, out: out.join(""), err: err.join("") };
}
const reportChanges = (fx) => lines(G(fx.root, "diff", "--name-status", "--no-renames", "HEAD~1", "HEAD", "--", "qa_reports", "review_reports")).sort();
const reportsInHead = (fx) => lines(G(fx.root, "ls-tree", "-r", "--name-only", "HEAD", "--", "qa_reports", "review_reports")).sort();
const exists = (fx, p) => fs.existsSync(path.join(fx.root, p));
const planned7a = (out) => lines(out).filter((l) => l.startsWith("release: DRY-RUN [7a] "));

test("E548 S1: prepare removes the root reports of both trees in the release commit, makes no archive folder, and leaves qa_reports/archive/ untouched", async () => {
  const OLD = "qa_reports/archive/old/review_T-OLD-01.md";
  const ROOTS = ["qa_reports/no-new-test_release-cd-v5.2.0.txt", "qa_reports/review_T-RELCD11-03.md", "review_reports/review_T-E560-01.md"];
  const fx = mkRepo({
    archive: { [OLD]: "old\n" },
    reports: Object.fromEntries(ROOTS.map((p) => [p, `${p}\n`])),
  });
  const oldBlob = G(fx.root, "rev-parse", `HEAD:${OLD}`);
  const r = await prepare(fx);
  assert.equal(r.code, 0, `prepare succeeds: ${lastLine(r.err)}`);
  assert.equal(G(fx.root, "log", "-1", "--format=%s"), `chore(release): v${NEW_V} — add the thing`, "HEAD is the release commit");
  assert.deepEqual(reportChanges(fx), ROOTS.map((p) => `D\t${p}`).sort(), "the release commit deletes exactly the three root reports and adds nothing under either tree");
  assert.deepEqual(reportsInHead(fx), [OLD], "after the release only the older archive file is left in either tree");
  for (const p of ROOTS) assert.equal(exists(fx, p), false, `${p} is gone from disk`);
  assert.deepEqual(fs.readdirSync(path.join(fx.root, "qa_reports/archive")), ["old"], "no qa_reports/archive/<feature>/ folder is created");
  assert.equal(exists(fx, "review_reports/archive"), false, "no review_reports/archive/<feature>/ folder is created");
  assert.equal(fs.readFileSync(path.join(fx.root, OLD), "utf-8"), "old\n", "the older archive file is unchanged on disk");
  assert.equal(G(fx.root, "rev-parse", `HEAD:${OLD}`), oldBlob, "and unchanged in the release commit");
  assert.ok(!r.out.includes("<CODES>"), "no <CODES> set is derived");
});

test("E548 S1a: with no archive left, the removal of the only two reports is still staged — the release commit removes them and prepare does not stop STAGING_INCOMPLETE", async () => {
  const ROOTS = ["qa_reports/review_T-RELCD11-03.md", "review_reports/review_T-RELCD11-03.md"];
  const fx = mkRepo({ reports: Object.fromEntries(ROOTS.map((p) => [p, `${p}\n`])) });
  const r = await prepare(fx);
  assert.ok(!/^RELEASE_STOP STAGING_INCOMPLETE:/.test(lastLine(r.err)), `no STAGING_INCOMPLETE stop: ${lastLine(r.err)}`);
  assert.equal(r.code, 0, `prepare succeeds: ${lastLine(r.err)}`);
  assert.equal(G(fx.root, "log", "-1", "--format=%s"), `chore(release): v${NEW_V} — add the thing`, "HEAD is the release commit");
  assert.deepEqual(reportChanges(fx), ROOTS.map((p) => `D\t${p}`).sort(), "the release commit removes both files");
  assert.deepEqual(reportsInHead(fx), [], "nothing is left under either tree in the release commit");
  assert.equal(G(fx.root, "status", "--porcelain=v1", "-uall", "--", "qa_reports", "review_reports"), "", "no report change is left outside the commit");
});

test("E548 S2: with no previous tag and root reports, a prepare dry-run does not stop EMPTY_BASELINE and step 7a plans their removal", async () => {
  const ROOTS = ["qa_reports/no-new-test_release-cd-v5.2.0.txt", "qa_reports/review_T-RELCD11-03.md"];
  const fx = mkRepo({ tag: false, reports: Object.fromEntries(ROOTS.map((p) => [p, `${p}\n`])) });
  assert.equal(spawnSync("git", ["describe", "--tags", "--abbrev=0"], { cwd: fx.root, env: GIT_ENV }).status !== 0, true, "sanity: the fixture has no previous tag");
  const r = await prepare(fx, { dry: true });
  assert.ok(!r.err.includes("EMPTY_BASELINE"), `no EMPTY_BASELINE stop: ${lastLine(r.err)}`);
  assert.equal(r.code, 0, `the dry-run succeeds: ${lastLine(r.err)}`);
  const plan = planned7a(r.out);
  for (const p of ROOTS) assert.ok(plan.some((l) => l.includes(p)), `step 7a plans the removal of ${p}: ${plan.join(" / ") || "(no 7a action)"}`);
  assert.ok(!plan.some((l) => l.includes("archive/")), `step 7a plans nothing under an archive folder: ${plan.join(" / ")}`);
  for (const p of ROOTS) assert.ok(exists(fx, p), `${p} is still on disk: a dry-run changes nothing`);
});

test("E548 S3: with no file directly under qa_reports/ or review_reports/ (absent folders, or only subfolders), a prepare dry-run plans nothing in step 7a and continues", async () => {
  const shapes = {
    "folders absent": mkRepo(),
    "subfolders only": mkRepo({ archive: { "qa_reports/archive/old/review_T-OLD-01.md": "old\n", "review_reports/archive/old/review_T-OLD-02.md": "old\n" } }),
  };
  for (const [name, fx] of Object.entries(shapes)) {
    const r = await prepare(fx, { dry: true });
    assert.equal(r.code, 0, `${name}: the dry-run succeeds: ${lastLine(r.err)}`);
    assert.deepEqual(planned7a(r.out), [], `${name}: step 7a plans no action`);
    assert.ok(!r.out.includes("<CODES>"), `${name}: no <CODES> set is derived`);
    assert.match(r.out, /^release: (DRY-RUN )?\[7b\] /m, `${name}: the run continues to step 7b`);
    assert.match(lastLine(r.out), new RegExp(`^release: prepare DRY-RUN OK \\(v${NEW_V.replace(/\./g, "\\.")}\\)`), `${name}: prepare runs to the end`);
  }
});

function ciGitSpawn(bin, argv, opts) {
  if (bin === "git" && argv[0] === "add" && argv[1] === "--update" && argv[2] === "--") {
    const check = spawnSync("git", ["ls-files", "--error-unmatch", "--", ...argv.slice(3)], opts);
    if (check.status !== 0) return { status: 128, stdout: "", stderr: String(check.stderr ?? "").split("\n").filter((l) => l.startsWith("error: ")).join("\n") + "\n" };
  }
  return fakeSpawn(bin, argv, opts);
}

test("E548 S1a (CI git): with no archive left, prepare never hands `git add --update` a report-folder pathspec that matches no tracked file — the release commit removes both reports and prepare does not stop", async () => {
  const ROOTS = ["qa_reports/review_T-RELCD11-03.md", "review_reports/review_T-RELCD11-03.md"];
  const fx = mkRepo({ reports: Object.fromEntries(ROOTS.map((p) => [p, `${p}\n`])) });
  const out = [], err = [];
  const code = await rel.main(fx.args(false), {
    root: fx.root, env: { ...GIT_ENV, AGC_RELEASE_MERGE_WAIT_SECONDS: "0" }, spawn: ciGitSpawn, sleep: async () => {},
    out: (s) => out.push(s), err: (s) => err.push(s), importLanePaths: async () => ({ resolveCurrentLane: () => "_primary" }),
  });
  const last = lastLine(err.join(""));
  assert.ok(!/^RELEASE_STOP MUTATION_FAILED:/.test(last), `no MUTATION_FAILED stop from git add --update: ${last}`);
  assert.equal(code, 0, `prepare succeeds: ${last}`);
  assert.equal(G(fx.root, "log", "-1", "--format=%s"), `chore(release): v${NEW_V} — add the thing`, "HEAD is the release commit");
  assert.deepEqual(reportChanges(fx), ROOTS.map((p) => `D\t${p}`).sort(), "the release commit removes both files");
  assert.deepEqual(reportsInHead(fx), [], "nothing is left under either tree in the release commit");
  assert.equal(G(fx.root, "status", "--porcelain=v1", "-uall", "--", "qa_reports", "review_reports"), "", "no report change is left outside the commit");
});
