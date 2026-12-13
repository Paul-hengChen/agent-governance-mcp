// Coded by @qa-engineer
// Tests (T-E552-01) for docs/tickets/E552.md S1, S1a, S2, S3, S3a (specs/e552-resume-ruled-ticket.md, Mechanism and
// Copy / Strings): a stopped batch ticket the human has ruled on gets a session again.
// WHY: a batch lane that stops a ticket on an `## Open question` ends its session, and the launcher records the lane
// `finished`. When the human rules mid-batch, nothing gives that ticket a session again. The integrator records the
// ruling as a `人類` Decisions row whose 內容 begins `裁決 <ticket>：` and re-runs the launcher with
// `--resume-ruled <lane> <ticket>`: the launcher checks the lane, the ticket, the launch record, the worktree, the
// ticket's stop and the ruling row (the row is the authority, never the mail), closes the old window, and starts a
// new session in the same worktree with the RECORDED base whose prompt carries the row's full text and the first step
// (set the ticket and its `stopped — waiting on <ticket>` tickets back to `not started`). The run then goes on as a
// plain run does, so a later ticket of the same lane gets its session through the existing next-ticket path.
// Seams: the shared stand-ins of test/fixtures/e443b/harness.mjs (scripted window driver, fake clock whose poll
// sleeps run test hooks, temp primary + lane worktree + mailbox, temp host paths), as the E550 relaunch tests use
// them. Every case pre-writes the launch state recording the lane `finished` (as a run that saw the stop leaves it).
// Driven through the public CLI entry `runLaneLaunchCli` (argv), `runLaneLaunch`, and the exported `renderPrompt` /
// `launchCommand`.
//
// Interface details decided by qa-engineer (see qa_reports/tests_e552-resume-ruled-ticket.md): the Decisions row
// number is the parsed manifest's 1-based data-row number of the Decisions table (`Decision.row`); the record field
// is `ruling: { ticket, row }`; a malformed `ruling` makes the launch state unparseable, as a malformed `relaunch` does.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  FakeDriver,
  loadLaunch,
  loadManifestTools,
  makeEnv,
  makeDeps,
  runCli,
  runCore,
  cleanup,
  gitOk,
  branchOf,
  writeJson,
  readState,
  laneRecord,
  laneStatus,
  sha256,
  postMessage,
  laneReport,
  setTicketStatus,
  alivePids,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const LANE = "t1";

// Copy / Strings (spec, verbatim).
const USAGE =
  "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket>]";
const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const RULED = (lane, id, ticket, row) => `ruled ${lane} — window ${id} (resumed ${ticket}, Decisions row ${row})`;
const REF = {
  unknown: (lane) => `--resume-ruled names ${lane}, which is not a lane of the manifest`,
  notTicket: (ticket, lane) => `--resume-ruled names ${ticket}, which is not a ticket of ${lane}`,
  // e550 strings, reused verbatim.
  notFinished: (lane, status) => `${lane} is not recorded finished (launch status: ${status})`,
  noWorktree: (lane, p) => `${lane}'s worktree ${p} does not exist`,
  notClosed: (lane, id) => `${lane}'s old window ${id} did not close; close it and re-run`,
  notStopped: (ticket, lane, status) =>
    `${ticket} is not stopped on a question in ${lane}'s worktree (status: ${status}); --resume-ruled resumes only a ticket at stopped — <reason>`,
  noRuling: (ticket) => `the manifest has no 人類 Decisions row whose 內容 begins 裁決 ${ticket}：; record the ruling there, then re-run`,
};
const BUSY = (pid) => `another lane-launch run is active (pid ${pid}); stop it first`;
/** e552.prompt: three lines after the rendered batch prompt and one blank line. */
const RULING_PARAGRAPH = (ticket, manifestAbs, row, rowLine) =>
  [
    `裁決：人類已裁決停下的票 ${ticket}，記在 ${manifestAbs} 的 Decisions 表第 ${row} 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    rowLine,
    `這個 session 第一步：先 tw_get_state，把 ${ticket} 的票檔 status 改回 \`not started\`，這條 lane 裡 status 是 \`stopped — waiting on ${ticket}\` 的票也改回 \`not started\`，commit；然後照那一列的裁決做 ${ticket}。`,
  ].join("\n");
const FINISHED = (lane, how) => `finished ${lane} — ${how}`;
const RESUMED = (lane, id) => `resumed ${lane} — window ${id} (its window was gone)`;
const NEXT_TICKET = (lane, id, ticket, how) => `next ticket ${lane} — window ${id} (after ${ticket} ${how})`;

const STOP = "stopped — the scenario needs a ruling on the export format";
const ZERO_SIGNALS = { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 };
const ruling = (ticket, text = "照選項 B 做，範圍不變。") => ["人類", `裁決 ${ticket}：${text}`];
const rowLine = ([decider, content]) => `| 2026-12-08 | ${decider} | ${content} | integrator session |`;

/** One integrator message appended to `<mailbox>/<lane>/to-lane.md` (lane-protocol §5 format). */
function toLane(env, lane, { seq, type, re, body }) {
  const file = path.join(env.mailbox, lane, "to-lane.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(
    file,
    ["--- msg", `seq: ${seq}`, "from: integrator", `type: ${type}`, `re: ${re}`, "time: 2026-12-08T10:00:00Z", "---", body, ""].join("\n"),
  );
}

/** Remove the `status:` line of one ticket file in the lane worktree. */
function dropTicketStatus(env, lane, id) {
  const file = path.join(env.worktree(lane), "docs", "tickets", `${id.toLowerCase()}.md`);
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^status: .*\n/m, ""));
}
const ticketFile = (env, lane, id) => path.join(env.worktree(lane), "docs", "tickets", `${id.toLowerCase()}.md`);

/**
 * A batch lane `t1` whose ticket(s) settled with a question stop in its worktree, whose stop report is in
 * `to-integrator.md`, and whose launch record says `finished` with an old window the stand-in driver still shows.
 * The primary's manifest gets the extra Decisions rows `rows` ([decider, 內容]) after the fixture's 人類 approval row
 * (data row 1), so `rows[i]` is Decisions data row `i + 2`. The recorded base is the primary's HEAD before those rows,
 * deliberately NOT the manifest's `base:`, so a prompt rendered with the recorded base is told apart.
 * Switches: `tickets`, `statuses` (id -> status in the worktree), `rows`, `worktree`, `record` (false = none),
 * `recordStatus`, `reports` (fn(env) posting to-integrator messages), `laterWave` (adds lane t2 in wave 2).
 */
async function stoppedLane(L, opts = {}) {
  const {
    tickets = ["T1"],
    statuses = { T1: STOP },
    rows = [ruling("T1")],
    worktree = true,
    record = true,
    recordStatus = "finished",
    reports = (env) => postMessage(env, LANE, { body: `stopped: T1 — ${STOP}` }),
    laterWave = false,
  } = opts;
  const lanes = [{ lane: LANE, tickets, wave: 1 }];
  if (laterWave) lanes.push({ lane: "t2", tickets: ["T2"], wave: 2 });
  const env = makeEnv({ lanes });
  const recordedBase = gitOk(["rev-parse", "HEAD"], env.primary);
  assert.notEqual(recordedBase, env.baseSha, "fixture: recorded base differs from the manifest base");
  if (rows.length > 0) {
    const text = fs.readFileSync(env.manifest, "utf8").split("\n");
    const at = text.findIndex((l) => l.startsWith("| 2026-11-27 | 人類 |"));
    assert.ok(at > 0, "fixture: the Decisions approval row");
    text.splice(at + 1, 0, ...rows.map(rowLine));
    fs.writeFileSync(env.manifest, text.join("\n"));
    gitOk(["add", "-A"], env.primary);
    gitOk(["commit", "-q", "-m", "record rulings"], env.primary);
  }
  const wt = env.worktree(LANE);
  if (worktree) {
    gitOk(["worktree", "add", "-q", "-b", branchOf(LANE), wt, env.baseSha], env.primary);
    for (const [id, s] of Object.entries(statuses)) setTicketStatus(env, LANE, id, s);
  }
  if (reports) reports(env);
  const driver = new FakeDriver();
  const oldId = await driver.open(L.launchCommand(wt, LANE));
  if (record) {
    writeJson(env.statePath, {
      version: 1,
      manifests: {
        [env.manifestKey]: {
          lanes: {
            [LANE]: {
              status: recordStatus,
              wave: 1,
              windowId: oldId,
              baseSha: recordedBase,
              signals: { ...ZERO_SIGNALS },
              reportFloor: 0,
              updatedAt: "2026-12-08T09:00:00.000Z",
            },
          },
        },
      },
    });
  }
  return { env, driver, oldId, recordedBase, wt, manifestAbs: fs.realpathSync(env.manifest) };
}

/** The prompt a resume must send: the batch render with the recorded base and `skipTickets`, one blank line, e552.prompt. */
async function expectedPrompt(f, { ticket, row, line, skipTickets }) {
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const m = parseManifest(fs.readFileSync(f.env.manifest, "utf8"));
  const r = renderPrompt(m, LANE, { batch: true, base: f.recordedBase, primary: f.env.primary, skipTickets });
  assert.ok(r.ok, `fixture render: ${JSON.stringify(r.errors ?? [])}`);
  return `${r.prompt}\n\n${RULING_PARAGRAPH(ticket, f.manifestAbs, row, line)}`;
}

const resumeArgv = (env, lane = LANE, ticket = "T1") => [env.manifest, "--resume-ruled", lane, ticket];
const statSha = (env) => (fs.existsSync(env.statePath) ? sha256(env.statePath) : "absent");

/** A refusal: exit 1, the refusal line, no window opened or force-closed, nothing typed, state not written. */
async function assertRefused(L, f, reason, { argv } = {}) {
  const before = statSha(f.env);
  const opensBefore = f.driver.opens.length;
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
  const r = await runCli(L, argv ?? resumeArgv(f.env), h.deps);
  assert.equal(r.code, 1, `exit 1:\nout:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`);
  assert.ok(h.err.includes(REFUSED(reason)), `refusal line:\n${h.err.join("\n")}`);
  assert.equal(f.driver.opens.length, opensBefore, "no window opened");
  assert.deepEqual(f.driver.closes, [], "no window force-closed");
  assert.equal(f.driver.of(LANE)[0].writes.length, 0, "nothing typed into the old window (no /exit)");
  assert.equal(f.driver.of(LANE)[0].exists, true, "the old window is still open");
  assert.equal(statSha(f.env), before, "the launch state is not written");
  assert.ok(!h.out.some((l) => l.startsWith(`ruled ${LANE}`)), h.out.join("\n"));
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// S1 / S1a
// ---------------------------------------------------------------------------------------------------------------

test("S1: a ruled ticket resumes in a new session — old window closed first, new window in the lane worktree, record running with the recorded base and ruling, ruled line, then polled until a new lane report finishes it", async () => {
  // WHY: the ruling is only acted on if a session reads it; the new session must work in the same worktree from the
  // same base as the lane's own run, and two sessions never share a worktree, so the old window closes first.
  const L = await loadLaunch();
  const f = await stoppedLane(L);
  let midRecord;
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) {
        midRecord = structuredClone(laneRecord(f.env, LANE));
        laneReport(f.env, LANE); // the resumed session reports the ticket done
      }
    },
  });
  const r = await runCli(L, resumeArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], "no refusal");
  assert.equal(r.code, 0, `the run ends once the resumed lane reports:\n${h.out.join("\n")}`);

  const wins = f.driver.of(LANE);
  assert.equal(wins.length, 2, "exactly one new window");
  const [oldWin, newWin] = wins;
  assert.equal(oldWin.id, f.oldId);
  assert.equal(oldWin.exists, false, "the old window is closed");
  assert.equal(newWin.command, L.launchCommand(f.wt, LANE), "the new window opens in the lane's worktree for the lane");
  const exitAt = h.timeline.findIndex((e) => e.kind === "write" && e.id === f.oldId && e.text === "/exit");
  const openAt = h.timeline.findIndex((e) => e.kind === "open" && e.id === newWin.id);
  assert.ok(exitAt >= 0, "the shared close routine sent /exit to the old window");
  assert.ok(openAt > exitAt, "the old window was closed before the new one opened");

  assert.ok(h.out.includes(RULED(LANE, newWin.id, "T1", 2)), h.out.join("\n"));
  assert.ok(midRecord, "the run polled the resumed lane");
  assert.equal(midRecord.status, "running");
  assert.equal(midRecord.windowId, newWin.id, "the record names the new window");
  assert.equal(midRecord.baseSha, f.recordedBase, "the record keeps the recorded base");
  assert.deepEqual(midRecord.ruling, { ticket: "T1", row: 2 }, "the record names the ruled ticket and its Decisions row");
  assert.equal(midRecord.sessionTickets, undefined, "every ticket is listed, so no sessionTickets");
  assert.ok(h.out.includes(FINISHED(LANE, "lane report")), `the new lane report finishes it:\n${h.out.join("\n")}`);
  assert.equal(laneStatus(f.env, LANE), "finished");
});

test("S1: an old window that does not close — refused with the reused not-closed reason, no new window, state not written", async () => {
  // WHY: two sessions never share a worktree; if the old window survives /exit and the forced close, nothing opens.
  const L = await loadLaunch();
  const f = await stoppedLane(L);
  f.driver.stayAfterExit.add(LANE);
  f.driver.stayAfterClose.add(LANE);
  const before = statSha(f.env);
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
  const r = await runCli(L, resumeArgv(f.env), h.deps);
  assert.equal(r.code, 1, h.out.join("\n"));
  assert.ok(h.err.includes(REFUSED(REF.notClosed(LANE, f.oldId))), h.err.join("\n"));
  assert.equal(f.driver.opens.length, 1, "no new window");
  assert.equal(statSha(f.env), before, "the launch state is not written");
});

test("S1a: the new session's prompt is the batch render with the recorded base, leaving out done and other stopped tickets, then the ruling paragraph with the last matching row's line byte for byte", async () => {
  // WHY: the lane must rule by the row's text (its worktree's manifest copy predates the row, and mail is advice),
  // and its first step must put the ruled ticket and the tickets waiting on it back in play. A `done` ticket, a
  // ticket stopped on another question, and one waiting on more than the ruled ticket are not this session's work.
  // When the human ruled twice, the latest ruling governs.
  const L = await loadLaunch();
  const tickets = ["T1", "T1B", "T2", "T3"];
  const rows = [ruling("T1B", "先照選項 A。"), ["人類", "核准波次表；T1B 在第 1 波"], ruling("T1B", "改照選項 B，範圍不變。")];
  const f = await stoppedLane(L, {
    tickets,
    statuses: { T1: "done", T1B: STOP, T2: "stopped — waiting on T1B", T3: "stopped — waiting on T1B and T2" },
    rows,
  });
  const lineOfRow4 = rowLine(rows[2]);
  assert.equal(fs.readFileSync(f.env.manifest, "utf8").split("\n").filter((l) => l === lineOfRow4).length, 1, "fixture: row 4's line");
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
  const r = await runCli(L, resumeArgv(f.env, LANE, "T1B"), h.deps);
  assert.deepEqual(h.err, [], h.err.join("\n"));
  assert.equal(r.stopped, true, `the run polls the resumed lane:\n${h.out.join("\n")}`);

  const newWin = f.driver.of(LANE).at(-1);
  assert.notEqual(newWin.id, f.oldId, "a new window");
  const want = await expectedPrompt(f, { ticket: "T1B", row: 4, line: lineOfRow4, skipTickets: ["T1", "T3"] });
  const sends = f.driver.writes.filter((w) => w.id === newWin.id && w.text === want);
  assert.equal(sends.length, 1, `the prompt is byte-equal to the batch render + ruling paragraph; sent:\n${f.driver.writes
    .filter((w) => w.id === newWin.id)
    .map((w) => JSON.stringify(w.text).slice(-400))
    .join("\n")}`);
  assert.ok(h.out.includes(RULED(LANE, newWin.id, "T1B", 4)), h.out.join("\n"));
  const rec = laneRecord(f.env, LANE);
  assert.deepEqual(rec.ruling, { ticket: "T1B", row: 4 });
  assert.deepEqual(rec.sessionTickets, ["T1B", "T2"], "the session's tickets are the listed ones");
  assert.equal(rec.baseSha, f.recordedBase);
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — no ruling row, no resume
// ---------------------------------------------------------------------------------------------------------------

test("S2: no 人類 row beginning 裁決 T1： — rows that only mention T1, name an id sharing its prefix, or come from the integrator, and a type: reply in to-lane.md, resume nothing", async () => {
  // WHY: the ruling's authority is the Decisions row, never the mail; the id must match as a whole token so a ruling
  // on another ticket never restarts this one; a row the integrator wrote is not the human's ruling.
  const L = await loadLaunch();
  const variants = {
    "no extra row": [],
    "rows that do not rule on T1": [
      ["人類", "核准波次表；T1 在第 1 波"],
      ruling("T10"),
      ruling("T1B"),
      ["整合者", "裁決 T1：照選項 B 做。"],
      ["人類", "補充：裁決 T1：不算，因為不在開頭"],
    ],
  };
  for (const [label, rows] of Object.entries(variants)) {
    const f = await stoppedLane(L, { rows });
    toLane(f.env, LANE, { seq: 1, type: "reply", re: "to-integrator#1", body: "裁決 T1：照選項 B 做，範圍不變。" });
    const ticketSum = sha256(ticketFile(f.env, LANE, "T1"));
    const h = await assertRefused(L, f, REF.noRuling("T1"));
    assert.equal(f.driver.of(LANE).length, 1, `${label}: no new session`);
    assert.equal(sha256(ticketFile(f.env, LANE, "T1")), ticketSum, `${label}: T1 stays ${STOP}`);
    assert.equal(laneStatus(f.env, LANE), "finished", `${label}\n${h.out.join("\n")}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// The other refusals, one each, in check order (spec Mechanism, Checks 1-5)
// ---------------------------------------------------------------------------------------------------------------

test("resume refusal 1: a lane that is not in the manifest", async () => {
  // WHY: --resume-ruled acts only on a dispatchable lane of this manifest; a typo must not start anything.
  const L = await loadLaunch();
  const f = await stoppedLane(L);
  await assertRefused(L, f, REF.unknown("zz"), { argv: resumeArgv(f.env, "zz", "T1") });
});

test("resume refusal 2: a ticket that is not one of the lane's 票 ids — a prefix-sharing id included", async () => {
  // WHY: the ruled ticket must be this lane's; a ticket of another lane is dispatched as the integrator does today.
  const L = await loadLaunch();
  const f = await stoppedLane(L, { rows: [ruling("T2"), ruling("T10")] });
  await assertRefused(L, f, REF.notTicket("T2", LANE), { argv: resumeArgv(f.env, LANE, "T2") });
  await assertRefused(L, f, REF.notTicket("T10", LANE), { argv: resumeArgv(f.env, LANE, "T10") });
});

test("resume refusal 3: a lane with no launch record, and a lane recorded running, are not recorded finished (the e550 reason, reused)", async () => {
  // WHY: a lane still running another ticket's session already has a session; it is resumed once that run exits.
  const L = await loadLaunch();
  const none = await stoppedLane(L, { record: false });
  await assertRefused(L, none, REF.notFinished(LANE, "none"));

  const running = await stoppedLane(L, { recordStatus: "running", reports: false });
  const h = makeDeps(running.env, { driver: running.driver, maxPolls: 2 });
  const r = await runCli(L, resumeArgv(running.env), h.deps);
  assert.equal(r.code, 1, h.out.join("\n"));
  assert.ok(h.err.includes(REFUSED(REF.notFinished(LANE, "running"))), h.err.join("\n"));
  assert.equal(running.driver.opens.length, 1, "no new window");
});

test("resume refusal 4: a lane whose worktree does not exist (the e550 reason, reused)", async () => {
  // WHY: the new session must run in the lane's own worktree; the launcher never re-creates one here.
  const L = await loadLaunch();
  const f = await stoppedLane(L, { worktree: false });
  await assertRefused(L, f, REF.noWorktree(LANE, f.wt));
});

test("resume refusal 5: a ticket that is not at stopped — <reason> — done, waiting on another ticket, not started, or with no status", async () => {
  // WHY: only a ticket stopped on a question is resumed; a ticket waiting on another one resumes with that one, and
  // a done or unstarted ticket needs no ruling.
  const L = await loadLaunch();
  for (const status of ["done", "stopped — waiting on T2", "not started"]) {
    const f = await stoppedLane(L, { statuses: { T1: status } });
    await assertRefused(L, f, REF.notStopped("T1", LANE, status));
  }
  const f = await stoppedLane(L);
  dropTicketStatus(f.env, LANE, "T1");
  await assertRefused(L, f, REF.notStopped("T1", LANE, "none"));
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — same-lane dependents resume after it
// ---------------------------------------------------------------------------------------------------------------

test("S3: after the resume, A done with its report opens B's session (stopped — waiting on A, set back to not started) through the next-ticket path, with no second resume, before any later wave", async () => {
  // WHY: the resume puts the lane back in the launcher's hands; the lane's other tickets then run one session each
  // as for any next ticket, so the integrator never has to resume the dependents too.
  const L = await loadLaunch();
  const f = await stoppedLane(L, {
    tickets: ["T1", "T1B"],
    statuses: { T1: STOP, T1B: "stopped — waiting on T1" },
    laterWave: true,
  });
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 3,
    onPoll: (n) => {
      if (n === 1) {
        // the resumed session's first step
        setTicketStatus(f.env, LANE, "T1", "not started");
        setTicketStatus(f.env, LANE, "T1B", "not started");
      }
      if (n === 2) {
        setTicketStatus(f.env, LANE, "T1", "done");
        laneReport(f.env, LANE);
      }
    },
  });
  const r = await runCli(L, resumeArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], h.err.join("\n"));
  assert.equal(r.stopped, true, `the run keeps polling B's session:\n${h.out.join("\n")}`);

  const wins = f.driver.of(LANE);
  assert.equal(wins.length, 3, `old window, the resumed session, B's session:\n${h.out.join("\n")}`);
  assert.ok(h.out.includes(RULED(LANE, wins[1].id, "T1", 2)), h.out.join("\n"));
  assert.equal(h.out.filter((l) => l.startsWith(`ruled ${LANE}`)).length, 1, "no second resume");
  assert.ok(h.out.includes(NEXT_TICKET(LANE, wins[2].id, "T1", "done")), `B's session through the next-ticket path:\n${h.out.join("\n")}`);
  assert.equal(wins[2].command, L.launchCommand(f.wt, LANE), "in the same worktree");
  assert.equal(wins[1].exists, false, "the resumed session's window was closed first");
  assert.equal(f.driver.of("t2").length, 0, "the later wave waits");
  assert.equal(laneStatus(f.env, LANE), "running");
});

// ---------------------------------------------------------------------------------------------------------------
// S3a — a resume while another launcher run of the same manifest is live is queued for that run
// E577 re-pin (docs/tickets/E577.md, specs/e574-e577-queue.md, rulings R8 and R16): the busy refusal became a queued
// request when the live run's lock records this manifest; an old-shape lock { pid, startedAt } keeps meaning busy
// (pinned by test/e443b-scheduling.test.mjs and test/e577-launcher-request-queue.test.mjs S5b).
// ---------------------------------------------------------------------------------------------------------------

const QUEUED = (flag, pid) =>
  `lane-launch: queued ${flag} for the running lane-launch run (pid ${pid}); it handles the request on its next poll`;

// The title is kept verbatim: docs/tickets/E552.md (done) names it in S3a's Verification line, which
// scripts/check-scenario-tests.mjs matches exactly, and that ticket file is outside E577's allowed paths. The body
// pins E577's queued behaviour for a lock that records this manifest.
test("S3a: another launcher run holding the launch lock refuses the resume with the existing busy reason — no window opened or closed, nothing typed", async () => {
  // WHY: one launcher run per repository; the live run handles the resume on its next poll, so this invocation must
  // not act on the lane's window or state itself — it only leaves the request beside the lock.
  const L = await loadLaunch();
  const f = await stoppedLane(L);
  alivePids.add(552552);
  fs.writeFileSync(
    f.env.lockPath,
    JSON.stringify({ pid: 552552, startedAt: "2026-12-08T08:00:00.000Z", manifest: fs.realpathSync(f.env.manifest) }),
  );
  const lockSum = sha256(f.env.lockPath);
  const launchEntries = () =>
    fs.readdirSync(f.env.gitCommonDir).filter((n) => n.startsWith("agc-lane-launch") && n !== "agc-lane-launch.json" && n !== "agc-lane-launch.lock");
  assert.deepEqual(launchEntries(), [], "fixture: no request before");
  const before = statSha(f.env);
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
  const r = await runCli(L, resumeArgv(f.env), h.deps);
  assert.equal(r.code, 0, `${h.out.join("\n")}\n${h.err.join("\n")}`);
  assert.deepEqual(h.out, [QUEUED(`--resume-ruled ${LANE} T1`, 552552)], h.out.join("\n"));
  assert.deepEqual(h.err, [], h.err.join("\n"));
  assert.equal(f.driver.opens.length, 1, "no new window");
  assert.deepEqual(f.driver.closes, [], "no window force-closed");
  assert.equal(f.driver.of(LANE)[0].writes.length, 0, "nothing typed into the old window");
  assert.equal(statSha(f.env), before, "the launch state is not written");
  assert.equal(sha256(f.env.lockPath), lockSum, "the live run's lock is left alone");
  const files = [];
  const walk = (p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).forEach((e) => walk(path.join(p, e))) : files.push(p));
  for (const n of launchEntries()) walk(path.join(f.env.gitCommonDir, n));
  assert.equal(files.length, 1, `one request file beside the lock: ${JSON.stringify(files)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// argv, finishing again, window-gone resume, launch-state compatibility
// ---------------------------------------------------------------------------------------------------------------

test("resume argv: --resume-ruled with fewer than two values, a value starting with -, twice, or with --close-finished or --relaunch is a usage error (exit 2, the usage line, no seam); with --wake-weekly in either order it is accepted", async () => {
  // WHY: --resume-ruled takes exactly a lane id and a ticket id; it, --relaunch and --close-finished are
  // alternatives, so together they are a usage error before any seam.
  const L = await loadLaunch();
  const f = await stoppedLane(L, { record: false });
  const m = f.env.manifest;
  const bad = [
    [m, "--resume-ruled"],
    [m, "--resume-ruled", LANE],
    [m, "--resume-ruled", LANE, "--wake-weekly"],
    [m, "--resume-ruled", "-x", "T1"],
    [m, "--resume-ruled", LANE, "-T1"],
    [m, "--resume-ruled", LANE, "T1", "--resume-ruled", LANE, "T1"],
    [m, "--resume-ruled", LANE, "T1", "--close-finished"],
    [m, "--close-finished", "--resume-ruled", LANE, "T1"],
    [m, "--resume-ruled", LANE, "T1", "--relaunch", LANE],
    [m, "--relaunch", LANE, "--resume-ruled", LANE, "T1"],
  ];
  for (const argv of bad) {
    const h = makeDeps(f.env, { driver: f.driver });
    const r = await runCli(L, argv, h.deps);
    const label = JSON.stringify(argv.map((a) => (a === m ? "<manifest>" : a)));
    assert.equal(r.code, 2, `${label}: exit 2`);
    assert.ok(h.err.includes(USAGE), `${label}: usage line\n${h.err.join("\n")}`);
    assert.equal(f.driver.opens.length, 1, `${label}: no window`);
    assert.equal(h.calls.iterm, 0, `${label}: no seam called`);
    assert.equal(h.calls.featureStart.length, 0, `${label}: no feature start`);
  }
  for (const argv of [[m, "--resume-ruled", LANE, "T1", "--wake-weekly"], [m, "--wake-weekly", "--resume-ruled", LANE, "T1"]]) {
    const h = makeDeps(f.env, { driver: f.driver });
    const r = await runCli(L, argv, h.deps);
    const label = JSON.stringify(argv.map((a) => (a === m ? "<manifest>" : a)));
    assert.ok(!h.err.includes(USAGE), `${label}: not a usage error\n${h.err.join("\n")}`);
    assert.equal(r.code, 1, `${label}: parsed and run, refused only because the lane has no record`);
    assert.ok(h.err.includes(REFUSED(REF.notFinished(LANE, "none"))), `${label}\n${h.err.join("\n")}`);
  }
  assert.deepEqual(L.parseLaneLaunchArgv([m]), { manifest: m, opts: { wakeWeekly: false, closeFinished: false } }, "a plain argv parses as before (no new key)");
});

test("resume: a resumed one-ticket lane is not finished by a lane report sent before the stop — it stays running and polled", async () => {
  // WHY: the old report is still in to-integrator.md; counting it would mark the resumed lane finished at the next
  // look and drop the ruled session's own report.
  const L = await loadLaunch();
  const f = await stoppedLane(L, { reports: (env) => laneReport(env, LANE) });
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 3 });
  const r = await runCli(L, resumeArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], h.err.join("\n"));
  assert.equal(r.stopped, true, `the run keeps polling the resumed lane:\n${h.out.join("\n")}`);
  assert.ok(!h.out.some((l) => l.startsWith(`finished ${LANE}`)), h.out.join("\n"));
  assert.equal(laneStatus(f.env, LANE), "running");
});

test("resume: a resumed lane whose window goes is resumed by a plain re-run with the same prompt and keeps ruling; once the row no longer rules on the ticket, the plain resume prompt is used", async () => {
  // WHY: a window-gone resume must still carry the ruling; the paragraph is rebuilt from the manifest row the record
  // names, so the prompt is byte-identical — and a row that no longer rules on the ticket must not be quoted as one.
  const L = await loadLaunch();
  const f = await stoppedLane(L);
  const goneOnFirstPoll = (n) => {
    if (n === 1) f.driver.of(LANE).at(-1).exists = false;
  };
  const h1 = makeDeps(f.env, { driver: f.driver, maxPolls: 3, onPoll: goneOnFirstPoll });
  const r1 = await runCli(L, resumeArgv(f.env), h1.deps);
  assert.equal(r1.code, 0, h1.out.join("\n"));
  assert.equal(laneStatus(f.env, LANE), "window-gone", h1.out.join("\n"));

  const h2 = makeDeps(f.env, { driver: f.driver, maxPolls: 3, onPoll: goneOnFirstPoll });
  await runCore(L, f.env, h2.deps);
  let wins = f.driver.of(LANE);
  assert.equal(wins.length, 3, `the plain re-run resumed the lane:\n${h2.out.join("\n")}`);
  assert.ok(h2.out.includes(RESUMED(LANE, wins[2].id)), h2.out.join("\n"));
  const want = await expectedPrompt(f, { ticket: "T1", row: 2, line: rowLine(ruling("T1")) });
  assert.equal(f.driver.writes.filter((w) => w.id === wins[2].id && w.text === want).length, 1, "the resumed prompt is byte-identical");
  const rec = laneRecord(f.env, LANE);
  assert.deepEqual(rec.ruling, { ticket: "T1", row: 2 }, "the resumed record carries ruling");
  assert.equal(rec.baseSha, f.recordedBase);
  assert.equal(laneStatus(f.env, LANE), "window-gone", h2.out.join("\n"));

  // The row is rewritten so it no longer begins 裁決 T1：.
  const text = fs.readFileSync(f.env.manifest, "utf8").replace(rowLine(ruling("T1")), rowLine(["人類", "撤回先前對 T1 的裁決"]));
  fs.writeFileSync(f.env.manifest, text);
  const h3 = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
  await runCore(L, f.env, h3.deps);
  wins = f.driver.of(LANE);
  assert.equal(wins.length, 4, `the third run resumed the lane:\n${h3.out.join("\n")}`);
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const plain = renderPrompt(parseManifest(text), LANE, { batch: true, base: f.recordedBase, primary: f.env.primary });
  assert.ok(plain.ok, JSON.stringify(plain.errors ?? []));
  assert.equal(f.driver.writes.filter((w) => w.id === wins[3].id && w.text === plain.prompt).length, 1, "the plain resume prompt");
});

test("resume launch state: a record whose ruling is not { ticket: string, row: integer } makes the state refused as unparseable", async () => {
  // WHY: `ruling` is optional, but when present it names the ticket and the Decisions row a resume rebuilds the
  // ruling from; a malformed one must not be acted on silently.
  const L = await loadLaunch();
  const f = await stoppedLane(L);
  for (const bad of [{ ticket: "T1", row: 1.5 }, { ticket: "T1", row: "2" }, { ticket: 1, row: 2 }, { row: 2 }, { ticket: "T1" }, ["T1", 2]]) {
    const state = readState(f.env);
    state.manifests[f.env.manifestKey].lanes[LANE].ruling = bad;
    fs.writeFileSync(f.env.statePath, JSON.stringify(state, null, 2) + "\n");
    const h = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
    const r = await runCore(L, f.env, h.deps);
    assert.equal(r.code, 1, `${JSON.stringify(bad)}: refused`);
    assert.ok(
      h.err.some((l) => l.startsWith("lane-launch: refused — the launch state ") && l.endsWith("does not parse; move it aside")),
      h.err.join("\n"),
    );
  }
});

test("resume launch state: a state file written before this change (no ruling) and one with a well-formed ruling both load; the version stays 1", async () => {
  // WHY: launch states already on disk must keep loading (LAUNCH_STATE_VERSION unchanged).
  const L = await loadLaunch();
  assert.equal(L.LAUNCH_STATE_VERSION, 1);
  const f = await stoppedLane(L);
  for (const extra of [{}, { ruling: { ticket: "T1", row: 2 } }]) {
    const state = readState(f.env);
    const rec = state.manifests[f.env.manifestKey].lanes[LANE];
    delete rec.ruling;
    Object.assign(rec, extra);
    fs.writeFileSync(f.env.statePath, JSON.stringify(state, null, 2) + "\n");
    const h = makeDeps(f.env, { driver: f.driver, maxPolls: 1 });
    const r = await runCore(L, f.env, h.deps);
    assert.deepEqual(h.err, [], `${JSON.stringify(extra)}: accepted\n${h.err.join("\n")}`);
    assert.equal(r.code, 0, `${JSON.stringify(extra)}: every lane finished, the run exits`);
    assert.equal(laneStatus(f.env, LANE), "finished");
  }
});
