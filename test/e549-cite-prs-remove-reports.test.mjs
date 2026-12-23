// Coded by @qa-engineer: scenario tests for E549 (docs/tickets/E549.md S1, S2, S3, S3a; T-E549-01).
// Spec of record: specs/e549-cite-prs-remove-reports.md. Once QA and review reports are removed when work
// ships (E547, E548), a backlog row can no longer point at a report file: rows cite the merged pull request
// number instead, and check:bookkeeping stops resolving report paths. S4-S7 are command-verified on the
// ticket and have no test here.
// S1/S2 follow test/e299-check-bookkeeping.test.mjs: a real throwaway git repo with the real script copied
// into `<fixture>/scripts/`, spawned for real; assertions on exit code and message class only.
// Creation of this file was pre-authorized in the E549 qa dispatch brief (Test-file placement).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_SRC = fs.readFileSync(path.join(PROJECT_ROOT, "scripts", "check-bookkeeping.mjs"), "utf-8");
const rd = (rel) => fs.readFileSync(path.join(PROJECT_ROOT, rel), "utf-8");
const count = (text, needle) => text.split(needle).length - 1;

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "t@example.invalid",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "t@example.invalid",
};
const git = (cwd, ...args) => execFileSync("git", args, { cwd, env: GIT_ENV, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });

const TICKET_HEAD =
  "| id | desc | priority | depends_on | est. files | design-link |\n|---|---|---|---|---|---|\n";
const trow = (id, desc) => `| ${id} | ${desc} | P3 | none | 1 | N/A |\n`;

// A fixture repo holding only docs/backlog.md; no qa_reports/ or review_reports/ at all.
function mkFixture(backlogBody) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "e549-bookkeeping-"));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.mkdirSync(path.join(root, "docs"), { recursive: true });
  fs.writeFileSync(path.join(root, "scripts", "check-bookkeeping.mjs"), SCRIPT_SRC);
  fs.writeFileSync(path.join(root, "docs", "backlog.md"), backlogBody);
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "base");
  return root;
}

const run = (root) =>
  spawnSync(process.execPath, [path.join(root, "scripts", "check-bookkeeping.mjs")], { cwd: root, encoding: "utf-8" });

test("S1 — A dead report citation is no longer a problem: a DONE row citing a missing root report and a missing archived report gives no violation and no note", () => {
  // WHY: after E547/E548 every report is deleted when its work ships, so a report citation is dead by
  // design. Check (2) must be gone: neither a failure (exit 1) nor a non-blocking note may name the path.
  const dead = ["qa_reports/review_T-E900-01.md", "review_reports/archive/e900/review_T-E900-02.md"];
  const root = mkFixture(
    TICKET_HEAD + trow("E900", `**DONE** (shipped v1.0.0) — evidence \`${dead[0]}\` and \`${dead[1]}\``),
  );
  const r = run(root);
  const out = r.stdout + r.stderr;
  assert.equal(r.status, 0, `a dead report citation must not fail the check; stdout: ${r.stdout} stderr: ${r.stderr}`);
  for (const p of dead) assert.ok(!out.includes(p), `nothing may be reported about ${p}; output: ${out}`);
  assert.doesNotMatch(out, /cites/, "no citation finding of any kind");
  assert.doesNotMatch(out, /note\(s\)/, "no notes block: with check (2) gone nothing emits a note");
  assert.match(r.stdout, /check:bookkeeping — OK \(1 ticket row\(s\)/);
});

test("S2 — The other bookkeeping checks still fire: two rows sharing E900 exit 1 and name the duplicate id", () => {
  // WHY: removing check (2) must not take check (1) (ids unique) with it.
  const root = mkFixture(TICKET_HEAD + trow("E900", "a") + trow("E900", "b"));
  const r = run(root);
  assert.equal(r.status, 1, `duplicate id must fail; stdout: ${r.stdout} stderr: ${r.stderr}`);
  assert.match(r.stderr, /ticket id E900 appears twice/);
});

// E620 re-pin (docs/tickets/E620.md change 8): the integrator's done-marks cite the lane's merge sha and the manifest path; was "citing the merged pull request number (coord-03 *Evidence-Citation Convention*)".
const INTEGRATOR_DONE_MARKS =
  "3. **Done-marks** on the backlog rows, citing the lane's merge sha on `integ/<feature>` and the manifest path. Before the bookkeeping commit, run the repo's bookkeeping check when the addendum names one, and require exit 0.";

test("S3a — The integrator cites pull requests too [E620 re-pin]: step 5c's done-mark item cites the lane's merge sha on the integration branch and the manifest path, not each evidence path", () => {
  // WHY: the integrator writes most done-marks; E620 (change 8) has it cite the lane's merge sha on `integ/<feature>`
  // and the manifest, a durable reference that exists before the pull request does, never a report path; the
  // bookkeeping-check sentence that follows stays verbatim (pinned elsewhere).
  const integrator = rd("content/skill-integrator.md");
  const i = integrator.indexOf("### 5c.");
  const j = integrator.indexOf("## Stage 6", i);
  assert.ok(i >= 0 && j > i, "step 5c exists");
  const s5c = integrator.slice(i, j);
  assert.equal(count(s5c, INTEGRATOR_DONE_MARKS), 1, "integrator.done-marks is the whole done-mark line in 5c");
  assert.ok(!integrator.includes("citing each evidence path"), "no evidence-path citation instruction remains");
  assert.ok(!integrator.includes("as it exists at write time"), "no write-time path wording remains");
});
