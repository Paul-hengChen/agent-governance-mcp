import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  loadConductor, makeLanesEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, gitOk, git, handOver,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, launchStatePath, laneWorktree, writeLaunchRecords, writeWorktreeTicket,
  writeFinishRecord, pushFinishRecords,
} from "./fixtures/e466/harness.mjs";
import { branchOf } from "./fixtures/e443b/harness.mjs";

after(cleanup);

const AWAITING_VERIFICATION = "stopped — awaiting manual verification";
const PR_OPEN = { config: { waveDoneAt: "pr-open" } };
const lane = (id, wave, deps = [], rest = {}) => ({ lane: id, tickets: [id.toUpperCase()], wave, deps, ...rest });
const human = (l) => ({ ...l, approval: "human" });
const noWaveCanOpen = (manifest, waiting) =>
  `no wave can open — ${manifest}; waiting: ${waiting.map(([l, why]) => `${l} (${why})`).join(", ")}`;
const isSkippedLine = (l) => / skipped — every lane has a finish record$/.test(l);
const onTarget = (env, name) =>
  git(["cat-file", "-e", `refs/heads/main:.current/history/2026-11/${name}/handoff.md`], `${env.dir}/origin.git`).status === 0;

function finishedByLauncher(env, id, wave, status = "done") {
  writeLaunchRecords(env, { [id]: wave });
  writeWorktreeTicket(env, id, id.toUpperCase(), status);
}

async function openWave(C, env, wave) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  return { driver: h.driver, id: h.driver.opens.at(-1).id };
}

async function assertNextIntegrator(C, env, { reported, next, pr = "MERGED" }) {
  const { driver, id } = await openWave(C, env, reported);
  sendWaveDone(env, { wave: reported, pr: 42 });
  const h = makeDeps({ driver, answers: { pr } });
  const { s } = await handOver(C, env, h, { wave: reported });
  assert.equal(driver.win(id).exists, false, `the integrator of wave ${reported} is closed\n${dump(h)}`);
  assert.equal(driver.opens.length, 3, `after the reported wave's integrator: the fresh conductor, then one integrator\n${dump(s)}`);
  const opened = driver.opens.at(-1).id;
  assert.deepEqual(
    driver.win(opened).writes, sent(INTEGRATOR_SLASH, takeoverLine(env.manifestKey, next)), `wave ${next}'s integrator is opened\n${dump(s)}`,
  );
  assert.ok(s.out.includes(OUT.opened(next, opened)), dump(s));
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step], [next, opened, "integrator-open"]);
  return { h, s };
}

test("S6: after wave 1 with its ticket stopped, wave-done passes over wave 2, whose lanes all depend on it or wait for the human, and the integrator opened next is wave 3's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), human(lane("t3", 2)), lane("t4", 3)], { approval: true });
  finishedByLauncher(env, "t1", 1, "stopped — which port should the server use?");

  const { h, s } = await assertNextIntegrator(C, env, { reported: 1, next: 3 });
  assert.deepEqual([...h.out, ...s.out].filter(isSkippedLine), [], "a wave passed over because its lanes are held has no finish records to report");
});

test("S7: after wave 3, wave-done goes back for the wave-2 lane that never started and whose dependency has merged since, and the integrator opened next is wave 2's, not wave 4's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t0", 1), lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3, ["t1"]), lane("t4", 4)]);
  finishedByLauncher(env, "t1", 1);
  finishedByLauncher(env, "t3", 3);
  pushFinishRecords(env, ["t1"]);

  await assertNextIntegrator(C, env, { reported: 3, next: 2 });
});

test("S8: when no lane can start after the reported wave and lanes are stopped or held, wave-done prints the no wave can open line naming each such lane and why, does not print all waves done, opens no window and leaves the run at step done", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([
    lane("t0", 1),
    lane("t1", 1, [], { tickets: ["T1", "T1B", "T1C"] }),
    lane("t2", 2, ["t0"]),
    lane("t3", 2, ["t0"]),
    lane("t4", 3, ["t0", "t1"]),
    human(lane("t5", 3)),
    human(lane("t6", 4, ["t0", "t1", "t4"])),
  ], { approval: true });
  finishedByLauncher(env, "t0", 1);
  pushFinishRecords(env, ["t0"]);
  writeLaunchRecords(env, { t1: 1, t2: 2 });
  writeWorktreeTicket(env, "t1", "T1", "stopped — which port should the server use?");
  writeWorktreeTicket(env, "t1", "T1B", "done");
  writeWorktreeTicket(env, "t1", "T1C", "stopped — waiting on T1");
  writeWorktreeTicket(env, "t2", "T2", "done");
  gitOk(["branch", branchOf("t3")], env.primary);

  const { driver, id } = await openWave(C, env, 2);
  sendWaveDone(env, { wave: 2, pr: 42 });
  const h = makeDeps({ driver });
  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));
  assert.deepEqual(h.err, [], dump(h));
  assert.equal(driver.win(id).exists, false, "the reported wave's integrator is closed");
  assert.equal(driver.opens.length, 1, `no window opened\n${dump(h)}`);
  assert.equal(h.calls.closeFinished.length, 1, "the finished lane windows are closed, as after a last wave");
  assert.ok(!h.out.includes(OUT.allDone(env.manifestKey)), `the run is not called finished\n${dump(h)}`);
  assert.equal(h.out.at(-1), noWaveCanOpen(env.manifestKey, [
    ["t1", "T1 stopped — which port should the server use?; T1C stopped — waiting on T1"],
    ["t4", "depends on t1"],
    ["t5", "approval is human"],
    ["t6", "approval is human; depends on t1; depends on t4"],
  ]), dump(h));
  assert.equal(readState(env).step, "done");
});

test("S9: under pr-open with wave 1's pull request open and no finish record of its lane on the target branch, wave-done does not open wave 1 again and the integrator opened next is wave 2's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3)], PR_OPEN);
  finishedByLauncher(env, "t1", 1);
  gitOk(["branch", branchOf("t1")], env.primary);
  assert.equal(onTarget(env, "t1"), false, "precondition: no finish record on the target branch");

  await assertNextIntegrator(C, env, { reported: 1, next: 2, pr: "OPEN" });
});

test("S12: under pr-open after going back to wave 2, wave-done does not open wave 3 again, whose lanes are finished with their worktrees removed and have no finish record on the target branch, and the integrator opened next is wave 4's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3), lane("t5", 3, ["t1"]), lane("t4", 4)], PR_OPEN);
  finishedByLauncher(env, "t1", 1);
  pushFinishRecords(env, ["t1"]);
  finishedByLauncher(env, "t2", 2);
  writeLaunchRecords(env, { t3: 3, t5: 3 });
  for (const id of ["t3", "t5"]) {
    assert.equal(fs.existsSync(laneWorktree(env, id)), false, `precondition: ${id}'s worktree is gone`);
    assert.equal(onTarget(env, id), false, `precondition: no finish record of ${id} on the target branch`);
  }

  const { h, s } = await assertNextIntegrator(C, env, { reported: 2, next: 4, pr: "OPEN" });
  assert.deepEqual([...h.out, ...s.out].filter(isSkippedLine), [], "without a finish record on the target branch wave 3 is not reported as skipped");
});

test("S13: under pr-open a human-approval lane of wave 1 that a person opened by hand and that has a finish record in the primary checkout, none on the target branch and no launch record holds nothing back, and the integrator opened next is wave 2's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([human(lane("t1", 1)), lane("t2", 2, ["t1"]), lane("t3", 3)], { approval: true, ...PR_OPEN });
  writeFinishRecord(env.primary, "t1");
  assert.equal(onTarget(env, "t1"), false, "precondition: no finish record on the target branch");
  assert.equal(fs.existsSync(launchStatePath(env)), false, "precondition: no launch record");

  await assertNextIntegrator(C, env, { reported: 1, next: 2, pr: "OPEN" });
});

test("S14: when the launch record file does not parse, wave-done refuses with the reader's error, exits 1, and leaves the integrator open and the run's state file as it is", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"])]);
  const { driver, id } = await openWave(C, env, 1);
  const writes = driver.win(id).writes.length;
  fs.writeFileSync(launchStatePath(env), "{ not json\n");
  sendWaveDone(env, { wave: 1, pr: 42 });
  const before = fs.readFileSync(env.statePath, "utf8");

  const h = makeDeps({ driver });
  assert.equal(await cli(C, env, ["wave-done"], h), 1, dump(h));
  assert.deepEqual(h.err, [OUT.refused(`the launch state ${launchStatePath(env)} does not parse; move it aside`)], dump(h));
  assert.equal(driver.win(id).exists, true, "the integrator's window stays open");
  assert.deepEqual(driver.win(id).writes.slice(writes), [], `no ${EXIT} is sent to it`);
  assert.equal(driver.opens.length, 1, "no window opened");
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished run");
  assert.equal(fs.readFileSync(env.statePath, "utf8"), before, "the state file is untouched");
});

test("S17: when two wave-2 lanes depend on each other and one of them also on a stopped wave-1 lane, wave-done after wave 1 ends, holds both, and the integrator opened next is wave 3's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t3", "t1"]), lane("t3", 2, ["t2"]), lane("t4", 3)]);
  finishedByLauncher(env, "t1", 1, "stopped — which port should the server use?");

  await assertNextIntegrator(C, env, { reported: 1, next: 3 });
});

test("S20: with wave 1's lane finished on the target branch while its worktree ticket still reads stopped — awaiting manual verification, the integrator opened next is wave 2's, whose lane depends on it", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3)]);
  finishedByLauncher(env, "t1", 1, AWAITING_VERIFICATION);
  pushFinishRecords(env, ["t1"]);

  await assertNextIntegrator(C, env, { reported: 1, next: 2 });
});

test("S21: under pr-open with wave 1's lane stopped and its worktree still there, its wave-2 dependent stays held and the integrator opened next is wave 3's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3)], PR_OPEN);
  finishedByLauncher(env, "t1", 1, AWAITING_VERIFICATION);

  await assertNextIntegrator(C, env, { reported: 1, next: 3, pr: "OPEN" });
});

test("S22: with wave 1's lane running again while its ticket still reads stopped, it does not hold its wave-2 dependent and the integrator opened next is wave 2's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3)]);
  writeLaunchRecords(env, { t1: 1 }, { status: "running" });
  writeWorktreeTicket(env, "t1", "T1", "stopped — which port should the server use?");

  await assertNextIntegrator(C, env, { reported: 1, next: 2 });
});

test("S25: under pr-open a stopped lane with a finish record, named after its branch, in the primary checkout and none on the target branch counts as merged, and the integrator opened next is wave 2's, whose lane depends on it", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1, [], { branch: "feat/e901-fix" }), lane("t2", 2, ["t1"]), lane("t3", 3)], PR_OPEN);
  finishedByLauncher(env, "t1", 1, AWAITING_VERIFICATION);
  writeFinishRecord(env.primary, "e901");
  assert.equal(onTarget(env, "e901"), false, "precondition: no finish record on the target branch");

  await assertNextIntegrator(C, env, { reported: 1, next: 2, pr: "OPEN" });
});

test("S26: under waveDoneAt merged a wave-2 lane whose launch record is finished and whose worktree is gone, with no finish record on the target branch, is not finished yet, and the integrator opened next is wave 2's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2), lane("t3", 3)]);
  writeLaunchRecords(env, { t1: 1, t2: 2 });
  assert.equal(fs.existsSync(laneWorktree(env, "t2")), false, "precondition: t2's worktree is gone");

  await assertNextIntegrator(C, env, { reported: 1, next: 2 });
});

test("S27: under pr-open a wave-2 lane whose window is gone before it finished and whose worktree is gone is not finished, and the integrator opened next is wave 2's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2), lane("t3", 3)], PR_OPEN);
  finishedByLauncher(env, "t1", 1);
  writeLaunchRecords(env, { t2: 2 }, { status: "window-gone" });
  assert.equal(fs.existsSync(laneWorktree(env, "t2")), false, "precondition: t2's worktree is gone");

  await assertNextIntegrator(C, env, { reported: 1, next: 2, pr: "OPEN" });
});

test("S28: a launch record that another manifest has for a lane of the same name does not count, so after wave 3 the wave-2 lane that this manifest never started is gone back for", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3), lane("t4", 4)]);
  finishedByLauncher(env, "t1", 1);
  finishedByLauncher(env, "t3", 3);
  pushFinishRecords(env, ["t1"]);
  writeLaunchRecords(env, { t2: 1 }, { manifestKey: "specs/fanout-another.md" });

  await assertNextIntegrator(C, env, { reported: 3, next: 2 });
});

test("S29: waveDoneAt and the ticket directory come from the config on the target branch, not from an uncommitted edit in the primary checkout, so the stopped lane's dependent stays held, the finished wave 3 is passed over and the integrator opened next is wave 4's", async () => {
  const C = await loadConductor();
  const ticketDir = "work/tickets";
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3), lane("t4", 4)], { config: { waveDoneAt: "pr-open", ticketDir } });
  writeLaunchRecords(env, { t1: 1, t3: 3 });
  writeWorktreeTicket(env, "t1", "T1", "stopped — which port should the server use?", { ticketDir });
  fs.writeFileSync(`${env.primary}/.current/.config.json`, `${JSON.stringify({ schema_version: 2 })}\n`);

  await assertNextIntegrator(C, env, { reported: 1, next: 4 });
});

test("S30: a wave-2 lane that already runs, with a launch record and a branch, is not held by its stopped dependency and keeps its wave open, and the integrator opened next is wave 2's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3)]);
  finishedByLauncher(env, "t1", 1, "stopped — which port should the server use?");
  writeLaunchRecords(env, { t2: 2 }, { status: "running" });
  gitOk(["branch", branchOf("t2")], env.primary);

  await assertNextIntegrator(C, env, { reported: 1, next: 2 });
});

test("S31: a lane of the reported wave 2 itself that never started, has a branch on origin only and whose dependency has merged since opens wave 2 again, and no wave is reported as skipped", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 2), lane("t4", 3)]);
  finishedByLauncher(env, "t1", 1);
  finishedByLauncher(env, "t3", 2);
  pushFinishRecords(env, ["t1"]);
  gitOk(["push", "-q", "origin", `main:refs/heads/${branchOf("t2")}`], env.primary);
  gitOk(["fetch", "-q", "origin", `+refs/heads/*:refs/remotes/origin/*`], env.primary);
  assert.equal(git(["show-ref", "--verify", "--quiet", `refs/remotes/origin/${branchOf("t2")}`], env.primary).status, 0, "precondition: a branch on origin");
  assert.notEqual(git(["show-ref", "--verify", "--quiet", `refs/heads/${branchOf("t2")}`], env.primary).status, 0, "precondition: no local branch");

  const { h, s } = await assertNextIntegrator(C, env, { reported: 2, next: 2 });
  assert.deepEqual([...h.out, ...s.out].filter(isSkippedLine), [], dump(s));
});

async function lastWaveDone(C, env, wave) {
  const { driver } = await openWave(C, env, wave);
  sendWaveDone(env, { wave, pr: 42 });
  const h = makeDeps({ driver });
  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));
  assert.equal(driver.opens.length, 1, `no window opened\n${dump(h)}`);
  assert.equal(readState(env).step, "done");
  return h;
}

test("S32: with a closed manifest a stopped lane and its held dependent keep nothing waiting: wave-done after the last wave ends with all waves done and prints neither a no wave can open line nor a manifest closed line", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 2)]);
  finishedByLauncher(env, "t1", 1, "stopped — which port should the server use?");
  finishedByLauncher(env, "t3", 2);
  fs.writeFileSync(env.manifest, fs.readFileSync(env.manifest, "utf8").replace(/^(mailbox: .*)$/m, "$1\n狀態：已結案"));
  gitOk(["commit", "-q", "-am", "close the manifest"], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);

  const h = await lastWaveDone(C, env, 2);
  assert.deepEqual(h.out.filter((l) => l.startsWith("no wave can open") || l.startsWith("manifest closed")), [], dump(h));
  assert.equal(h.out.at(-1), OUT.allDone(env.manifestKey), dump(h));
});

test("S33: lanes with a finish record on the target branch do not keep the run waiting, neither one whose worktree ticket still reads stopped nor a human-approval one opened by hand: wave-done after the last wave prints all waves done", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), human(lane("t3", 1)), lane("t2", 2, ["t1"])], { approval: true });
  finishedByLauncher(env, "t1", 1, AWAITING_VERIFICATION);
  finishedByLauncher(env, "t2", 2);
  pushFinishRecords(env, ["t1", "t3"]);

  const h = await lastWaveDone(C, env, 2);
  assert.equal(h.out.at(-1), OUT.allDone(env.manifestKey), dump(h));
});

test("S34: after going back to wave 2, a later wave whose only lane is stopped is passed over, and the integrator opened next is wave 4's", async () => {
  const C = await loadConductor();
  const env = makeLanesEnv([lane("t1", 1), lane("t2", 2, ["t1"]), lane("t3", 3), lane("t4", 4)]);
  finishedByLauncher(env, "t1", 1);
  pushFinishRecords(env, ["t1"]);
  finishedByLauncher(env, "t2", 2);
  finishedByLauncher(env, "t3", 3, "stopped — which port should the server use?");

  await assertNextIntegrator(C, env, { reported: 2, next: 4 });
});
