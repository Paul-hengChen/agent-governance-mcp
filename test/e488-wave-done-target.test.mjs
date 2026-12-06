// Coded by @qa-engineer
// Tests (T-E488-02) for docs/tickets/E488.md S4, S6, S7, S8 (specs/e487-conductor-target.md; Copy / Strings
// fact.target, state.target).
// WHY: wave-done decides whether to close an integrator and open the next wave. It must decide on the files the
// run's target branch holds — `origin/<target>` after a fetch (S4) — except for files git does not track, which
// only the primary checkout has: with `"artifacts": "local"` the workspace config, and so its `waveDoneAt`, lives
// there and nowhere else (S6). A wave whose manifest names another target branch merged somewhere else, so it is
// an unmet fact, reported together with every other unmet fact, and the integrator stays open (S7). A run started
// before the target existed has no `target` in its state file and must carry on exactly as before, on `main` (S8).
// Each case drives the CLI core (`runConductorCli`) over the e466 stand-in deps (real git, a bare `origin`, fake
// window driver, scripted pull-request / handoff seams). Remote files are pushed from a second clone after the
// run opened, so only a wave-done that fetches `origin/<target>` sees them. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, messages, gitOk,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, MANIFEST_REL, handOver,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

after(() => cleanup());

// Copy / Strings (docs/tickets/E488.md, verbatim).
const factTarget = (manifestTarget, runTarget) => `manifest target ${manifestTarget} differs from the run's target ${runTarget}`;
const isTargetLine = (l) => /^target \S+ \(/.test(l);
const CONFIG_REL = ".current/.config.json";

const originOf = (env) => path.join(env.dir, "origin.git");
const remoteSha = (env, branch) => gitOk(["--git-dir", originOf(env), "rev-parse", `refs/heads/${branch}`], env.dir);

/** Renames the primary's `main` to `dev`, pushes it, points origin's HEAD at it and deletes origin's `main`. */
function devOnly(env) {
  const p = env.primary;
  gitOk(["branch", "-m", "main", "dev"], p);
  gitOk(["push", "-q", "origin", "dev"], p);
  gitOk(["--git-dir", originOf(env), "symbolic-ref", "HEAD", "refs/heads/dev"], env.dir);
  gitOk(["push", "-q", "origin", "--delete", "main"], p);
}

/** Commits `change` on `branch` of origin from a second clone, so the primary's own ref is stale until it fetches. */
let clones = 0;
function moveRemote(env, branch, change) {
  const clone = path.join(env.dir, `clone-${++clones}`);
  gitOk(["clone", "-q", "--branch", branch, originOf(env), clone], env.dir);
  gitOk(["config", "user.email", "qa@example.invalid"], clone);
  gitOk(["config", "user.name", "qa"], clone);
  gitOk(["config", "commit.gpgsign", "false"], clone);
  change(clone);
  gitOk(["add", "-A"], clone);
  gitOk(["commit", "-q", "-m", `origin/${branch} moves`], clone);
  gitOk(["push", "-q", "origin", branch], clone);
}

const writeConfig = (dir, obj) =>
  fs.writeFileSync(path.join(dir, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...obj }, null, 2) + "\n");
const withTarget = (text, branch) => text.replace(/^(base: .*)$/m, `$1\ntarget: ${branch}`);
const twoWaves = (base) => manifestText({ base, lanes: [{ lane: "t1", tickets: ["T1"], wave: 1 }, { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] }] });
const writeAt = (dir, key, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, key)), { recursive: true });
  fs.writeFileSync(path.join(dir, key), text);
};

/** Starts a run with target dev through `open --record <record> --target dev`. */
async function openRecordDev(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record, "--target", "dev"], h), 0, dump(h));
  assert.equal(readState(env).target, "dev", "the run's target is dev");
  return { driver: h.driver, id: h.driver.opens.at(-1).id };
}

// ---------------------------------------------------------------------------------------------------------------
// S4 — wave-done reads from the run's target
// ---------------------------------------------------------------------------------------------------------------

test("E488 S4: in a run with target dev, wave-done accepts a reported manifest and applies waveDoneAt pr-open that exist only on origin/dev, then opens the next wave without printing a target", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  devOnly(env);
  const { driver, id: id1 } = await openRecordDev(C, env);
  const win1 = driver.win(id1);
  const openWrites = win1.writes.length;

  // After the run opened, origin/dev gains a manifest (target: dev, two waves) and waveDoneAt pr-open.
  const key = "specs/fanout-e488-dev.md";
  const base = gitOk(["rev-parse", "HEAD"], env.primary);
  moveRemote(env, "dev", (clone) => {
    writeAt(clone, key, withTarget(twoWaves(base), "dev"));
    writeConfig(clone, { waveDoneAt: "pr-open" });
  });
  assert.equal(fs.existsSync(path.join(env.primary, key)), false, "precondition: the manifest is not in the working tree");
  assert.doesNotMatch(fs.readFileSync(path.join(env.primary, CONFIG_REL), "utf8"), /pr-open/, "precondition: the working tree says merged");

  sendWaveDone(env, { wave: 1, manifest: key, pr: 42 });
  // Re-baselined for E515 S1: the met call hands over to a fresh conductor; its wave-done at wave-closed runs
  // close-finished and opens wave 2.
  const h = makeDeps({ driver, answers: { pr: "OPEN", handoff: 0 } });
  const { s } = await handOver(C, env, h);

  // pr-open applied: no unmet pull-request fact, no reply to the integrator.
  assert.ok(!h.err.some((l) => l.includes("pull request #42 is")), `no unmet pull-request fact\n${dump(h)}`);
  assert.ok(!h.err.some((l) => l.includes("not done")), dump(h));
  assert.equal(messages(env.toIntegrator).length, 0, "no reply.unmet");
  // The report's manifest accepted: wave 1 closed, wave 2 opened from origin/dev's two-wave list.
  assert.deepEqual(win1.writes.slice(openWrites), sent(EXIT), "the wave-1 integrator is closed");
  assert.equal(s.calls.closeFinished.length, 1, "one launcher close-finished run");
  assert.equal(driver.opens.length, 3, "the conductor window, then the wave-2 integrator");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(key, 2)), "wave 2 take-over line");
  assert.ok(s.out.includes(OUT.opened(2, id2)), dump(s));
  assert.deepEqual([...h.out, ...s.out].filter(isTargetLine), [], "the next-wave open of a recorded run prints no target line");
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step, st.manifest, st.target], [2, id2, "integrator-open", key, "dev"]);
  assert.equal(gitOk(["rev-parse", "refs/remotes/origin/dev"], env.primary), remoteSha(env, "dev"), "wave-done fetched origin/dev");
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "no file left in the working tree");
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — a local config is read from the primary checkout
// ---------------------------------------------------------------------------------------------------------------

test("E488 S6: with artifacts local and waveDoneAt pr-open only in the primary checkout's .current/.config.json and no config on origin/<target>, a wave-done report that passes its other checks is judged by pr-open", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const h0 = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h0), 0, dump(h0));
  const driver = h0.driver;
  const id1 = driver.opens.at(-1).id;
  const win1 = driver.win(id1);
  const openWrites = win1.writes.length;
  assert.equal(readState(env).target, "main", "the run's target is main (manifest without a target: line)");

  // origin/main has no workspace config; only the primary checkout has one, and it says artifacts local + pr-open.
  moveRemote(env, "main", (clone) => fs.rmSync(path.join(clone, CONFIG_REL)));
  writeConfig(env.primary, { artifacts: "local", waveDoneAt: "pr-open" });

  sendWaveDone(env, { wave: 1, pr: 42 });
  // Re-baselined for E515 S1: the met call hands over to a fresh conductor; its wave-done at wave-closed runs
  // close-finished and opens wave 2.
  const h = makeDeps({ driver, answers: { pr: "OPEN", handoff: 0 } });
  await handOver(C, env, h);
  assert.ok(!h.err.some((l) => l.includes("pull request #42 is")), `no unmet pull-request fact\n${dump(h)}`);
  assert.equal(messages(env.toIntegrator).length, 0, "no reply.unmet");
  assert.deepEqual(win1.writes.slice(openWrites), sent(EXIT), "the wave-1 integrator is closed");
  assert.equal(driver.opens.length, 3, "the conductor window, then the wave-2 integrator");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 2)));
  assert.match(fs.readFileSync(path.join(env.primary, CONFIG_REL), "utf8"), /"waveDoneAt": "pr-open"/, "the local config is not rewritten");
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — a manifest naming another target is an unmet fact
// ---------------------------------------------------------------------------------------------------------------

test("E488 S7: in a run with target dev, a reported manifest whose target: line reads release/2.3 is the unmet fact fact.target — the integrator stays open, the reply names it with every other unmet fact, and wave-done exits 1", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  devOnly(env);
  const { driver, id: id1 } = await openRecordDev(C, env);
  const win1 = driver.win(id1);
  const openWrites = win1.writes.length;

  const key = "specs/fanout-e488-release.md";
  const keyNoLine = "specs/fanout-e488-noline.md";
  const base = gitOk(["rev-parse", "HEAD"], env.primary);
  moveRemote(env, "dev", (clone) => {
    writeAt(clone, key, withTarget(twoWaves(base), "release/2.3"));
    writeAt(clone, keyNoLine, twoWaves(base));
  });
  const fact = factTarget("release/2.3", "dev");

  // Only the target differs (pull request merged, handoff check passes).
  sendWaveDone(env, { wave: 1, manifest: key, pr: 42 });
  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 1, dump(h));
  assert.ok(h.err.includes(OUT.unmet(1, fact)), `fact.target reported unmet\n${dump(h)}`);
  assert.equal(win1.writes.length, openWrites, "no /exit: the integrator is kept open");
  assert.equal(win1.exists, true, "the integrator window still exists");
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished run");
  assert.equal(driver.opens.length, 1, "no window opened");
  let replies = messages(env.toIntegrator);
  assert.equal(replies.length, 1, "one reply to the integrator");
  assert.equal(replies[0].body.trim(), OUT.replyUnmet(1, [fact]), "the reply names fact.target");
  let st = readState(env);
  assert.deepEqual([st.step, st.wave, st.windowId, st.target], ["integrator-open", 1, id1, "dev"], "state untouched");

  // Every unmet fact at once, fact.target first: the pull request is only open under the default merged.
  sendWaveDone(env, { wave: 1, manifest: key, pr: 42 });
  const h2 = makeDeps({ driver, answers: { pr: "OPEN", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h2), 1, dump(h2));
  const factPr = OUT.factPr(42, "OPEN", "merged", "MERGED");
  assert.ok(h2.err.includes(OUT.unmet(1, fact)), dump(h2));
  assert.ok(h2.err.includes(OUT.unmet(1, factPr)), dump(h2));
  replies = messages(env.toIntegrator);
  assert.equal(replies.length, 2);
  assert.equal(replies[1].body.trim(), OUT.replyUnmet(1, [fact, factPr]), "both facts in one reply, fact.target first");
  assert.equal(win1.writes.length, openWrites, "still kept open");

  // A manifest without a target: line reads as main, which also differs from dev.
  sendWaveDone(env, { wave: 1, manifest: keyNoLine, pr: 42 });
  const h3 = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h3), 1, dump(h3));
  assert.ok(h3.err.includes(OUT.unmet(1, factTarget("main", "dev"))), dump(h3));
  assert.equal(win1.writes.length, openWrites, "still kept open");
  st = readState(env);
  assert.deepEqual([st.step, st.windowId], ["integrator-open", id1]);
});

// ---------------------------------------------------------------------------------------------------------------
// S8 — a state file from before this change resumes on main
// ---------------------------------------------------------------------------------------------------------------

test("E488 S8: a state file without a target field at step integrator-open runs state and wave-done as before this change, on main", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  // The server's default branch is dev, which lacks the manifest: a run that re-resolved its target from the server
  // instead of reading the absent field as main would not find the manifest.
  gitOk(["push", "-q", "origin", "HEAD~1:refs/heads/dev"], env.primary);
  gitOk(["--git-dir", originOf(env), "symbolic-ref", "HEAD", "refs/heads/dev"], env.dir);

  const h0 = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h0), 0, dump(h0));
  const driver = h0.driver;
  const id1 = driver.opens.at(-1).id;
  const win1 = driver.win(id1);
  const openWrites = win1.writes.length;

  // Rewrite the state as a file written before this change: same fields, no `target`.
  const old = readState(env);
  delete old.target;
  fs.writeFileSync(env.statePath, `${JSON.stringify(old, null, 2)}\n`);
  assert.equal("target" in readState(env), false, "precondition: no target field");
  assert.equal(readState(env).step, "integrator-open");
  const bytes = fs.readFileSync(env.statePath, "utf8");

  // state: the same state line as before this change; nothing written.
  const expected = OUT.stateLine({ manifest: MANIFEST_REL, record: "—", wave: 1, window: id1, step: "integrator-open", mailbox: env.mailbox });
  const hs = makeDeps({ driver });
  assert.equal(await cli(C, env, ["state"], hs), 0, dump(hs));
  assert.deepEqual(hs.out, [expected], "state prints the unchanged state line");
  assert.deepEqual(hs.err, []);
  assert.equal(fs.readFileSync(env.statePath, "utf8"), bytes, "state does not rewrite the file");

  // wave-done: fetches origin/main (moved after the run opened) and closes / opens as before.
  moveRemote(env, "main", (clone) => fs.writeFileSync(path.join(clone, "src", "moved.ts"), "export {};\n"));
  sendWaveDone(env, { wave: 1, pr: 42 });
  // Re-baselined for E515 S1: the met call hands over to a fresh conductor; its wave-done at wave-closed runs
  // close-finished and opens wave 2.
  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const { s } = await handOver(C, env, h);
  assert.deepEqual(h.err, [], dump(h));
  assert.deepEqual(s.err, [], dump(s));
  assert.deepEqual(win1.writes.slice(openWrites), sent(EXIT), "the wave-1 integrator is closed");
  assert.equal(s.calls.closeFinished.length, 1);
  assert.equal(driver.opens.length, 3, "the conductor window, then the wave-2 integrator");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 2)));
  assert.ok(s.out.includes(OUT.opened(2, id2)), dump(s));
  assert.deepEqual([...h.out, ...s.out].filter(isTargetLine), [], "no target line: the run is recorded");
  assert.equal(gitOk(["rev-parse", "refs/remotes/origin/main"], env.primary), remoteSha(env, "main"), "wave-done fetched origin/main");
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step, st.manifest, st.version], [2, id2, "integrator-open", MANIFEST_REL, 1]);
  assert.equal(st.target, "main", "the next save records main");
});
