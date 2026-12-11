// Coded by @qa-engineer
// Tests for E565 (docs/tickets/E565.md S3, S4, S6; specs/e564-e565-abandon.md):
// `agc feature finish --abandoned` no longer copies anything a dropped lane wrote into the primary
// checkout's abandoned/ folders. Knowledge mode off: git-ignored reports and specs are not copied to
// qa_reports/abandoned/, review_reports/abandoned/ or specs/abandoned/; they go with the worktree.
// Knowledge mode on (R17): nothing under specs/ is copied to specs/abandoned/<lane>/ — neither a spec
// the lane created nor a seeded spec it changed — and the primary's seeded spec keeps its bytes.
// S6 checks the usage text says so; its docs half is a judge check (no test may read a repo document).
// Why (R9): a re-picked ticket is re-planned from the current state, so dropped lanes leave no residue
// in the primary checkout. Each finish test builds a scratch git repo in os.tmpdir() and drives the
// real CLI (public interface only).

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
const branchKept = (repo, branch) => gitCode(repo, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]) === 0;

function initRepo(prefix) {
  const r = mkTmp(prefix);
  git(r, ["init", "-q", "-b", "main"]);
  git(r, ["config", "user.email", "qa@example.com"]);
  git(r, ["config", "user.name", "QA Sentinel"]);
  git(r, ["config", "commit.gpgsign", "false"]);
  writeFile(path.join(r, "README.md"), "x\n");
  return r;
}

// Any harvest line naming a report or spec path (the e180/e216 evidence line or the e447 knowledge line).
const HARVEST_LINE = /^agc feature finish — harvested [^\n]*(qa_reports|review_reports|specs)\//m;

// ---------------------------------------------------------------------------
// S3 — knowledge mode off: git-ignored reports and specs are not copied to the primary checkout.
// ---------------------------------------------------------------------------

test("S3: knowledge mode off — git-ignored reports and specs are not copied into any abandoned/ folder of the primary checkout", () => {
  const repo = initRepo("e565-s3-primary-");
  fs.writeFileSync(path.join(repo, ".gitignore"), "/qa_reports/\n/review_reports/\n/specs/\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  const lane = path.join(mkTmp("e565-s3-lane-"), "lane");
  const s = feature(repo, ["start", "e12-login", "--path", lane]);
  assert.equal(s.status, 0, s.stderr);
  writeFile(path.join(lane, "qa_reports", "review_T-E12-01.md"), "qa report\n");
  writeFile(path.join(lane, "review_reports", "review_T-E12-01.md"), "review report\n");
  writeFile(path.join(lane, "specs", "e12-login.md"), "# e12 login spec\n");
  for (const rel of ["qa_reports/review_T-E12-01.md", "specs/e12-login.md"]) {
    assert.equal(gitCode(lane, ["check-ignore", "-q", "--", rel]), 0, `fixture: ${rel} is git-ignored in the lane`);
  }

  const r = feature(repo, ["finish", "e12", "--abandoned"]);
  assert.equal(r.status, 0, `stderr=${r.stderr}`);
  for (const dir of ["qa_reports", "review_reports", "specs"]) {
    assert.equal(fs.existsSync(path.join(repo, dir, "abandoned", "e12")), false, `no ${dir}/abandoned/e12/ in the primary checkout`);
    assert.equal(fs.existsSync(path.join(repo, dir)), false, `the primary checkout gains no ${dir}/ at all`);
  }
  assert.doesNotMatch(r.stdout, HARVEST_LINE, `no harvest line names a report or spec: ${r.stdout}`);
  assert.equal(fs.existsSync(lane), false, "the ignored files go with the worktree");
  assert.ok(branchKept(repo, "feat/e12-login"), "the branch is kept");
});

// ---------------------------------------------------------------------------
// S4 — knowledge mode on: no spec is copied to specs/abandoned/.
// ---------------------------------------------------------------------------

// The rules `agc init --artifacts=local --knowledge=local` writes for a root workspace (e447 fixture).
const MODE_ON_EXCLUDE = [
  "/.current/", "/tasks.md", "/qa_reports/", "/review_reports/",
  "/specs/", "/design/", "/research/", "/docs/tickets/", "/docs/backlog.md",
];
const MODE_ON_CONFIG = JSON.stringify({ schema_version: 2, artifacts: "local", knowledge: "local" }, null, 2) + "\n";

test("S4: knowledge mode — neither the changed seeded specs/auth-overview.md nor the new specs/e12-login.md is copied to specs/abandoned/e12/; the primary spec keeps its seeded bytes", () => {
  const repo = initRepo("e565-s4-primary-");
  fs.appendFileSync(path.join(repo, ".git", "info", "exclude"), MODE_ON_EXCLUDE.join("\n") + "\n");
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-qm", "init"]);
  writeFile(path.join(repo, ".current", ".config.json"), MODE_ON_CONFIG);
  writeFile(path.join(repo, "specs", "auth-overview.md"), "# auth overview (seeded)\n");
  const seeded = fs.readFileSync(path.join(repo, "specs", "auth-overview.md"));

  const lane = path.join(mkTmp("e565-s4-lane-"), "lane");
  const s = feature(repo, ["start", "e12-login", "--path", lane]);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  const seed = JSON.parse(fs.readFileSync(path.join(lane, ".current", "e12", "knowledge-seed.json"), "utf-8"));
  assert.ok(Object.keys(seed.files).includes("specs/auth-overview.md"), "fixture: the seed record holds the seeded spec");

  fs.appendFileSync(path.join(lane, "specs", "auth-overview.md"), "\nchanged by lane e12\n");
  writeFile(path.join(lane, "specs", "e12-login.md"), "# e12 login spec (lane-created)\n");

  const r = feature(repo, ["finish", "e12", "--abandoned"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.existsSync(path.join(repo, "specs", "abandoned", "e12")), false, "no specs/abandoned/e12/ in the primary checkout");
  assert.equal(fs.existsSync(path.join(repo, "specs", "abandoned")), false, "no specs/abandoned/ at all");
  assert.ok(fs.readFileSync(path.join(repo, "specs", "auth-overview.md")).equals(seeded), "the primary's seeded spec keeps its seeded bytes");
  assert.equal(fs.existsSync(path.join(repo, "specs", "e12-login.md")), false, "the lane-created spec is not copied anywhere");
  assert.ok(!/^agc feature finish — harvested knowledge file specs\//m.test(r.stdout), `no knowledge harvest line names specs/: ${r.stdout}`);
  assert.doesNotMatch(r.stderr, /harvest destination already exists/, "a changed spec is never a conflict");
  assert.equal(fs.existsSync(lane), false, "worktree removed");
  assert.ok(branchKept(repo, "feat/e12-login"), "the branch is kept");
});

// ---------------------------------------------------------------------------
// S6 — the usage text describes the deletion.
// ---------------------------------------------------------------------------

// Sentences (split after . ; or : followed by whitespace, and at " - " bullets), whitespace collapsed
// so line wrapping does not matter (test/e564-shipped-specs-not-copied.test.mjs precedent).
function sentences(text) {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.;:])\s+|\s+-\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
}
const NEGATED = /\b(not|no longer|never|no)\b/i;

// The docs half of S6 (docs/install.md, docs/lane-protocol.md) is not a test: no test may read a
// repository document (E522 R11, test/e538-no-doc-reads.test.mjs). The judge checks it by hand with
// the same rules; see qa_reports/tests_e564-e565-abandon.md.
test("S6: the --abandoned usage text says the tracked reports and the lane's specs are deleted and the branch is kept, and no sentence says anything moves to abandoned/ or is copied to specs/abandoned/", () => {
  const help = spawnSync(process.execPath, [AGC_INIT, "feature", "--help"], { cwd: ROOT, encoding: "utf-8" });
  const usage = help.stdout + help.stderr;
  const iFinish = usage.indexOf("feature finish <ticket-id>");
  const iReseed = usage.indexOf("feature reseed", iFinish);
  assert.ok(iFinish >= 0 && iReseed > iFinish, `the finish block is in the usage text:\n${usage}`);
  const finishUsage = usage.slice(iFinish, iReseed);

  // The --abandoned paragraph: from the --abandoned mention after the synopsis line up to the
  // pending-tickets text that both flags share ("Either way, ..."), or the knowledge paragraph.
  const iAb = finishUsage.indexOf("--abandoned", finishUsage.indexOf("\n"));
  assert.ok(iAb > 0, `the finish block describes --abandoned:\n${finishUsage}`);
  const ends = ["Either way", "pending-tickets", 'With "knowledge"']
    .map((m) => finishUsage.indexOf(m, iAb))
    .filter((i) => i > iAb);
  const abandoned = finishUsage.slice(iAb, ends.length > 0 ? Math.min(...ends) : undefined).replace(/\s+/g, " ");
  assert.match(abandoned, /report/i, `the --abandoned paragraph names the reports: ${abandoned}`);
  assert.match(abandoned, /spec/i, `the --abandoned paragraph names the lane's specs: ${abandoned}`);
  assert.match(abandoned, /\b(delet(e|es|ed|ing)|remov(e|es|ed|ing))\b|git rm/i, `it says they are deleted: ${abandoned}`);
  assert.match(abandoned, /keeps? the branch|branch (is )?kept/i, `it says the branch is kept: ${abandoned}`);
  assert.doesNotMatch(abandoned, /abandoned\/<ticket-id>|specs\/abandoned/, `no abandoned/ destination in the --abandoned paragraph: ${abandoned}`);

  // Whole finish block: a sentence naming a report/spec abandoned/ destination must negate it.
  const claims = sentences(finishUsage).filter(
    (s) => /(qa_reports|review_reports|specs)\/abandoned|abandoned\/<ticket-id>/.test(s) && !NEGATED.test(s),
  );
  assert.deepEqual(claims, [], "no sentence says reports move to abandoned/ or specs are copied to specs/abandoned/");

  // Knowledge paragraph: --abandoned copies no spec.
  const iKnow = finishUsage.indexOf('With "knowledge"');
  assert.ok(iKnow > 0, `the finish block has its knowledge paragraph:\n${finishUsage}`);
  const knowledge = sentences(finishUsage.slice(iKnow));
  assert.ok(
    knowledge.some((s) => s.includes("--abandoned") && /spec/i.test(s) && /\b(no spec|not copied|never copied|copies no|dropped|not copy)\b/i.test(s)),
    `the knowledge lines say --abandoned copies no spec:\n${finishUsage.slice(iKnow)}`,
  );
});
