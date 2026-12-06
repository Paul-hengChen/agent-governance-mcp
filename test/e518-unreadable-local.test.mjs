// Coded by @qa-engineer
// Tests (T-E518-02) for docs/tickets/E518.md S5 (three cases) and S6 (specs/e518-close-stopped-lane.md, design
// decisions 3, 4 and 6). S1–S4 and S8 live in test/e518-branch-read.test.mjs.
// WHY (S5): the close pass may only close a stopped lane's window on positive evidence that every ticket was
// verified (R9). A branch that cannot be read, a branch without the ticket's id, or a manifest that names no
// integration branch is no evidence, so the window is kept, the kept line explains it, and the run still exits 0.
// A local branch that exists but lacks the id does not fall through to `origin/<name>` (decision 4), and the
// ticket is matched by its `id` field, never by file name (decision 5).
// WHY (S6): under `"knowledge": "local"` the tickets live in the primary checkout, not on any branch, so the second
// read is the primary's ticket directory and the integration branch is not consulted (decision 6); the same
// `done`-only condition applies.
// Over the E443b stand-ins with a real temp git primary; see test/fixtures/e518/flow.mjs. Each scenario is one
// test; its cases are subtests titled with the case.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadLaunch,
  makeEnv,
  cleanup,
  laneRecord,
  laneStatus,
  EXIT_LINE,
  INTEG,
  WAITING_MANUAL,
  NOT_STARTED,
  KEPT,
  CLOSED,
  laneOf,
  writeStatus,
  runToStoppedFinish,
  makeIntegBranch,
  makeOriginOnly,
  dropIntegrationLine,
  closeFinished,
  submitted,
  git,
} from "./fixtures/e518/flow.mjs";

after(cleanup);

function assertKept(env, laneId, s, run) {
  assert.equal(run.r.code, 0, `the run still exits 0: ${run.said}`);
  assert.deepEqual(s.win.writes.slice(s.before), [], `${laneId}'s window gets nothing`);
  assert.deepEqual(laneRecord(env, laneId), s.recBefore, "the launch record is not changed");
  assert.notEqual(laneRecord(env, laneId).windowClosed, true);
  assert.equal(run.out.filter((l) => l === KEPT(laneId)).length, 1, `one kept line on stdout: ${run.said}`);
  assert.ok(!run.out.some((l) => l.startsWith(`closed ${laneId} `) || l.startsWith(`not closed ${laneId} `)), run.said);
}

function assertClosed(env, laneId, s, run) {
  assert.equal(run.r.code, 0, run.said);
  assert.deepEqual(submitted(s.win.writes.slice(s.before)), [EXIT_LINE], `/exit went into ${laneId}'s window: ${run.said}`);
  assert.equal(laneRecord(env, laneId).windowClosed, true, "the launch record says the window is closed");
  assert.ok(run.out.includes(CLOSED(laneId, s.win.id)), run.said);
  assert.ok(!run.out.includes(KEPT(laneId)), `no kept line for a closed lane: ${run.said}`);
  assert.equal(laneStatus(env, laneId), "finished");
}

async function stoppedLane(L, env, laneId, ids) {
  const h1 = await runToStoppedFinish(L, env, laneId, ids);
  const win = h1.driver.of(laneId)[0];
  assert.ok(win, "run 1 opened the lane's window");
  return { driver: h1.driver, win, before: win.writes.length, recBefore: structuredClone(laneRecord(env, laneId)) };
}

// ---------------------------------------------------------------------------------------------------------------

test("S5: an unreadable integration branch keeps the window, prints the kept line, exits 0", async (t) => {
  const L = await loadLaunch();

  await t.test("case 1: neither the local integration branch nor origin/<integration branch> exists", async () => {
    const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
    const s = await stoppedLane(L, env, "t1", ["T1"]);
    assert.notEqual(git(["rev-parse", "--verify", "-q", INTEG], env.primary).status, 0, "fixture: no local branch");
    assert.notEqual(git(["rev-parse", "--verify", "-q", `origin/${INTEG}`], env.primary).status, 0, "fixture: no origin ref");
    const run = await closeFinished(L, env, s.driver);
    assertKept(env, "t1", s, run);
  });

  await t.test("case 2: the local branch exists but no ticket file on it carries the id (origin reads done: no fall-through)", async () => {
    // The branch's t1.md reads `done` but under another id: the file name is not the match key.
    const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
    const s = await stoppedLane(L, env, "t1", ["T1"]);
    makeIntegBranch(env, {
      statuses: { T1: "done" },
      edit: (root) => {
        const file = path.join(root, "docs", "tickets", "t1.md");
        fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^id: T1$/m, "id: T1-RENAMED"));
      },
    });
    makeOriginOnly(env, { branch: INTEG, statuses: { T1: "done" } });
    const run = await closeFinished(L, env, s.driver);
    assertKept(env, "t1", s, run);
  });

  await t.test("case 3: the manifest has no integration branch: line (a branch of the usual name reading done is not guessed)", async () => {
    const env = makeEnv({ lanes: [laneOf("t1", ["T1"])] });
    dropIntegrationLine(env);
    const s = await stoppedLane(L, env, "t1", ["T1"]);
    makeIntegBranch(env, { statuses: { T1: "done" } });
    const run = await closeFinished(L, env, s.driver);
    assertKept(env, "t1", s, run);
  });
});

test("S6: under knowledge local the primary checkout's ticket decides — done closes; not started or stopped keeps with the kept line", async (t) => {
  const L = await loadLaunch();
  const local = { knowledge: "local" };

  await t.test("primary copy done (integration branch still stopped, not consulted) closes the window", async () => {
    const env = makeEnv({ lanes: [laneOf("t1", ["T1"])], config: local });
    const s = await stoppedLane(L, env, "t1", ["T1"]);
    makeIntegBranch(env, { statuses: { T1: WAITING_MANUAL } });
    writeStatus(env.primary, "T1", "done");
    const run = await closeFinished(L, env, s.driver);
    assertClosed(env, "t1", s, run);
  });

  await t.test("primary copy not started (integration branch done, not consulted) keeps the window", async () => {
    const env = makeEnv({ lanes: [laneOf("t1", ["T1"])], config: local });
    const s = await stoppedLane(L, env, "t1", ["T1"]);
    makeIntegBranch(env, { statuses: { T1: "done" } });
    writeStatus(env.primary, "T1", NOT_STARTED);
    const run = await closeFinished(L, env, s.driver);
    assertKept(env, "t1", s, run);
  });

  await t.test("primary copy still stopped (integration branch done, not consulted) keeps the window", async () => {
    const env = makeEnv({ lanes: [laneOf("t1", ["T1"])], config: local });
    const s = await stoppedLane(L, env, "t1", ["T1"]);
    makeIntegBranch(env, { statuses: { T1: "done" } });
    writeStatus(env.primary, "T1", WAITING_MANUAL);
    const run = await closeFinished(L, env, s.driver);
    assertKept(env, "t1", s, run);
  });
});
