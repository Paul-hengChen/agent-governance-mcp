import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { FakeDriver, branchOf, cleanup, gitOk, laneRecord, laneReport, loadLaunch, makeEnv } from "./fixtures/e443b/harness.mjs";
import { finishShipped, runLaneToFinish } from "./fixtures/e465/flow.mjs";
import { INTEG, assertNotStarted, commitAll, commitOn, openedLanes, runAll } from "./e698-helpers.test.mjs";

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

async function finishedOnIntegration(L, { work, config, tracked }) {
  const env = makeEnv({ lanes: work === opened ? byHand : lanes, approval: true, config });
  if (!tracked) fs.appendFileSync(path.join(env.gitCommonDir, "info", "exclude"), ".current/history/\n");
  const tip = await work(L, env);
  gitOk(["checkout", "-q", "-b", INTEG, "main"], env.primary);
  gitOk(["merge", "-q", "--no-ff", "-m", "merge t1", tip], env.primary);
  finishShipped(env, "t1");
  if (tracked) commitAll(env, "finish t1");
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "fixture: the finish is complete");
  assert.equal(laneRecord(env, "t1")?.tip, work === opened ? undefined : tip, "fixture: only a launched lane has a recorded tip");
  return { env, driver: new FakeDriver() };
}

const LAND = {
  "a merge commit": (env) => {
    gitOk(["checkout", "-q", "main"], env.primary);
    gitOk(["merge", "-q", "--no-ff", "-m", "merge the pull request", INTEG], env.primary);
  },
  "a squash that main has built on since": (env) => {
    commitOn(env, "main", "the wave, squashed", () => gitOk(["merge", "-q", "--squash", INTEG], env.primary));
    commitOn(env, "main", "a later edit of the same file", () =>
      fs.appendFileSync(path.join(env.primary, "src", "t1.ts"), "export const later = 1;\n"));
  },
};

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
        const f = await finishedOnIntegration(L, options);
        const before = await runAll(L, f);
        assert.equal(before.code, 0, before.said);
        assertNotStarted(f, before, "t3", NOT_LANDED);

        land(f.env);
        const next = await runAll(L, f);
        assert.deepEqual(openedLanes(f), ["t3"], next.said);
        assert.equal(laneRecord(f.env, "t3").baseSha, gitOk(["rev-parse", "main"], f.env.primary), next.said);
        assert.equal(fs.existsSync(path.join(f.env.worktree("t3"), "src", "t1.ts")), true, "the lane has the dependency's work");
      });
    }
  }

  await t.test("a dependency opened by hand whose finish record git does not track counts as landed as today", async () => {
    const f = await finishedOnIntegration(L, { work: opened, config: LOCAL, tracked: false });
    const run = await runAll(L, f);
    assert.deepEqual(openedLanes(f), ["t3"], run.said);
  });
});
