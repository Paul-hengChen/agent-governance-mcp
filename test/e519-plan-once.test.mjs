import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, dump, readState, sendWaveDone, gitOk, OUT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const TARGET = "main";

async function openWave1(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h), 0, dump(h));
  return { driver: h.driver, id: h.driver.opens.at(-1).id };
}

function countGit(h) {
  const calls = [];
  const real = h.deps.git;
  h.deps.git = (args, cwd) => {
    calls.push([...args]);
    return real(args, cwd);
  };
  return calls;
}

const manifestReads = (calls, env) =>
  calls.filter((a) => a[0] === "cat-file" && a.includes(`origin/${TARGET}:${env.manifestKey}`));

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
  const env = makeEnv();
  const { driver, id } = await openWave1(C, env);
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
