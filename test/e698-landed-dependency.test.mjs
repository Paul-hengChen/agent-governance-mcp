import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { FakeDriver, branchOf, cleanup, gitOk, laneRecord, laneReport, loadLaunch, makeEnv } from "./fixtures/e443b/harness.mjs";
import { finishShipped, runLaneToFinish } from "./fixtures/e465/flow.mjs";
import { INTEG, assertNotStarted, assertStartedFrom, commitAll, commitOn, openedLanes, runAll } from "./e698-helpers.test.mjs";

after(cleanup);

const lanes = [{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t3", tickets: ["T3"], wave: 2, deps: ["t1"] }];
const byHand = [{ ...lanes[0], approval: "human" }, lanes[1]];
const NOT_LANDED = "waiting t3 — depends on t1: t1's work has not merged into main";
const LOCAL = { artifacts: "local" };
const KNOWLEDGE_LOCAL = { artifacts: "local", knowledge: "local" };

async function launched(L, env) {
  return runLaneToFinish(L, env, "t1");
}

async function opened(_, env) {
  gitOk(["worktree", "add", "-q", "-b", branchOf("t1"), env.worktree("t1"), "main"], env.primary);
  fs.writeFileSync(path.join(env.worktree("t1"), "src", "t1.ts"), "export const t1 = 1;\n");
  gitOk(["add", "-A"], env.worktree("t1"));
  gitOk(["commit", "-q", "-m", "t1: lane work"], env.worktree("t1"));
  laneReport(env, "t1");
  return gitOk(["rev-parse", branchOf("t1")], env.primary);
}

async function finishedOnIntegration(L, { work, config, tracked, older = false }) {
  const env = makeEnv({ lanes: work === opened ? byHand : lanes, approval: true, config });
  if (!tracked) fs.appendFileSync(path.join(env.gitCommonDir, "info", "exclude"), ".current/history/\n");
  if (older) {
    const record = path.join(env.primary, ".current", "history", "2026-10", "t1");
    fs.mkdirSync(record, { recursive: true });
    fs.writeFileSync(path.join(record, "tasks.md"), "# Tasks\n");
    commitAll(env, "an earlier fan-out finished a lane of the same name");
  }
  const tip = await work(L, env);
  gitOk(["checkout", "-q", "-b", INTEG, "main"], env.primary);
  gitOk(["merge", "-q", "--no-ff", "-m", "merge t1", tip], env.primary);
  finishShipped(env, "t1");
  if (tracked) commitAll(env, "finish t1");
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "fixture: the finish is complete");
  assert.equal(laneRecord(env, "t1")?.tip, work === opened ? undefined : tip, "fixture: only a launched lane has a recorded tip");
  return { env, driver: new FakeDriver() };
}

const squash = (env) => commitOn(env, "main", "the wave, squashed", () => gitOk(["merge", "-q", "--squash", INTEG], env.primary));

const LAND = {
  "a merge commit": (env) => {
    gitOk(["checkout", "-q", "main"], env.primary);
    gitOk(["merge", "-q", "--no-ff", "-m", "merge the pull request", INTEG], env.primary);
  },
  "a squash that main has built on since": (env) => {
    squash(env);
    commitOn(env, "main", "a later edit of the same file", () =>
      fs.appendFileSync(path.join(env.primary, "src", "t1.ts"), "export const later = 1;\n"));
  },
};

function landOnMoved(env) {
  commitOn(env, "main", "another pull request", () => fs.writeFileSync(path.join(env.primary, "src", "other.ts"), "export const other = 1;\n"));
  squash(env);
}

async function waitsThenStarts(L, f, land) {
  const before = await runAll(L, f);
  assert.equal(before.code, 0, before.said);
  assertNotStarted(f, before, "t3", NOT_LANDED);

  land(f.env);
  const next = await runAll(L, f);
  assert.deepEqual(openedLanes(f), ["t3"], next.said);
  assert.equal(laneRecord(f.env, "t3").baseSha, gitOk(["rev-parse", "main"], f.env.primary), next.said);
  assert.equal(fs.existsSync(path.join(f.env.worktree("t3"), "src", "t1.ts")), true, "the lane has the dependency's work");
}

test("E698 S14: a dependency that has not landed on the target branch does not start a dependent lane", async (t) => {
  const L = await loadLaunch();
  const cases = [
    ["git tracks the finish record", { work: launched, tracked: true }],
    ["git tracks no finish record", { work: launched, config: LOCAL, tracked: false }],
    ["with knowledge local", { work: launched, config: KNOWLEDGE_LOCAL, tracked: false }],
    ["a person opened the dependency by hand and git tracks its finish record", { work: opened, tracked: true }],
  ];
  for (const [name, options] of cases) {
    for (const [how, land] of Object.entries(LAND)) {
      await t.test(`${name}: it waits before the pull request merges and starts after ${how}`, async () => {
        await waitsThenStarts(L, await finishedOnIntegration(L, options), land);
      });
    }
  }

  await t.test("git tracks no finish record: it waits before the pull request merges and starts after a squash onto a target that had moved", async () => {
    await waitsThenStarts(L, await finishedOnIntegration(L, { work: launched, config: LOCAL, tracked: false }), landOnMoved);
  });

  await t.test("a dependency opened by hand whose finish record git does not track counts as landed as today", async () => {
    const f = await finishedOnIntegration(L, { work: opened, config: LOCAL, tracked: false });
    const run = await runAll(L, f);
    assert.deepEqual(openedLanes(f), ["t3"], run.said);
  });
});

test("E698 S21: an older finish record of the same lane name on the target branch does not make a dependency landed", async (t) => {
  const L = await loadLaunch();
  for (const [how, land] of Object.entries(LAND)) {
    await t.test(`it waits before the pull request merges and starts after ${how}`, async () => {
      await waitsThenStarts(L, await finishedOnIntegration(L, { work: opened, tracked: true, older: true }), land);
    });
  }
});

test("E698 S22: a target branch merged back into the integration branch after a squash does not hold the dependent lane", async () => {
  const L = await loadLaunch();
  const f = await finishedOnIntegration(L, { work: launched, config: LOCAL, tracked: false });
  squash(f.env);
  gitOk(["merge", "-q", "--no-ff", "-m", "merge main back", "main"], f.env.primary);
  const run = await runAll(L, f);
  assert.deepEqual(openedLanes(f), ["t3"], run.said);
  assert.equal(laneRecord(f.env, "t3").baseSha, gitOk(["rev-parse", "main"], f.env.primary), run.said);
});

function onOriginOnly(env) {
  gitOk(["checkout", "-q", INTEG], env.primary);
  gitOk(["update-ref", "refs/remotes/origin/main", "main"], env.primary);
  gitOk(["branch", "-q", "-D", "main"], env.primary);
}

test("E698 S24: a target branch that is not local does not make a dependency landed", async (t) => {
  const L = await loadLaunch();
  for (const [name, options] of [
    ["git tracks the finish record", { work: launched, tracked: true }],
    ["git tracks no finish record", { work: launched, config: LOCAL, tracked: false }],
  ]) {
    await t.test(`${name}: it waits before the pull request has merged on origin`, async () => {
      const f = await finishedOnIntegration(L, options);
      onOriginOnly(f.env);
      const run = await runAll(L, f);
      assert.equal(run.code, 0, run.said);
      assertNotStarted(f, run, "t3", NOT_LANDED);
    });

    for (const [how, land] of Object.entries(LAND)) {
      await t.test(`${name}: once origin has ${how}, it starts from the integration branch`, async () => {
        const f = await finishedOnIntegration(L, options);
        land(f.env);
        onOriginOnly(f.env);
        const run = await runAll(L, f);
        await assertStartedFrom(f, run, "t3", gitOk(["rev-parse", INTEG], f.env.primary));
      });
    }

    await t.test(`${name}: it waits when the target branch is neither local nor on origin`, async () => {
      const f = await finishedOnIntegration(L, options);
      gitOk(["branch", "-q", "-D", "main"], f.env.primary);
      const run = await runAll(L, f);
      assert.equal(run.code, 0, run.said);
      assertNotStarted(f, run, "t3", NOT_LANDED);
    });
  }
});
