// Coded by @qa-engineer
// Tests (T-E490-01) for docs/tickets/E490.md S1–S8 (specs/e490-wave-done-host.md, Design constraints 1–9; Copy /
// Strings out.pr-unverifiable, out.pr-confirmed, out.refused-no-remote, usage, hint.not-set, sop.unverifiable,
// sop.no-remote, docs.later-wave, docs.conductor; az command and az state map).
// WHY: wave-done used to read a pull request only with `gh`; when that read failed the conductor told the
// integrator to fix a fact it cannot fix, and the two sessions looped (an Azure DevOps repository, 2026-11-30).
// The contract this file pins:
//   - the tool follows the pull-request host: `gh` for `github`, `az` for `azure-devops`, never the other one as a
//     fallback, and an `az` state is mapped (completed/active/abandoned → MERGED/OPEN/CLOSED) and then judged by
//     `waveDoneAt` exactly like a `gh` state (S1, S4);
//   - a state that cannot be read (tool fails, host unknown) is handed to the human, never to the integrator: no
//     reply for it, the integrator stays open, exit 1 (S2, S5); the human's confirmation, typed in the conductor's
//     session as `wave-done --pr-confirmed`, takes the pull-request fact alone — every other fact is still
//     checked (S3);
//   - a repository with no origin remote is refused at `open` before anything else runs (S6);
//   - an unset `prHost` key is named once per command, so the human can record it (S7);
//   - the conductor SOP and docs/config.md say all of this (S8).
// Driven through runConductorCli over the shared e466 stand-ins (scripted windows, fake clock, recording seams)
// and a real temp git primary with a local bare origin. Where a scenario names a stubbed `gh` / `az`, the REAL
// `prState` seam of createConductorHostDeps() runs, and stub executables named `gh` and `az` are put first on
// PATH (the seam spawns both tools by name through PATH, Design constraint 3); each stub appends its argv to a log,
// so "never run" is checked against what was actually spawned. Where a scenario names a host from the config key,
// the REAL `prHost` seam runs over the committed `.current/.config.json`. S5's unknown host and S7's origin host
// are scripted through the harness `prHost` stand-in (a harness origin is a local bare repository). Azure DevOps
// is named by host name only, never as a URL. Every title starts with its scenario id. S9 is the named command;
// S10 is device-or-person (no test).

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, messages, gitOk, ROOT,
  INTEGRATOR_SLASH, EXIT, OUT, USAGE, RECORD_REL, takeoverLine, HANDOVER,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

// --- Copy / Strings (verbatim from docs/tickets/E490.md and docs/tickets/E489.md) ---------------------------------

const PR_UNVERIFIABLE = (n, why) =>
  `pull request #${n} state cannot be verified (${why}) — ask the human; once they confirm it, run conductor.mjs wave-done --pr-confirmed`;
const UNKNOWN_HOST_WHY = (originHost) => `pull-request host unknown (origin ${originHost})`;
const PR_CONFIRMED = (n) => `pull request #${n} taken as confirmed by the human (--pr-confirmed)`;
const REFUSED_NO_REMOTE = (record) =>
  `no origin remote (prHost none): the conductor does not support this workspace yet; open a session with the integrator prompt and type fan-out ${record} — the integrator runs the lane launcher itself`;
const HINT_NOT_SET = (host, originHost) =>
  `prHost not set — detected ${host} from origin (${originHost}); run agc init --pr-host=${host} to record it`;
const AZ_ARGV = (n) => `az repos pr show --id ${n} --detect true --query status --output tsv`;
const GH_ARGV = (n) => `gh pr view ${n} --json state`;
const FACT_HANDOFF = (key, code) => `fanout.mjs handoff --check ${key} exited ${code}`;

const SOP_NO_REMOTE = "`open` refuses a workspace with no origin remote; tell the human what it printed and stop.";
// Re-pinned by E505 (specs/e505-wave-done-prs.md conductor.unverifiable): "which pull requests to check" (plural); was "which pull request to check".
const SOP_UNVERIFIABLE =
  "When the script prints that a pull request's state cannot be verified, it sends no reply: tell the human which pull requests to check, and run `conductor.mjs wave-done --pr-confirmed` only after the human confirms it in this session.";
// The two conductor SOP lines that carry these rules, found by their own opening text inside the `## Loop` section.
const START_STEP_HEAD = "1. **Start**: `conductor.mjs state`.";
const FACT_UNMET_HEAD = "   - A fact unmet: the integrator stays open and the script replies to it naming the unmet fact; keep watching.";
/** The lines of the `## <title>` section of a markdown file, up to the next `## ` heading. */
const h2Section = (raw, title) => {
  const lines = raw.split("\n");
  const at = lines.indexOf(`## ${title}`);
  assert.ok(at >= 0, `the file has a ## ${title} section`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end);
};
const DOCS_LATER_WAVE =
  "(the manifest's `base:` for the first wave, the manifest's `target:` for a later one, `main` without it)";
const DOCS_LATER_WAVE_BEFORE = "(the manifest's `base:` for the first wave, `main` for a later one)";
const DOCS_CONDUCTOR =
  "The conductor (the `conductor` MCP prompt and `scripts/conductor.mjs`) reads `waveDoneAt` with the same resolver as the lane launcher, from `.current/.config.json` in the primary checkout under `\"artifacts\": \"local\"` and on `origin/<target>` otherwise (`<target>` is the run's target branch): before it closes an integrator, the wave's pull request must have merged (`\"merged\"`, the default) or be open or merged (`\"pr-open\"`). It reads the pull request with `gh` or `az`, by `prHost` (see that key), and hands a state it cannot read to the human. It keeps its own state in `agc-conductor.json` and its mailbox in the folder `agc-conductor/`, both in the directory `git rev-parse --git-common-dir` prints, so neither is ever tracked. It adds no config key and no schema version change.";

// --- helpers ------------------------------------------------------------------------------------------------------

const shq = (s) => `'${String(s).split("'").join(`'\\''`)}'`;

/**
 * A bin directory with stub `gh` and `az` executables. Each stub appends `<name> <argv>` as one line to the shared
 * log, then prints its scripted stdout / stderr and exits with its scripted code. `set(name, {...})` rescripts one.
 */
function makeStubs(env) {
  const bin = path.join(env.dir, "stub-bin");
  fs.mkdirSync(bin, { recursive: true });
  const log = path.join(bin, "calls.log");
  fs.writeFileSync(log, "");
  const set = (name, { stdout = "", stderr = "", code = 0 } = {}) => {
    const body = [
      "#!/bin/sh",
      `printf '%s\\n' "${name} $*" >> ${shq(log)}`,
      `printf '%s' ${shq(stdout)}`,
      `printf '%s' ${shq(stderr)} >&2`,
      `exit ${code}`,
      "",
    ].join("\n");
    const p = path.join(bin, name);
    fs.writeFileSync(p, body);
    fs.chmodSync(p, 0o755);
  };
  // Defaults that would succeed, so a stray call is visible as a log line, never as a failure.
  set("gh", { stdout: '{"state":"MERGED"}\n' });
  set("az", { stdout: "completed\n" });
  const calls = () => fs.readFileSync(log, "utf8").split("\n").filter((l) => l !== "");
  return { bin, set, calls };
}

/** Runs `fn` with the stub bin first on PATH (the real seams spawn `gh` / `az` by name), restoring PATH after. */
async function withStubPath(stubs, fn) {
  const saved = process.env.PATH;
  process.env.PATH = `${stubs.bin}${path.delimiter}${saved ?? ""}`;
  try {
    return await fn();
  } finally {
    process.env.PATH = saved;
  }
}

/**
 * Wires the REAL seams of createConductorHostDeps() into harness deps `h`: `prState` (always) and `prHost` (when
 * `realHost`), each wrapped to record its arguments and result. Every other seam stays a stand-in.
 */
function useRealSeams(C, h, { realHost = false } = {}) {
  const real = C.createConductorHostDeps();
  const rec = { prState: [], prHost: [] };
  h.deps.prState = (...args) => {
    const result = real.prState(...args);
    rec.prState.push({ args, result });
    return result;
  };
  if (realHost) {
    h.deps.prHost = (...args) => {
      const result = real.prHost(...args);
      rec.prHost.push({ args, result });
      return result;
    };
  }
  return rec;
}

/** Opens the wave-`wave` integrator through the CLI (harness seams) and returns its window id. */
async function openWave(C, env, { driver, answers } = {}, wave = 1) {
  const h = makeDeps({ driver, answers });
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", String(wave)], h), 0, dump(h));
  return { h, id: h.driver.opens.at(-1).id };
}

const allLines = (h) => [...h.out, ...h.err];

/**
 * Re-baselined for E515 S1: a met wave-done with a later wave hands over to a fresh conductor (one conductor
 * window, no close-finished in that call); this runs that fresh conductor's `wave-done` at `wave-closed` (stand-in
 * seams, the same scripted answers), which runs close-finished and opens the next wave's integrator.
 */
async function successor(C, env, h) {
  const cid = h.driver.opens.at(-1).id;
  assert.ok(h.out.includes(HANDOVER.opened(cid)), `the met call hands over\n${dump(h)}`);
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished in the hand-over call");
  const s = makeDeps({ driver: h.driver, answers: h.answers });
  assert.equal(await cli(C, env, ["wave-done"], s), 0, `the fresh conductor's wave-done\n${dump(s)}`);
  return s;
}

/** The integrator of `id` is untouched since `writesBefore`: no /exit, window still there, no window opened. */
function assertKeptOpen(h, driver, id, writesBefore, opensBefore, label) {
  const w = driver.win(id);
  assert.equal(w.writes.length, writesBefore, `${label}: no /exit to the integrator\n${dump(h)}`);
  assert.equal(w.exists, true, `${label}: the integrator window stays open`);
  assert.equal(driver.opens.length, opensBefore, `${label}: no window opened`);
  assert.equal(h.calls.closeFinished.length, 0, `${label}: no launcher close-finished run`);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — GitHub behaves as today
// ---------------------------------------------------------------------------------------------------------------

test("E490 S1: host github from the config key and a gh reporting MERGED close the integrator and open the next wave as before, and az never runs", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { prHost: "github" } });
  const stubs = makeStubs(env);
  const { h: h0, id: id1 } = await openWave(C, env);
  const driver = h0.driver;
  const at1 = driver.win(id1).writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });

  const h = makeDeps({ driver });
  const rec = useRealSeams(C, h, { realHost: true });
  stubs.set("gh", { stdout: '{"state":"MERGED"}\n' });
  const code = await withStubPath(stubs, () => cli(C, env, ["wave-done"], h));
  assert.equal(code, 0, dump(h));

  // The real host seam read the committed config key (E488 location rule: origin/<target>).
  assert.ok(rec.prHost.length >= 1, "the real prHost seam ran");
  assert.deepEqual(rec.prHost[0].result, { host: "github", source: "config" }, "host github from the config key");
  assert.deepEqual(stubs.calls(), [GH_ARGV(42)], "gh pr view asked once about the report's pull request; az never ran");

  // As before this change: /exit, close-finished, the next wave's integrator (E515 S1: the last two by the
  // fresh conductor the met call hands over to).
  assert.deepEqual(driver.win(id1).writes.slice(at1), sent(EXIT), "/exit to the wave-1 integrator");
  assert.equal(driver.win(id1).exists, false, "the wave-1 integrator window is gone");
  const s = await successor(C, env, h);
  assert.equal(s.calls.closeFinished.length, 1, "one launcher close-finished run");
  assert.equal(driver.opens.length, 3, "the conductor window, then the next wave's integrator");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(env.manifestKey, 2)));
  assert.ok(h.out.includes(OUT.closed(id1)), dump(h));
  assert.ok(s.out.includes(OUT.opened(2, id2)), dump(s));
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step], [2, id2, "integrator-open"]);
  assert.equal(messages(env.toIntegrator).length, 0, "no reply when every fact holds");
  assert.ok(!allLines(h).some((l) => l.includes("cannot be verified") || l.includes("prHost not set")), `no unverifiable line and no hint with the key set\n${dump(h)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — a failing gh hands the state to the human
// ---------------------------------------------------------------------------------------------------------------

test("E490 S2: a gh that exits 1 with gh: not logged in prints the unverifiable line with that reason, replies nothing, keeps the integrator open and exits 1", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { prHost: "github" } });
  const stubs = makeStubs(env);
  const { h: h0, id: id1 } = await openWave(C, env);
  const driver = h0.driver;
  const at1 = driver.win(id1).writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });
  const before = readState(env);

  const h = makeDeps({ driver, answers: { handoff: 0 } });
  useRealSeams(C, h, { realHost: true });
  // Two stderr lines: <why> is the tool's FIRST error line only.
  stubs.set("gh", { stderr: "gh: not logged in\nTo get started with GitHub CLI, run: gh auth login\n", code: 1 });
  const code = await withStubPath(stubs, () => cli(C, env, ["wave-done"], h));

  assert.equal(code, 1, dump(h));
  // Interface choice (tests report): an exit-1 line, so on standard error like every other unmet / refused line.
  assert.ok(h.err.includes(PR_UNVERIFIABLE(42, "gh: not logged in")), dump(h));
  assert.ok(!h.err.includes("gh: not logged in"), "the bare reason line is folded into <why>, not printed alone");
  assert.ok(!allLines(h).some((l) => l.includes("pull request #42 is ")), "no pull-request fact line: the state is neither met nor unmet");
  assert.equal(messages(env.toIntegrator).length, 0, "nothing appended to the integrator's mailbox");
  assertKeptOpen(h, driver, id1, at1, 1, "unverifiable");
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step], [before.wave, before.windowId, "integrator-open"], "the state step is kept");
  assert.deepEqual(stubs.calls(), [GH_ARGV(42)], "gh ran once; az is never tried after gh fails");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — --pr-confirmed takes only the pull-request fact
// ---------------------------------------------------------------------------------------------------------------

test("E490 S3: wave-done --pr-confirmed takes the pull-request fact as met and still checks the handoff fact; without it an unverifiable state and a failing handoff reply naming only the handoff fact", async () => {
  const C = await loadConductor();

  // argv shape (Design constraint 5): bare wave-done unchanged; one --pr-confirmed sets a flag; anything else is usage.
  assert.deepEqual(C.parseConductorArgv(["wave-done"]), { cmd: "wave-done" }, "bare wave-done parses exactly as before");
  assert.deepEqual(C.parseConductorArgv(["wave-done", "--pr-confirmed"]), { cmd: "wave-done", prConfirmed: true });
  for (const argv of [["wave-done", "--pr-confirmed", "--pr-confirmed"], ["wave-done", "--bogus"], ["wave-done", "--pr-confirmed", "x"], ["wave-done", "--pr-confirmed=yes"]]) {
    assert.equal(C.parseConductorArgv(argv), undefined, `${JSON.stringify(argv)} is a usage error`);
  }
  assert.equal(C.CONDUCTOR_USAGE, USAGE, "usage line names wave-done [--pr-confirmed]");

  const env = makeEnv({ config: { prHost: "github" } });
  const stubs = makeStubs(env);
  const { h: h0, id: id1 } = await openWave(C, env);
  const driver = h0.driver;
  const at1 = driver.win(id1).writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });
  stubs.set("gh", { stderr: "gh: not logged in\n", code: 1 });

  // Usage errors through the CLI: exit 2, the usage line, nothing touched.
  for (const argv of [["wave-done", "--pr-confirmed", "--pr-confirmed"], ["wave-done", "--bogus"]]) {
    const hu = makeDeps({ driver });
    useRealSeams(C, hu);
    assert.equal(await withStubPath(stubs, () => cli(C, env, argv, hu)), 2, `${JSON.stringify(argv)}\n${dump(hu)}`);
    assert.ok(hu.err.some((l) => l.includes(USAGE)), `usage line for ${JSON.stringify(argv)}\n${dump(hu)}`);
    assert.equal(hu.calls.handoffCheck.length, 0, "no fact checked on a usage error");
  }
  assert.deepEqual(stubs.calls(), [], "no tool ran on a usage error");

  // (a) without --pr-confirmed: the state cannot be verified and handoff --check exits 3 → the unverifiable line,
  // and the reply / unmet lines name only the handoff fact.
  const hc = makeDeps({ driver, answers: { handoff: 3 } });
  useRealSeams(C, hc, { realHost: true });
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done"], hc)), 1, dump(hc));
  assert.ok(hc.err.includes(PR_UNVERIFIABLE(42, "gh: not logged in")), dump(hc));
  const handoff3 = FACT_HANDOFF(env.manifestKey, 3);
  assert.ok(hc.err.includes(OUT.unmet(1, handoff3)), dump(hc));
  assert.ok(!hc.err.some((l) => l.startsWith("wave 1 not done — pull request")), "no unmet line for the pull request");
  let replies = messages(env.toIntegrator);
  assert.equal(replies.length, 1, "one reply");
  assert.equal(replies[0].body.trim(), OUT.replyUnmet(1, [handoff3]), "the reply names only the handoff fact");
  assertKeptOpen(hc, driver, id1, at1, 1, "unverifiable + handoff unmet");
  assert.deepEqual(stubs.calls(), [GH_ARGV(42)]);

  // (b) --pr-confirmed and handoff --check exits 1 → the confirmed line, the integrator stays open, the reply
  // names the handoff fact; no tool runs for the pull request.
  const hb = makeDeps({ driver, answers: { handoff: 1 } });
  const recB = useRealSeams(C, hb, { realHost: true });
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done", "--pr-confirmed"], hb)), 1, dump(hb));
  // Interface choice (tests report): the confirmation is a progress line, so on standard output.
  assert.ok(hb.out.includes(PR_CONFIRMED(42)), dump(hb));
  const handoff1 = FACT_HANDOFF(env.manifestKey, 1);
  assert.ok(hb.err.includes(OUT.unmet(1, handoff1)), dump(hb));
  assert.ok(!allLines(hb).some((l) => l.includes("cannot be verified")), "with the flag the state is not read, so never unverifiable");
  replies = messages(env.toIntegrator);
  assert.equal(replies.length, 2, "a second reply");
  assert.equal(replies[1].body.trim(), OUT.replyUnmet(1, [handoff1]), "the reply names the handoff fact only");
  assert.equal(hb.calls.handoffCheck.length, 1, "handoff --check still runs under --pr-confirmed");
  assert.equal(recB.prState.length, 0, "no pull-request read under --pr-confirmed");
  assertKeptOpen(hb, driver, id1, at1, 1, "confirmed + handoff unmet");
  assert.deepEqual(stubs.calls(), [GH_ARGV(42)], "neither gh nor az ran under --pr-confirmed");

  // (c) --pr-confirmed and handoff --check exits 0 → the confirmed line, the integrator closed, the next wave opens.
  const ha = makeDeps({ driver, answers: { handoff: 0 } });
  const recA = useRealSeams(C, ha, { realHost: true });
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done", "--pr-confirmed"], ha)), 0, dump(ha));
  assert.ok(ha.out.includes(PR_CONFIRMED(42)), dump(ha));
  assert.equal(recA.prState.length, 0, "no pull-request read under --pr-confirmed");
  assert.deepEqual(stubs.calls(), [GH_ARGV(42)], "still no tool run for the pull request");
  assert.deepEqual(driver.win(id1).writes.slice(at1), sent(EXIT), "/exit to the wave-1 integrator");
  assert.ok(ha.out.includes(OUT.closed(id1)), dump(ha));
  const sa = await successor(C, env, ha); // E515 S1
  assert.equal(sa.calls.closeFinished.length, 1);
  assert.equal(driver.opens.length, 3, "the conductor window, then the next wave's integrator");
  const id2 = driver.opens.at(-1).id;
  assert.ok(sa.out.includes(OUT.opened(2, id2)), dump(sa));
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(env.manifestKey, 2)));
  assert.equal(messages(env.toIntegrator).length, 2, "no reply when the confirmed wave is done");
  assert.equal(readState(env).wave, 2);
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — Azure DevOps states are read with az
// ---------------------------------------------------------------------------------------------------------------

test("E490 S4: host azure-devops reads the state with az; completed closes the integrator, active and abandoned keep it open naming OPEN and CLOSED, and gh never runs", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { prHost: "azure-devops" } });
  const stubs = makeStubs(env);
  const { h: h0, id: id1 } = await openWave(C, env, { answers: { prHost: { host: "azure-devops", source: "config" } } });
  const driver = h0.driver;
  const at1 = driver.win(id1).writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });

  // completed → MERGED → met under the default waveDoneAt merged: closed, next wave opened.
  const hm = makeDeps({ driver });
  const recM = useRealSeams(C, hm, { realHost: true });
  stubs.set("az", { stdout: "completed\n" });
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done"], hm)), 0, dump(hm));
  assert.deepEqual(recM.prHost[0].result, { host: "azure-devops", source: "config" }, "host azure-devops from the config key");
  assert.deepEqual(stubs.calls(), [AZ_ARGV(42)], "az repos pr show asked about the report's pull request, exactly as the ticket writes it");
  assert.deepEqual(driver.win(id1).writes.slice(at1), sent(EXIT));
  assert.ok(hm.out.includes(OUT.closed(id1)), dump(hm));
  const sm = await successor(C, env, hm); // E515 S1
  assert.equal(driver.opens.length, 3, "the conductor window, then the next wave's integrator");
  const id2 = driver.opens.at(-1).id;
  assert.ok(sm.out.includes(OUT.opened(2, id2)), dump(sm));

  // Wave 2's report: active → OPEN, abandoned → CLOSED, each unmet under merged, the reply naming the state.
  sendWaveDone(env, { wave: 2, pr: 43 });
  const at2 = driver.win(id2).writes.length;
  const cases = [["active", "OPEN"], ["abandoned", "CLOSED"]];
  for (const [i, [azState, mapped]] of cases.entries()) {
    const h = makeDeps({ driver });
    useRealSeams(C, h, { realHost: true });
    stubs.set("az", { stdout: `${azState}\n` });
    assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done"], h)), 1, `${azState}\n${dump(h)}`);
    const fact = OUT.factPr(43, mapped, "merged", "MERGED");
    assert.ok(h.err.includes(OUT.unmet(2, fact)), `${azState} reads as ${mapped}\n${dump(h)}`);
    const replies = messages(env.toIntegrator);
    assert.equal(replies.length, i + 1, `${azState}: one reply`);
    assert.equal(replies.at(-1).body.trim(), OUT.replyUnmet(2, [fact]), `${azState}: the reply names the pull request as ${mapped}`);
    assertKeptOpen(h, driver, id2, at2, 3, azState);
  }
  assert.deepEqual(stubs.calls(), [AZ_ARGV(42), AZ_ARGV(43), AZ_ARGV(43)], "every read went to az");
  assert.ok(!stubs.calls().some((l) => l.startsWith("gh ")), "gh is never run for host azure-devops");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — a failing az or an unknown host hands the state to the human
// ---------------------------------------------------------------------------------------------------------------

test("E490 S5: a failing az, and then host unknown with origin gitlab.example.com, each print the unverifiable line, send no reply, and the unknown host runs neither gh nor az", async () => {
  const C = await loadConductor();

  // (a) host azure-devops (config key), az exits 1 → <why> is az's first error line; gh is never the fallback.
  const env = makeEnv({ config: { prHost: "azure-devops" } });
  const stubs = makeStubs(env);
  const { h: h0, id: id1 } = await openWave(C, env, { answers: { prHost: { host: "azure-devops", source: "config" } } });
  const driver = h0.driver;
  const at1 = driver.win(id1).writes.length;
  sendWaveDone(env, { wave: 1, pr: 42 });
  const ha = makeDeps({ driver, answers: { handoff: 0 } });
  useRealSeams(C, ha, { realHost: true });
  stubs.set("az", { stderr: "ERROR: Please run az login to setup account.\nsecond line of detail\n", code: 1 });
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done"], ha)), 1, dump(ha));
  assert.ok(ha.err.includes(PR_UNVERIFIABLE(42, "ERROR: Please run az login to setup account.")), dump(ha));
  assert.equal(messages(env.toIntegrator).length, 0, "no reply");
  assertKeptOpen(ha, driver, id1, at1, 1, "az fails");
  assert.deepEqual(stubs.calls(), [AZ_ARGV(42)], "az ran once; gh never ran");

  // (b) host unknown (no key, origin host gitlab.example.com, scripted through the prHost stand-in): no tool to ask.
  const envU = makeEnv();
  const stubsU = makeStubs(envU);
  const unknown = { host: "unknown", source: "origin", originHost: "gitlab.example.com" };
  const { h: u0, id: u1 } = await openWave(C, envU, { answers: { prHost: unknown } });
  const atU = u0.driver.win(u1).writes.length;
  sendWaveDone(envU, { wave: 1, pr: 9 });
  const hu = makeDeps({ driver: u0.driver, answers: { handoff: 0, prHost: unknown } });
  const recU = useRealSeams(C, hu);
  assert.equal(await withStubPath(stubsU, () => cli(C, envU, ["wave-done"], hu)), 1, dump(hu));
  assert.ok(hu.err.includes(PR_UNVERIFIABLE(9, UNKNOWN_HOST_WHY("gitlab.example.com"))), dump(hu));
  assert.ok(hu.calls.prHost.length >= 1, "the host was resolved through deps.prHost");
  assert.equal(messages(envU.toIntegrator).length, 0, "no reply");
  assertKeptOpen(hu, u0.driver, u1, atU, 1, "host unknown");
  assert.equal(recU.prState.length, 0, "prState is never called for host unknown");
  assert.deepEqual(stubsU.calls(), [], "neither gh nor az ran for the unknown host");
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — a repository with no remote is refused at open
// ---------------------------------------------------------------------------------------------------------------

test("E490 S6: with host none, open --record and open --manifest --wave 2 each exit 1 with the no-remote refusal, open no window, fetch nothing and write no state", async () => {
  const C = await loadConductor();

  /** Harness deps whose git and launcherChecks seams record what ran (the refusal comes before both). */
  const recording = (h) => {
    const gitCalls = [];
    const git = h.deps.git;
    h.deps.git = (args, cwd) => {
      gitCalls.push(args);
      return git(args, cwd);
    };
    const checks = [];
    h.deps.launcherChecks = (primary) => {
      checks.push(primary);
      return [];
    };
    return { gitCalls, checks };
  };
  const assertRefused = (env, h, r, code, record, label) => {
    assert.equal(code, 1, `${label}\n${dump(h)}`);
    // Interface choice (tests report): through the conductor's refusal prefix on standard error, like every open refusal.
    assert.ok(h.err.includes(OUT.refused(REFUSED_NO_REMOTE(record))), `${label}\n${dump(h)}`);
    assert.equal(h.driver.opens.length, 0, `${label}: no window opened`);
    assert.equal(fs.existsSync(env.statePath), false, `${label}: no state file written`);
    assert.equal(fs.existsSync(env.mailbox), false, `${label}: no mailbox created`);
    assert.equal(r.checks.length, 0, `${label}: refused before the launcher pre-check`);
    assert.ok(!r.gitCalls.some((a) => a[0] === "fetch" || a[0] === "ls-remote"), `${label}: refused before the target's resolution and fetch\n${JSON.stringify(r.gitCalls)}`);
    assert.deepEqual(h.out, [], `${label}: no target line, no extra line`);
    assert.ok(!allLines(h).some((l) => l.includes("undefined") || l.includes("prHost not set")), `${label}: no hint without an origin host\n${dump(h)}`);
  };

  // A repository with no origin remote, resolved by the REAL prHost seam: no key, no origin → host none.
  const env = makeEnv();
  gitOk(["remote", "remove", "origin"], env.primary);

  const hr = makeDeps();
  const rr = recording(hr);
  const recR = useRealSeams(C, hr, { realHost: true });
  const codeR = await cli(C, env, ["open", "--record", env.record], hr);
  assert.ok(recR.prHost.length >= 1, "the real prHost seam ran");
  assert.deepEqual(recR.prHost[0].result, { host: "none", source: "origin" }, "no origin remote resolves to host none");
  // `<record>` is the record as the run names it (primary-relative, as in the fan-out line).
  assertRefused(env, hr, rr, codeR, RECORD_REL, "open --record");

  const hm = makeDeps();
  const rm = recording(hm);
  useRealSeams(C, hm, { realHost: true });
  const codeM = await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], hm);
  // No run recorded, so no record is known: `<record>` stays the placeholder for the human to fill in.
  assertRefused(env, hm, rm, codeM, "<record>", "open --manifest --wave 2");

  // The refusal follows the host, not only a missing remote: prHost none from the key while an origin exists.
  const envK = makeEnv();
  const hk = makeDeps({ answers: { prHost: { host: "none", source: "config" } } });
  const rk = recording(hk);
  const codeK = await cli(C, envK, ["open", "--record", envK.record], hk);
  assertRefused(envK, hk, rk, codeK, RECORD_REL, "prHost none from the key");
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — the no-key hint
// ---------------------------------------------------------------------------------------------------------------

test("E490 S7: with no prHost key and an origin on dev.azure.com, wave-done prints hint.not-set once, even when it opens the next wave", async () => {
  const C = await loadConductor();
  const fromOrigin = { host: "azure-devops", source: "origin", originHost: "dev.azure.com" };
  const hint = HINT_NOT_SET("azure-devops", "dev.azure.com");
  const env = makeEnv();
  const { h: h0, id: id1 } = await openWave(C, env, { answers: { prHost: fromOrigin } });
  // Interface choice (tests report): an advisory line, on standard error like the launcher's waveDoneAt advisory.
  assert.equal(h0.err.filter((l) => l === hint).length, 1, `open prints the hint once\n${dump(h0)}`);
  sendWaveDone(env, { wave: 1, pr: 42 });

  // Every fact met (the stand-in prState reads MERGED), so wave-done resolves the host again in the chained open.
  // Re-baselined for E515 S1: the met call hands over; the fresh conductor's wave-done opens the next wave (its
  // own host resolution). Each call prints the hint once.
  const h = makeDeps({ driver: h0.driver, answers: { prHost: fromOrigin, pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 0, dump(h));
  assert.ok(h.out.includes(OUT.closed(id1)), dump(h));
  assert.equal(h.err.filter((l) => l === hint).length, 1, `hint.not-set once on standard error\n${dump(h)}`);
  assert.equal(allLines(h).filter((l) => l.includes("prHost not set")).length, 1, `exactly one hint line in the whole output\n${dump(h)}`);
  const s = await successor(C, env, h);
  assert.equal(h0.driver.opens.length, 3, "the conductor window, then the next wave's integrator (a second host resolution)");
  assert.equal(allLines(s).filter((l) => l.includes("prHost not set")).length, 1, `exactly one hint line in the fresh conductor's output\n${dump(s)}`);

  // A resolution without an origin host never prints the hint, and never the text undefined.
  const envN = makeEnv();
  const noHost = { host: "github", source: "origin" };
  const { h: n0 } = await openWave(C, envN, { answers: { prHost: noHost } });
  sendWaveDone(envN, { wave: 1, pr: 5 });
  const hn = makeDeps({ driver: n0.driver, answers: { prHost: noHost } });
  assert.equal(await cli(C, envN, ["wave-done"], hn), 0, dump(hn));
  const sn = await successor(C, envN, hn); // E515 S1
  for (const hh of [n0, hn, sn]) {
    assert.ok(!allLines(hh).some((l) => l.includes("prHost not set") || l.includes("undefined")), `no hint without an origin host\n${dump(hh)}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S11 (Added during build) — no hint for an unknown origin host
// WHY: hint.not-set is E489's detected-host line ("detected <host> … run agc init --pr-host=<host>"); agc init
// accepts only github, azure-devops and none, so for host unknown the hint would send the human into a usage error.
// The unknown host is already handed to the human by out.pr-unverifiable, which names the origin host.
// ---------------------------------------------------------------------------------------------------------------

test("E490 S11: with no prHost key and an origin host gitlab.example.com read as unknown, open and wave-done never print hint.not-set, and wave-done still prints the unverifiable line naming that host", async () => {
  const C = await loadConductor();
  const unknown = { host: "unknown", source: "origin", originHost: "gitlab.example.com" };
  const noHint = (h, label) =>
    assert.ok(
      !allLines(h).some((l) => l.includes("prHost not set") || l.includes("--pr-host=unknown")),
      `${label}: no hint.not-set for host unknown\n${dump(h)}`,
    );

  const env = makeEnv();
  const stubs = makeStubs(env);
  const { h: h0, id: id1 } = await openWave(C, env, { answers: { prHost: unknown } });
  assert.ok(h0.calls.prHost.length >= 1, "open resolved the host from the origin");
  noHint(h0, "open");
  const driver = h0.driver;
  const at1 = driver.win(id1).writes.length;
  sendWaveDone(env, { wave: 1, pr: 9 });

  // wave-done: the state cannot be read, so the human gets out.pr-unverifiable naming the origin host; no hint.
  const hw = makeDeps({ driver, answers: { handoff: 0, prHost: unknown } });
  useRealSeams(C, hw);
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done"], hw)), 1, dump(hw));
  assert.ok(hw.calls.prHost.length >= 1, "wave-done resolved the host from the origin");
  assert.ok(hw.err.includes(PR_UNVERIFIABLE(9, UNKNOWN_HOST_WHY("gitlab.example.com"))), dump(hw));
  noHint(hw, "wave-done");
  assertKeptOpen(hw, driver, id1, at1, 1, "host unknown");

  // wave-done --pr-confirmed: the integrator closes and the chained open resolves the host again; still no hint.
  const hc = makeDeps({ driver, answers: { handoff: 0, prHost: unknown } });
  useRealSeams(C, hc);
  assert.equal(await withStubPath(stubs, () => cli(C, env, ["wave-done", "--pr-confirmed"], hc)), 0, dump(hc));
  assert.ok(hc.out.includes(OUT.closed(id1)), dump(hc));
  const sc = await successor(C, env, hc); // E515 S1
  assert.equal(driver.opens.length, 3, "the conductor window, then the next wave's integrator");
  noHint(hc, "wave-done --pr-confirmed");
  noHint(sc, "the fresh conductor's wave-done");
  assert.deepEqual(stubs.calls(), [], "neither gh nor az ran for the unknown host");
});

// ---------------------------------------------------------------------------------------------------------------
// S8 — the SOP and the config doc
// ---------------------------------------------------------------------------------------------------------------

test("E490 S8: the conductor SOP's Loop Start step holds sop.no-remote and its fact-unmet bullet holds sop.unverifiable, and docs/config.md holds docs.conductor and docs.later-wave", () => {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-conductor.md"), "utf8");
  const loop = h2Section(raw, "Loop");
  const start = loop.filter((l) => l.startsWith(START_STEP_HEAD));
  assert.equal(start.length, 1, "the Loop section has one Start step");
  assert.ok(start[0].includes(SOP_NO_REMOTE), "the Start step holds sop.no-remote");
  const unmet = loop.filter((l) => l.startsWith(FACT_UNMET_HEAD));
  assert.equal(unmet.length, 1, "the Loop section has one fact-unmet bullet");
  assert.ok(unmet[0].includes(FACT_UNMET_HEAD + " " + SOP_UNVERIFIABLE), "the fact-unmet bullet holds sop.unverifiable, after its opening sentence and one space");
  assert.equal(raw.split(SOP_NO_REMOTE).length - 1, 1, "sop.no-remote appears once");
  assert.equal(raw.split(SOP_UNVERIFIABLE).length - 1, 1, "sop.unverifiable appears once");
  for (const s of [SOP_NO_REMOTE, SOP_UNVERIFIABLE]) assert.doesNotMatch(s, /\bE\d{2,4}[a-z]?\b/, "served text carries no bare ticket id");

  const doc = fs.readFileSync(path.join(ROOT, "docs", "config.md"), "utf8").split("\n");
  const conductor = doc.filter((l) => l.startsWith("The conductor (the `conductor` MCP prompt"));
  assert.deepEqual(conductor, [DOCS_CONDUCTOR], "one conductor paragraph, reading docs.conductor verbatim");
  const bullet = doc.filter((l) => l.startsWith("- **Dependencies under `\"pr-open\"`.**"));
  assert.equal(bullet.length, 1, "one pr-open dependencies bullet");
  assert.equal(bullet[0].split(DOCS_LATER_WAVE).length - 1, 1, "the bullet holds docs.later-wave once");
  assert.ok(!bullet[0].includes(DOCS_LATER_WAVE_BEFORE), "the old later-wave parenthesis is gone");
});
