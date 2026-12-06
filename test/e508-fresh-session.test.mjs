// Coded by @qa-engineer
// Tests (T-E508-01a) for docs/tickets/E508.md S1-S11 (specs/e508-fresh-session-per-ticket.md): a multi-ticket
// batch lane gets a fresh session for each ticket.
// WHY: a batch lane that runs every ticket in one session carries each earlier ticket's context into the next.
// Rulings R8 / R10 make each ticket its own session: the session works one ticket, reports and stops; the launcher
// sees a settled ticket plus a report that arrived after the last look with nothing settled, closes the window and
// opens a fresh session in the same worktree (same recorded base) whose prompt lists only the tickets still neither
// `done` nor `stopped — …`; the lane finishes only when every ticket has settled and a report followed. A status
// change alone never ends a session (the report may still be on its way); a lane report for a ticket that is not
// the last never finishes the lane; one-ticket lanes, the plain `render --batch` and launch records written before
// this change behave exactly as today.
// Seams: the shared stand-ins of test/fixtures/e443b/harness.mjs (scripted window driver, fake clock whose poll
// sleeps edit ticket statuses / post mailbox messages, temp primary + lane worktree, temp host paths). Tickets
// E901-E903 come from test/fixtures/e508/tickets/. S8 compares against a baseline captured from the code before
// this change (test/fixtures/e508/render-batch-three-tickets.expected.txt; temp dir, install root and base sha
// replaced by <TMP>, <ROOT>, <BASE>). Each title starts with its scenario id.
//
// Interface details decided by qa-engineer (spec Build contract leaves the names open; see
// qa_reports/tests_e508-fresh-session-per-ticket.md): the launch record's optional session list is
// `sessionTickets: string[]` (ticket ids the current session's prompt lists, in manifest order).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  ROOT,
  MANIFEST_REL,
  loadLaunch,
  makeEnv,
  makeDeps,
  runCore,
  cleanup,
  readState,
  laneRecord,
  laneStatus,
  progressReport,
  postMessage,
  setTicketStatus,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(HERE, "fixtures", "e508");
const TICKETS = path.join(FIX, "tickets");
const THREE = ["E901", "E902", "E903"];
const LANE = "t1";

// Copy / Strings (spec out.next-ticket, verbatim shape).
const NEXT = (lane, id, ticket, how) => `next ticket ${lane} — window ${id} (after ${ticket} ${how})`;
const FINISHED = (lane, how) => `finished ${lane} — ${how}`;
const RESUMED = (lane, id) => `resumed ${lane} — window ${id} (its window was gone)`;

const envOf = (tickets = THREE) => makeEnv({ lanes: [{ lane: LANE, tickets, wave: 1 }], tickets: TICKETS });

/** The lane-protocol §6 report naming one ticket: `## Lane report: <lane> / <ticket>`. */
const ticketReport = (env, ticket) =>
  postMessage(env, LANE, { re: "lane report", body: `## Lane report: ${LANE} / ${ticket}\n\n- outcome: code-reviewer PASS\n` });
/** The §3 *怎麼停* (e) stop report (a plain type: report). */
const stopReport = (env, ticket) =>
  postMessage(env, LANE, { body: `ticket ${ticket} stopped: the scenario needs a schema change` });

/** The prompt the launcher sent into `windowId` (the one send that carries the reading list). */
function promptOf(driver, windowId) {
  const sends = driver.writes.filter((w) => w.id === windowId && !w.newline && w.text.includes("## Scenarios"));
  assert.equal(sends.length, 1, `exactly one prompt send into window ${windowId}`);
  return sends[0].text;
}

/** Ticket ids whose file the prompt's reading list names (docs/tickets/<id>.md) and whose title its summary names. */
function ticketsNamed(prompt) {
  return THREE.filter((id) => prompt.includes(`docs/tickets/${id.toLowerCase()}.md`) || prompt.includes(`fixture ticket ${id}`));
}

// ---------------------------------------------------------------------------------------------------------------

test("S1: a done ticket starts a fresh session for the rest — window closed, new window in the same worktree, reading list E902 + E903, next-ticket line", async () => {
  // WHY: the next ticket must not inherit E901's context; the launcher opens it only once E901 is done AND a
  // report arrived since the last look with nothing settled (Build contract 3-4).
  const L = await loadLaunch();
  const env = envOf();
  const h = makeDeps(env, {
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "done");
        ticketReport(env, "E901");
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.stopped, true, "the lane keeps running with its next session");
  const wins = h.driver.of(LANE);
  assert.equal(wins.length, 2, `a second window opened:\n${h.out.join("\n")}`);
  assert.equal(wins[0].exists, false, "the first session's window is closed");
  assert.equal(wins[1].command, wins[0].command, "the new window opens in the same worktree for the same lane");
  const first = promptOf(h.driver, wins[0].id);
  const next = promptOf(h.driver, wins[1].id);
  assert.deepEqual(ticketsNamed(first), THREE, "the first session listed every ticket");
  assert.deepEqual(ticketsNamed(next), ["E902", "E903"], "the new prompt names E902 and E903 and not E901");
  assert.ok(next.includes(`base: ${env.baseSha}`), "the new session renders with the recorded base");
  assert.ok(h.out.includes(NEXT(LANE, wins[1].id, "E901", "done")), h.out.join("\n"));
  const rec = laneRecord(env, LANE);
  assert.equal(rec.status, "running");
  assert.equal(rec.windowId, wins[1].id, "the record names the new window");
  assert.equal(rec.baseSha, env.baseSha);
  assert.deepEqual(rec.sessionTickets, ["E902", "E903"], "the record names the tickets the new session lists");
});

test("S2: a status change alone does not end the session — the window stays open and no new session starts", async () => {
  // WHY: the ticket's `done` commit lands before its lane report; closing on the status alone would cut the
  // session off before it reports.
  const L = await loadLaunch();
  const env = envOf();
  const h = makeDeps(env, {
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) setTicketStatus(env, LANE, "E901", "done");
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.stopped, true);
  const wins = h.driver.of(LANE);
  assert.equal(wins.length, 1, "no new session");
  assert.equal(wins[0].exists, true, "the window stays open");
  assert.deepEqual(h.driver.closes, [], "no forced close");
  assert.ok(!h.out.some((l) => l.startsWith(`next ticket ${LANE}`)), h.out.join("\n"));
  assert.equal(laneStatus(env, LANE), "running");
});

test("S3: a stopped ticket also starts the next session — its prompt names E902 and E903", async () => {
  // WHY: a stop ends the stopping ticket's session; the unrelated tickets are carried by the launcher's next session.
  const L = await loadLaunch();
  const env = envOf();
  const h = makeDeps(env, {
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "stopped — the scenario needs a schema change");
        stopReport(env, "E901");
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.stopped, true);
  const wins = h.driver.of(LANE);
  assert.equal(wins.length, 2, `a new session opened:\n${h.out.join("\n")}`);
  assert.deepEqual(ticketsNamed(promptOf(h.driver, wins[1].id)), ["E902", "E903"], "the new prompt names E902 and E903");
  assert.ok(h.out.includes(NEXT(LANE, wins[1].id, "E901", "stopped")), h.out.join("\n"));
});

test("S4: the first ticket's lane report does not finish the lane", async () => {
  // WHY: a multi-ticket lane is finished only when every ticket has settled; finishing on E901's lane report would
  // free the slot and leave E902 / E903 unrun.
  const L = await loadLaunch();
  const env = envOf();
  const h = makeDeps(env, {
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "done");
        ticketReport(env, "E901");
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.stopped, true, "the run keeps polling: the lane is not finished");
  assert.ok(!h.out.some((l) => l.startsWith(`finished ${LANE}`)), h.out.join("\n"));
  assert.notEqual(laneStatus(env, LANE), "finished");
});

test("S5: the last ticket finishes the lane — third session, E903's lane report finishes it and no new session opens", async () => {
  // WHY: the integrator verifies the lane once, after its last ticket; the lane frees its slot only then.
  const L = await loadLaunch();
  const env = envOf();
  const h = makeDeps(env, {
    maxPolls: 12,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "done");
        ticketReport(env, "E901");
      }
      if (n === 3) progressReport(env, LANE, 5);
      if (n === 4) {
        setTicketStatus(env, LANE, "E902", "done");
        ticketReport(env, "E902");
      }
      if (n === 5) progressReport(env, LANE, 5);
      if (n === 6) {
        setTicketStatus(env, LANE, "E903", "done");
        ticketReport(env, "E903");
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0, `the run ends with the lane finished:\n${h.out.join("\n")}`);
  const wins = h.driver.of(LANE);
  assert.equal(wins.length, 3, "three sessions, one per ticket, and no fourth");
  assert.deepEqual(ticketsNamed(promptOf(h.driver, wins[2].id)), ["E903"], "the third session lists only E903");
  assert.ok(h.out.includes(FINISHED(LANE, "lane report")), h.out.join("\n"));
  assert.equal(h.out.filter((l) => l.startsWith(`next ticket ${LANE}`)).length, 2, "two next-ticket transitions");
  assert.equal(laneStatus(env, LANE), "finished");
});

test("S6: a dependent stopped with its prerequisite leaves nothing to run — no new session, finished by a batch stop", async () => {
  // WHY: E902 / E903 `stopped — waiting on E901` are settled; opening a session with nothing to list would run
  // tickets that must wait. The existing batch-stop finish applies.
  const L = await loadLaunch();
  const env = envOf();
  const h = makeDeps(env, {
    maxPolls: 6,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "stopped — the scenario needs a schema change");
        setTicketStatus(env, LANE, "E902", "stopped — waiting on E901");
        setTicketStatus(env, LANE, "E903", "stopped — waiting on E901");
        stopReport(env, "E901");
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0, h.out.join("\n"));
  assert.equal(h.driver.of(LANE).length, 1, "no new session opens");
  assert.ok(!h.out.some((l) => l.startsWith(`next ticket ${LANE}`)), h.out.join("\n"));
  assert.ok(h.out.includes(FINISHED(LANE, "batch stop")), h.out.join("\n"));
  assert.equal(laneStatus(env, LANE), "finished");
});

test("S7: a one-ticket lane behaves as today — done with a lane report finishes it", async () => {
  // WHY: per-ticket sessions are for multi-ticket lanes only (out of scope: one-ticket lanes).
  const L = await loadLaunch();
  const env = envOf(["E901"]);
  const h = makeDeps(env, {
    maxPolls: 6,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "done");
        ticketReport(env, "E901");
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0, h.out.join("\n"));
  assert.equal(h.driver.of(LANE).length, 1);
  assert.ok(h.out.includes(FINISHED(LANE, "lane report")), h.out.join("\n"));
  assert.ok(!h.out.some((l) => l.startsWith(`next ticket ${LANE}`)));
  assert.equal(laneStatus(env, LANE), "finished");
});

test("S8: the plain batch render is unchanged — `fanout.mjs render --batch` for a three-ticket lane is byte-identical to the pre-change baseline", () => {
  // WHY: the skip list is a launcher-only render option; the CLI gains no flag and a render without it prints
  // every ticket exactly as before (Build contract 1).
  const env = envOf();
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "fanout.mjs"), "render", MANIFEST_REL, LANE, "--batch"], {
    cwd: env.primary,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  const normalized = r.stdout.split(env.dir).join("<TMP>").split(ROOT).join("<ROOT>").split(env.baseSha).join("<BASE>");
  const expected = fs.readFileSync(path.join(FIX, "render-batch-three-tickets.expected.txt"), "utf8");
  assert.equal(normalized, expected);
});

// S9 — the texts (spec Copy / Strings, verbatim).
const LP = {
  s3Bullet:
    "- **一張票一個 session**：多張票的批次 lane，一張票開一個 session。session 只做 prompt 列出的第一張票；那張票 `done` 或停下之後，送出只點名這張票的回報（§6 的 `## Lane report: <lane> / <票>`，或下一條的停票回報）就結束 session，不等 `close`。啟動器看到回報數增加、且有票變成 `done` 或 `stopped — …`，就關掉這個視窗，在同一個 worktree 用記錄的 base 開下一個 session，prompt 只列還不是 `done` 也不是 `stopped — …` 的票；每張票都是 `done` 或 `stopped — …`、且最後一張之後有回報送到，lane 才算結束。只有一張票的 lane 照舊。",
  oldStopTail: "結束 session，不等。與這張票無關的票照跑。",
  newStopTail: "然後結束 session，不等；與這張票無關的票，由啟動器開下一個 session 接著跑（見 *一張票一個 session*）。",
  s5Anchor: "唯一可以停止監看的時機，是整合者對你的收工回報（§6）回 `close`。",
  s5Insert: "批次 lane 的 session 例外：送出這個 session 那張票的回報（§6，或 §3 *批次 lane* 的停票回報）就停止監看、結束 session，不等 `close`。",
  s6Old: "送出後照 §5 規則 3 繼續掛著等，直到整合者回 `close`（驗證通過）或要求修正。",
  s6Tail: "批次 lane 的 session 不等：送出回報就結束 session（§5 規則 3）。",
};
const INT = {
  lifecycleOld: "the lane launcher opens one session per lane (a wave it refuses:",
  lifecycleNew: "the lane launcher opens one session per lane, one per ticket of a multi-ticket batch lane (a wave it refuses:",
  pollOld: "and polls until each started lane has sent its final report (a lane report, or the report after a batch stop) or is paused.",
  pollNew:
    "and polls until every ticket of each started lane has settled (`done` or `stopped — …`, a report arriving after the last one) — a multi-ticket lane gets a fresh session in the same worktree for each next ticket — or is paused.",
  fiveA:
    "A multi-ticket batch lane sends one report per ticket and its session ends without waiting: a report for a ticket that is not the lane's last is neither verified nor closed, and you verify the lane after its last ticket's report.",
};
const count = (hay, needle) => hay.split(needle).length - 1;
function block(lines, isStart, isEnd) {
  const at = lines.findIndex(isStart);
  assert.ok(at >= 0, "block start present");
  const end = lines.findIndex((l, i) => i > at && isEnd(l));
  return lines.slice(at, end < 0 ? lines.length : end);
}

test("S9: the texts say one session per ticket — lane protocol §3 / 怎麼停 / §5 rule 3 / §6 and the served integrator SOP Lifecycle row 4, launcher sentence and 5a", async () => {
  // WHY: the lane session and the integrator act on these texts; a session told to wait for `close` after each
  // ticket would never stop, and an integrator verifying each ticket's report would close the lane too early.
  const lp = fs.readFileSync(path.join(ROOT, "docs", "lane-protocol.md"), "utf8");
  const lines = lp.split("\n");
  const s3 = block(lines, (l) => l === "## 3. 執行與驗證", (l) => l.startsWith("## "));
  const sub = block(s3, (l) => l === "### 批次 lane", (l) => l.startsWith("#") && l !== "### 批次 lane");
  const stopAt = sub.findIndex((l) => l.startsWith("- **怎麼停**"));
  assert.ok(stopAt > 0, "the 怎麼停 bullet is in §3 批次 lane");
  assert.equal(sub[stopAt - 1], LP.s3Bullet, "§3 批次 lane: the one-session-per-ticket bullet sits directly before 怎麼停");
  assert.equal(count(lp, LP.s3Bullet), 1, "the new bullet once");
  assert.ok(!sub[stopAt].includes(LP.oldStopTail), "怎麼停 no longer reads 結束 session，不等。與這張票無關的票照跑。");
  assert.ok(sub[stopAt].includes(LP.newStopTail), "怎麼停 says the launcher opens the next session for the unrelated tickets");
  assert.equal(count(lp, LP.oldStopTail), 0);

  const s5 = block(lines, (l) => l.startsWith("## 5. "), (l) => l.startsWith("## "));
  const rule3 = s5.filter((l) => l.includes(LP.s5Anchor));
  assert.equal(rule3.length, 1, "one §5 rule 3 stop-watching line");
  assert.ok(rule3[0].includes(LP.s5Anchor + LP.s5Insert), "§5 rule 3: a batch-lane session stops watching after its report");

  const s6 = block(lines, (l) => l.startsWith("## 6. "), (l) => l.startsWith("## 7. "));
  assert.equal(s6.filter((l) => l === LP.s6Old + LP.s6Tail).length, 1, "§6: a batch-lane session stops after sending its report");

  const { stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const sop = stripOriginTags(fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf8"));
  const sopLines = sop.split("\n");
  const row4 = sopLines.filter((l) => l.startsWith("| 4 |"));
  assert.equal(row4.length, 1, "one Lifecycle row 4");
  assert.ok(row4[0].includes(INT.lifecycleNew), "Lifecycle row 4 says one session per ticket of a batch lane");
  assert.ok(!sop.includes(INT.lifecycleOld));
  assert.equal(count(sop, INT.pollNew + " Re-run it after each"), 1, "the launcher sentence polls until every ticket has settled");
  assert.ok(!sop.includes(INT.pollOld), "the old poll sentence is replaced");
  const fiveA = block(sopLines, (l) => l.startsWith("### 5a. "), (l) => l.startsWith("### ") && !l.startsWith("### 5a. "));
  const passLine = fiveA.filter((l) => l.startsWith("Pass → `type: close` on the report; otherwise `type: reply` naming what is missing."));
  assert.equal(passLine.length, 1, "one 5a Pass line");
  assert.ok(passLine[0].includes(" " + INT.fiveA), "5a: a report for a ticket that is not the lane's last is neither verified nor closed");
  for (const s of [INT.lifecycleNew, INT.pollNew, INT.fiveA]) assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(s), "no bare ticket id in served text");
});

test("S10: a resumed lane gets the filtered list — after E901 turned done and its window went, the re-run's prompt names E902 and E903", async () => {
  // WHY: a window-gone resume must not hand the next session a ticket that is already settled (Build contract 6).
  const L = await loadLaunch();
  const env = envOf();
  const h1 = makeDeps(env, {
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) progressReport(env, LANE, 5);
      if (n === 2) {
        setTicketStatus(env, LANE, "E901", "done");
        h1.driver.of(LANE)[0].exists = false; // the window is gone before any next session opened
      }
    },
  });
  const r1 = await runCore(L, env, h1.deps);
  assert.equal(r1.code, 0, h1.out.join("\n"));
  assert.equal(laneStatus(env, LANE), "window-gone", h1.out.join("\n"));

  const h2 = makeDeps(env, { maxPolls: 2 });
  await runCore(L, env, h2.deps);
  const wins = h2.driver.of(LANE);
  assert.equal(wins.length, 1, `the re-run resumed the lane:\n${h2.out.join("\n")}`);
  assert.ok(h2.out.includes(RESUMED(LANE, wins[0].id)), h2.out.join("\n"));
  const prompt = promptOf(h2.driver, wins[0].id);
  assert.deepEqual(ticketsNamed(prompt), ["E902", "E903"], "the resumed prompt names E902 and E903 and not E901");
  assert.ok(prompt.includes(`base: ${env.baseSha}`), "the resume renders with the recorded base");
  assert.deepEqual(laneRecord(env, LANE).sessionTickets, ["E902", "E903"]);
});

test("S11: a launch record from before this change still loads — accepted, and the lane is handled as today", async () => {
  // WHY: `bin/agc-init.mjs` and earlier runs write records without the session list; rejecting them would make
  // the launcher refuse a state file it wrote itself (Build contract 2).
  const L = await loadLaunch();
  const env = envOf();
  const h1 = makeDeps(env, { maxPolls: 1 });
  const r1 = await runCore(L, env, h1.deps);
  assert.equal(r1.stopped, true);
  const state = readState(env);
  const rec = state.manifests[env.manifestKey].lanes[LANE];
  const OLD_FIELDS = ["status", "wave", "windowId", "baseSha", "signals", "reportFloor", "updatedAt"];
  state.manifests[env.manifestKey].lanes[LANE] = Object.fromEntries(OLD_FIELDS.map((k) => [k, rec[k]]));
  fs.writeFileSync(env.statePath, JSON.stringify(state, null, 2) + "\n");

  const h2 = makeDeps(env, { maxPolls: 2, driver: h1.driver });
  const r2 = await runCore(L, env, h2.deps);
  assert.deepEqual(h2.err, [], "no refusal: the record is accepted");
  assert.equal(r2.stopped, true, "the lane is still running and polled");
  assert.equal(h1.driver.of(LANE).length, 1, "no new window: the old session goes on as today");
  assert.equal(laneStatus(env, LANE), "running");
  assert.equal(laneRecord(env, LANE).windowId, rec.windowId);
});
