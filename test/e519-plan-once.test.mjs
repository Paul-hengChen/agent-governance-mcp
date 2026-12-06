// Coded by @qa-engineer
// Tests (T-E519-01) for docs/tickets/E519.md S1 and S3 (specs/e519-plan-once.md; rulings R4, R10 in
// docs/discussions/2026-12-06-wave8-followups.md).
// WHY: a `wave-done` run that starts at the integrator-open step with every fact met computes the after-wave plan
// to decide whether to hand over. When no later wave opens, the run goes on and, before this change, computed the
// same plan again after close-finished, with no fetch in between, so the second computation re-read the same
// target-branch manifest and finish records. The contract is that the plan is computed once on this path: the
// manifest is read from the target branch exactly twice (once to check the report's manifest, once by the plan;
// R10 keeps those two reads separate), the finish-record root `.current/history/` is listed once, and the output
// stays byte-identical to what test/e515-handover.test.mjs S4 pins.
// Observed only through the public seam: runConductorCli with a ConductorDeps whose `git` runner wraps the real
// one and records every call (the e466 harness's real-git primary + bare origin).
// S2 is a command scenario (the ticket's existing suites); it has no test here.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, dump, readState, sendWaveDone, gitOk, OUT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const TARGET = "main";

/** `open --manifest <manifest> --wave 1` on a fresh driver; the driver and the integrator window id. */
async function openWave1(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h), 0, dump(h));
  return { driver: h.driver, id: h.driver.opens.at(-1).id };
}

/** Replaces `h.deps.git` with a runner that delegates to the real one and records each call's args. */
function countGit(h) {
  const calls = [];
  const real = h.deps.git;
  h.deps.git = (args, cwd) => {
    calls.push([...args]);
    return real(args, cwd);
  };
  return calls;
}

/** `git cat-file blob origin/<target>:<manifest>` calls: the target-branch manifest reads. */
const manifestReads = (calls, env) =>
  calls.filter((a) => a[0] === "cat-file" && a.includes(`origin/${TARGET}:${env.manifestKey}`));

/** `git ls-tree ... origin/<target> -- .current/history/` calls whose path argument is exactly the root. */
const historyRootListings = (calls) =>
  calls.filter((a) => a[0] === "ls-tree" && a.includes(`origin/${TARGET}`) && a.at(-1) === ".current/history/");

test("S1: the last wave computes the plan once — a met wave-done at integrator-open with no later wave reads the manifest from the target branch exactly twice; output is closed integrator then all waves done", async () => {
  const C = await loadConductor();
  const env = makeEnv({ waves: 1 });
  const { driver, id } = await openWave1(C, env);
  sendWaveDone(env, { wave: 1, pr: 1 });
  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const calls = countGit(h);

  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));

  assert.deepEqual(h.out, [OUT.closed(id), OUT.allDone(env.manifestKey)], `output exactly as before\n${dump(h)}`);
  assert.equal(readState(env).step, "done", "the run still ends at step done");
  const reads = manifestReads(calls, env);
  assert.equal(
    reads.length,
    2,
    `manifest read from origin/${TARGET} exactly twice (report check + one plan), got ${reads.length}:\n${reads.map((a) => a.join(" ")).join("\n")}`,
  );
});

test("S3: every later wave skipped lists the finish records once — a met wave-done at integrator-open whose later wave is fully finish-recorded lists .current/history/ on the target once and reads the manifest twice; output is closed integrator, wave 2 skipped, all waves done", async () => {
  const C = await loadConductor();
  const env = makeEnv(); // two waves: t1 (1), t2 (2, after t1)
  const { driver, id } = await openWave1(C, env);
  // Lane t2's finish record lands on origin/main, so wave 2 is skipped and no integrator opens.
  const rec = path.join(env.primary, ".current", "history", "2026-11", "t2");
  fs.mkdirSync(rec, { recursive: true });
  fs.writeFileSync(path.join(rec, "handoff.md"), "# t2 finished\n");
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "t2 finish record"], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);
  sendWaveDone(env, { wave: 1, pr: 3 });
  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const calls = countGit(h);
  const opensBefore = driver.opens.length;

  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));

  assert.deepEqual(
    h.out,
    [OUT.closed(id), "wave 2 skipped — every lane has a finish record", OUT.allDone(env.manifestKey)],
    `output exactly as before\n${dump(h)}`,
  );
  assert.equal(driver.opens.length, opensBefore, "no window opened");
  assert.equal(readState(env).step, "done", "the run still ends at step done");
  const listings = historyRootListings(calls);
  assert.equal(
    listings.length,
    1,
    `git ls-tree on exactly .current/history/ (origin/${TARGET}) runs once, got ${listings.length}:\n${listings.map((a) => a.join(" ")).join("\n")}`,
  );
  const reads = manifestReads(calls, env);
  assert.equal(reads.length, 2, `manifest read from origin/${TARGET} exactly twice, got ${reads.length}`);
});
