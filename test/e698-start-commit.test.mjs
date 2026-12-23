import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { branchOf, cleanup, gitOk, historyRecord, laneRecord, loadLaunch, setTicketStatus } from "./fixtures/e443b/harness.mjs";
import {
  INTEG, QUESTION, amendTicket, assertNotStarted, assertStartedFrom, commitAll, commitOn, finishedLanes, freshLanes, head,
  humanRuling, lastWindow, oneLane, openedLanes, promptOf, removeLane, rendered, runAll, setBase, setCell, ticketPath,
} from "./e698-helpers.test.mjs";

after(cleanup);

const differsOnBoth = (env, what) => `not started t1 — ${what} differs on ${env.baseSha}; ${what} differs on main`;

function baseWithManifest(env) {
  setBase(env, head(env));
  commitAll(env, "move the base to a commit that has the manifest");
}

test("E698 S9: a lane opens only from a commit that has the primary checkout's ticket files and manifest row", async (t) => {
  const L = await loadLaunch();

  await t.test("a ticket file that differs on every commit", async () => {
    const f = freshLanes({ lanes: oneLane() });
    amendTicket(f.env.primary, "T1", "twice");
    const run = await runAll(L, f);
    assertNotStarted(f, run, "t1", differsOnBoth(f.env, "ticket T1"));
    assert.equal(run.calls.featureStart.length, 0, "no worktree is made");
  });

  await t.test("a ticket file that is missing on every commit, beside one that matches", async () => {
    const f = freshLanes({ lanes: oneLane(["T1", "T9"]) });
    fs.writeFileSync(ticketPath(f.env.primary, "T9"), fs.readFileSync(ticketPath(f.env.primary, "T1"), "utf8").replaceAll("T1", "T9"));
    const run = await runAll(L, f);
    assertNotStarted(f, run, "t1", `not started t1 — ticket T9 is missing on ${f.env.baseSha}; ticket T9 is missing on main`);
  });

  for (const [column, before, now] of [
    ["approval", "human", ""], ["擁有", "`src/old.ts`", "`src/t1.ts`"], ["波次", "2", "1"], ["票", "T1", "T1B"],
  ]) {
    await t.test(`a manifest row with another ${column} on every commit`, async () => {
      const f = freshLanes({ lanes: oneLane(), approval: true });
      if (before !== "T1") {
        setCell(f.env, "t1", column, before);
        commitAll(f.env, "the row before the ruling");
      }
      baseWithManifest(f.env);
      const base = head(f.env, "HEAD~1");
      setCell(f.env, "t1", column, now);
      const run = await runAll(L, f);
      const what = `the manifest row of t1 (${column})`;
      assertNotStarted(f, run, "t1", `not started t1 — ${what} differs on ${base}; ${what} differs on main`);
    });
  }

  await t.test("the same check when the run resumes another lane", async () => {
    const f = await finishedLanes(L, {
      lanes: [{ lane: "t2", tickets: ["T2"], wave: 1 }, ...oneLane()], statuses: { t2: { T2: QUESTION } }, rows: [humanRuling("T2", "照票做。")],
    });
    amendTicket(f.env.primary, "T1", "twice");
    const run = await runAll(L, f, ["--resume-ruled", "t2", "T2"]);
    assert.ok(run.out.some((l) => l.startsWith(`ruled t2 — window ${lastWindow(f, "t2").id} `)), run.said);
    assertNotStarted(f, run, "t1", differsOnBoth(f.env, "ticket T1"));
  });

  await t.test("a commit whose manifest does not list the lane, or that has none, is judged by the ticket files", async () => {
    const none = freshLanes({ lanes: oneLane() });
    await assertStartedFrom(none, await runAll(L, none), "t1", none.env.baseSha);

    const unlisted = freshLanes({ lanes: [...oneLane(), { lane: "t2", tickets: ["T2"], wave: 1 }] });
    const full = fs.readFileSync(unlisted.env.manifest, "utf8");
    removeLane(unlisted.env, "t1");
    const base = commitAll(unlisted.env, "a manifest without t1");
    fs.writeFileSync(unlisted.env.manifest, full);
    setBase(unlisted.env, base);
    await assertStartedFrom(unlisted, await runAll(L, unlisted), "t1", base);
  });

  await t.test("an existing worktree is judged by the commit its branch shares with the primary checkout's, not by the lane's own edits", async () => {
    const f = freshLanes({ lanes: oneLane() });
    amendTicket(f.env.primary, "T1", "twice");
    commitAll(f.env, "amend T1");
    const worktree = f.env.worktree("t1");
    gitOk(["worktree", "add", "-q", "-b", branchOf("t1"), worktree, "main"], f.env.primary);
    setTicketStatus(f.env, "t1", "T1", "not started # opened by the lane");
    gitOk(["commit", "-qam", "the lane edits its ticket"], worktree);
    const run = await runAll(L, f);
    assert.deepEqual(openedLanes(f), ["t1"], run.said);
    assert.equal(run.calls.featureStart.length, 0, "the worktree is kept");
    assert.equal(laneRecord(f.env, "t1").baseSha, f.env.baseSha);
    assert.equal(promptOf(f), await rendered(f.env, "t1", f.env.baseSha));
  });

  await t.test("an existing worktree whose shared commit has another ticket file does not open", async () => {
    const f = freshLanes({ lanes: oneLane() });
    gitOk(["worktree", "add", "-q", "-b", branchOf("t1"), f.env.worktree("t1"), f.env.baseSha], f.env.primary);
    amendTicket(f.env.primary, "T1", "twice");
    commitAll(f.env, "amend T1");
    amendTicket(f.env.worktree("t1"), "T1", "twice");
    const run = await runAll(L, f);
    const shared = `the commit ${branchOf("t1")} shares with the primary checkout (${f.env.baseSha.slice(0, 7)})`;
    assertNotStarted(f, run, "t1", `not started t1 — ticket T1 differs on ${shared}`);
  });

  await t.test("a file that differs only in line endings that git converts counts as the same", async () => {
    const f = freshLanes({ lanes: oneLane() });
    baseWithManifest(f.env);
    gitOk(["config", "core.autocrlf", "true"], f.env.primary);
    for (const file of [ticketPath(f.env.primary, "T1"), f.env.manifest]) {
      fs.writeFileSync(file, fs.readFileSync(file, "utf8").replaceAll("\n", "\r\n"));
    }
    await assertStartedFrom(f, await runAll(L, f), "t1", head(f.env, "HEAD~1"));
  });

  await t.test("with knowledge local nothing is compared", async () => {
    const f = freshLanes({ lanes: oneLane(), config: { artifacts: "local", knowledge: "local" } });
    amendTicket(f.env.primary, "T1", "twice");
    await assertStartedFrom(f, await runAll(L, f), "t1", f.env.baseSha);
  });
});

test("E698 S10: a lane starts from the first commit that fits", async (t) => {
  const L = await loadLaunch();
  const amendOn = (env, branch) => commitOn(env, branch, "amend T1", () => amendTicket(env.primary, "T1", "twice"));

  await t.test("a lane of the first wave starts from the target branch", async () => {
    const f = freshLanes({ lanes: oneLane() });
    const sha = amendOn(f.env, "main");
    gitOk(["branch", INTEG], f.env.primary);
    const run = await runAll(L, f);
    await assertStartedFrom(f, run, "t1", sha);
    assert.deepEqual(run.calls.featureStart.map((c) => c.base), ["main"]);
  });

  await t.test("the manifest row decides too: the target branch has it, the base has an older one", async () => {
    const f = freshLanes({ lanes: oneLane() });
    baseWithManifest(f.env);
    setCell(f.env, "t1", "擁有", "`src/t1-new.ts`");
    const sha = commitAll(f.env, "amend the row");
    await assertStartedFrom(f, await runAll(L, f), "t1", sha);
  });

  const onIntegration = async (f) => {
    gitOk(["checkout", "-q", "-b", INTEG], f.env.primary);
    return amendOn(f.env, INTEG);
  };

  await t.test("the integration branch when only it matches, in the first and in a later wave", async () => {
    for (const wave of [1, 2]) {
      const f = freshLanes({ lanes: wave === 1 ? oneLane() : [{ lane: "t2", tickets: ["T2"], wave: 1 }, { lane: "t1", tickets: ["T1"], wave }] });
      if (wave === 2) {
        historyRecord(f.env, "t2");
        commitAll(f.env, "t2 is finished");
      }
      const sha = await onIntegration(f);
      const run = await runAll(L, f);
      await assertStartedFrom(f, run, "t1", sha);
      assert.deepEqual(run.calls.featureStart.map((c) => c.base), [INTEG]);
    }
  });

  await t.test("the integration branch that exists on origin only", async () => {
    const f = freshLanes({ lanes: oneLane() });
    const sha = await onIntegration(f);
    gitOk(["update-ref", `refs/remotes/origin/${INTEG}`, sha], f.env.primary);
    gitOk(["branch", "-m", INTEG, "work"], f.env.primary);
    await assertStartedFrom(f, await runAll(L, f), "t1", sha);
  });

  await t.test("under waveDoneAt pr-open the integration branch is not tried", async () => {
    const f = freshLanes({ lanes: oneLane(), config: { waveDoneAt: "pr-open" } });
    await onIntegration(f);
    assertNotStarted(f, await runAll(L, f), "t1", differsOnBoth(f.env, "ticket T1"));
  });
});

test("E698 S20: an existing worktree whose branch shares no commit with the primary checkout does not open", async () => {
  const L = await loadLaunch();
  const f = freshLanes({ lanes: oneLane() });
  const unrelated = gitOk(["commit-tree", "main^{tree}", "-m", "the same files, another history"], f.env.primary);
  gitOk(["worktree", "add", "-q", "-b", branchOf("t1"), f.env.worktree("t1"), unrelated], f.env.primary);
  const run = await runAll(L, f);
  assert.equal(run.code, 0, run.said);
  assertNotStarted(f, run, "t1", `not started t1 — ${branchOf("t1")} shares no commit with the primary checkout`);
});
