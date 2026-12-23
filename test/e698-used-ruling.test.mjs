import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import { cleanup, laneRecord, laneReport, laneStatus, loadLaunch, readState, setTicketStatus, writeJson } from "./fixtures/e443b/harness.mjs";
import {
  AWAITING, FINISHED, QUESTION, SECOND_QUESTION, UNATTENDED, addRows, agentParagraph, agentRuling, assertNoNewWindow, assertRefused,
  assertResumed, finishedLanes, humanParagraph, humanRow, humanRuling, lastWindow, launch, oneLane, promptOf, queue, relaunchArgs, reply,
  resumeAndStop, resumeArgs, rowLine, stopAgain,
} from "./e698-helpers.test.mjs";

after(cleanup);

const STOPPED = { t1: { T1: QUESTION } };
const FIRST = humanRuling("T1", "照選項 B 做。");
const SECOND = humanRuling("T1", "標題列用英文。");
const USED = (row) => `Decisions row ${row} has already resumed T1; record a new ruling row or name another one with --source`;
const NO_SOURCE = (source) => `no ruling row of T1 has the 出處 ${source}; --source takes the cell as it stands`;
const USAGE =
  "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket> [--source <出處>]]";

const again = (L, f, args = resumeArgs()) => launch(L, f, args, { maxPolls: 1 });
const used = (f) => laneRecord(f.env, "t1").usedRulings;
const usedBy = (...rows) => rows.map((row) => ({ ticket: "T1", text: rowLine(row) }));

test("E698 S13: a ruling row resumes its ticket once", async (t) => {
  const L = await loadLaunch();
  const start = (options = {}) => finishedLanes(L, { statuses: STOPPED, rows: [FIRST], ...options });

  await t.test("the used row is refused by its number, and a newer row resumes the ticket", async () => {
    const f = await start();
    await resumeAndStop(L, f);
    assert.deepEqual(used(f), usedBy(FIRST), "the record keeps the row's text");
    assertRefused(f, await again(L, f), 2, USED(2));

    addRows(f.env, [SECOND]);
    assertResumed(f, await again(L, f), 3, humanParagraph(f, "T1", 3, SECOND));
    assert.deepEqual(used(f), usedBy(FIRST, SECOND));
  });

  await t.test("an unused earlier row is not taken instead of the used last one", async () => {
    const f = await start({ rows: [FIRST, SECOND] });
    await resumeAndStop(L, f);
    assertRefused(f, await again(L, f), 2, USED(3));
  });

  await t.test("the row stays used after the lane was relaunched in between, and a newer row resumes", async () => {
    const f = await start();
    await launch(L, f, resumeArgs(), {
      onPoll: (n) => {
        if (n === 1) setTicketStatus(f.env, "t1", "T1", "done");
        if (n === 2) laneReport(f.env, "t1");
      },
    });
    assert.equal(laneStatus(f.env, "t1"), "finished");
    reply(f.env, "t1", { report: 2 });
    const back = await launch(L, f, relaunchArgs, { onPoll: stopAgain(f) });
    assert.ok(back.out.some((l) => l.startsWith("relaunched t1 — ")), back.said);
    assert.equal(laneStatus(f.env, "t1"), "finished", back.said);
    assertRefused(f, await again(L, f), 3, USED(2));

    addRows(f.env, [SECOND]);
    assertResumed(f, await again(L, f), 3, humanParagraph(f, "T1", 3, SECOND));
  });

  await t.test("the row stays used after the session of the lane's next ticket", async () => {
    const f = await start({ lanes: oneLane(["T1", "T2"]), statuses: { t1: { T1: QUESTION, T2: "not started" } } });
    const run = await launch(L, f, resumeArgs(), {
      onPoll: (n) => {
        stopAgain(f)(n);
        if (n === 3) {
          setTicketStatus(f.env, "t1", "T2", "done");
          laneReport(f.env, "t1");
        }
      },
    });
    assert.ok(run.out.some((l) => l.startsWith("next ticket t1 — ")), run.said);
    assert.equal(laneStatus(f.env, "t1"), "finished", run.said);
    assertRefused(f, await again(L, f), 3, USED(2));
  });

  await t.test("a newer row with the same text as the used one resumes once", async () => {
    const f = await start();
    await resumeAndStop(L, f);
    addRows(f.env, [FIRST]);
    assertResumed(f, await resumeAndStop(L, f), 3, humanParagraph(f, "T1", 3, FIRST));
    assert.deepEqual(used(f), usedBy(FIRST, FIRST));
    assertRefused(f, await again(L, f), 3, USED(3));
  });

  await t.test("the used row is still refused after a merge moved it in the table", async () => {
    const f = await start();
    await resumeAndStop(L, f);
    addRows(f.env, [humanRow("核准第二批"), humanRuling("T2", "照票做。")], { first: true });
    assertRefused(f, await again(L, f), 2, USED(4));
  });

  await t.test("a lane whose window was gone gets the moved row's text again, and the row stays used", async () => {
    const f = await start();
    const gone = await launch(L, f, resumeArgs(), { onPoll: () => { lastWindow(f).exists = false; } });
    assert.equal(laneStatus(f.env, "t1"), "window-gone", gone.said);
    addRows(f.env, [humanRow("核准第二批")], { first: true });

    const back = await launch(L, f, [], { onPoll: stopAgain(f) });
    assert.ok(back.out.some((l) => l.startsWith("resumed t1 — ")), back.said);
    assert.ok(promptOf(f).endsWith(`\n\n${humanParagraph(f, "T1", 3, FIRST)}`), promptOf(f).slice(-900));
    assert.equal(laneStatus(f.env, "t1"), "finished", back.said);
    assertRefused(f, await again(L, f), 3, USED(3));
  });

  await t.test("a malformed usedRulings makes the launch state refused", async () => {
    const f = await start();
    for (const bad of [{}, "T1", [{ ticket: "T1" }], [{ ticket: "T1", text: 2 }], [{ text: "x" }], [null]]) {
      const state = readState(f.env);
      state.manifests[f.env.manifestKey].lanes.t1.usedRulings = bad;
      writeJson(f.env.statePath, state);
      const run = await again(L, f);
      assert.equal(run.code, 1, JSON.stringify(bad));
      assert.ok(run.err.some((l) => l.endsWith("does not parse; move it aside")), run.said);
      assertNoNewWindow(f, 1);
    }
  });
});

test("E698 S18: a ruling row that a record from before this change names by number only counts as used", async (t) => {
  const L = await loadLaunch();
  const old = (rows) => finishedLanes(L, { statuses: STOPPED, rows, record: { ruling: { ticket: "T1", row: 2 } } });

  await t.test("it is refused as an already used row", async () => {
    const f = await old([FIRST]);
    assertRefused(f, await again(L, f), 1, USED(2));
  });

  await t.test("a newer row resumes the ticket", async () => {
    const f = await old([FIRST, SECOND]);
    assertResumed(f, await again(L, f), 3, humanParagraph(f, "T1", 3, SECOND));
  });
});

const ON_SECOND = agentRuling("T1", "標題列用英文", "unattended list 2026-12-23, item 2");
const OVERTURNS = humanRuling("T1", "推翻第一題，改照選項 A 做。", "human reply 3");
const source = (row) => ["--source", row[2]];

test("E698 S15: --source names the ruling row a resume uses", async (t) => {
  const L = await loadLaunch();
  const waiting = async () => {
    const f = await finishedLanes(L, { statuses: STOPPED, rows: [FIRST], config: UNATTENDED });
    await resumeAndStop(L, f);
    addRows(f.env, [ON_SECOND, OVERTURNS]);
    return f;
  };

  for (const status of ["stopped — a third question", AWAITING]) {
    await t.test(`the 代理 row by its 出處 first, then the 人類 row when the ticket is at ${status}`, async () => {
      const f = await waiting();
      const run = await resumeAndStop(L, f, { args: resumeArgs("T1", ...source(ON_SECOND)), status });
      assertResumed(f, run, 3, agentParagraph(f, "T1", 3, ON_SECOND));
      assertResumed(f, await again(L, f, resumeArgs("T1", ...source(OVERTURNS))), 4, humanParagraph(f, "T1", 4, OVERTURNS));
    });
  }

  await t.test("--source may stand before --resume-ruled, and the last of several rows with the same 出處 counts", async () => {
    const f = await waiting();
    const later = agentRuling("T1", "標題列用中文", ON_SECOND[2]);
    addRows(f.env, [later, agentRuling("T10", "別張票", ON_SECOND[2])]);
    assertResumed(f, await again(L, f, [...source(ON_SECOND), ...resumeArgs()]), 5, agentParagraph(f, "T1", 5, later));
  });

  await t.test("a source that no ruling row of the ticket has is refused with the source", async () => {
    const f = await waiting();
    addRows(f.env, [humanRuling("T2", "照票做。", "other ticket"), humanRow("核准第二批", "approval")]);
    for (const name of ["no such source", "other ticket", "approval", "human reply"]) {
      assertRefused(f, await again(L, f, resumeArgs("T1", "--source", name)), 2, NO_SOURCE(name));
    }
  });

  await t.test("a source whose row has already resumed the ticket is refused with the row", async () => {
    const f = await waiting();
    assertRefused(f, await again(L, f, resumeArgs("T1", ...source(FIRST))), 2, USED(2));
  });

  await t.test("a request queued for a running launcher keeps the source", async () => {
    const lanes = [...oneLane(), { lane: "t2", tickets: ["T2"], wave: 1 }];
    const f = await finishedLanes(L, { lanes, statuses: STOPPED, rows: [ON_SECOND, OVERTURNS], config: UNATTENDED });
    let line;
    const run = await launch(L, f, [], {
      onPoll: async (n) => {
        if (n === 1) line = await queue(L, f, resumeArgs("T1", ...source(ON_SECOND)));
        if (n === 2) {
          laneReport(f.env, "t1");
          laneReport(f.env, "t2");
        }
      },
    });
    assert.ok(line.startsWith("lane-launch: queued --resume-ruled t1 T1 ") && line.includes(ON_SECOND[2]), line);
    assertResumed(f, run, 2, agentParagraph(f, "T1", 2, ON_SECOND));
    assert.ok(run.out.includes(FINISHED("t1", "lane report")), run.said);
  });

  await t.test("--source without a value, twice, or without --resume-ruled is a usage error", async () => {
    const f = await waiting();
    const state = fs.readFileSync(f.env.statePath, "utf8");
    for (const args of [
      resumeArgs("T1", "--source"),
      resumeArgs("T1", "--source", ""),
      resumeArgs("T1", "--source", "--wake-weekly"),
      resumeArgs("T1", ...source(ON_SECOND), ...source(OVERTURNS)),
      source(ON_SECOND),
      ["--close-finished", ...source(ON_SECOND)],
      [...relaunchArgs, ...source(ON_SECOND)],
    ]) {
      const run = await again(L, f, args);
      assert.equal(run.code, 2, `${JSON.stringify(args)}\n${run.said}`);
      assert.deepEqual(run.err, [USAGE], JSON.stringify(args));
      assertNoNewWindow(f, 2);
    }
    assert.equal(fs.readFileSync(f.env.statePath, "utf8"), state, "the launch state is not written");
  });
});
