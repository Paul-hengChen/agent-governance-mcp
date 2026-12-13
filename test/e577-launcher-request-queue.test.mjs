// Coded by @qa-engineer
// Tests (T-E577-01) for docs/tickets/E577.md S1, S1b, S2, S3, S4, S5, S5b (specs/e574-e577-queue.md, Acceptance
// Criteria, Build notes and Copy / Strings e577.queued): a `--relaunch` or `--resume-ruled` made while another
// launcher run for the same manifest holds the launch lock is queued for that run, not refused.
// WHY: one launcher run per git common dir holds `agc-lane-launch.lock`; a second invocation used to be refused at
// once, so the integrator waited up to an hour for a run to exit before a lane got its new session. The request is
// now written beside the lock and the second invocation exits 0 saying it is queued; the running run handles it on
// its next poll exactly as a direct invocation would (same checks, same refusal reasons, the relaunched lane polled
// until it settles), and never exits with a request still queued. A run of ANOTHER manifest (or an old lock that
// records no manifest) keeps today's busy refusal and nothing is queued: one run never acts on a lane of a manifest
// it does not handle.
// Seams: the shared stand-ins of test/fixtures/e443b/harness.mjs (scripted window driver, fake clock whose poll
// sleeps run test hooks, temp primary + lane worktrees + mailbox, temp host paths, `alivePids` for pid liveness),
// imported, not edited. The running run (A) and the second invocation (B) are two in-process `runLaneLaunchCli`
// calls with their own deps and pids; B is invoked from inside A's poll hook (or, for S4's exit window, from inside
// each of A's seam calls in turn), so every interleaving is fixed by the test, never by timing.
//
// Interface details decided by qa-engineer (see qa_reports/tests_e574-e577-queue.md, Open Interface Details):
// - the lock JSON gains `manifest`: the absolute (realpath) manifest path of the run holding it, beside `pid` and
//   `startedAt`; a lock without `manifest` is a different manifest (R16);
// - a request file is any file in the git common dir under an entry whose name begins `agc-lane-launch` other than
//   the launch state `agc-lane-launch.json` and the lock `agc-lane-launch.lock` (name and format are the build's);
// - the queued line (e577.queued) goes to stdout; a queued request's refusal is the direct invocation's refusal
//   line `lane-launch: refused — <reason>`, printed in the running run's own output (stdout or stderr).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  FakeDriver,
  loadLaunch,
  makeEnv,
  makeDeps,
  runCli,
  cleanup,
  gitOk,
  branchOf,
  writeJson,
  laneRecord,
  laneStatus,
  sha256,
  postMessage,
  laneReport,
  progressReport,
  setTicketStatus,
  alivePids,
  STATE_FILE,
  LOCK_FILE,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const T1 = "t1";
const T2 = "t2";

// Copy / Strings (spec, verbatim; e550 / e552 strings reused).
const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const BUSY = (pid) => `another lane-launch run is active (pid ${pid}); stop it first`;
const QUEUED = (flag, pid) =>
  `lane-launch: queued ${flag} for the running lane-launch run (pid ${pid}); it handles the request on its next poll`;
const RELAUNCH_FLAG = (lane) => `--relaunch ${lane}`;
const RESUME_FLAG = (lane, ticket) => `--resume-ruled ${lane} ${ticket}`;
const RELAUNCHED = (lane, id, seq) => `relaunched ${lane} — window ${id} (send-back to-lane#${seq})`;
const RULED = (lane, id, ticket, row) => `ruled ${lane} — window ${id} (resumed ${ticket}, Decisions row ${row})`;
const FINISHED = (lane, how) => `finished ${lane} — ${how}`;
const EXIT = (n) => `lane-launch: no lane of wave ${n} is running — exiting`;
const NO_REPLY = (lane, n) => `the integrator has not answered ${lane}'s last report (to-integrator#${n}) with type: reply`;

const STOP = "stopped — the scenario needs a ruling on the export format";
const ZERO_SIGNALS = { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 };

/** One integrator message appended to `<mailbox>/<lane>/to-lane.md` (lane-protocol §5 format). */
function toLane(env, lane, { seq, type, re, body = "CI run is red: test/x.test.mjs fails; fix and report again." }) {
  const file = path.join(env.mailbox, lane, "to-lane.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(
    file,
    ["--- msg", `seq: ${seq}`, "from: integrator", `type: ${type}`, `re: ${re}`, "time: 2026-12-13T10:00:00Z", "---", body, ""].join("\n"),
  );
}

/**
 * A manifest with lane `t1` (finished in a previous run, its old window still shown by the stand-in driver) and lane
 * `t2` (no launch record yet, so a plain run starts it and polls it).
 * `kind: "relaunch"`: t1's ticket is `done`, its final lane report is to-integrator#2 and, unless `reply: false`,
 * the integrator answered it with a `type: reply` (to-lane#1) — a direct `--relaunch t1` accepts it.
 * `kind: "resume"`: t1's ticket is stopped on a question, and the manifest has the 人類 row `裁決 T1：…` as
 * Decisions data row 2 — a direct `--resume-ruled t1 T1` accepts it.
 * `t1Wave` / `t2Wave` place the lanes (S1b puts t2 in a later wave than t1).
 */
async function twoLanes(L, { kind = "relaunch", reply = true, t1Wave = 1, t2Wave = 1 } = {}) {
  const env = makeEnv({
    lanes: [
      { lane: T1, tickets: ["T1"], wave: t1Wave },
      { lane: T2, tickets: ["T2"], wave: t2Wave },
    ],
  });
  if (kind === "resume") {
    const text = fs.readFileSync(env.manifest, "utf8").split("\n");
    const at = text.findIndex((l) => l.startsWith("| 2026-11-27 | 人類 |"));
    assert.ok(at > 0, "fixture: the Decisions approval row");
    text.splice(at + 1, 0, "| 2026-12-13 | 人類 | 裁決 T1：照選項 B 做，範圍不變。 | integrator session |");
    fs.writeFileSync(env.manifest, text.join("\n"));
    gitOk(["add", "-A"], env.primary);
    gitOk(["commit", "-q", "-m", "record ruling"], env.primary);
  }
  const recordedBase = gitOk(["rev-parse", "HEAD"], env.primary);
  const wt = env.worktree(T1);
  gitOk(["worktree", "add", "-q", "-b", branchOf(T1), wt, env.baseSha], env.primary);
  if (kind === "relaunch") {
    setTicketStatus(env, T1, "T1", "done");
    progressReport(env, T1, 5); // to-integrator#1
    laneReport(env, T1); // to-integrator#2: the final report
    if (reply) toLane(env, T1, { seq: 1, type: "reply", re: "to-integrator#2" });
  } else {
    setTicketStatus(env, T1, "T1", STOP);
    postMessage(env, T1, { body: `stopped: T1 — ${STOP}` });
  }
  const driver = new FakeDriver();
  const oldId = await driver.open(L.launchCommand(wt, T1));
  writeJson(env.statePath, {
    version: 1,
    manifests: {
      [env.manifestKey]: {
        lanes: {
          [T1]: {
            status: "finished",
            wave: t1Wave,
            windowId: oldId,
            baseSha: recordedBase,
            signals: { ...ZERO_SIGNALS },
            reportFloor: 0,
            updatedAt: "2026-12-13T09:00:00.000Z",
          },
        },
      },
    },
  });
  return { env, driver, oldId, wt, manifestAbs: fs.realpathSync(env.manifest) };
}

const relaunchArgv = (env, manifest = env.manifest) => [manifest, "--relaunch", T1];
const resumeArgv = (env, manifest = env.manifest) => [manifest, "--resume-ruled", T1, "T1"];

/** Every file under an `agc-lane-launch*` entry of the git common dir other than the launch state and the lock. */
function requestFiles(env) {
  const out = [];
  const walk = (p, rel) => {
    const st = fs.statSync(p);
    if (st.isDirectory()) for (const e of fs.readdirSync(p)) walk(path.join(p, e), path.join(rel, e));
    else out.push(rel);
  };
  for (const name of fs.readdirSync(env.gitCommonDir)) {
    if (!name.startsWith("agc-lane-launch") || name === STATE_FILE || name === LOCK_FILE) continue;
    walk(path.join(env.gitCommonDir, name), name);
  }
  return out.sort();
}

const readLock = (env) => (fs.existsSync(env.lockPath) ? JSON.parse(fs.readFileSync(env.lockPath, "utf8")) : undefined);
const statSha = (env) => (fs.existsSync(env.statePath) ? sha256(env.statePath) : "absent");
const show = (h) => `out:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`;

/** The running run A: a plain run of the manifest with its own deps; its pid is alive for the other invocation. */
function runningRun(f, { onPoll, maxPolls = 8 } = {}) {
  const hA = makeDeps(f.env, { driver: f.driver, maxPolls, onPoll });
  alivePids.add(hA.deps.pid);
  return hA;
}

/** Invocation B: its own deps and its own (empty) window driver, so any window it touched is seen. */
async function secondInvocation(L, argv, f) {
  const hB = makeDeps(f.env, { driver: new FakeDriver(), maxPolls: 2 });
  const r = await runCli(L, argv, hB.deps);
  return { hB, r };
}

/** B was queued: exit 0, exactly the queued line on stdout, nothing on stderr, no window of its own touched. */
function assertQueued(b, flag, pidA) {
  assert.equal(b.r.code, 0, `the second invocation exits 0:\n${show(b.hB)}`);
  assert.deepEqual(b.hB.out, [QUEUED(flag, pidA)], `the second invocation says the request is queued:\n${show(b.hB)}`);
  assert.deepEqual(b.hB.err, [], "no refusal");
  assert.equal(b.hB.driver.opens.length, 0, "the second invocation opens no window");
  assert.equal(b.hB.calls.featureStart.length, 0, "the second invocation starts no feature");
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — a relaunch during a run is queued and handled
// ---------------------------------------------------------------------------------------------------------------

test("S1: a --relaunch made while a run of the same manifest holds the lock exits 0 queued; the running run closes the old window and starts the relaunched session on its next poll, as a direct relaunch does", async () => {
  // WHY: the integrator must not wait for the run to exit; the run that already polls the lanes handles the request
  // with the same checks and the same session a direct `--relaunch` starts (old window closed first, same worktree,
  // the relaunched line), and the lock tells a later invocation which manifest the run handles.
  const L = await loadLaunch();
  const f = await twoLanes(L);
  let b;
  let lockDuring;
  let filesAfterQueue;
  let stateBeforeQueue;
  let stateAfterQueue;
  let handledByPoll2;
  const hA = runningRun(f, {
    onPoll: async (n) => {
      if (n === 1) {
        stateBeforeQueue = statSha(f.env);
        b = await secondInvocation(L, relaunchArgv(f.env), f);
        stateAfterQueue = statSha(f.env);
        lockDuring = readLock(f.env);
        filesAfterQueue = requestFiles(f.env);
      }
      if (n === 2) {
        handledByPoll2 = f.driver.of(T1).length;
        laneReport(f.env, T1); // the relaunched session reports again (to-integrator#3)
        laneReport(f.env, T2);
      }
    },
  });
  const rA = await runCli(L, [f.env.manifest], hA.deps);

  assert.ok(b, `run A polled:\n${show(hA)}`);
  assertQueued(b, RELAUNCH_FLAG(T1), hA.deps.pid);
  assert.equal(stateAfterQueue, stateBeforeQueue, "queuing does not write the launch state");
  assert.equal(lockDuring?.pid, hA.deps.pid, "the running run still holds the lock");
  assert.equal(lockDuring?.manifest, f.manifestAbs, "the lock records the running run's manifest path");
  assert.equal(filesAfterQueue.length, 1, `one request file beside the lock: ${JSON.stringify(filesAfterQueue)}`);

  assert.equal(rA.code, 0, `run A ends once both lanes report:\n${show(hA)}`);
  assert.equal(handledByPoll2, 2, "the running run handled the request on the poll after it was queued");
  const wins = f.driver.of(T1);
  assert.equal(wins.length, 2, "exactly one new window for t1");
  const [oldWin, newWin] = wins;
  assert.equal(oldWin.id, f.oldId);
  assert.equal(oldWin.exists, false, "the old window is closed");
  assert.equal(newWin.command, L.launchCommand(f.wt, T1), "the new window opens in the lane's worktree");
  const exitAt = hA.timeline.findIndex((e) => e.kind === "write" && e.id === f.oldId && e.text === "/exit");
  const openAt = hA.timeline.findIndex((e) => e.kind === "open" && e.id === newWin.id);
  assert.ok(exitAt >= 0 && openAt > exitAt, "the old window was closed before the new one opened");
  assert.ok(hA.out.includes(RELAUNCHED(T1, newWin.id, 1)), `the running run prints the relaunched line:\n${show(hA)}`);
  assert.ok(hA.out.includes(FINISHED(T1, "lane report")), `the relaunched lane is polled until it reports:\n${show(hA)}`);
  assert.deepEqual(laneRecord(f.env, T1).relaunch, { toLane: 1, report: 2 }, "the record is the direct relaunch's");
  assert.deepEqual(requestFiles(f.env), [], "no request file is left");
  assert.equal(fs.existsSync(f.env.lockPath), false, "the lock is released");
});

// ---------------------------------------------------------------------------------------------------------------
// S1b — a queued relaunch outside the run's current wave is polled
// ---------------------------------------------------------------------------------------------------------------

test("S1b: a queued --relaunch of a lane in an earlier wave than the run's current wave is polled until it reports, and the run does not exit before it settles", async () => {
  // WHY: a direct `--relaunch` polls the relaunched lane until it reports again; a run polling wave 2 must do the same
  // for a wave-1 lane it relaunched on request, or the relaunched session is left unwatched once wave 2 finishes.
  const L = await loadLaunch();
  const f = await twoLanes(L, { t1Wave: 1, t2Wave: 2 });
  let b;
  let relaunchedByPoll2;
  let atPoll3;
  const hA = runningRun(f, {
    onPoll: async (n) => {
      if (n === 1) b = await secondInvocation(L, relaunchArgv(f.env), f);
      if (n === 2) {
        relaunchedByPoll2 = f.driver.of(T1).length;
        laneReport(f.env, T2); // wave 2 settles first
      }
      if (n === 3) {
        atPoll3 = { out: [...hA.out], t1: laneStatus(f.env, T1) };
        laneReport(f.env, T1); // the relaunched wave-1 lane reports again
      }
    },
  });
  const rA = await runCli(L, [f.env.manifest], hA.deps);

  assert.ok(b, `run A polled:\n${show(hA)}`);
  assertQueued(b, RELAUNCH_FLAG(T1), hA.deps.pid);
  assert.equal(relaunchedByPoll2, 2, `the queued relaunch was handled:\n${show(hA)}`);
  assert.ok(atPoll3, `the run was still polling after wave 2 settled:\n${show(hA)}`);
  assert.ok(atPoll3.out.includes(FINISHED(T2, "lane report")), `wave 2 had settled by then:\n${atPoll3.out.join("\n")}`);
  assert.ok(!atPoll3.out.some((l) => l.startsWith("lane-launch: no lane of wave")), "the run had not exited");
  assert.equal(atPoll3.t1, "running", "the relaunched lane is recorded running while it is polled");
  assert.equal(rA.code, 0, show(hA));
  const finishedAt = hA.out.indexOf(FINISHED(T1, "lane report"));
  assert.ok(finishedAt >= 0, `the relaunched lane is polled until it reports:\n${show(hA)}`);
  const exitAt = hA.out.findIndex((l) => l.startsWith("lane-launch: no lane of wave"));
  assert.ok(exitAt > finishedAt, `the run exits only after the relaunched lane settled:\n${show(hA)}`);
  assert.equal(laneStatus(f.env, T1), "finished");
  assert.deepEqual(requestFiles(f.env), [], "no request file is left");
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — a resume during a run is queued and handled
// ---------------------------------------------------------------------------------------------------------------

test("S2: a --resume-ruled made while a run of the same manifest holds the lock exits 0 queued; the running run starts the ruled session on its next poll", async () => {
  // WHY: a mid-batch ruling must reach the stopped ticket without waiting for the run to exit; the running run applies
  // the direct resume's checks and starts the same ruled session.
  const L = await loadLaunch();
  const f = await twoLanes(L, { kind: "resume" });
  let b;
  let handledByPoll2;
  const hA = runningRun(f, {
    onPoll: async (n) => {
      if (n === 1) b = await secondInvocation(L, resumeArgv(f.env), f);
      if (n === 2) {
        handledByPoll2 = f.driver.of(T1).length;
        laneReport(f.env, T1);
        laneReport(f.env, T2);
      }
    },
  });
  const rA = await runCli(L, [f.env.manifest], hA.deps);

  assert.ok(b, `run A polled:\n${show(hA)}`);
  assertQueued(b, RESUME_FLAG(T1, "T1"), hA.deps.pid);
  assert.equal(rA.code, 0, show(hA));
  assert.equal(handledByPoll2, 2, "the running run handled the request on the poll after it was queued");
  const [oldWin, newWin] = f.driver.of(T1);
  assert.equal(oldWin.exists, false, "the old window is closed");
  assert.equal(newWin.command, L.launchCommand(f.wt, T1), "the ruled session opens in the lane's worktree");
  assert.ok(hA.out.includes(RULED(T1, newWin.id, "T1", 2)), `the running run prints the ruled line:\n${show(hA)}`);
  assert.deepEqual(laneRecord(f.env, T1).ruling, { ticket: "T1", row: 2 }, "the record is the direct resume's");
  assert.ok(hA.out.includes(FINISHED(T1, "lane report")), `the resumed lane is polled until it reports:\n${show(hA)}`);
  assert.deepEqual(requestFiles(f.env), [], "no request file is left");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — a queued request that fails its checks is refused by the running launcher
// ---------------------------------------------------------------------------------------------------------------

test("S3: a queued --relaunch that a direct invocation refuses is refused by the running run with the same reason line; no window opened, and the run keeps running", async () => {
  // WHY: queuing must not weaken the checks; the integrator reads the refusal in the running run's output, so it is
  // the exact line a direct invocation prints, and a refused request must not end or derail the run.
  const L = await loadLaunch();

  // The direct invocation's refusal, on an identical fixture with no run active.
  const d = await twoLanes(L, { reply: false });
  const hD = makeDeps(d.env, { driver: d.driver, maxPolls: 2 });
  const rD = await runCli(L, relaunchArgv(d.env), hD.deps);
  assert.equal(rD.code, 1, show(hD));
  const directLine = REFUSED(NO_REPLY(T1, 2));
  assert.ok(hD.err.includes(directLine), `the direct refusal:\n${show(hD)}`);

  const f = await twoLanes(L, { reply: false });
  let b;
  let atPoll2;
  const hA = runningRun(f, {
    onPoll: async (n) => {
      if (n === 1) b = await secondInvocation(L, relaunchArgv(f.env), f);
      if (n === 2) {
        atPoll2 = { lines: [...hA.out, ...hA.err] };
        laneReport(f.env, T2);
      }
    },
  });
  const rA = await runCli(L, [f.env.manifest], hA.deps);

  assert.ok(b, `run A polled:\n${show(hA)}`);
  assertQueued(b, RELAUNCH_FLAG(T1), hA.deps.pid);
  assert.ok(atPoll2, `the run kept polling after the refusal:\n${show(hA)}`);
  assert.equal(atPoll2.lines.filter((l) => l === directLine).length, 1, `the running run printed the direct refusal line once:\n${show(hA)}`);
  assert.equal(f.driver.of(T1).length, 1, "no window opened for t1");
  assert.equal(f.driver.of(T1)[0].writes.length, 0, "nothing typed into t1's old window");
  assert.equal(f.driver.of(T1)[0].exists, true, "t1's old window is still open");
  assert.deepEqual(f.driver.closes, [], "no window force-closed");
  assert.equal(laneStatus(f.env, T1), "finished", "t1's record is unchanged");
  assert.equal(rA.code, 0, `the run went on to finish t2 and exit:\n${show(hA)}`);
  assert.ok(hA.out.includes(FINISHED(T2, "lane report")), show(hA));
  assert.equal(hA.out.at(-1), EXIT(1), show(hA));
  assert.deepEqual(requestFiles(f.env), [], "no request file is left");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — no queued request is lost when the run ends
// ---------------------------------------------------------------------------------------------------------------

/**
 * A's deps with every seam wrapped: once `arm()` was called, the k-th seam call (1-based) runs `fire()` inside it.
 * Async seams await `fire()`; sync seams start it and leave the promise to the caller (B runs synchronously until its
 * first await, so its lock check and request write happen inside A's seam call).
 */
function seamTrigger(deps, k, fire) {
  let armed = false;
  let calls = 0;
  let fired;
  const hit = () => {
    if (!armed || fired !== undefined) return undefined;
    calls++;
    if (calls === k) fired = fire();
    return fired;
  };
  const sync = (fn) => (...a) => {
    hit();
    return fn(...a);
  };
  const async_ = (fn) => async (...a) => {
    const p = hit();
    if (p) await p;
    return fn(...a);
  };
  const drv = deps.driver;
  const wrapped = {
    ...deps,
    out: sync(deps.out),
    err: sync(deps.err),
    git: sync(deps.git),
    isPidAlive: sync(deps.isPidAlive),
    ancestry: sync(deps.ancestry),
    featureStart: sync(deps.featureStart),
    itermInstalled: sync(deps.itermInstalled),
    clock: { now: sync(() => deps.clock.now()), sleep: async_((ms) => deps.clock.sleep(ms)) },
    driver: {
      open: async_((c) => drv.open(c)),
      contents: async_((id) => drv.contents(id)),
      writeText: async_((id, t, n) => drv.writeText(id, t, n)),
      exists: async_((id) => drv.exists(id)),
      close: async_((id) => drv.close(id)),
    },
  };
  return { deps: wrapped, arm: () => (armed = true), fired: () => fired };
}

test("S4: a request queued before the run exits is handled before it exits and no request file is left — also when it is queued inside any seam call of the run's exit path, the final drain and lock release included", async () => {
  // WHY: "queued" is a promise to the integrator; a request written after the run's last look at the queue but before
  // it releases the lock would otherwise be dropped while the second invocation already exited 0. Every interleaving
  // of the exit path is tried in turn (B is invoked inside A's k-th seam call after A's lanes settled, k = 1, 2, ...,
  // until A finishes without reaching k): either B was queued and A relaunched the lane, or A had released the lock
  // and B ran as a direct invocation; never both, never neither, and never a request file left behind.
  const L = await loadLaunch();

  // --- the plain case: queued in the poll in which the run's last lane settles ---
  {
    const f = await twoLanes(L);
    let b;
    const hA = runningRun(f, {
      onPoll: async (n) => {
        if (n === 1) {
          laneReport(f.env, T2); // the run's only running lane settles in this pass
          b = await secondInvocation(L, relaunchArgv(f.env), f);
        }
        if (n === 2 && f.driver.of(T1).length === 2) laneReport(f.env, T1);
      },
    });
    const rA = await runCli(L, [f.env.manifest], hA.deps);
    assert.ok(b);
    assertQueued(b, RELAUNCH_FLAG(T1), hA.deps.pid);
    assert.equal(rA.code, 0, show(hA));
    assert.equal(f.driver.of(T1).length, 2, `the queued relaunch was handled before the run exited:\n${show(hA)}`);
    assert.ok(hA.out.includes(RELAUNCHED(T1, f.driver.of(T1)[1].id, 1)), show(hA));
    assert.ok(hA.out.includes(FINISHED(T1, "lane report")), `the relaunched lane kept the run polling:\n${show(hA)}`);
    assert.deepEqual(requestFiles(f.env), [], "no request file is left");
    assert.equal(fs.existsSync(f.env.lockPath), false, "the lock is released");
  }

  // --- the exit window: B inside each seam call of A after its lanes settled ---
  const CAP = 300;
  let k = 1;
  for (; k <= CAP; k++) {
    const f = await twoLanes(L);
    let t1Reported = false;
    const reportRelaunched = () => {
      if (!t1Reported && f.driver.of(T1).length === 2) {
        t1Reported = true;
        laneReport(f.env, T1);
      }
    };
    let hB;
    let bPromise;
    const hA = makeDeps(f.env, { driver: f.driver, maxPolls: 6 });
    alivePids.add(hA.deps.pid);
    const trig = seamTrigger(hA.deps, k, () => {
      hB = makeDeps(f.env, { driver: f.driver, maxPolls: 6, onPoll: reportRelaunched });
      bPromise = runCli(L, relaunchArgv(f.env), hB.deps);
      return bPromise;
    });
    hA.clock.onPoll = (n) => {
      if (n === 1) {
        laneReport(f.env, T2);
        trig.arm();
      } else reportRelaunched();
    };
    const rA = await runCli(L, [f.env.manifest], trig.deps);
    if (trig.fired() === undefined) break; // A finished before its k-th seam call: every point was tried
    const rB = await bPromise;
    const label = `B inside A's seam call #${k}`;
    const pidA = hA.deps.pid;
    assert.equal(rA.code, 0, `${label}: run A ends normally\n${show(hA)}`);
    assert.equal(rB.code, 0, `${label}: B exits 0 (queued, or a direct run once A released the lock)\nB ${show(hB)}`);
    const queued = hB.out.includes(QUEUED(RELAUNCH_FLAG(T1), pidA));
    const wins = f.driver.of(T1);
    assert.equal(wins.length, 2, `${label}: t1 relaunched exactly once\nA ${show(hA)}\nB ${show(hB)}`);
    const line = RELAUNCHED(T1, wins[1].id, 1);
    if (queued) assert.ok(hA.out.includes(line), `${label}: B was queued, so A handled it\nA ${show(hA)}\nB ${show(hB)}`);
    else assert.ok(hB.out.includes(line), `${label}: B was not queued, so it relaunched directly\nA ${show(hA)}\nB ${show(hB)}`);
    assert.ok(t1Reported && laneStatus(f.env, T1) === "finished", `${label}: the relaunched lane was polled until it reported`);
    assert.deepEqual(requestFiles(f.env), [], `${label}: no request file is left`);
    assert.equal(fs.existsSync(f.env.lockPath), false, `${label}: the lock is released`);
  }
  assert.ok(k <= CAP, `the exit path has fewer than ${CAP} seam calls`);
  assert.ok(k > 2, `the exit window had seam calls to try (${k - 1})`);
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — with no run active nothing changes
// ---------------------------------------------------------------------------------------------------------------

test("S5: with no run holding the lock (none, or a stale lock of this manifest whose pid is dead) --relaunch and --resume-ruled run directly as before — no queued line, no request file, the lock released at exit", async () => {
  // WHY: the queue exists only for a live run; without one the flags must keep today's direct behaviour, and a dead
  // run's lock (even one recording this manifest) must not swallow a request nobody will handle.
  const L = await loadLaunch();
  for (const [label, kind, argvOf, outLine] of [
    ["--relaunch", "relaunch", relaunchArgv, (id) => RELAUNCHED(T1, id, 1)],
    ["--resume-ruled", "resume", resumeArgv, (id) => RULED(T1, id, "T1", 2)],
  ]) {
    for (const stale of [false, true]) {
      const f = await twoLanes(L, { kind });
      const what = `${label}${stale ? " over a stale lock" : ""}`;
      if (stale) {
        alivePids.delete(577999);
        fs.writeFileSync(f.env.lockPath, JSON.stringify({ pid: 577999, startedAt: "2026-12-13T08:00:00.000Z", manifest: f.manifestAbs }));
      }
      let filesMid;
      const h = makeDeps(f.env, {
        driver: f.driver,
        maxPolls: 4,
        onPoll: (n) => {
          if (n === 1) {
            filesMid = requestFiles(f.env);
            laneReport(f.env, T1);
            laneReport(f.env, T2);
          }
        },
      });
      const r = await runCli(L, argvOf(f.env), h.deps);
      assert.deepEqual(h.err, [], `${what}: no refusal\n${show(h)}`);
      assert.equal(r.code, 0, `${what}: the direct run ends once the lanes report\n${show(h)}`);
      assert.ok(!h.out.some((l) => l.startsWith("lane-launch: queued")), `${what}: nothing queued\n${show(h)}`);
      const wins = f.driver.of(T1);
      assert.equal(wins.length, 2, `${what}: one new window`);
      assert.ok(h.out.includes(outLine(wins[1].id)), `${what}: the direct line\n${show(h)}`);
      assert.deepEqual(filesMid, [], `${what}: no request file while it runs`);
      assert.deepEqual(requestFiles(f.env), [], `${what}: no request file after`);
      assert.equal(fs.existsSync(f.env.lockPath), false, `${what}: the lock is released`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S5b — a request for another manifest is refused at once
// ---------------------------------------------------------------------------------------------------------------

test("S5b: a run holding the lock for another manifest, or an old-shape lock { pid, startedAt } with no manifest, refuses --relaunch and --resume-ruled with today's busy reason (exit 1) and writes no request", async () => {
  // WHY: the lock is per git common dir but a run handles one manifest; a request for a lane of another manifest
  // would never be handled by that run, so it is refused at once (R16). A lock from an older launcher records no
  // manifest and counts as another manifest, so it keeps meaning busy.
  const L = await loadLaunch();
  for (const [label, kind, argvOf] of [
    ["--relaunch", "relaunch", relaunchArgv],
    ["--resume-ruled", "resume", resumeArgv],
  ]) {
    for (const lockKind of ["another manifest", "old shape"]) {
      const f = await twoLanes(L, { kind });
      // Manifest B: the same lanes under another path, committed; the lock's holder runs manifest A.
      const manifestB = path.join(f.env.primary, "specs", "fanout-e577-other.md");
      fs.copyFileSync(f.env.manifest, manifestB);
      gitOk(["add", "-A"], f.env.primary);
      gitOk(["commit", "-q", "-m", "manifest B"], f.env.primary);
      alivePids.add(577577);
      const lock =
        lockKind === "old shape"
          ? { pid: 577577, startedAt: "2026-12-13T08:00:00.000Z" }
          : { pid: 577577, startedAt: "2026-12-13T08:00:00.000Z", manifest: f.manifestAbs };
      fs.writeFileSync(f.env.lockPath, JSON.stringify(lock));
      const lockSum = sha256(f.env.lockPath);
      const stateSum = statSha(f.env);
      // The old-shape lock refuses even an invocation for the run's own manifest path; another-manifest uses B.
      const argv = argvOf(f.env, lockKind === "old shape" ? f.env.manifest : manifestB);
      const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
      const r = await runCli(L, argv, h.deps);
      const what = `${label}, ${lockKind}`;
      assert.equal(r.code, 1, `${what}: exit 1\n${show(h)}`);
      assert.ok(h.err.includes(REFUSED(BUSY(577577))), `${what}: today's busy refusal\n${show(h)}`);
      assert.ok(!h.out.some((l) => l.startsWith("lane-launch: queued")), `${what}: nothing queued\n${show(h)}`);
      assert.deepEqual(requestFiles(f.env), [], `${what}: no request written`);
      assert.equal(sha256(f.env.lockPath), lockSum, `${what}: the live run's lock is left alone`);
      assert.equal(statSha(f.env), stateSum, `${what}: the launch state is not written`);
      assert.equal(f.driver.opens.length, 1, `${what}: no window opened`);
      assert.deepEqual(f.driver.closes, [], `${what}: no window force-closed`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// Ticket context (no scenario): plain runs and --close-finished are not queued
// ---------------------------------------------------------------------------------------------------------------

test("E577 context: a plain run and a --close-finished run while a run of the same manifest holds the lock stay refused busy and queue nothing", async () => {
  // WHY: only --relaunch and --resume-ruled are queued (ticket Out of scope); two plain runs would both start lanes.
  const L = await loadLaunch();
  const f = await twoLanes(L);
  alivePids.add(577578);
  fs.writeFileSync(f.env.lockPath, JSON.stringify({ pid: 577578, startedAt: "2026-12-13T08:00:00.000Z", manifest: f.manifestAbs }));
  for (const argv of [[f.env.manifest], [f.env.manifest, "--close-finished"]]) {
    const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
    const r = await runCli(L, argv, h.deps);
    const what = argv.length === 1 ? "plain run" : "--close-finished";
    assert.equal(r.code, 1, `${what}: exit 1\n${show(h)}`);
    assert.ok(h.err.includes(REFUSED(BUSY(577578))), `${what}: busy\n${show(h)}`);
    assert.deepEqual(requestFiles(f.env), [], `${what}: nothing queued`);
  }
});
