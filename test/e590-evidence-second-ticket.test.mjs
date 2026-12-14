// Coded by @qa-engineer
// Scenario tests for E590 (docs/tickets/E590.md, S1-S5; S6 is the `npm run build` command scenario).
// Contract: when a lane works its second ticket, its feature is named `<lane id>-<ticket id>-<slug>`
// and completed_tasks was cleared on the feature change. The evidence check must then scope PASS
// reports by the SECOND ticket id (same letters, larger number), so the first ticket's PASS reports
// are out of scope rather than "evidence not claimed". Single-ticket features, the lane id and
// featureTicketToken itself keep today's leading-id behaviour.
// Tests use only the public exports of dist/tools/lane-status.js; S2 and S5 use a real git worktree
// because computeLaneStatus derives the lane list and lane id from `git worktree list`.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";

import {
  computeLaneStatus,
  rollupSameFeature,
  renderSameFeatureRollup,
  checkLaneEvidence,
  featureTicketToken,
} from "../dist/tools/lane-status.js";
import { writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession } from "../dist/guards/session.js";

const AGREES_VERDICT = "VERDICT: within cap; completed_tasks agrees with on-disk evidence for every matching lane.";

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"], timeout: 15_000 });
}

/** Scratch dir under os.tmpdir(), realpath'd (macOS /var symlink vs `git worktree list`), removed after the test. */
function scratch(t, prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function mkPrimary(t, prefix) {
  const primary = scratch(t, prefix);
  git(["init", "-q", "-b", "main"], primary);
  git(["config", "user.email", "a@b.c"], primary);
  git(["config", "user.name", "t"], primary);
  git(["config", "commit.gpgsign", "false"], primary);
  fs.writeFileSync(path.join(primary, "README.md"), "primary\n");
  git(["add", "-A"], primary);
  git(["commit", "-q", "-m", "init"], primary);
  fs.mkdirSync(path.join(primary, ".current"), { recursive: true });
  return primary;
}

function addWorktree(t, primary, branch, prefix) {
  const wt = scratch(t, prefix);
  fs.rmSync(wt, { recursive: true, force: true });
  git(["worktree", "add", "-q", "-b", branch, wt], primary);
  fs.mkdirSync(path.join(wt, ".current"), { recursive: true });
  return wt;
}

async function writeLane(ws, opts) {
  resetSession();
  await writeHandoffState({
    workspacePath: ws,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "sr-engineer",
    ...opts,
  });
}

/** A judge PASS report `qa_reports/review_<id>.md`, signed by code-reviewer. */
function writePassReport(ws, id) {
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, `review_${id}.md`),
    `# QA review — ${id}\n\n## ${new Date().toISOString()} — PASS — by code-reviewer\n\nlooks good\n\n`,
  );
}

const BOTH_TICKETS = ["T-E578-01", "T-E578-02", "T-E579-01", "T-E579-02"];

test("S1 — A lane's second ticket shows no mismatch", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e590-s1-"));
  try {
    for (const id of BOTH_TICKETS) writePassReport(ws, id);
    // The first ticket's reports are real PASS evidence for a ticket this ledger no longer carries
    // (completed_tasks was cleared on the feature change); they are out of scope, not unclaimed.
    const e = checkLaneEvidence(ws, "e578-e579-x", ["T-E579-01", "T-E579-02"], "e578");
    assert.equal(e.ticketToken, "e579", "the second ticket id scopes the evidence");
    assert.deepEqual([...e.evidenceIds].sort(), ["T-E579-01", "T-E579-02"]);
    assert.equal(e.mismatch, false, "both tickets have real PASS reports; there is nothing to reconcile");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("S2 — The roll-up of that lane agrees", { timeout: 30000 }, async (t) => {
  const primary = mkPrimary(t, "e590-s2-primary-");
  // The primary carries an unrelated feature so the roll-up's degrade verdict stays clean.
  await writeLane(primary, { activeFeature: "e590-unrelated-primary", hopCount: 0 });
  const wt = addWorktree(t, primary, "feat/e578-e579-x", "e590-s2-wt-");
  await writeLane(wt, { activeFeature: "e578-e579-x", completedTasks: ["T-E579-01", "T-E579-02"], hopCount: 1 });
  for (const id of BOTH_TICKETS) writePassReport(wt, id);

  const report = computeLaneStatus({ repoRoot: primary });
  const rollup = rollupSameFeature(report, "e578-e579-x");
  assert.equal(rollup.matchingLanes.length, 1, "the worktree is the only lane of the feature");
  assert.deepEqual(rollup.evidenceMismatches, [], "no lane of the feature reports an evidence mismatch");

  const rendered = renderSameFeatureRollup(rollup);
  assert.doesNotMatch(rendered, /EVIDENCE MISMATCH/);
  assert.doesNotMatch(rendered, /reconcile before closing/, "the integrator must not be told to reconcile a lane with nothing to reconcile");
  assert.ok(rendered.split("\n").includes(AGREES_VERDICT), `the verdict line must be: ${AGREES_VERDICT}`);
});

test("S3 — A single-ticket lane behaves as before", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e590-s3-"));
  try {
    writePassReport(ws, "T-E578-01");
    writePassReport(ws, "T-E578-02");
    // A slug that is not a ticket id leaves the leading id as the token.
    const agrees = checkLaneEvidence(ws, "e578-agent-map-lines", ["T-E578-01", "T-E578-02"], "e578");
    assert.equal(agrees.ticketToken, "e578");
    assert.equal(agrees.mismatch, false);
    // The check still bites: a PASS report in scope but off the ledger is a mismatch.
    const short = checkLaneEvidence(ws, "e578-agent-map-lines", ["T-E578-01"], "e578");
    assert.equal(short.ticketToken, "e578");
    assert.equal(short.mismatch, true, "T-E578-02 has PASS evidence but is not on the ledger");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("S4 — Letters and numbers decide the second id", () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e590-s4-"));
  try {
    // "e2e" is not a later ticket of lane e486: the number 2 is smaller, so the leading id stays.
    assert.equal(checkLaneEvidence(ws, "e486-e2e-tests", [], "e486").ticketToken, "e486");
    // Letter suffixes are ignored in the number comparison: 180 > 177, so the second id wins.
    assert.equal(checkLaneEvidence(ws, "e177b-e180-x", [], "e177b").ticketToken, "e180");
    // Equal numbers (511 vs 511) are not "larger": the leading id stays.
    assert.equal(checkLaneEvidence(ws, "e511a-e511b-x", [], "e511a").ticketToken, "e511a");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("S5 — The lane id does not change", { timeout: 30000 }, async (t) => {
  const primary = mkPrimary(t, "e590-s5-primary-");
  await writeLane(primary, { activeFeature: "e590-unrelated-primary", hopCount: 0 });
  const wt = addWorktree(t, primary, "feat/e578-e579-x", "e590-s5-wt-");
  await writeLane(wt, { activeFeature: "e578-e579-x", completedTasks: [] });

  const report = computeLaneStatus({ repoRoot: primary });
  const row = report.lanes.find((l) => l.workspacePath === wt);
  assert.ok(row, "the worktree lane row must exist");
  // The lane id names the lane's ledger and worktree; it is the first ticket's id for the lane's life.
  assert.equal(row.laneId, "e578");
  assert.equal(featureTicketToken("e578-e579-x"), "e578", "featureTicketToken keeps the leading id");
});
