// Coded by @qa-engineer
// Tests (T-E583-01) for docs/tickets/E583.md S1–S5: the launcher's request queue survives a run that throws, crash
// leftovers of request writers are cleaned, a request older than the run is announced, and a lock with no pid yet is
// held while young (10 s by the injected clock) and stale only after. Seams: test/fixtures/e443b/harness.mjs.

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
/** The fake clock's start (test/fixtures/e443b/harness.mjs FakeClock): every invocation's `now` before it sleeps. */
const CLOCK_START = Date.parse("2026-11-27T09:00:00.000Z");

// Copy / Strings (ticket and spec, verbatim; e550 / e552 / e577 strings reused).
const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const BUSY = (pid) => `another lane-launch run is active (pid ${pid}); stop it first`;
const QUEUED = (flag, pid) =>
  `lane-launch: queued ${flag} for the running lane-launch run (pid ${pid}); it handles the request on its next poll`;
const RELAUNCHED = (lane, id, seq) => `relaunched ${lane} — window ${id} (send-back to-lane#${seq})`;
const QUEUED_BEFORE_RUN = (iso) => `lane-launch: handling a request queued at ${iso}, before this run started`;
const QUEUED_BEFORE_RUN_PREFIX = "lane-launch: handling a request queued at ";

const ZERO_SIGNALS = { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 };

/** Thrown by a poll hook: an error of the run itself, not the fake clock's poll cap (StopRun). */
class RunBoom extends Error {
  constructor(why) {
    super(why);
    this.name = "RunBoom";
  }
}

function toLane(env, lane, { seq, type, re, body = "CI run is red: test/x.test.mjs fails; fix and report again." }) {
  const file = path.join(env.mailbox, lane, "to-lane.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(
    file,
    ["--- msg", `seq: ${seq}`, "from: integrator", `type: ${type}`, `re: ${re}`, "time: 2026-12-13T10:00:00Z", "---", body, ""].join("\n"),
  );
}

/**
 * The E577 fixture (test/e577-launcher-request-queue.test.mjs `twoLanes`, relaunch kind): lane `t1` finished in a
 * previous run with its old window still shown, its final report answered with a reply, so a direct `--relaunch t1`
 * is accepted; lane `t2` has no record, so a plain run starts it and polls it.
 */
async function twoLanes(L) {
  const env = makeEnv({
    lanes: [
      { lane: T1, tickets: ["T1"], wave: 1 },
      { lane: T2, tickets: ["T2"], wave: 1 },
    ],
  });
  const recordedBase = gitOk(["rev-parse", "HEAD"], env.primary);
  const wt = env.worktree(T1);
  gitOk(["worktree", "add", "-q", "-b", branchOf(T1), wt, env.baseSha], env.primary);
  setTicketStatus(env, T1, "T1", "done");
  progressReport(env, T1, 5); // to-integrator#1
  laneReport(env, T1); // to-integrator#2: the final report
  toLane(env, T1, { seq: 1, type: "reply", re: "to-integrator#2" });
  const driver = new FakeDriver();
  const oldId = await driver.open(L.launchCommand(wt, T1));
  writeJson(env.statePath, {
    version: 1,
    manifests: {
      [env.manifestKey]: {
        lanes: {
          [T1]: {
            status: "finished",
            wave: 1,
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

const relaunchArgv = (env) => [env.manifest, "--relaunch", T1];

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

const readLock = (env) => {
  try {
    return JSON.parse(fs.readFileSync(env.lockPath, "utf8"));
  } catch {
    return undefined;
  }
};
const show = (h) => `out:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`;
const pad16 = (ms) => String(ms).padStart(16, "0");
const listDir = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

// ---------------------------------------------------------------------------------------------------------------
// S1 — a run that throws still handles the queued requests
// ---------------------------------------------------------------------------------------------------------------

test("S1 — A run that throws still handles the queued requests: after releasing the lock it re-takes it, relaunches the queued lane once as a direct --relaunch would, and ends with the original error; a later error is printed to stderr and dropped", async () => {
  // WHY: the second invocation already told the integrator "queued" and exited 0; if the running run's error skipped
  // the look at the queue after its release, the request would wait for some later run of the manifest. The
  // original error must still leave runLaneLaunch (a crash is not hidden), and an error while handling the queue
  // must not replace it.
  const L = await loadLaunch();
  for (const secondError of [false, true]) {
    const what = secondError ? "a second error while handling the queue" : "one error";
    const f = await twoLanes(L);
    const boom = new RunBoom("e583 S1: the poll failed");
    const boom2 = new RunBoom("e583 S1: the queue handling failed too");
    let b;
    let lockWhileHandling;
    const hA = makeDeps(f.env, {
      driver: f.driver,
      maxPolls: 8,
      onPoll: async (n) => {
        if (n === 1) {
          const hB = makeDeps(f.env, { driver: new FakeDriver(), maxPolls: 2 });
          b = { hB, r: await runCli(L, relaunchArgv(f.env), hB.deps) };
          throw boom; // inside the hook, after the request is queued (the poll cap throws before the hook)
        }
        if (f.driver.of(T1).length === 2) {
          lockWhileHandling ??= readLock(f.env);
          if (secondError) throw boom2;
          laneReport(f.env, T1); // the relaunched session reports again
          laneReport(f.env, T2);
        }
      },
    });
    alivePids.add(hA.deps.pid);
    let thrown;
    try {
      await runCli(L, [f.env.manifest], hA.deps);
    } catch (e) {
      thrown = e;
    }

    assert.ok(b, `${what}: run A polled\n${show(hA)}`);
    assert.equal(b.r.code, 0, `${what}: the second invocation was queued\n${show(b.hB)}`);
    assert.deepEqual(b.hB.out, [QUEUED(`--relaunch ${T1}`, hA.deps.pid)], `${what}: queued line\n${show(b.hB)}`);
    assert.equal(thrown, boom, `${what}: runLaneLaunch ends with the original error (got ${thrown})\n${show(hA)}`);
    const wins = f.driver.of(T1);
    assert.equal(wins.length, 2, `${what}: the queued relaunch was handled exactly once after the error\n${show(hA)}`);
    assert.equal(wins[0].exists, false, `${what}: the old window is closed, as a direct relaunch does`);
    assert.equal(wins[1].command, L.launchCommand(f.wt, T1), `${what}: the new window opens in the lane's worktree`);
    assert.equal(
      hA.out.filter((l) => l === RELAUNCHED(T1, wins[1].id, 1)).length,
      1,
      `${what}: the relaunched line, once\n${show(hA)}`,
    );
    assert.deepEqual(laneRecord(f.env, T1).relaunch, { toLane: 1, report: 2 }, `${what}: the direct relaunch's record`);
    assert.equal(lockWhileHandling?.pid, hA.deps.pid, `${what}: the run took the lock again before handling the request`);
    if (secondError) {
      assert.ok(hA.err.some((l) => l.includes(boom2.message)), `${what}: the later error is printed to stderr\n${show(hA)}`);
    }
    assert.deepEqual(requestFiles(f.env), [], `${what}: no request file is left`);
    assert.equal(fs.existsSync(f.env.lockPath), false, `${what}: the lock is released`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — a dead writer's temp file is removed at start
// ---------------------------------------------------------------------------------------------------------------

test("S2 — A dead writer's temp file is removed at start: a run that takes the lock removes the request temp file whose name carries a dead pid and keeps the live writer's and the one with no pid", async () => {
  // WHY: a writer that crashed between its temp write and its rename leaves `.<name>.tmp`, which the queue never
  // reads and nothing else removes. Only a dead writer's file is debris: a live writer may be about to rename its own,
  // and a file whose name does not carry a pid cannot be judged, so both stay.
  const L = await loadLaunch();
  const f = await twoLanes(L);
  const dir = L.launchRequestDir(f.env.gitCommonDir);
  fs.mkdirSync(dir, { recursive: true });
  const deadPid = 583901;
  const livePid = 583902;
  alivePids.delete(deadPid);
  alivePids.add(livePid);
  const body = JSON.stringify({ manifest: "/elsewhere/specs/fanout-other.md", relaunch: T1 }) + "\n";
  const dead = `.${pad16(CLOCK_START - 3_600_000)}-${deadPid}-0.json.tmp`;
  const live = `.${pad16(CLOCK_START - 1_000)}-${livePid}-0.json.tmp`;
  const noPid = ".leftover.json.tmp";
  for (const n of [dead, live, noPid]) fs.writeFileSync(path.join(dir, n), body);

  let atPoll1;
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) {
        atPoll1 = { files: listDir(dir), lockPid: readLock(f.env)?.pid };
        laneReport(f.env, T2);
      }
    },
  });
  alivePids.add(h.deps.pid);
  const r = await runCli(L, [f.env.manifest], h.deps);

  assert.ok(atPoll1, `the run polled\n${show(h)}`);
  assert.equal(atPoll1.lockPid, h.deps.pid, "the run holds the lock");
  assert.ok(!atPoll1.files.includes(dead), `the dead writer's temp file is gone once the run holds the lock: ${JSON.stringify(atPoll1.files)}`);
  assert.ok(atPoll1.files.includes(live), `the live writer's temp file stays: ${JSON.stringify(atPoll1.files)}`);
  assert.ok(atPoll1.files.includes(noPid), `the temp file with no pid stays: ${JSON.stringify(atPoll1.files)}`);
  assert.equal(r.code, 0, show(h));
  assert.deepEqual(listDir(dir), [live, noPid].sort(), "after the run, only the live writer's and the no-pid file remain");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — a request older than the run is handled with a note
// ---------------------------------------------------------------------------------------------------------------

test("S3 — A request older than the run is handled with a note: a request whose time is before the run's start is announced on stdout with its ISO time, then handled as a direct --relaunch; one written at the run's start time gets no note", async () => {
  // WHY: a request left over from a run that crashed is picked up by the next run of the manifest; acting on it
  // silently would surprise the integrator, so the run says when it was queued. A request from the run's own
  // lifetime (time not before its start) is ordinary and stays quiet.
  const L = await loadLaunch();
  for (const [label, at, noted] of [
    ["one minute before the run started", CLOCK_START - 60_000, true],
    ["at the run's start time", CLOCK_START, false],
  ]) {
    const f = await twoLanes(L);
    const dir = L.launchRequestDir(f.env.gitCommonDir);
    L.writeLaunchRequest(dir, { manifest: f.manifestAbs, relaunch: T1 }, at, 583903);
    const h = makeDeps(f.env, {
      driver: f.driver,
      maxPolls: 6,
      onPoll: () => {
        if (f.driver.of(T1).length === 2) {
          laneReport(f.env, T1);
          laneReport(f.env, T2);
        }
      },
    });
    alivePids.add(h.deps.pid);
    const r = await runCli(L, [f.env.manifest], h.deps);

    assert.equal(r.code, 0, `${label}: the run ends\n${show(h)}`);
    const wins = f.driver.of(T1);
    assert.equal(wins.length, 2, `${label}: the request was handled as a direct relaunch\n${show(h)}`);
    const relaunchedAt = h.out.indexOf(RELAUNCHED(T1, wins[1].id, 1));
    assert.ok(relaunchedAt >= 0, `${label}: the relaunched line\n${show(h)}`);
    assert.deepEqual(laneRecord(f.env, T1).relaunch, { toLane: 1, report: 2 }, `${label}: the direct relaunch's record`);
    const notes = h.out.filter((l) => l.startsWith(QUEUED_BEFORE_RUN_PREFIX));
    if (noted) {
      const line = QUEUED_BEFORE_RUN(new Date(at).toISOString());
      assert.deepEqual(notes, [line], `${label}: the note, once, with the request's time\n${show(h)}`);
      assert.ok(h.out.indexOf(line) < relaunchedAt, `${label}: the note comes before the request is handled\n${show(h)}`);
      assert.ok(!h.err.some((l) => l.startsWith(QUEUED_BEFORE_RUN_PREFIX)), `${label}: the note is on stdout`);
    } else {
      assert.deepEqual(notes, [], `${label}: no note\n${show(h)}`);
    }
    assert.deepEqual(requestFiles(f.env), [], `${label}: no request file is left`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — a just-created lock with no pid is held
// ---------------------------------------------------------------------------------------------------------------

/** A lock file with no readable pid (created, not yet written) whose mtime is `ageMs` before the clock's start. */
function noPidLock(env, ageMs) {
  fs.writeFileSync(env.lockPath, "");
  const t = new Date(CLOCK_START - ageMs);
  fs.utimesSync(env.lockPath, t, t);
}

test("S4 — A just-created lock with no pid is held: with its mtime 5 s (and exactly 10 s) before the injected now, a plain run and a --relaunch leave the file, print the busy refusal with pid -1, exit 1 and queue nothing", async () => {
  // WHY: between a run's exclusive create of the lock and its write of the pid, the file has no pid; a second
  // invocation that removed it would delete a live run's lock and two runs would drive the same lanes. Age is
  // measured by the injected clock, so the refusal is the ordinary busy one and no request is queued for a holder
  // whose manifest is unknown.
  const L = await loadLaunch();
  for (const ageMs of [5_000, 10_000]) {
    for (const [label, argvOf] of [
      ["plain run", (env) => [env.manifest]],
      ["--relaunch", relaunchArgv],
    ]) {
      const what = `${label}, lock ${ageMs / 1000} s old`;
      const f = await twoLanes(L);
      noPidLock(f.env, ageMs);
      const opensBefore = f.driver.opens.length;
      const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
      const r = await runCli(L, argvOf(f.env), h.deps);
      assert.equal(r.code, 1, `${what}: exit 1\n${show(h)}`);
      assert.ok(h.err.includes(REFUSED(BUSY(-1))), `${what}: the busy refusal with pid -1\n${show(h)}`);
      assert.ok(!h.out.some((l) => l.startsWith("lane-launch: queued")), `${what}: nothing queued\n${show(h)}`);
      assert.ok(fs.existsSync(f.env.lockPath), `${what}: the lock file is not removed`);
      assert.equal(fs.readFileSync(f.env.lockPath, "utf8"), "", `${what}: the lock file is left as it was`);
      assert.deepEqual(requestFiles(f.env), [], `${what}: no request written`);
      assert.equal(f.driver.opens.length, opensBefore, `${what}: no window opened`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — an old lock with no pid is stale
// ---------------------------------------------------------------------------------------------------------------

test("S5 — An old lock with no pid is stale: with its mtime 15 s before the injected now, an invocation removes the file and takes the lock", async () => {
  // WHY: a run that died between its create and its pid write leaves a pid-less lock forever; past the 10 s window
  // it cannot be a live run's fresh lock, so it must not block every later run.
  const L = await loadLaunch();
  const f = await twoLanes(L);
  noPidLock(f.env, 15_000);
  let lockAtPoll1;
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 4,
    onPoll: (n) => {
      if (n === 1) {
        lockAtPoll1 = readLock(f.env);
        laneReport(f.env, T2);
      }
    },
  });
  alivePids.add(h.deps.pid);
  const r = await runCli(L, [f.env.manifest], h.deps);
  assert.ok(!h.err.some((l) => l.includes("another lane-launch run is active")), `no busy refusal\n${show(h)}`);
  assert.equal(lockAtPoll1?.pid, h.deps.pid, `the run removed the stale file and holds the lock\n${show(h)}`);
  assert.equal(r.code, 0, show(h));
  assert.equal(fs.existsSync(f.env.lockPath), false, "the lock is released at exit");
});
