import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { branchOf, cleanup, laneReport, laneStatus, loadLaunch, makeBranch } from "./fixtures/e443b/harness.mjs";
import {
  AWAITING, FINISHED, QUESTION, REFUSED, addRows, amendTicket, assertNoNewWindow, assertNotStarted, assertResumed,
  assertStartedFrom, commitAll, editManifest, finishedLanes, freshLanes, humanParagraph, humanRow, humanRuling, lastWindow, launch,
  openedLanes, promptOf, queue, relaunchArgs, removeLane, resumeArgs, rowLine, runAll, setBase, setCell, ticketPath,
} from "./e698-helpers.test.mjs";

after(cleanup);

const RULING = humanRuling("T1", "照選項 B 做。");
const ACCEPT = humanRow("驗收 T1：通過，外接螢幕上看過。");
const NO_HUMAN = "the manifest has no 人類 Decisions row";
const dropHumanRows = (env) => editManifest(env, (text) => text.replaceAll("| 人類 |", "| 整合者 |"));
const moveMailbox = (env) => {
  editManifest(env, (text) => text.replace(/^mailbox: .*$/m, "mailbox: ../mailbox2"));
  return { ...env, mailbox: path.join(env.dir, "mailbox2") };
};

test("E698 S7: a run reads the manifest again before each queued request", async (t) => {
  const L = await loadLaunch();
  const lanes = [{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 1 }];
  const start = (status = QUESTION, options = {}) => finishedLanes(L, { lanes, statuses: { t1: { T1: status } }, ...options });

  const serve = async (f, { args = resumeArgs(), before = () => {}, after: change = () => {}, report }) => {
    const polled = [];
    const run = await launch(L, f, [], {
      onPoll: async (n) => {
        polled.push(laneStatus(f.env, "t2"));
        if (n === 1) {
          before();
          await queue(L, f, args);
          change();
        }
        if (n === 3) report === undefined ? ["t1", "t2"].forEach((l) => laneReport(f.env, l)) : report();
      },
    });
    assert.deepEqual(polled.slice(0, 3), ["running", "running", "running"], `the run goes on polling t2\n${run.said}`);
    assert.equal(run.code, 0, run.said);
    assert.ok(run.out.includes(FINISHED("t2", "lane report")), `t2 finishes\n${run.said}`);
    return run;
  };

  await t.test("a 人類 ruling row written while it runs starts the session with the row's full text", async () => {
    const f = await start();
    const run = await serve(f, { before: () => addRows(f.env, [RULING]) });
    assertResumed(f, run, 2, humanParagraph(f, "T1", 2, RULING));
    assert.ok(run.out.includes(FINISHED("t1", "lane report")), run.said);
  });

  await t.test("a 驗收 row written while it runs is found by a queued --relaunch", async () => {
    const f = await start(AWAITING);
    const run = await serve(f, { args: relaunchArgs, before: () => addRows(f.env, [ACCEPT]) });
    assert.deepEqual(run.err, [], run.said);
    assert.ok(run.out.includes(`relaunched t1 — window ${lastWindow(f).id} (accepted T1)`), run.said);
    assert.ok(promptOf(f).includes(`\n${rowLine(ACCEPT)}\n`), promptOf(f).slice(-600));
  });

  await t.test("a manifest that stops passing the checks of a start refuses the request with that reason", async () => {
    const f = await start();
    const run = await serve(f, { before: () => addRows(f.env, [RULING]), after: () => dropHumanRows(f.env) });
    assert.deepEqual(run.err, [REFUSED(NO_HUMAN)], run.said);
    assertNoNewWindow(f, 1);
  });

  await t.test("a manifest that is gone refuses the request and names the file", async () => {
    const f = await start(QUESTION, { rows: [RULING] });
    const run = await serve(f, { after: () => fs.rmSync(f.env.manifest) });
    assert.equal(run.err.length, 1, run.said);
    assert.ok(run.err[0].startsWith(REFUSED("cannot read ")) && run.err[0].includes(path.basename(f.env.manifest)), run.said);
    assertNoNewWindow(f, 1);
  });

  await t.test("a running lane keeps the mailbox it started with, a session started after the change gets the new one", async () => {
    const f = await start(QUESTION, { rows: [RULING] });
    let moved;
    const run = await serve(f, {
      before: () => { moved = moveMailbox(f.env); },
      report: () => {
        laneReport(f.env, "t2");
        laneReport(moved, "t1");
      },
    });
    assert.ok(promptOf(f).includes(path.join(moved.mailbox, "t1")), "the new session is told the new mailbox");
    assert.ok(run.out.includes(FINISHED("t1", "lane report")), run.said);
  });

  for (const [name, change] of [
    ["moved to another wave", (env) => setCell(env, "t2", "波次", "2")],
    ["left the manifest", (env) => removeLane(env, "t2")],
  ]) {
    await t.test(`a running lane whose row ${name} is polled until it reports`, async () => {
      const f = await start();
      const run = await serve(f, {
        before: () => {
          addRows(f.env, [RULING]);
          change(f.env);
        },
      });
      assertResumed(f, run, 2, humanParagraph(f, "T1", 2, RULING));
    });
  }
});

test("E698 S11: a waiting lane is checked again right before it opens", async (t) => {
  const L = await loadLaunch();
  const lanes = ["t1", "t3", "t2"].map((lane) => ({ lane, tickets: [lane.toUpperCase()], wave: 1 }));

  const wait = async (change, { reports = laneReport } = {}) => {
    const f = freshLanes({ lanes, approval: true, config: { laneLaunchLimit: 2 } });
    const run = await launch(L, f, [], {
      onPoll: (n) => {
        if (n === 1) {
          assert.deepEqual(openedLanes(f), ["t1", "t3"], "precondition: t2 waits for a free place");
          change(f.env);
        }
        if (n === 2) laneReport(f.env, "t1");
        if (n === 4) laneReport(f.env, "t3");
        if (n === 6 && openedLanes(f).includes("t2")) reports(f.env, "t2");
      },
    });
    assert.equal(run.code, 0, run.said);
    assert.deepEqual(run.err, [], run.said);
    assert.ok(run.out.includes(FINISHED("t3", "lane report")), `the run goes on polling t3\n${run.said}`);
    return { f, run };
  };

  await t.test("it opens with its row as the manifest reads by then", async () => {
    const { f, run } = await wait((env) => setCell(env, "t2", "擁有", "`src/t2-new.ts`"));
    await assertStartedFrom(f, run, "t2", f.env.baseSha);
    assert.ok(promptOf(f, "t2").includes("src/t2-new.ts"));
  });

  await t.test("it opens from the target branch when its ticket changed there", async () => {
    let sha;
    const { f, run } = await wait((env) => {
      amendTicket(env.primary, "T2", "twice");
      sha = commitAll(env, "amend T2");
    });
    await assertStartedFrom(f, run, "t2", sha);
    assert.match(fs.readFileSync(ticketPath(f.env.worktree("t2"), "T2"), "utf8"), /reports twice/);
  });

  await t.test("it opens from the base the manifest names by then", async () => {
    let sha;
    const { f, run } = await wait((env) => {
      amendTicket(env.primary, "T2", "twice");
      sha = commitAll(env, "amend T2");
      setBase(env, sha);
      assert.notEqual(commitAll(env, "move the base"), sha);
    });
    await assertStartedFrom(f, run, "t2", sha);
  });

  await t.test("a mailbox that changed meanwhile is the new lane's, and the running lanes keep theirs", async () => {
    let moved;
    const { f, run } = await wait((env) => { moved = moveMailbox(env); }, { reports: (_, lane) => laneReport(moved, lane) });
    await assertStartedFrom(f, run, "t2", f.env.baseSha);
    assert.ok(promptOf(f, "t2").includes(path.join(moved.mailbox, "t2")));
    assert.ok(run.out.includes(FINISHED("t2", "lane report")), run.said);
  });

  for (const [name, change, line] of [
    ["its row moved to another wave", (env) => setCell(env, "t2", "波次", "2"), "not started t2 — its row is no longer in wave 1"],
    ["its row is gone", (env) => removeLane(env, "t2"), /^not started t2 — \S/],
    ["its approval became human", (env) => setCell(env, "t2", "approval", "human"), "not started t2 — approval is human"],
    ["its ticket file is gone", (env) => fs.rmSync(ticketPath(env.primary, "T2")), "not started t2 — no ticket file for T2"],
    ["no commit has its ticket file as the primary checkout has it", (env) => amendTicket(env.primary, "T2", "twice"),
      /^not started t2 — ticket T2 differs on [0-9a-f]{7,40}; ticket T2 differs on main$/],
    ["the manifest does not pass the checks of a start", dropHumanRows, `not started t2 — ${NO_HUMAN}`],
  ]) {
    await t.test(`it does not open when ${name}`, async () => {
      const { f, run } = await wait(change);
      assertNotStarted(f, run, "t2", line);
    });
  }

  await t.test("a running lane whose row moved to another wave still takes one of the places", async () => {
    const f = freshLanes({
      lanes: ["t1", "t2", "t3", "t4"].map((lane) => ({ lane, tickets: [lane.toUpperCase()], wave: 1 })), config: { laneLaunchLimit: 2 },
    });
    let withT1;
    const run = await launch(L, f, [], {
      onPoll: (n) => {
        if (n === 1) {
          setCell(f.env, "t1", "波次", "2");
          laneReport(f.env, "t2");
        }
        if (n === 3) {
          withT1 = openedLanes(f);
          laneReport(f.env, "t1");
        }
        if (n === 5) ["t3", "t4"].forEach((lane) => laneReport(f.env, lane));
      },
    });
    assert.deepEqual(withT1, ["t1", "t2", "t3"], `t4 waits while t1 and t3 run\n${run.said}`);
    assert.deepEqual(openedLanes(f), ["t1", "t2", "t3", "t4"], run.said);
    assert.equal(run.code, 0, run.said);
    for (const lane of openedLanes(f)) assert.ok(run.out.includes(FINISHED(lane, "lane report")), run.said);
  });

  await t.test("the next run tries a lane again that did not open", async () => {
    const { f, run } = await wait((env) => amendTicket(env.primary, "T2", "twice"));
    assertNotStarted(f, run, "t2", /^not started t2 — /);
    const sha = commitAll(f.env, "amend T2");
    const next = await runAll(L, f);
    await assertStartedFrom(f, next, "t2", sha);
  });
});

test("E698 S23: a waiting lane whose 相依 changes to a lane whose work is not there does not open", async () => {
  const L = await loadLaunch();
  const lanes = [["t4", 1], ["t1", 2], ["t3", 2], ["t2", 2]].map(([lane, wave]) => ({ lane, tickets: [lane.toUpperCase()], wave }));
  const f = freshLanes({ lanes, config: { laneLaunchLimit: 2 } });
  makeBranch(f.env, branchOf("t4"));
  laneReport(f.env, "t4");
  const run = await launch(L, f, [], {
    onPoll: (n) => {
      if (n === 1) {
        assert.deepEqual(openedLanes(f), ["t1", "t3"], "precondition: t2 waits for a free place");
        setCell(f.env, "t2", "相依", "t4");
      }
      if (n === 2) laneReport(f.env, "t1");
      if (n === 4) laneReport(f.env, "t3");
    },
  });
  assert.equal(run.code, 0, run.said);
  assert.deepEqual(run.err, [], run.said);
  assertNotStarted(f, run, "t2", `waiting t2 — depends on t4: branch ${branchOf("t4")} is not an ancestor of main`);
  assert.ok(run.out.includes(FINISHED("t3", "lane report")), `the run goes on polling t3\n${run.said}`);
});
