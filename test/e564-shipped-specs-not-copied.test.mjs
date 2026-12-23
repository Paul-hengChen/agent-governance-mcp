import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8" });
const gitCode = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf-8" }).status;
const feature = (cwd, args) => spawnSync(process.execPath, [AGC_INIT, "feature", ...args], { cwd, encoding: "utf-8" });
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};

function initRepo(prefix) {
  const r = mkTmp(prefix);
  git(r, ["init", "-q", "-b", "main"]);
  git(r, ["config", "user.email", "qa@example.com"]);
  git(r, ["config", "user.name", "QA Sentinel"]);
  git(r, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(r, "README.md"), "x\n");
  return r;
}

const SPECS_HARVEST_LINE = /^agc feature finish — harvested [^\n]*specs\//m;

test("S5: knowledge mode off — a git-ignored, untracked lane spec is not copied to primary specs/archive/e12/ and no harvest line names specs/", () => {
  const repo = initRepo("e564-s5-primary-");
  fs.writeFileSync(path.join(repo, ".gitignore"), "/specs/\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  const lane = path.join(mkTmp("e564-s5-lane-"), "lane");
  const s = feature(repo, ["start", "e12-login", "--path", lane]);
  assert.equal(s.status, 0, s.stderr);
  writeFile(path.join(lane, "specs", "e12-login.md"), "# e12 login spec\n");
  assert.equal(gitCode(lane, ["check-ignore", "-q", "--", "specs/e12-login.md"]), 0, "fixture: the spec is git-ignored in the lane");
  git(repo, ["merge", "-q", "--no-ff", "-m", "merge lane", "feat/e12-login"]);

  const r = feature(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  assert.equal(fs.existsSync(path.join(repo, "specs", "archive", "e12")), false, "no specs/archive/e12/ in the primary checkout");
  assert.equal(fs.existsSync(path.join(repo, "specs")), false, "the primary checkout gains no specs/ at all");
  assert.doesNotMatch(r.stdout, SPECS_HARVEST_LINE, `no harvest line names specs/: ${r.stdout}`);
  assert.equal(fs.existsSync(lane), false, "the spec goes with the worktree");
  assert.notEqual(gitCode(repo, ["show-ref", "--verify", "--quiet", "refs/heads/feat/e12-login"]), 0, "branch deleted");
});

const MODE_ON_EXCLUDE = [
  "/.current/", "/tasks.md", "/qa_reports/", "/review_reports/",
  "/specs/", "/design/", "/research/", "/docs/tickets/", "/docs/backlog.md",
];
const MODE_ON_CONFIG = JSON.stringify({ schema_version: 2, artifacts: "local", knowledge: "local" }, null, 2) + "\n";

test("S6: knowledge mode — the lane-created specs/e12-login.md is not copied back; the changed seeded specs/auth-overview.md is; specs/fanout-x.md as before", () => {
  const repo = initRepo("e564-s6-primary-");
  fs.appendFileSync(path.join(repo, ".git", "info", "exclude"), MODE_ON_EXCLUDE.join("\n") + "\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  writeFile(path.join(repo, ".current", ".config.json"), MODE_ON_CONFIG);
  writeFile(path.join(repo, "specs", "auth-overview.md"), "# auth overview (seeded)\n");
  writeFile(path.join(repo, "specs", "fanout-x.md"), "# Fan-out: x (seeded)\n");

  const lane = path.join(mkTmp("e564-s6-lane-"), "lane");
  const s = feature(repo, ["start", "e12-login", "--path", lane]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const seed = JSON.parse(fs.readFileSync(path.join(lane, ".current", "e12", "knowledge-seed.json"), "utf-8"));
  assert.deepEqual(Object.keys(seed.files).sort(), ["specs/auth-overview.md", "specs/fanout-x.md"], "fixture: the seed record holds both specs");

  fs.appendFileSync(path.join(lane, "specs", "auth-overview.md"), "\nchanged by lane e12\n");
  fs.appendFileSync(path.join(lane, "specs", "fanout-x.md"), "\nwave row changed by lane e12\n");
  writeFile(path.join(lane, "specs", "e12-login.md"), "# e12 login spec (lane-created)\n");
  const authBytes = fs.readFileSync(path.join(lane, "specs", "auth-overview.md"));
  const fanoutBytes = fs.readFileSync(path.join(lane, "specs", "fanout-x.md"));
  git(repo, ["merge", "-q", "--no-ff", "-m", "merge lane", "feat/e12-login"]);

  const r = feature(repo, ["finish", "e12", "--shipped"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(fs.readFileSync(path.join(repo, "specs", "auth-overview.md")).equals(authBytes), "the changed seeded spec has the lane's bytes in primary");
  assert.equal(fs.existsSync(path.join(repo, "specs", "e12-login.md")), false, "the lane-created spec is not copied back");
  assert.ok(
    fs.readFileSync(path.join(repo, "specs", "fanout-x.md")).equals(fanoutBytes),
    "specs/fanout-x.md is handled as before: a seeded file the lane changed is copied back",
  );
  assert.ok(!r.stdout.includes("harvested knowledge file specs/e12-login.md"), `no harvest line for the lane-created spec: ${r.stdout}`);
  assert.equal(fs.existsSync(path.join(repo, "specs", "archive")), false, "no specs/archive/ either");
  assert.equal(fs.existsSync(lane), false, "worktree removed");
});

function sentences(text) {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.;:])\s+|\s+-\s+|(?<=[。；，：])/)
    .map((x) => x.trim())
    .filter(Boolean);
}
const EN_SAYS_DELETED = (s) =>
  /spec/i.test(s) &&
  /\b(added|created)\b/i.test(s) &&
  /(\bdelet(e|es|ed|ing)\b|\bremov(e|es|ed|ing)\b|git rm|discard|dropped|not copied)/i.test(s);
const NEGATED_COPY = /\b(not|no longer|never)\s+(be\s+)?(copied|copies|copy|harvested|harvests|harvest|archived|kept|moved)\b|不再?(複製|收割|搬|保留|留)|不會(複製|收割)/i;

function archiveCopyClaims(text) {
  return sentences(text).filter((s) => s.includes("specs/archive") && !NEGATED_COPY.test(s));
}

test("S7: the feature usage text says the specs the lane added are deleted and no sentence says shipped specs are copied to specs/archive/", () => {
  const help = spawnSync(process.execPath, [AGC_INIT, "feature", "--help"], { cwd: ROOT, encoding: "utf-8" });
  const usage = help.stdout + help.stderr;
  const iFinish = usage.indexOf("feature finish <ticket-id>");
  const iReseed = usage.indexOf("feature reseed", iFinish);
  assert.ok(iFinish >= 0 && iReseed > iFinish, `the finish block is in the usage text:\n${usage}`);
  const finishUsage = usage.slice(iFinish, iReseed);

  assert.ok(sentences(finishUsage).some(EN_SAYS_DELETED), `usage: the --shipped text says the specs the lane added are deleted:\n${finishUsage}`);
  assert.deepEqual(archiveCopyClaims(finishUsage), [], "usage: no sentence says specs are copied to specs/archive/");
});
