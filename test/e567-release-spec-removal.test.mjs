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
const REPORT = "qa_reports/review_T-E7-01.md";

function mkRepo({ feature, trackedSpec, beforeTag = {} }) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e567-")));
  cleanup.push(base);
  const root = path.join(base, "repo"), origin = path.join(base, "origin.git"), inputs = path.join(base, "inputs");
  for (const d of [root, inputs]) fs.mkdirSync(d);
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  const spec = `specs/${feature}.md`;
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
  for (const [p, t] of Object.entries(beforeTag)) put(p, t);
  G(root, "init", "-q", "-b", "main"); G(root, "config", "commit.gpgsign", "false"); G(root, "config", "tag.gpgsign", "false");
  G(root, "add", "-A"); G(root, "commit", "-q", "-m", "init");
  G(root, "tag", "-a", `v${BASE_V}`, "-m", `v${BASE_V}`);
  put(REPORT, "review\n");
  if (trackedSpec) put(spec, `# ${feature}\n`);
  G(root, "add", "-A"); G(root, "commit", "-q", "-m", `docs(release): ${feature}`);
  spawnSync("git", ["init", "-q", "--bare", "-b", "main", origin], { env: GIT_ENV });
  G(root, "remote", "add", "origin", origin);
  G(root, "push", "-q", "-u", "origin", "main", `v${BASE_V}`);
  G(root, "switch", "-q", "-c", REL_BRANCH);
  put("package.json", JSON.stringify({ name: "fx", version: NEW_V }, null, 2) + "\n");
  put("index.ts", `const v = "${NEW_V}";\n`);
  put("README.md", `Install: npm i github:o/r#v${NEW_V}\n`);
  put("docs/install.md", `Install: npm i github:o/r#v${NEW_V}\n`);
  put("CHANGELOG.md", `# Changelog\n\n## [${NEW_V}] - 2026-01-02\n\n### Added\n- Thing in \`content/foo.md\`.\n\n## [${BASE_V}] - 2026-01-01\n- initial\n`);
  put("content/foo.md", "foo\n");
  if (!trackedSpec && !(spec in beforeTag)) put(spec, `# ${feature}\n`);
  put("docs/backlog.md", `# Backlog\n\n| id | desc |\n|---|---|\n| E7 | **DONE v${NEW_V}**: feature seven |\n| E8 | other feature |\n`);
  const state = path.join(inputs, "state.json"), msg = path.join(inputs, "msg.txt");
  fs.writeFileSync(state, JSON.stringify({ last_agent: "code-reviewer", status: "PASS", active_feature: feature, completed_tasks: ["T-E7-01"], scope_decision_why: "", pending_notes: [] }));
  fs.writeFileSync(msg, `chore(release): v${NEW_V} — add the thing\n\nBody line.\n`);
  return { root, spec, args: (dry) => ["prepare", "--version", NEW_V, "--state", state, "--tickets", "E7", "--message-file", msg, ...(dry ? ["--dry-run"] : [])] };
}

const fakeSpawn = (failBookkeeping = false) => (bin, argv, opts) => {
  if (failBookkeeping && bin === process.execPath && argv.some((a) => String(a).endsWith("check-bookkeeping.mjs"))) {
    return { status: 1, stdout: "", stderr: "id order broken\n" };
  }
  return cannedSpawn(bin, argv, opts);
};
function cannedSpawn(bin, argv, opts) {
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

async function prepare(fx, { dry = false, failBookkeeping = false } = {}) {
  const out = [], err = [];
  const code = await rel.main(fx.args(dry), {
    root: fx.root, env: { ...GIT_ENV, AGC_RELEASE_MERGE_WAIT_SECONDS: "0" }, spawn: fakeSpawn(failBookkeeping), sleep: async () => {},
    out: (s) => out.push(s), err: (s) => err.push(s), importLanePaths: async () => ({ resolveCurrentLane: () => "_primary" }),
  });
  return { code, out: out.join(""), err: err.join("") };
}
const commitChanges = (fx) => lines(G(fx.root, "diff", "--name-status", "--no-renames", "HEAD~1", "HEAD", "--", "specs", "qa_reports")).sort();
const exists = (fx, p) => fs.existsSync(path.join(fx.root, p));
const isReleaseCommit = (fx) => G(fx.root, "log", "-1", "--format=%s") === `chore(release): v${NEW_V} — add the thing`;
const planned7a = (out) => lines(out).filter((l) => l.startsWith("release: DRY-RUN [7a] "));

test("E567 S1: prepare's release commit deletes the tracked release spec specs/<active_feature>.md together with the root report", async () => {
  const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec: true });
  assert.equal(G(fx.root, "ls-files", "--", fx.spec), fx.spec, "sanity: the base branch tracks the release spec");
  const r = await prepare(fx);
  assert.equal(r.code, 0, `prepare succeeds: ${lastLine(r.err)}`);
  assert.ok(isReleaseCommit(fx), "HEAD is the release commit");
  assert.deepEqual(commitChanges(fx), [`D\t${REPORT}`, `D\t${fx.spec}`].sort(), "the release commit deletes the release spec and the report, nothing else under specs/ or qa_reports/");
  assert.equal(exists(fx, fx.spec), false, "the release spec is gone from disk");
  assert.equal(G(fx.root, "ls-tree", "-r", "--name-only", "HEAD", "--", "specs"), "", "no spec is left in the release commit's tree");
  assert.equal(G(fx.root, "status", "--porcelain=v1", "-uall", "--", "specs", "qa_reports"), "", "no spec or report change is left outside the commit");
});

test("E567 S2: after Step 7a removes the tracked release spec, step 8a-3 does not stop SPEC_UNCLASSIFIABLE and prepare continues to the release commit", async () => {
  const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec: true });
  const r = await prepare(fx);
  assert.ok(!r.err.includes("SPEC_UNCLASSIFIABLE"), `no SPEC_UNCLASSIFIABLE stop: ${lastLine(r.err)}`);
  assert.notEqual(r.code, 33, "prepare does not exit 33");
  assert.match(r.out, /^release: \[8a-3\] /m, "step 8a-3 ran and logged its classification");
  assert.ok(!/^release: \[8a-3\] AC4: (SKIP|UNCLASSIFIABLE)/m.test(r.out), "8a-3 sees the release spec as present (neither the SKIP nor the UNCLASSIFIABLE branch)");
  assert.equal(r.code, 0, `prepare continues past 8a-3 and succeeds: ${lastLine(r.err)}`);
  assert.ok(isReleaseCommit(fx), "HEAD is the release commit");
  assert.equal(exists(fx, fx.spec), false, "Step 7a removed the release spec before 8a-3 ran");
  assert.ok(commitChanges(fx).includes(`D\t${fx.spec}`), "and the release commit deletes it");
});

test("E567 S3: the removed spec is named from active_feature, not from the version — release-cd-v1.2.4-r2 at version 1.2.4", async () => {
  const DECOY = "specs/release-cd-v1.2.4.md";
  const fx = mkRepo({ feature: "release-cd-v1.2.4-r2", trackedSpec: true, beforeTag: { [DECOY]: "# decoy\n" } });
  const r = await prepare(fx);
  assert.equal(r.code, 0, `prepare succeeds: ${lastLine(r.err)}`);
  assert.ok(isReleaseCommit(fx), "HEAD is the release commit");
  assert.deepEqual(commitChanges(fx), [`D\t${REPORT}`, "D\tspecs/release-cd-v1.2.4-r2.md"].sort(), "the release commit deletes specs/release-cd-v1.2.4-r2.md and the report, and not the version-named decoy");
  assert.equal(exists(fx, "specs/release-cd-v1.2.4-r2.md"), false, "the -r2 release spec is gone from disk");
  assert.equal(fs.readFileSync(path.join(fx.root, DECOY), "utf-8"), "# decoy\n", "the version-named spec is untouched on disk");
  assert.equal(G(fx.root, "ls-tree", "-r", "--name-only", "HEAD", "--", DECOY), DECOY, "and still in the release commit's tree");
});

test("E567 S4: a prepare dry-run lists the removal of the tracked release spec with the report removals in step 7a, and changes nothing", async () => {
  const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec: true });
  const head = G(fx.root, "rev-parse", "HEAD");
  const status = G(fx.root, "status", "--porcelain=v1", "-uall");
  const r = await prepare(fx, { dry: true });
  assert.equal(r.code, 0, `the dry-run succeeds: ${lastLine(r.err)}`);
  const plan = planned7a(r.out);
  assert.ok(plan.some((l) => l.includes(REPORT)), `step 7a plans the report removal: ${plan.join(" / ") || "(no 7a action)"}`);
  assert.ok(plan.some((l) => l.includes(fx.spec)), `step 7a plans the removal of ${fx.spec} with it: ${plan.join(" / ") || "(no 7a action)"}`);
  assert.ok(!plan.some((l) => l.includes("specs/") && !l.includes(fx.spec)), `step 7a plans no other spec: ${plan.join(" / ")}`);
  assert.equal(exists(fx, fx.spec), true, "the release spec is still on disk");
  assert.equal(exists(fx, REPORT), true, "the report is still on disk");
  assert.equal(G(fx.root, "rev-parse", "HEAD"), head, "no commit is made");
  assert.equal(G(fx.root, "status", "--porcelain=v1", "-uall"), status, "the worktree and index are unchanged");
});

test("E567 S5: an untracked release spec on disk is handled as today — 7a removes the reports only, the release commit adds the spec, and 8a-3 passes", async () => {
  const plan = await (async () => {
    const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec: false });
    const r = await prepare(fx, { dry: true });
    assert.equal(r.code, 0, `the dry-run succeeds: ${lastLine(r.err)}`);
    return planned7a(r.out);
  })();
  assert.ok(plan.some((l) => l.includes(REPORT)), `step 7a plans the report removal: ${plan.join(" / ") || "(no 7a action)"}`);
  assert.ok(!plan.some((l) => l.includes("specs/")), `step 7a's removal set is the reports only: ${plan.join(" / ")}`);

  const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec: false });
  assert.equal(G(fx.root, "ls-files", "--", fx.spec), "", "sanity: the release spec is not tracked");
  const r = await prepare(fx);
  assert.ok(!r.err.includes("SPEC_UNCLASSIFIABLE") && !r.err.includes("SPEC_REQUIRE"), `8a-3 passes: ${lastLine(r.err)}`);
  assert.equal(r.code, 0, `prepare succeeds: ${lastLine(r.err)}`);
  assert.ok(isReleaseCommit(fx), "HEAD is the release commit");
  assert.deepEqual(commitChanges(fx), [`D\t${REPORT}`, `A\t${fx.spec}`].sort(), "the release commit deletes the report and adds the spec");
  assert.equal(fs.readFileSync(path.join(fx.root, fx.spec), "utf-8"), "# release-cd-v1.2.4\n", "the spec stays on disk");
});

test("E567 S7: a prepare re-run after the release commit makes no second commit and Step 7a removes no spec — the spec removed by the first run (S1 shape) and the spec added by it (S5 shape)", async () => {
  for (const [shape, trackedSpec] of [["S1 shape: tracked spec removed by the first run", true], ["S5 shape: untracked spec added by the first run", false]]) {
    const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec });
    const first = await prepare(fx);
    assert.equal(first.code, 0, `${shape}: the first prepare succeeds: ${lastLine(first.err)}`);
    assert.ok(isReleaseCommit(fx), `${shape}: HEAD is the release commit after the first run`);
    const head = G(fx.root, "rev-parse", "HEAD");
    const tree = G(fx.root, "ls-tree", "-r", "--name-only", "HEAD", "--", "specs");
    const onDisk = exists(fx, fx.spec);
    const again = await prepare(fx);
    assert.equal(again.code, 0, `${shape}: the re-run resumes and exits 0: ${lastLine(again.err)}`);
    assert.equal(G(fx.root, "rev-parse", "HEAD"), head, `${shape}: the re-run makes no second commit`);
    assert.equal(G(fx.root, "rev-list", "--count", "HEAD", "^main"), "1", `${shape}: exactly one commit on the release branch`);
    assert.equal(G(fx.root, "ls-tree", "-r", "--name-only", "HEAD", "--", "specs"), tree, `${shape}: the specs/ tree of HEAD is unchanged`);
    assert.equal(exists(fx, fx.spec), onDisk, `${shape}: Step 7a removed no spec from disk on the re-run`);
    assert.equal(G(fx.root, "status", "--porcelain=v1", "-uall", "--", "specs"), "", `${shape}: no spec removal is left staged or unstaged`);
  }
});

test("E567 S8: a tracked release spec outside the release range still stops SPEC_REQUIRE — Step 7a's own removal of it does not put it in the range", async () => {
  const feature = "release-cd-v1.2.4", spec = `specs/${feature}.md`;
  const fx = mkRepo({ feature, trackedSpec: false, beforeTag: { [spec]: `# ${feature}\n` } });
  assert.equal(G(fx.root, "ls-files", "--", spec), spec, "sanity: the release spec is tracked");
  assert.equal(G(fx.root, "diff", "--name-only", `v${BASE_V}..HEAD`, "--", spec), "", "sanity: and not changed in the release range");
  const head = G(fx.root, "rev-parse", "HEAD");
  const r = await prepare(fx);
  assert.equal(r.code, 32, `prepare stops SPEC_REQUIRE (exit 32): ${lastLine(r.err)}`);
  assert.match(lastLine(r.err), /^RELEASE_STOP SPEC_REQUIRE: /, "the last stderr line is the SPEC_REQUIRE stop record");
  assert.ok(lastLine(r.err).includes(`${spec} is absent from the release range <prev-tag>..HEAD`), lastLine(r.err));
  assert.equal(G(fx.root, "rev-parse", "HEAD"), head, "no commit is made");
});

const removedSpecRequireText = (spec) =>
  `Release commit incomplete: ${spec} is absent from the release range <prev-tag>..HEAD. Step 7a removes this spec, so staging an edit to it is not enough: commit a change to ${spec} on the release branch, then re-run.`;

test("E567 S10: a prepare re-run after a post-7a stop (S1 shape) reaches the release commit, which deletes the tracked release spec; 8a-3 does not stop SPEC_UNCLASSIFIABLE", async () => {
  const fx = mkRepo({ feature: "release-cd-v1.2.4", trackedSpec: true });
  const head = G(fx.root, "rev-parse", "HEAD");
  const first = await prepare(fx, { failBookkeeping: true });
  assert.equal(first.code, 23, `the first run stops BOOKKEEPING_CHECK (exit 23) in step 7c: ${lastLine(first.err)}`);
  assert.match(lastLine(first.err), /^RELEASE_STOP BOOKKEEPING_CHECK: /, "the last stderr line is the BOOKKEEPING_CHECK stop record");
  assert.equal(G(fx.root, "rev-parse", "HEAD"), head, "the first run makes no commit");
  assert.equal(exists(fx, fx.spec), false, "Step 7a removed the release spec before the stop");
  assert.equal(G(fx.root, "ls-files", "--", fx.spec), "", "and staged its removal (the spec is out of the index)");
  const again = await prepare(fx);
  assert.ok(!again.err.includes("SPEC_UNCLASSIFIABLE"), `8a-3 does not stop SPEC_UNCLASSIFIABLE on the re-run: ${lastLine(again.err)}`);
  assert.equal(again.code, 0, `the re-run reaches the release commit and exits 0: ${lastLine(again.err)}`);
  assert.ok(isReleaseCommit(fx), "HEAD is the release commit");
  assert.equal(G(fx.root, "rev-list", "--count", "HEAD", "^main"), "1", "exactly one commit on the release branch, as a single run makes");
  assert.deepEqual(commitChanges(fx), [`D\t${REPORT}`, `D\t${fx.spec}`].sort(), "the release commit deletes the release spec and the report, as a single run would");
  assert.equal(G(fx.root, "status", "--porcelain=v1", "-uall", "--", "specs", "qa_reports"), "", "no spec or report change is left outside the commit");
});

test("E567 S11: the SPEC_REQUIRE stop for the release spec Step 7a removed says to commit a change to it on the release branch and re-run, staging alone is not enough — on the first run and on a plain re-run", async () => {
  const feature = "release-cd-v1.2.4", spec = `specs/${feature}.md`;
  const fx = mkRepo({ feature, trackedSpec: false, beforeTag: { [spec]: `# ${feature}\n` } });
  assert.equal(G(fx.root, "diff", "--name-only", `v${BASE_V}..HEAD`, "--", spec), "", "sanity: the tracked spec is not changed in the release range");
  const head = G(fx.root, "rev-parse", "HEAD");
  for (const run of ["first run", "plain re-run"]) {
    const r = await prepare(fx);
    const stop = lastLine(r.err);
    assert.equal(r.code, 32, `${run}: prepare stops SPEC_REQUIRE (exit 32): ${stop}`);
    assert.match(stop, /^RELEASE_STOP SPEC_REQUIRE: /, `${run}: the last stderr line is the SPEC_REQUIRE stop record`);
    assert.ok(stop.includes(removedSpecRequireText(spec)), `${run}: the stop detail is the commit-a-change remedy for ${spec}: ${stop}`);
    assert.ok(!stop.includes("Stage the missing files and re-run."), `${run}: not the stage-and-re-run remedy: ${stop}`);
    assert.ok(!/amend/i.test(stop), `${run}: never invites --amend`);
    assert.equal(G(fx.root, "rev-parse", "HEAD"), head, `${run}: no commit is made`);
  }
});

test("E567 S12: after a committed change to the out-of-range release spec, the prepare re-run exits 0 and the release commit deletes the spec with the report", async () => {
  const feature = "release-cd-v1.2.4", spec = `specs/${feature}.md`;
  const fx = mkRepo({ feature, trackedSpec: false, beforeTag: { [spec]: `# ${feature}\n` } });
  const first = await prepare(fx);
  assert.equal(first.code, 32, `the first run stops SPEC_REQUIRE (exit 32): ${lastLine(first.err)}`);
  G(fx.root, "restore", "--source=HEAD", "--staged", "--worktree", "--", spec);
  assert.equal(fs.readFileSync(path.join(fx.root, spec), "utf-8"), `# ${feature}\n`, "sanity: the spec is restored from HEAD");
  fs.writeFileSync(path.join(fx.root, spec), `# ${feature}\n\nRelease notes for v${NEW_V}.\n`);
  G(fx.root, "commit", "-q", "-m", `docs(release): ${feature} spec edit`, "--", spec);
  assert.equal(G(fx.root, "diff", "--name-only", `v${BASE_V}..HEAD`, "--", spec), spec, "sanity: the spec is now changed in the release range");
  const editCommit = G(fx.root, "rev-parse", "HEAD");
  const again = await prepare(fx);
  assert.ok(!again.err.includes("SPEC_REQUIRE") && !again.err.includes("SPEC_UNCLASSIFIABLE"), `8a-3 passes: ${lastLine(again.err)}`);
  assert.equal(again.code, 0, `the re-run exits 0: ${lastLine(again.err)}`);
  assert.ok(isReleaseCommit(fx), "HEAD is the release commit");
  assert.equal(G(fx.root, "rev-parse", "HEAD~1"), editCommit, "the release commit sits on the spec-edit commit");
  assert.deepEqual(commitChanges(fx), [`D\t${REPORT}`, `D\t${spec}`].sort(), "the release commit deletes the release spec and the report");
  assert.equal(exists(fx, spec), false, "the release spec is gone from disk");
  assert.equal(G(fx.root, "ls-tree", "-r", "--name-only", "HEAD", "--", "specs"), "", "no spec is left in the release commit's tree");
});
