// Coded by @qa-engineer
// Tests (T-E488-01; S13 added in review round 1) for docs/tickets/E488.md S1, S2, S3, S11, S13 (specs/e487-conductor-target.md; Copy / Strings
// usage, out.target, out.target-manifest, out.refused-fetch, state.target).
// WHY: a fan-out merges into one target branch, and that branch is not always `main` (a `dev` trunk). Rulings
// R4 / R5 give the conductor run exactly one target branch, chosen once when the run starts: the human's
// `open --record <record> --target <branch>`, else the branch the origin SERVER names as its default
// (`git ls-remote --symref origin HEAD` — not the local origin/HEAD cache, never the checked-out branch, which the
// integrator switches), else `main`. The conductor prints which one it took and why, stores it in its state file,
// and fetches `origin/<target>` before any window opens, so a target that cannot be fetched is refused with
// nothing opened or written (S3). A run that starts from `open --manifest` takes the manifest's `target:` line
// instead (S11). Each case drives the CLI core (`runConductorCli`) over the e466 stand-in deps (real git, a bare
// `origin`, fake window driver). Where it matters the remote branch moves from a second clone after the primary
// last fetched, so a script that read a stale local ref without fetching would be caught. Every title starts with
// its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, gitOk, git, sendWaveDone,
  INTEGRATOR_SLASH, OUT, USAGE, fanoutLine, takeoverLine, MANIFEST_REL, RECORD_REL,
} from "./fixtures/e466/harness.mjs";

after(() => cleanup());

// Copy / Strings (docs/tickets/E488.md, verbatim).
const targetGiven = (b) => `target ${b} (given)`;
const targetOriginDefault = (b) => `target ${b} (origin default branch)`;
const targetFallback = (why) => `target main (default — origin default branch not found: ${why})`;
const NO_HEAD = "origin names no HEAD";
const targetManifest = (b) => `target ${b} (manifest)`;
const refusedFetch = (b, why) => OUT.refused(`git fetch origin ${b} failed: ${why}`);
const isTargetLine = (l) => /^target \S+ \(/.test(l);

const originOf = (env) => path.join(env.dir, "origin.git");
const remoteSha = (env, branch) => gitOk(["--git-dir", originOf(env), "rev-parse", `refs/heads/${branch}`], env.dir);
const firstStderrLine = (r) => r.stderr.split("\n")[0];

/**
 * Turns the harness remote into one with a `dev` branch and no `main`: the primary's `main` is renamed `dev` and
 * pushed, the bare origin's HEAD is pointed at `head` (a `head` other than dev is pushed as a copy of dev, so the
 * server names a different default branch), and origin's `main` is deleted.
 */
function devOnly(env, { head = "dev" } = {}) {
  const p = env.primary;
  gitOk(["branch", "-m", "main", "dev"], p);
  gitOk(["push", "-q", "origin", "dev"], p);
  if (head !== "dev") gitOk(["push", "-q", "origin", `dev:refs/heads/${head}`], p);
  gitOk(["--git-dir", originOf(env), "symbolic-ref", "HEAD", `refs/heads/${head}`], env.dir);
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
const touchMoved = (clone) => fs.writeFileSync(path.join(clone, "src", `moved-${clones}.ts`), "export {};\n");

/** Inserts `target: <branch>` below the manifest's `base:` line (E487 header line). */
const withTarget = (text, branch) => text.replace(/^(base: .*)$/m, `$1\ntarget: ${branch}`);

const indexOf = (h, pred) => h.timeline.findIndex(pred);

// ---------------------------------------------------------------------------------------------------------------
// S1 — open --record fetches the given target
// ---------------------------------------------------------------------------------------------------------------

test("E488 S1: open --record <record> --target dev on a remote with dev and no main prints target dev (given) before the window opens, fetches origin/dev, opens the integrator and records target dev", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  // The server's default branch is `other`, so only the flag can yield dev; `main` does not exist at all.
  devOnly(env, { head: "other" });
  moveRemote(env, "dev", touchMoved);
  const devTip = remoteSha(env, "dev");

  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record, "--target", "dev"], h), 0, dump(h));
  assert.deepEqual(h.err, [], dump(h));
  assert.ok(h.out.includes(targetGiven("dev")), `out.target (given)\n${dump(h)}`);
  assert.equal(h.out.filter(isTargetLine).length, 1, "the target is printed once");
  const iTarget = indexOf(h, (e) => e.kind === "out" && e.line === targetGiven("dev"));
  const iOpen = indexOf(h, (e) => e.kind === "open");
  assert.ok(iTarget >= 0 && iOpen > iTarget, "the target line is printed before the window opens");

  // The integrator window opens with the first-wave line.
  assert.equal(h.driver.opens.length, 1, "one integrator window");
  const id = h.driver.opens[0].id;
  assert.deepEqual(h.driver.win(id).writes, sent(INTEGRATOR_SLASH, fanoutLine(RECORD_REL)), "integrator prompt line, then fan-out <record>");
  assert.ok(h.out.includes(OUT.opened(1, id)), dump(h));

  // origin/dev was fetched: the primary's remote-tracking ref equals the moved server tip.
  assert.equal(gitOk(["rev-parse", "refs/remotes/origin/dev"], env.primary), devTip, "open --record fetched origin/dev");

  // The state file records the target; version stays 1.
  const st = readState(env);
  assert.equal(st.target, "dev", "state.target");
  assert.equal(st.version, 1, "state version stays 1");
  assert.deepEqual([st.record, st.wave, st.windowId, st.step], [RECORD_REL, 1, id, "integrator-open"]);

  // The conductor never touches the shared checkout.
  assert.equal(gitOk(["rev-parse", "--abbrev-ref", "HEAD"], env.primary), "dev");
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "no file left in the working tree");
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — without --target the origin's default branch is used
// ---------------------------------------------------------------------------------------------------------------

test("E488 S2: without --target, open --record takes the branch the origin server names as HEAD (dev), not the checked-out branch or the local origin/HEAD cache, and records it; without a usable server HEAD it prints the main fallback with its reason", async () => {
  const C = await loadConductor();

  // --- the server names dev ---
  const env = makeEnv();
  devOnly(env, { head: "dev" });
  // A stale local cache: origin/HEAD points at origin/other on this side only.
  gitOk(["push", "-q", "origin", "dev:refs/heads/other"], env.primary);
  gitOk(["fetch", "-q", "origin"], env.primary);
  gitOk(["remote", "set-head", "origin", "other"], env.primary);
  // The integrator has this checkout on a branch the server does not have.
  gitOk(["checkout", "-q", "-b", "feature-x"], env.primary);
  moveRemote(env, "dev", touchMoved);
  const devTip = remoteSha(env, "dev");

  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record], h), 0, dump(h));
  assert.ok(h.out.includes(targetOriginDefault("dev")), `out.target (origin default branch)\n${dump(h)}`);
  assert.equal(h.out.filter(isTargetLine).length, 1, "the target is printed once");
  const iTarget = indexOf(h, (e) => e.kind === "out" && e.line === targetOriginDefault("dev"));
  assert.ok(iTarget >= 0 && indexOf(h, (e) => e.kind === "open") > iTarget, "printed before the window opens");
  assert.equal(h.driver.opens.length, 1, "the integrator window opens");
  assert.equal(readState(env).target, "dev", "state records the server's default branch");
  assert.equal(gitOk(["rev-parse", "refs/remotes/origin/dev"], env.primary), devTip, "origin/dev fetched");
  assert.equal(gitOk(["rev-parse", "--abbrev-ref", "HEAD"], env.primary), "feature-x", "checkout untouched");

  // --- the server answers without a HEAD line (dangling HEAD) → main, reason "origin names no HEAD" ---
  const envN = makeEnv();
  gitOk(["--git-dir", originOf(envN), "symbolic-ref", "HEAD", "refs/heads/nothing"], envN.dir);
  const probe = git(["ls-remote", "--symref", "origin", "HEAD"], envN.primary);
  assert.equal(probe.status, 0, "precondition: ls-remote succeeds");
  assert.ok(!/^ref: /m.test(probe.stdout), "precondition: no HEAD line");
  const hn = makeDeps();
  assert.equal(await cli(C, envN, ["open", "--record", envN.record], hn), 0, dump(hn));
  assert.ok(hn.out.includes(targetFallback(NO_HEAD)), `out.target fallback (no HEAD)\n${dump(hn)}`);
  assert.equal(hn.driver.opens.length, 1);
  assert.equal(readState(envN).target, "main");

  // --- ls-remote fails → main, reason = git's first error line; then the fetch of main fails too ---
  const envF = makeEnv();
  gitOk(["remote", "set-url", "origin", path.join(envF.dir, "gone.git")], envF.primary);
  const lsWhy = firstStderrLine(git(["ls-remote", "--symref", "origin", "HEAD"], envF.primary));
  const fetchWhy = firstStderrLine(git(["fetch", "-q", "origin", "main"], envF.primary));
  assert.ok(lsWhy.length > 0 && fetchWhy.length > 0, "git explains both failures");
  const hf = makeDeps();
  assert.equal(await cli(C, envF, ["open", "--record", envF.record], hf), 1, dump(hf));
  assert.ok(hf.out.includes(targetFallback(lsWhy)), `out.target fallback (git error)\n${dump(hf)}`);
  assert.deepEqual(hf.err, [refusedFetch("main", fetchWhy)], dump(hf));
  assert.equal(hf.driver.opens.length, 0, "no window");
  assert.equal(fs.existsSync(envF.statePath), false, "no state");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — a target that cannot be fetched refuses before any window (+ argv boundary)
// ---------------------------------------------------------------------------------------------------------------

test("E488 S3: open --record <record> --target nope on a remote without nope is refused with git fetch origin nope failed, opens no window, writes no state and exits 1; bad --target argv is a usage error", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const why = firstStderrLine(git(["fetch", "-q", "origin", "nope"], env.primary));
  assert.ok(why.length > 0, "git explains the failed fetch");

  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record, "--target", "nope"], h), 1, dump(h));
  assert.deepEqual(h.err, [refusedFetch("nope", why)], `exactly out.refused-fetch for nope\n${dump(h)}`);
  assert.equal(h.driver.opens.length, 0, "no window opened");
  assert.equal(fs.existsSync(env.statePath), false, "no state file written");
  assert.ok(!h.out.some((l) => l.startsWith("opened integrator")), dump(h));
  assert.equal(h.calls.prState.length + h.calls.handoffCheck.length + h.calls.closeFinished.length, 0, "no seam runs");

  // Security smoke: a target holding shell metacharacters is passed to git as one argument and only refused.
  const odd = "x$(touch pwned);y";
  const whyOdd = firstStderrLine(git(["fetch", "-q", "origin", odd], env.primary));
  const ho = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record, "--target", odd], ho), 1, dump(ho));
  assert.deepEqual(ho.err, [refusedFetch(odd, whyOdd)], dump(ho));
  assert.equal(fs.existsSync(path.join(env.primary, "pwned")), false, "nothing ran in a shell");
  assert.equal(ho.driver.opens.length, 0);
  assert.equal(fs.existsSync(env.statePath), false);

  // Boundary argv: usage (harness USAGE), exit 2, no window, no state. `--target` only with `--record`, once,
  // non-empty, never starting with `-` (so it can never reach git fetch as an option).
  const rec = env.record;
  const bad = [
    ["open", "--target", "dev"],
    ["open", "--record", rec, "--target"],
    ["open", "--record", rec, "--target", ""],
    ["open", "--record", rec, "--target", "-x"],
    ["open", "--record", rec, "--target", "--upload-pack=touch pwned"],
    ["open", "--record", rec, "--target", "dev", "--target", "dev"],
    ["open", "--record", rec, "--record", rec, "--target", "dev"],
    ["open", "--record", rec, "--target", "dev", "extra"],
    ["open", "--manifest", env.manifest, "--wave", "1", "--target", "dev"],
    ["open", "--target", "dev", "--manifest", env.manifest, "--wave", "1"],
    ["open", "--record", "missing-record.md", "--target", "dev"],
    ["state", "--target", "dev"],
  ];
  for (const argv of bad) {
    const hb = makeDeps();
    const r = await cli(C, env, argv, hb);
    assert.equal(r, 2, `argv ${JSON.stringify(argv)} → exit 2\n${dump(hb)}`);
    assert.ok(hb.err.some((l) => l.includes(USAGE)), `usage line for ${JSON.stringify(argv)}\n${dump(hb)}`);
    assert.equal(hb.driver.opens.length, 0, "no window on bad argv");
    assert.equal(fs.existsSync(env.statePath), false, "no state on bad argv");
  }
  assert.equal(fs.existsSync(path.join(env.primary, "pwned")), false);

  // Control: flag order is free (as for --manifest / --wave): --target before --record is accepted.
  const envO = makeEnv();
  devOnly(envO, { head: "dev" });
  const hc = makeDeps();
  assert.equal(await cli(C, envO, ["open", "--target", "dev", "--record", envO.record], hc), 0, dump(hc));
  assert.ok(hc.out.includes(targetGiven("dev")), dump(hc));
  assert.equal(readState(envO).target, "dev");
});

// ---------------------------------------------------------------------------------------------------------------
// S11 — open --manifest without a recorded run takes the manifest's target
// ---------------------------------------------------------------------------------------------------------------

test("E488 S11: with no state, open --manifest <manifest> --wave 2 of a manifest whose target: line reads dev prints target dev (manifest), fetches origin/dev and records dev; without the line it prints target main (manifest); with a run recorded it prints nothing", async () => {
  const C = await loadConductor();

  // --- target: dev, committed on origin/dev (a remote with no main) ---
  const env = makeEnv();
  devOnly(env, { head: "dev" });
  fs.writeFileSync(env.manifest, withTarget(fs.readFileSync(env.manifest, "utf8"), "dev"));
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "target: dev"], env.primary);
  gitOk(["push", "-q", "origin", "dev"], env.primary);
  moveRemote(env, "dev", touchMoved);
  const devTip = remoteSha(env, "dev");
  assert.equal(fs.existsSync(env.statePath), false, "precondition: no run recorded");

  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], h), 0, dump(h));
  assert.deepEqual(h.err, [], dump(h));
  assert.ok(h.out.includes(targetManifest("dev")), `out.target-manifest\n${dump(h)}`);
  assert.equal(h.out.filter(isTargetLine).length, 1, "printed once");
  const iTarget = indexOf(h, (e) => e.kind === "out" && e.line === targetManifest("dev"));
  assert.ok(iTarget >= 0 && indexOf(h, (e) => e.kind === "open") > iTarget, "printed before the window opens");
  assert.equal(gitOk(["rev-parse", "refs/remotes/origin/dev"], env.primary), devTip, "open --manifest fetched origin/dev");
  const id = h.driver.opens.at(-1).id;
  assert.deepEqual(h.driver.win(id).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 2)));
  const st = readState(env);
  assert.deepEqual([st.target, st.manifest, st.wave, st.step, st.version], ["dev", MANIFEST_REL, 2, "integrator-open", 1]);

  // With a run recorded, open --manifest uses the state's target and prints nothing.
  const hClose = makeDeps({ driver: h.driver });
  assert.equal(await cli(C, env, ["close"], hClose), 0, dump(hClose));
  const hAgain = makeDeps({ driver: h.driver });
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], hAgain), 0, dump(hAgain));
  assert.deepEqual(hAgain.out.filter(isTargetLine), [], `no target line with a run recorded\n${dump(hAgain)}`);
  assert.equal(readState(env).target, "dev", "the recorded target is kept");

  // --- no target: line → main ---
  const envM = makeEnv();
  const hm = makeDeps();
  assert.equal(await cli(C, envM, ["open", "--manifest", envM.manifest, "--wave", "2"], hm), 0, dump(hm));
  assert.ok(hm.out.includes(targetManifest("main")), `out.target-manifest main\n${dump(hm)}`);
  assert.equal(hm.out.filter(isTargetLine).length, 1);
  assert.equal(readState(envM).target, "main");
});

// ---------------------------------------------------------------------------------------------------------------
// S13 — a target branch that looks like an option is never passed to git as one (added in review round 1)
// ---------------------------------------------------------------------------------------------------------------
// WHY: the argv boundary keeps `--target -x` off the command line, but a target also comes from a manifest's
// `target:` line (open --manifest with no recorded run, then saved in the state and fetched again at wave-done) and
// from the branch the origin server names as HEAD. git reads an argument starting with `-` as an option wherever it
// stands, and `--upload-pack=<cmd>` makes a fetch over a local or file:// remote run <cmd> through a shell on this
// machine. So no target value, from any source, may reach git as an option. The payload below only creates a marker
// file inside the test's temporary directory; `${IFS}` stands for the space a `target:` token cannot hold.

/** `--upload-pack` payload whose command creates `marker` (an absolute path built at run time) when git runs it. */
const optionPayload = (marker) => `--upload-pack=touch\${IFS}${marker};git-upload-pack`;
const refusedFetchPrefix = (b) => OUT.refused(`git fetch origin ${b} failed: `);

test("E488 S13: a target branch that looks like an option is never passed to git as one — a manifest target: line holding --upload-pack=<cmd> with no recorded run is refused with git fetch origin <branch> failed, runs nothing, opens no window, writes no state and exits 1; the same holds for such a target in a recorded run's state at wave-done and for a server-named HEAD", async () => {
  const C = await loadConductor();

  // --- manifest target: line, no recorded run (the scenario) ---
  const env = makeEnv();
  assert.ok(!/\s/.test(env.dir), "precondition: the temp path holds no whitespace, so the payload is one target: token");
  const marker = path.join(env.dir, "marker-manifest");
  const payload = optionPayload(marker);
  fs.writeFileSync(env.manifest, withTarget(fs.readFileSync(env.manifest, "utf8"), payload));
  assert.equal(fs.existsSync(env.statePath), false, "precondition: no run recorded");

  const h = makeDeps();
  const code = await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], h);
  assert.equal(fs.existsSync(marker), false, `the --upload-pack command ran: the target reached git fetch as an option\n${dump(h)}`);
  assert.equal(code, 1, dump(h));
  assert.equal(h.err.length, 1, `exactly one refusal line\n${dump(h)}`);
  assert.ok(h.err[0].startsWith(refusedFetchPrefix(payload)), `out.refused-fetch for the option-like branch\n${dump(h)}`);
  assert.ok(h.err[0].length > refusedFetchPrefix(payload).length, "git's reason follows the prefix");
  assert.equal(h.driver.opens.length, 0, "no window opened");
  assert.equal(fs.existsSync(env.statePath), false, "no state file written");

  // --- a recorded run whose state target starts with `-`, at wave-done ---
  const envS = makeEnv();
  const h0 = makeDeps();
  assert.equal(await cli(C, envS, ["open", "--manifest", envS.manifest, "--wave", "1"], h0), 0, dump(h0));
  const driver = h0.driver;
  const win1 = driver.win(driver.opens.at(-1).id);
  const openWrites = win1.writes.length;
  const markerS = path.join(envS.dir, "marker-state");
  const payloadS = optionPayload(markerS);
  const st = readState(envS);
  fs.writeFileSync(envS.statePath, `${JSON.stringify({ ...st, target: payloadS }, null, 2)}\n`);
  sendWaveDone(envS, { wave: 1, pr: 42 });
  const hw = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const codeW = await cli(C, envS, ["wave-done"], hw);
  assert.equal(fs.existsSync(markerS), false, `wave-done passed the state's target to git fetch as an option\n${dump(hw)}`);
  assert.equal(codeW, 1, dump(hw));
  assert.ok(hw.err.some((l) => l.startsWith(refusedFetchPrefix(payloadS))), `out.refused-fetch at wave-done\n${dump(hw)}`);
  assert.deepEqual(win1.writes.slice(openWrites), [], "the integrator is not closed");
  assert.equal(driver.opens.length, 1, "no next-wave window");
  assert.deepEqual([readState(envS).step, readState(envS).wave], ["integrator-open", 1], "the run stays where it was");

  // --- the origin server names an option-like branch as HEAD (open --record without --target) ---
  // Only the security property is asserted here: the server-supplied name is never run as a git option.
  const envH = makeEnv();
  const markerH = path.join(envH.dir, "marker-head");
  const payloadH = optionPayload(markerH);
  gitOk(["--git-dir", originOf(envH), "update-ref", `refs/heads/${payloadH}`, "refs/heads/main"], envH.dir);
  gitOk(["--git-dir", originOf(envH), "symbolic-ref", "HEAD", `refs/heads/${payloadH}`], envH.dir);
  const probe = git(["ls-remote", "--symref", "origin", "HEAD"], envH.primary);
  assert.ok(probe.stdout.includes(`ref: refs/heads/${payloadH}\tHEAD`), `precondition: the server names the payload as HEAD\n${probe.stdout}`);
  const hh = makeDeps();
  await cli(C, envH, ["open", "--record", envH.record], hh);
  assert.equal(fs.existsSync(markerH), false, `the server-named HEAD reached git fetch as an option\n${dump(hh)}`);
});
