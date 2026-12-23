import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { branchOf, cleanup, gitOk, loadLaunch } from "./fixtures/e443b/harness.mjs";
import {
  INTEG, addRows, amendTicket, assertNotStarted, assertStartedFrom, commitAll, commitOn, freshLanes, head, humanRow, linesOf, openedLanes,
  removeLane, runAll, setCell, ticketPath,
} from "./e698-helpers.test.mjs";

after(cleanup);

const lanes = [{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 1 }];
const behind = (what, ref) =>
  `not started t1 — ${what} changed on ${ref} and the primary checkout does not have the change; bring ${ref} into its branch first`;
const ROW = "the manifest row of t1";

function onWork() {
  const f = freshLanes({ lanes });
  gitOk(["checkout", "-q", "-b", "work"], f.env.primary);
  return f;
}

test("E698 S12: a change on the target branch that the primary checkout lacks stops the start until it is brought in", async (t) => {
  const L = await loadLaunch();

  const CHANGES = {
    "one of its ticket files": [(env) => amendTicket(env.primary, "T1", "twice"), "ticket T1"],
    "a cell of its row that decides what it may change": [(env) => setCell(env, "t1", "擁有", "`src/t1-new.ts`"), `${ROW} (擁有)`],
    "a cell of its row that only the prompt carries": [(env) => setCell(env, "t1", "範圍切線", "做：t1　不做：t2"), `${ROW} (範圍切線)`],
  };
  for (const [name, [change, what]] of Object.entries(CHANGES)) {
    await t.test(`${name} changed on the local target branch; merged, it starts with the change`, async () => {
      const f = onWork();
      const sha = commitOn(f.env, "main", "the human amends the plan", () => change(f.env));
      assertNotStarted(f, await runAll(L, f), "t1", behind(what, "main"));

      gitOk(["merge", "-q", "--no-edit", "main"], f.env.primary);
      const next = await runAll(L, f);
      await assertStartedFrom(f, next, "t1", what === "ticket T1" ? sha : f.env.baseSha);
      assert.equal(
        fs.readFileSync(ticketPath(f.env.worktree("t1"), "T1"), "utf8"), fs.readFileSync(ticketPath(f.env.primary, "T1"), "utf8"),
        "the lane has the primary checkout's ticket",
      );
    });
  }

  await t.test("its row was removed on the target branch", async () => {
    const f = onWork();
    commitOn(f.env, "main", "drop t1", () => removeLane(f.env, "t1"));
    const run = await runAll(L, f);
    assertNotStarted(f, run, "t1", /^not started t1 — the manifest row of t1\b.* changed on main and the primary checkout does not have the change; bring main into its branch first$/);
  });

  await t.test("a worktree that exists already does not open either", async () => {
    const f = onWork();
    gitOk(["worktree", "add", "-q", "-b", branchOf("t1"), f.env.worktree("t1"), "work"], f.env.primary);
    commitOn(f.env, "main", "amend T1", () => amendTicket(f.env.primary, "T1", "twice"));
    assertNotStarted(f, await runAll(L, f), "t1", behind("ticket T1", "main"));
  });

  await t.test("origin's target branch counts when it exists, and the local one does not", async () => {
    const f = onWork();
    const sha = commitOn(f.env, "main", "amend T1", () => amendTicket(f.env.primary, "T1", "twice"));
    gitOk(["update-ref", "refs/remotes/origin/main", sha], f.env.primary);
    gitOk(["branch", "-f", "main", "work"], f.env.primary);
    assertNotStarted(f, await runAll(L, f), "t1", behind("ticket T1", "origin/main"));

    gitOk(["merge", "-q", "origin/main"], f.env.primary);
    gitOk(["branch", "-f", "main", "work"], f.env.primary);
    await assertStartedFrom(f, await runAll(L, f), "t1", sha);

    const local = onWork();
    gitOk(["update-ref", "refs/remotes/origin/main", head(local.env)], local.env.primary);
    commitOn(local.env, "main", "amend T1", () => amendTicket(local.env.primary, "T1", "twice"));
    await assertStartedFrom(local, await runAll(L, local), "t1", local.env.baseSha);
  });

  await t.test("a change of another lane's row or ticket or of the Decisions table stops nothing", async () => {
    const f = onWork();
    commitOn(f.env, "main", "other changes", () => {
      setCell(f.env, "t2", "擁有", "`src/t2-new.ts`");
      amendTicket(f.env.primary, "T2", "twice");
      addRows(f.env, [humanRow("核准第二批")]);
    });
    const run = await runAll(L, f);
    await assertStartedFrom(f, run, "t1", f.env.baseSha);
    assert.deepEqual(linesOf(run, "t1"), []);
  });
});

test("E698 S19: a change that the primary checkout already had when it came to the target branch as a squash does not stop the start", async (t) => {
  const L = await loadLaunch();
  const CHANGES = {
    "ticket file": (env, n) => amendTicket(env.primary, "T1", `${n} times`),
    "manifest row": (env, n) => setCell(env, "t1", "擁有", `\`src/t1-${n}.ts\``),
  };
  for (const [name, change] of Object.entries(CHANGES)) {
    for (const again of [false, true]) {
      await t.test(`the lane's ${name}${again ? ", which the integration branch changed again since" : ""}`, async () => {
        const f = freshLanes({ lanes });
        gitOk(["checkout", "-q", "-b", INTEG], f.env.primary);
        change(f.env, 2);
        commitAll(f.env, "the ruling");
        fs.writeFileSync(`${f.env.primary}/src/keep.ts`, "export const kept = 1;\n");
        commitAll(f.env, "other work of the wave");
        commitOn(f.env, "main", "the wave, squashed", () => gitOk(["merge", "-q", "--squash", INTEG], f.env.primary));
        if (again) {
          change(f.env, 3);
          commitAll(f.env, "the next ruling");
        }
        const run = await runAll(L, f);
        assert.ok(openedLanes(f).includes("t1"), run.said);
        assert.deepEqual(linesOf(run, "t1"), []);
      });
    }
  }
});
