// Coded by @qa-engineer
// Tests (T-E468-01) for docs/tickets/E468.md S1–S5 (specs/e468-close-window.md; ruling Q2 of
// docs/discussions/2026-11-30-conductor-s9-findings.md). S6 is device-or-person (a real iTerm2 window) and has
// no automated test here.
// WHY: `--close-finished` used to send `/exit` and record the window closed without looking. In the real run one
// window sat on Claude Code's *Background work is running* prompt and the other dropped to a shell, so both
// windows stayed open while the launch record said closed. The contract pinned here: one exported close routine
// (also called by the conductor, E466) answers the background prompt with `1` in that window only, waits with a
// bound for the window to stop existing, then forces a close through the driver and checks again, and reports
// "closed" only once the driver says the window is gone; the command the iTerm2 driver writes into a new session
// ends the shell when Claude Code exits; and `--close-finished` records/prints closed only on a "closed" outcome.
// Over the E443b stand-ins (test/fixtures/e443b/harness.mjs: scripted window driver, fake clock, temp git
// primary). No iTerm2. Every title starts with its scenario id.
//
// Interface decided by the test author (qa_reports/tests_e468-close-window.md, ## Open Interface Details):
//   closeWindow(driver: WindowDriver, clock: Clock, windowId: string): Promise<"closed" | "not closed">
//   CLOSE_WAIT_MS (the bound before the forced close), CLOSE_POLL_MS (sleep between exists checks; never
//     POLL_INTERVAL_MS — the stand-in clock fires the launcher's poll hook on that interval)
//   WindowDriver.close(windowId: string): Promise<void>  (createItermDriver: fixed program, id through argv)
//   sessionOpenCommand(command: string): string  (what createItermDriver().open writes into the new session)
//   not-closed line: `not closed <lane> — window <id>`

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import {
  loadLaunch,
  makeEnv,
  makeDeps,
  runCore,
  runCli,
  cleanup,
  laneRecord,
  laneStatus,
  laneReport,
  setTicketStatus,
  FakeDriver,
  FakeClock,
  POLL_MS,
  EXIT_LINE,
  BACKGROUND_ANSWER,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const lane = (id, ticket, wave = 1) => ({ lane: id, tickets: [ticket], wave, deps: [] });
const CLOSED = (l, id) => `closed ${l} — window ${id}`; // Copy close.done (unchanged)
const NOT_CLOSED = (l, id) => `not closed ${l} — window ${id}`; // Copy close.notClosed
const cmdFor = (l) => `cd '/tmp/e468 wt/${l}' && claude --permission-mode bypassPermissions -n ${l}`;

/**
 * Lines a window received as submitted input: text written with newline NO is joined with the next write that
 * carries newline YES (the launcher's send method), or a single write with newline YES. Either form counts.
 */
function submitted(writes) {
  const lines = [];
  let pending = "";
  for (const [text, newline] of writes) {
    if (!newline) {
      pending += text;
      continue;
    }
    lines.push(pending + text);
    pending = "";
  }
  return lines;
}

/** A routine-level stand-in pair sharing one timeline; `exists` calls are recorded with their answer. */
function standIns() {
  const timeline = [];
  const driver = new FakeDriver(timeline);
  const clock = new FakeClock({ timeline });
  const exists = driver.exists.bind(driver);
  driver.exists = async (id) => {
    const r = await exists(id);
    timeline.push({ kind: "exists", id, result: r });
    return r;
  };
  return { driver, clock, timeline };
}

/** Run 1 over `ids`: each lane's ticket is done and its lane report posted on the first poll, so all finish. */
async function runToFinished(L, env, ids) {
  let h;
  h = makeDeps(env, {
    onPoll: (n) => {
      if (n !== 1) return;
      for (const id of ids) {
        setTicketStatus(env, id, id.toUpperCase(), "done");
        laneReport(env, id);
      }
    },
  });
  const r = await runCore(L, env, h.deps);
  assert.equal(r.code, 0, h.out.join("\n"));
  for (const id of ids) assert.equal(laneStatus(env, id), "finished", `${id}: ${h.out.join("\n")}`);
  return h;
}

/** Stand-in deps for a later run over the same driver; `out` and `exists` also land on the timeline. */
function laterRun(env, driver) {
  const h = makeDeps(env, { driver });
  h.deps.out = (line) => {
    h.out.push(line);
    h.timeline.push({ kind: "out", line });
  };
  const exists = Object.getPrototypeOf(driver).exists.bind(driver);
  driver.exists = async (id) => {
    const r = await exists(id);
    h.timeline.push({ kind: "exists", id, result: r });
    return r;
  };
  return h;
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — the background-work prompt is answered
// ---------------------------------------------------------------------------------------------------------------

test("S1: the close routine answers the background-work prompt with 1 in that window only", async () => {
  // WHY: a lane whose mailbox watch still runs answers `/exit` with a three-option prompt; option 1 (Exit and
  // stop tasks) is the only answer that ends the session. Sending `1` anywhere else types into a live session.
  const L = await loadLaunch();
  assert.equal(typeof L.closeWindow, "function", "closeWindow is exported from tools/lane-launch.ts");
  const { driver, clock } = standIns();
  driver.backgroundOnExit.add("a");
  const a = await driver.open(cmdFor("a"));
  const b = await driver.open(cmdFor("b"));
  const c = await driver.open(cmdFor("c"));
  const win = (id) => driver.windows.get(id);

  assert.equal(await L.closeWindow(driver, clock, a), "closed", "A is gone once the prompt is answered");
  assert.deepEqual(submitted(win(a).writes), [EXIT_LINE, BACKGROUND_ANSWER], "A: /exit, then 1 on the prompt");
  assert.deepEqual(driver.closes, [], "an answered prompt ends the session; no forced close is needed");

  assert.equal(await L.closeWindow(driver, clock, b), "closed");
  assert.deepEqual(submitted(win(b).writes), [EXIT_LINE], "B never showed the prompt, so it never gets 1");
  assert.deepEqual(win(c).writes, [], "C, not being closed, gets nothing");
  assert.ok(!clock.sleeps.includes(POLL_MS), `no ${POLL_MS} ms sleep in the close routine: ${clock.sleeps.join(",")}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — a session's window ends with the session
// ---------------------------------------------------------------------------------------------------------------

test("S2: the command the iTerm2 driver writes into a new session leaves no shell after Claude Code exits", async (t) => {
  // WHY: iTerm2 closes a window when its session's process ends; `cd … && claude …` left the shell alive, so the
  // window outlived Claude Code. launchCommand (and the string the run passes to driver.open) stays as it is —
  // the shell-ending form is what the iTerm2 driver writes.
  if (process.platform === "win32") return t.skip("POSIX shell behaviour");
  const L = await loadLaunch();
  assert.equal(typeof L.sessionOpenCommand, "function", "sessionOpenCommand is exported from tools/lane-launch.ts");

  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e468-s2-")));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  // A worktree path with a space, a quote and a command substitution: quoting must hold in the new form too.
  const wt = path.join(tmp, "wt dir $(touch PWNED) 'q'");
  fs.mkdirSync(wt);
  const bin = path.join(tmp, "bin");
  fs.mkdirSync(bin);
  const mark = path.join(tmp, "claude-ran.txt");
  fs.writeFileSync(path.join(bin, "claude"), '#!/bin/sh\npwd -P > "$E468_MARK"\nprintf \'%s\\n\' "$@" >> "$E468_MARK"\n', { mode: 0o755 });

  const launch = L.launchCommand(wt, "lane-a");
  assert.equal(launch, `cd ${L.shellQuote(wt)} && claude --permission-mode bypassPermissions -n lane-a`, "launchCommand unchanged");

  /** Feed `line` to a shell as typed input, followed by a probe line; the probe runs only if the shell survived. */
  const typeInto = (line) => {
    fs.rmSync(mark, { force: true });
    const r = spawnSync("/bin/sh", [], {
      cwd: tmp,
      input: `${line}\necho SHELL_STILL_ALIVE\n`,
      encoding: "utf8",
      env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, E468_MARK: mark },
      timeout: 20_000,
    });
    return r.stdout ?? "";
  };
  assert.match(typeInto(launch), /SHELL_STILL_ALIVE/, "control: the bare launch command leaves the shell running");

  const open = L.sessionOpenCommand(launch);
  assert.doesNotMatch(typeInto(open), /SHELL_STILL_ALIVE/, `no shell after Claude Code exits: ${open}`);
  assert.ok(fs.existsSync(mark), "Claude Code (stand-in) ran");
  const [cwd, ...args] = fs.readFileSync(mark, "utf8").trim().split("\n");
  assert.equal(cwd, wt, "it ran in the worktree");
  assert.deepEqual(args, ["--permission-mode", "bypassPermissions", "-n", "lane-a"]);
  assert.ok(!fs.existsSync(path.join(tmp, "PWNED")) && !fs.existsSync(path.join(wt, "PWNED")), "no command substitution ran");

  // The iTerm2 driver writes exactly that form, through argv only.
  const calls = [];
  const driver = L.createItermDriver((lines, argv) => {
    calls.push({ lines, argv });
    return "4242\n";
  });
  assert.equal(await driver.open(launch), "4242");
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].argv, [open], "open writes sessionOpenCommand(command) into the new session");
  assert.ok(!calls[0].lines.join("\n").includes(wt), "the command reaches osascript through argv, never a script line");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — closed is reported only once the window is gone
// ---------------------------------------------------------------------------------------------------------------

test("S3: a window still there after the bounded wait is force-closed through the driver, re-checked, then reported closed", async () => {
  // WHY: a window that dropped to a shell (or ignores /exit) must not be recorded closed on faith; the routine
  // waits a bounded time, closes it through iTerm2, and believes only the driver's own exists answer.
  const L = await loadLaunch();
  assert.equal(typeof L.closeWindow, "function", "closeWindow is exported");
  assert.ok(Number.isFinite(L.CLOSE_WAIT_MS) && L.CLOSE_WAIT_MS > 0, "CLOSE_WAIT_MS is a finite bound");
  assert.ok(Number.isFinite(L.CLOSE_POLL_MS) && L.CLOSE_POLL_MS > 0, "CLOSE_POLL_MS is a positive interval");
  assert.notEqual(L.CLOSE_POLL_MS, L.POLL_INTERVAL_MS, "the close wait never sleeps the launcher's poll interval");

  const { driver, clock, timeline } = standIns();
  driver.stayAfterExit.add("a");
  const a = await driver.open(cmdFor("a"));
  const result = await L.closeWindow(driver, clock, a);

  assert.deepEqual(driver.closes, [a], "the driver's close action ran once, on that window");
  const exitAt = timeline.findIndex((e) => e.kind === "write" && e.id === a && e.text === EXIT_LINE);
  const closeAt = timeline.findIndex((e) => e.kind === "close");
  assert.ok(exitAt >= 0 && closeAt > exitAt, "close comes after /exit");
  const waited = timeline.slice(exitAt, closeAt).filter((e) => e.kind === "sleep").reduce((s, e) => s + e.ms, 0);
  assert.ok(waited >= L.CLOSE_WAIT_MS, `forced close only after the bound ran out (waited ${waited} ms, bound ${L.CLOSE_WAIT_MS} ms)`);
  const recheck = timeline.slice(closeAt + 1).find((e) => e.kind === "exists" && e.id === a);
  assert.ok(recheck !== undefined, "the window is checked again after the forced close");
  assert.equal(recheck.result, false);
  assert.equal(result, "closed", "closed only after the driver said the window no longer exists");
  assert.ok(!clock.sleeps.includes(POLL_MS), `no ${POLL_MS} ms sleep: ${clock.sleeps.join(",")}`);

  // The iTerm2 driver's close action: a fixed program, the window id only through argv, non-integer ids refused.
  const calls = [];
  const iterm = L.createItermDriver((lines, argv) => {
    calls.push({ lines, argv });
    return "";
  });
  assert.equal(typeof iterm.close, "function", "createItermDriver has a close action");
  await iterm.close("42");
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].argv, ["42"]);
  assert.match(calls[0].lines.join("\n"), /\bclose\b/);
  await assert.rejects(async () => iterm.close("42 or 1"), "a non-integer id never reaches osascript");
  await assert.rejects(async () => iterm.close(""), "an empty id never reaches osascript");
  assert.equal(calls.length, 1);
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — a window that will not close is reported, not recorded closed
// ---------------------------------------------------------------------------------------------------------------

test("S4: a window still there after the forced close is reported not closed, left unrecorded, and retried on the next run", async () => {
  // WHY: recording a live window as closed hides it from every later run; leaving windowClosed unset makes the
  // next --close-finished try again, and the printed line tells the integrator which window to look at.
  const L = await loadLaunch();
  assert.equal(typeof L.closeWindow, "function", "closeWindow is exported");

  // Routine level: the outcome is "not closed".
  {
    const { driver, clock } = standIns();
    driver.stayAfterExit.add("a");
    driver.stayAfterClose.add("a");
    const a = await driver.open(cmdFor("a"));
    assert.equal(await L.closeWindow(driver, clock, a), "not closed");
    assert.deepEqual(driver.closes, [a]);
  }

  // --close-finished level.
  const env = makeEnv({ lanes: [lane("t1", "T1")] });
  const h1 = await runToFinished(L, env, ["t1"]);
  const drv = h1.driver;
  const win = drv.of("t1")[0];
  drv.stayAfterExit.add("t1");
  drv.stayAfterClose.add("t1");
  const h2 = laterRun(env, drv);
  const r2 = await runCli(L, [env.manifest, "--close-finished"], h2.deps);
  const said = [...h2.out, ...h2.err];
  assert.equal(r2.stopped, false, said.join("\n"));
  assert.deepEqual(drv.closes, [win.id], "the forced close was tried");
  assert.notEqual(laneRecord(env, "t1").windowClosed, true, "the launch record does not say the window is closed");
  assert.ok(said.includes(NOT_CLOSED("t1", win.id)), said.join("\n"));
  assert.ok(!said.some((l) => l.startsWith("closed ")), said.join("\n"));
  assert.equal(laneStatus(env, "t1"), "finished");
  assert.ok(!h2.clock.sleeps.includes(POLL_MS), "a close-only run does not poll");

  // Next run: the window now closes when forced; the routine runs again (a second /exit) and records it.
  drv.stayAfterClose.delete("t1");
  const h3 = laterRun(env, drv);
  const r3 = await runCli(L, [env.manifest, "--close-finished"], h3.deps);
  assert.equal(r3.code, 0, [...h3.out, ...h3.err].join("\n"));
  assert.equal(submitted(win.writes).filter((l) => l === EXIT_LINE).length, 2, "the unrecorded window is tried again");
  assert.ok(h3.out.includes(CLOSED("t1", win.id)), h3.out.join("\n"));
  assert.equal(laneRecord(env, "t1").windowClosed, true);
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — --close-finished uses the shared routine
// ---------------------------------------------------------------------------------------------------------------

test("S5: --close-finished records and prints closed only after the driver reports the window gone; closeWindow is exported", async () => {
  // WHY: the launcher and the conductor (E466) must close windows by exactly the same rules, so the routine is
  // exported and --close-finished goes through it: the closed line follows a definite "window gone" answer.
  const L = await loadLaunch();
  assert.equal(typeof L.closeWindow, "function", "closeWindow is exported from tools/lane-launch.ts for the conductor");

  const env = makeEnv({ lanes: [lane("t1", "T1")] });
  const h1 = await runToFinished(L, env, ["t1"]);
  const drv = h1.driver;
  const win = drv.of("t1")[0];
  const before = win.writes.length;
  const h2 = laterRun(env, drv);
  const r2 = await runCli(L, [env.manifest, "--close-finished"], h2.deps);
  assert.equal(r2.code, 0, [...h2.out, ...h2.err].join("\n"));

  assert.deepEqual(submitted(win.writes.slice(before)), [EXIT_LINE], "/exit only — no prompt showed, so no 1");
  assert.deepEqual(drv.closes, [], "the window ended with its session; no forced close");
  assert.equal(laneRecord(env, "t1").windowClosed, true, "the record says the window is closed");
  const closedAt = h2.timeline.findIndex((e) => e.kind === "out" && e.line === CLOSED("t1", win.id));
  assert.ok(closedAt >= 0, h2.out.join("\n"));
  const goneAt = h2.timeline.findIndex((e) => e.kind === "exists" && e.id === win.id && e.result === false);
  assert.ok(goneAt >= 0 && goneAt < closedAt, "the closed line follows the driver's answer that the window no longer exists");
  assert.ok(!h2.clock.sleeps.includes(POLL_MS), "a close-only run does not poll");
});
