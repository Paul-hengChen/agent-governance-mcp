// Coded by @qa-engineer
// Tests (T-E485-01) for docs/tickets/E485.md S1, S2, S3, S4, S6 (specs/e487-skip-done-waves.md; Copy / Strings
// out.skipped, out.closed-manifest, out.all-done).
// WHY: after a wave-done report passes, the conductor opens an integrator for the next later wave. When the later
// waves' lanes were already built and merged (each has a finish record under `.current/history/<YYYY-MM>/`, named
// by the lane id or by the lane name its branch resolves to), or the manifest is already closed, such an integrator
// only reports it has nothing to do — an idle session the human pays for. So a closed manifest opens no later wave
// (S1), a later wave whose every lane is recorded is skipped with one printed line and the walk goes on (S2, S3),
// and the files that decide this are read where the run's other reads come from: `origin/<target>` in a workspace
// that tracks them, never a stray working-tree copy (S4), and the primary checkout under `"knowledge": "local"` /
// `"artifacts": "local"`, where those files are never committed (S6).
// Each case drives the CLI core (`runConductorCli`) over the e466 stand-in deps (real git with a bare `origin`, a
// fake window driver, scripted pull-request / handoff / close-finished seams), on a three-wave manifest this file
// writes over the harness's two-wave one. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, gitOk,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, MANIFEST_REL, HANDOVER,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

after(() => cleanup());

// Copy / Strings (docs/tickets/E485.md, verbatim).
const outSkipped = (n) => `wave ${n} skipped — every lane has a finish record`;
const outClosedManifest = (manifest) => `manifest closed — ${manifest}; no later wave opened`;
const isSkippedLine = (l) => / skipped — every lane has a finish record$/.test(l);
const isClosedLine = (l) => l.startsWith("manifest closed — ");

const CLOSED_STATUS = "狀態：已結案";
const OPEN_STATUS = "狀態：進行中";

// Three waves: t1 (wave 1); t2a and t2b (wave 2); t3 (wave 3). t2b's branch resolves to the lane name `e902`, not its
// lane id, so a finish record under either name must count (the two names the lane launcher's finish check uses).
const LANES = [
  { lane: "t1", tickets: ["T1"], wave: 1 },
  { lane: "t2a", tickets: ["T2A"], wave: 2, deps: ["t1"] },
  { lane: "t2b", tickets: ["T2B"], wave: 2, deps: ["t1"], branch: "feat/e902-widget" },
  { lane: "t3", tickets: ["T3"], wave: 3, deps: ["t2a", "t2b"] },
];
// Record names per lane as finish records would carry them: t2a by lane id, t2b by its branch's lane name.
const WAVE2_RECORDS = ["t2a", "e902"];
const WAVE3_RECORDS = ["t3"];

/** The three-wave manifest; `status` (a `狀態：` line) goes before the first `## ` heading, `target` after `base:`. */
function threeWaves(base, { status, target } = {}) {
  let text = manifestText({ base, lanes: LANES });
  if (target !== undefined) text = text.replace(/^(base: .*)$/m, `$1\ntarget: ${target}`);
  if (status !== undefined) text = text.replace(/^(mailbox: .*)$/m, `$1\n${status}`);
  return text;
}

const originOf = (env) => path.join(env.dir, "origin.git");
const writeAt = (dir, key, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, key)), { recursive: true });
  fs.writeFileSync(path.join(dir, key), text);
};
/** One finish record: the directory `.current/history/<bucket>/<name>/` with the lane's archived handoff in it. */
const writeRecord = (dir, bucket, name) => writeAt(dir, `.current/history/${bucket}/${name}/handoff.md`, `# ${name} finished\n`);
const writeConfig = (dir, obj) =>
  fs.writeFileSync(path.join(dir, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...obj }, null, 2) + "\n");

/** Commits `change` on `branch` of origin from a second clone, so the primary's working tree never holds it. */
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

/** The harness env with its manifest rewritten to the three-wave one, committed and pushed to origin `main`. */
function threeWaveEnv(manifestOpts = {}) {
  const env = makeEnv();
  const base = gitOk(["rev-parse", "HEAD~1"], env.primary);
  fs.writeFileSync(env.manifest, threeWaves(base, manifestOpts));
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "three-wave manifest"], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);
  return { env, base };
}

/** `open --manifest <manifest> --wave 1`: the wave-1 integrator, with its window and the write count after start. */
async function openWave1(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h), 0, dump(h));
  const driver = h.driver;
  const id1 = driver.opens.at(-1).id;
  return { driver, id1, win1: driver.win(id1), openWrites: driver.win(id1).writes.length };
}

/** A passing wave-1 report (merged pull request, handoff check exit 0), then `wave-done`. */
async function waveDone1(C, env, driver) {
  sendWaveDone(env, { wave: 1, pr: 42 });
  const h = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0, closeFinished: 0 } });
  const code = await cli(C, env, ["wave-done"], h);
  return { h, code };
}

const indexOfLine = (h, line) => h.out.indexOf(line);

/**
 * Re-baselined for E515 S1: a passing wave-1 report with a later wave to open hands over to a fresh conductor (one
 * conductor window, no close-finished in that call); the fresh conductor's `wave-done` at `wave-closed` runs
 * close-finished, walks the later waves (printing out.skipped as before) and opens the next integrator. Whether the
 * hand-over call prints out.skipped itself is not pinned; the successor's output is.
 */
async function successorWaveDone(C, env, h) {
  const cid = h.driver.opens.at(-1).id;
  assert.ok(h.out.includes(HANDOVER.opened(cid)), `the met wave-1 call hands over\n${dump(h)}`);
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished in the hand-over call");
  assert.equal(readState(env).step, "wave-closed");
  const s = makeDeps({ driver: h.driver, answers: h.answers });
  assert.equal(await cli(C, env, ["wave-done"], s), 0, `the fresh conductor's wave-done\n${dump(s)}`);
  assert.deepEqual(s.err, [], dump(s));
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — A closed manifest opens no later wave
// ---------------------------------------------------------------------------------------------------------------

test("E485 S1: with target main, a three-wave manifest that reads 狀態：已結案 on origin/main and every wave-2 and wave-3 lane recorded there, a passing wave-1 report closes wave 1, runs close-finished, opens no window, prints out.closed-manifest then out.all-done and no out.skipped, and leaves step done", async () => {
  const C = await loadConductor();
  const { env, base } = threeWaveEnv();
  const { driver, id1, win1, openWrites } = await openWave1(C, env);

  // After the run opened, origin/main gains the closed status line and a finish record for every later lane.
  moveRemote(env, "main", (clone) => {
    writeAt(clone, MANIFEST_REL, threeWaves(base, { status: CLOSED_STATUS }));
    for (const name of [...WAVE2_RECORDS, ...WAVE3_RECORDS]) writeRecord(clone, "2026-11", name);
  });

  const { h, code } = await waveDone1(C, env, driver);
  assert.equal(code, 0, dump(h));
  assert.deepEqual(h.err, [], dump(h));
  // As today: the wave-1 integrator is closed and the launcher's close-finished run happens.
  assert.deepEqual(win1.writes.slice(openWrites), sent(EXIT), "the wave-1 integrator is closed");
  assert.ok(h.out.includes(OUT.closed(id1)), dump(h));
  assert.equal(h.calls.closeFinished.length, 1, "one launcher close-finished run");
  // No integrator window opened.
  assert.equal(driver.opens.length, 1, `no window opened after the wave-1 one\n${dump(h)}`);
  // out.closed-manifest, then out.all-done (last), no out.skipped.
  const closedAt = indexOfLine(h, outClosedManifest(MANIFEST_REL));
  const doneAt = indexOfLine(h, OUT.allDone(MANIFEST_REL));
  assert.ok(closedAt >= 0, `out.closed-manifest printed\n${dump(h)}`);
  assert.ok(doneAt > closedAt, `out.all-done after out.closed-manifest\n${dump(h)}`);
  assert.equal(h.out.at(-1), OUT.allDone(MANIFEST_REL), "out.all-done is printed last");
  assert.deepEqual(h.out.filter(isSkippedLine), [], `a closed manifest prints no out.skipped\n${dump(h)}`);
  const st = readState(env);
  assert.deepEqual([st.step, st.manifest], ["done", MANIFEST_REL], "the state step is done");
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — A finished later wave is skipped, the next unfinished one opens
// ---------------------------------------------------------------------------------------------------------------

test("E485 S2: with a manifest that is not closed, every wave-2 lane recorded on origin/main and the wave-3 lane not, a passing wave-1 report prints out.skipped for wave 2 and opens exactly one window, for wave 3, with the wave-3 take-over line, and the state records wave 3 at step integrator-open", async () => {
  const C = await loadConductor();
  const { env } = threeWaveEnv({ status: OPEN_STATUS });
  const { driver } = await openWave1(C, env);

  // Wave 2's records sit in two buckets, one per name kind (t2a by lane id, t2b by its branch's lane name). The
  // wave-3 lane's name appears only under a directory that is not a `YYYY-MM` bucket, which is not a finish record.
  moveRemote(env, "main", (clone) => {
    writeRecord(clone, "2026-11", WAVE2_RECORDS[0]);
    writeRecord(clone, "2026-12", WAVE2_RECORDS[1]);
    writeRecord(clone, "archive", WAVE3_RECORDS[0]);
  });

  const { h: h0, code } = await waveDone1(C, env, driver);
  assert.equal(code, 0, dump(h0));
  assert.deepEqual(h0.err, [], dump(h0));
  assert.deepEqual(h0.out.filter(isClosedLine), [], "the manifest is not closed");
  assert.ok(!h0.out.includes(OUT.allDone(MANIFEST_REL)), "not all waves done");
  const h = await successorWaveDone(C, env, h0);
  assert.equal(h.calls.closeFinished.length, 1, "one launcher close-finished run");
  assert.ok(h.out.includes(outSkipped(2)), `out.skipped for wave 2\n${dump(h)}`);
  assert.deepEqual(h.out.filter(isSkippedLine), [outSkipped(2)], `only wave 2 is skipped\n${dump(h)}`);
  assert.deepEqual(h.out.filter(isClosedLine), [], "the manifest is not closed");
  assert.equal(driver.opens.length, 3, `the conductor window, then exactly one integrator window after the wave-1 one\n${dump(h)}`);
  const id3 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id3).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 3)), "the wave-3 take-over line");
  assert.ok(h.out.includes(OUT.opened(3, id3)), dump(h));
  assert.ok(indexOfLine(h, outSkipped(2)) < indexOfLine(h, OUT.opened(3, id3)), `wave 2 is skipped before wave 3 opens\n${dump(h)}`);
  assert.ok(!h.out.includes(OUT.allDone(MANIFEST_REL)), "not all waves done");
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step, st.manifest], [3, id3, "integrator-open", MANIFEST_REL]);
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — Every later wave finished, manifest not closed
// ---------------------------------------------------------------------------------------------------------------

test("E485 S3: with a manifest that is not closed and every wave-2 and wave-3 lane recorded on origin/main, a passing wave-1 report prints out.skipped for wave 2, then for wave 3, then out.all-done, opens no window, and leaves step done", async () => {
  const C = await loadConductor();
  const { env } = threeWaveEnv();
  const { driver, win1, openWrites } = await openWave1(C, env);

  moveRemote(env, "main", (clone) => {
    for (const name of [...WAVE2_RECORDS, ...WAVE3_RECORDS]) writeRecord(clone, "2026-11", name);
  });

  const { h, code } = await waveDone1(C, env, driver);
  assert.equal(code, 0, dump(h));
  assert.deepEqual(h.err, [], dump(h));
  assert.deepEqual(win1.writes.slice(openWrites), sent(EXIT), "the wave-1 integrator is closed");
  assert.equal(h.calls.closeFinished.length, 1, "one launcher close-finished run");
  const s2 = indexOfLine(h, outSkipped(2));
  const s3 = indexOfLine(h, outSkipped(3));
  const done = indexOfLine(h, OUT.allDone(MANIFEST_REL));
  assert.ok(s2 >= 0 && s3 > s2 && done > s3, `out.skipped 2, then 3, then out.all-done\n${dump(h)}`);
  assert.deepEqual(h.out.filter(isSkippedLine), [outSkipped(2), outSkipped(3)], dump(h));
  assert.equal(h.out.at(-1), OUT.allDone(MANIFEST_REL), "out.all-done is printed last");
  assert.deepEqual(h.out.filter(isClosedLine), [], "the manifest is not closed");
  assert.equal(driver.opens.length, 1, `no window opened after the wave-1 one\n${dump(h)}`);
  assert.equal(readState(env).step, "done", "the state step is done");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — In a workspace that tracks these files, only the target branch counts
// ---------------------------------------------------------------------------------------------------------------

test("E485 S4: in a tracked workspace with run target dev, a manifest not closed on origin/dev, the wave-2 records only in the primary working tree and a working-tree manifest that reads 已結案, a passing wave-1 report prints no out.skipped or out.closed-manifest and opens the wave-2 integrator as today", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const p = env.primary;
  // The workspace tracks its manifest and `.current/` (no local modes). The run's target is dev (the manifest's
  // `target:` line); origin/main also exists and, unlike origin/dev, holds a closed manifest and wave-2 records, so
  // a read from any branch but the run's target would show.
  const base = gitOk(["rev-parse", "HEAD~1"], p);
  gitOk(["checkout", "-q", "-b", "dev"], p);
  fs.writeFileSync(env.manifest, threeWaves(base, { target: "dev" }));
  gitOk(["add", "-A"], p);
  gitOk(["commit", "-q", "-m", "three-wave manifest (target dev)"], p);
  gitOk(["push", "-q", "origin", "dev"], p);
  moveRemote(env, "main", (clone) => {
    writeAt(clone, MANIFEST_REL, threeWaves(base, { target: "dev", status: CLOSED_STATUS }));
    for (const name of WAVE2_RECORDS) writeRecord(clone, "2026-11", name);
  });
  gitOk(["fetch", "-q", "origin", "main"], p);

  const { driver } = await openWave1(C, env);
  assert.equal(readState(env).target, "dev", "the run's target is dev");

  // Working tree only: the closed status line and every wave-2 record, never committed.
  fs.writeFileSync(env.manifest, threeWaves(base, { target: "dev", status: CLOSED_STATUS }));
  for (const name of WAVE2_RECORDS) writeRecord(p, "2026-11", name);
  assert.match(gitOk(["status", "--porcelain"], p), /\.current\/history\//, "precondition: the records are not committed");

  const { h: h0, code } = await waveDone1(C, env, driver);
  assert.equal(code, 0, dump(h0));
  assert.deepEqual(h0.err, [], dump(h0));
  assert.deepEqual(h0.out.filter(isSkippedLine), [], `no out.skipped: working-tree records do not count\n${dump(h0)}`);
  assert.deepEqual(h0.out.filter(isClosedLine), [], `no out.closed-manifest: the working-tree copy does not count\n${dump(h0)}`);
  const h = await successorWaveDone(C, env, h0);
  assert.deepEqual(h.out.filter(isSkippedLine), [], `no out.skipped: working-tree records do not count\n${dump(h)}`);
  assert.deepEqual(h.out.filter(isClosedLine), [], `no out.closed-manifest: the working-tree copy does not count\n${dump(h)}`);
  assert.equal(driver.opens.length, 3, "the conductor window, then the wave-2 integrator");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 2)), "the wave-2 take-over line");
  assert.ok(h.out.includes(OUT.opened(2, id2)), dump(h));
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step, st.target], [2, id2, "integrator-open", "dev"]);
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — Under local files the primary checkout counts
// ---------------------------------------------------------------------------------------------------------------

test("E485 S6: with artifacts local and knowledge local, a three-wave manifest only in the primary checkout and not closed, every wave-2 lane recorded only in the primary checkout and the wave-3 lane not, a passing wave-1 report prints out.skipped for wave 2 and opens exactly one window, for wave 3", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const p = env.primary;
  // The manifest leaves git (origin/main no longer has it); the primary keeps it as an untracked file.
  const base = gitOk(["rev-parse", "HEAD~1"], p);
  writeConfig(p, { artifacts: "local", knowledge: "local" });
  gitOk(["rm", "-q", "--cached", "--", MANIFEST_REL], p);
  gitOk(["add", "-A", "--", ".current/.config.json"], p);
  gitOk(["commit", "-q", "-m", "local knowledge and artifacts"], p);
  gitOk(["push", "-q", "origin", "main"], p);
  fs.writeFileSync(env.manifest, threeWaves(base, { status: OPEN_STATUS }));
  const pushed = gitOk(["ls-tree", "-r", "--name-only", "refs/remotes/origin/main"], p);
  assert.ok(!pushed.split("\n").includes(MANIFEST_REL), "precondition: origin/main has no manifest");

  const { driver } = await openWave1(C, env);

  // Finish records for every wave-2 lane, in the primary checkout only (never committed); none for t3.
  writeRecord(p, "2026-11", WAVE2_RECORDS[0]);
  writeRecord(p, "2026-12", WAVE2_RECORDS[1]);
  assert.ok(!gitOk(["ls-tree", "-r", "--name-only", "refs/remotes/origin/main"], p).includes(".current/history/"), "precondition: no record on origin/main");

  const { h: h0, code } = await waveDone1(C, env, driver);
  assert.equal(code, 0, dump(h0));
  assert.deepEqual(h0.err, [], dump(h0));
  const h = await successorWaveDone(C, env, h0);
  assert.deepEqual(h.out.filter(isSkippedLine), [outSkipped(2)], `out.skipped for wave 2 only\n${dump(h)}`);
  assert.deepEqual(h.out.filter(isClosedLine), [], "the manifest is not closed");
  assert.equal(driver.opens.length, 3, `the conductor window, then exactly one integrator window after the wave-1 one\n${dump(h)}`);
  const id3 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id3).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 3)), "the wave-3 take-over line");
  assert.ok(h.out.includes(OUT.opened(3, id3)), dump(h));
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step], [3, id3, "integrator-open"]);
});
