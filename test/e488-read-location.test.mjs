// Coded by @qa-engineer
// Tests (T-E488-03) for docs/tickets/E488.md S5, S12 (specs/e487-conductor-target.md; Copy / Strings
// out.refused-not-in-primary, readConductorFile, listConductorDir).
// WHY: ruling R5 gives the conductor ONE rule for where a file is read from. A file git does not track in this
// workspace — the manifest under `"knowledge": "local"`, anything under `.current/` under `"artifacts": "local"` —
// exists only in the primary checkout, and since git never tracks it the integrator's branch switches never change
// it, so it is read there; every other file is read from `origin/<target>`, never from the working tree. Both
// exported helpers apply that rule and never fall back to the other side, so a file is found on exactly one side:
// an untracked manifest is accepted by `open --manifest` and by wave-done, and its removal is refused by name (S5);
// a directory lists the remote tree or the local directory, never a mix (S12). S5 drives the CLI core over the e466
// stand-in deps; S12 calls the exported helpers with the harness's real-git runner after fetching `origin/dev`.
// Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, gitOk, git,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, MANIFEST_REL, handOver,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

after(() => cleanup());

// Copy / Strings (docs/tickets/E488.md, verbatim).
const refusedNotInPrimary = (key) => OUT.refused(`${key} is not in the primary checkout`);
const isTargetLine = (l) => /^target \S+ \(/.test(l);

const originOf = (env) => path.join(env.dir, "origin.git");

/** Renames the primary's `main` to `dev`, pushes it, points origin's HEAD at it and deletes origin's `main`. */
function devOnly(env) {
  const p = env.primary;
  gitOk(["branch", "-m", "main", "dev"], p);
  gitOk(["push", "-q", "origin", "dev"], p);
  gitOk(["--git-dir", originOf(env), "symbolic-ref", "HEAD", "refs/heads/dev"], env.dir);
  gitOk(["push", "-q", "origin", "--delete", "main"], p);
}

/** Commits `change` on `branch` of origin from a second clone, so the primary's working tree never has it. */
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

const writeAt = (dir, key, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, key)), { recursive: true });
  fs.writeFileSync(path.join(dir, key), text);
};
const withTarget = (text, branch) => text.replace(/^(base: .*)$/m, `$1\ntarget: ${branch}`);
const onRemote = (env, branch, key) => git(["cat-file", "-e", `refs/heads/${branch}:${key}`], originOf(env)).status === 0;

// ---------------------------------------------------------------------------------------------------------------
// S5 — local knowledge files are read from the primary checkout
// ---------------------------------------------------------------------------------------------------------------

test("E488 S5: with artifacts and knowledge local, a manifest present only (untracked) in the primary checkout is accepted by open --manifest and by a wave-done report in a run with target dev; once removed, open --manifest refuses with is not in the primary checkout", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { artifacts: "local", knowledge: "local" } });
  devOnly(env);

  // A run with target dev, its first window closed again.
  const h0 = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record, "--target", "dev"], h0), 0, dump(h0));
  const driver = h0.driver;
  assert.equal(await cli(C, env, ["close"], makeDeps({ driver })), 0);
  assert.equal(readState(env).target, "dev");

  // A three-wave manifest (target: dev) that exists only in the primary checkout, untracked.
  const key = "specs/fanout-e488-local.md";
  const abs = path.join(env.primary, key);
  const base = gitOk(["rev-parse", "HEAD"], env.primary);
  writeAt(env.primary, key, withTarget(manifestText({
    base,
    lanes: [
      { lane: "t1", tickets: ["T1"], wave: 1 },
      { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] },
      { lane: "t3", tickets: ["T3"], wave: 3, deps: ["t2"] },
    ],
  }), "dev"));
  assert.equal(gitOk(["ls-files", "--", key], env.primary), "", "precondition: untracked");
  assert.equal(onRemote(env, "dev", key), false, "precondition: not on origin/dev");

  // open --manifest accepts it (and, with a run recorded, prints no target line).
  const h1 = makeDeps({ driver });
  assert.equal(await cli(C, env, ["open", "--manifest", abs, "--wave", "2"], h1), 0, dump(h1));
  assert.deepEqual(h1.err, [], dump(h1));
  assert.deepEqual(h1.out.filter(isTargetLine), [], "run recorded: no target line");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(key, 2)));
  let st = readState(env);
  assert.deepEqual([st.manifest, st.wave, st.step, st.target], [key, 2, "integrator-open", "dev"]);

  // A wave-done report naming it is accepted, and the next wave (3) comes from the primary's copy.
  const win2 = driver.win(id2);
  const openWrites = win2.writes.length;
  sendWaveDone(env, { wave: 2, manifest: key, pr: 42 });
  // Re-baselined for E515 S1: the met call hands over (its conductor window gets the hand-over line naming the
  // primary's manifest); the fresh conductor's wave-done at wave-closed opens wave 3 from the primary's copy.
  // The hand-over line names THIS run's manifest key (the untracked `key`), not the harness default, so the
  // helper gets an env whose manifestKey is `key` (every other field unchanged).
  const h2 = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const { conductorId } = await handOver(C, { ...env, manifestKey: key }, h2, { wave: 2 });
  assert.ok(!h2.err.some((l) => l.includes("not done")), `report accepted\n${dump(h2)}`);
  assert.deepEqual(win2.writes.slice(openWrites), sent(EXIT), "wave-2 integrator closed");
  const id3 = driver.opens.at(-1).id;
  assert.notEqual(id3, id2, "a new window");
  assert.notEqual(id3, conductorId, "the integrator's window, not the conductor's");
  assert.deepEqual(driver.win(id3).writes, sent(INTEGRATOR_SLASH, takeoverLine(key, 3)), "wave 3 from the primary's manifest");
  st = readState(env);
  assert.deepEqual([st.manifest, st.wave, st.step], [key, 3, "integrator-open"]);

  // With the manifest file removed, open --manifest refuses by name; no window, state untouched.
  assert.equal(await cli(C, env, ["close"], makeDeps({ driver })), 0);
  fs.rmSync(abs);
  const before = fs.readFileSync(env.statePath, "utf8");
  const opensBefore = driver.opens.length;
  const h3 = makeDeps({ driver });
  assert.equal(await cli(C, env, ["open", "--manifest", abs, "--wave", "3"], h3), 1, dump(h3));
  assert.deepEqual(h3.err, [refusedNotInPrimary(key)], `exactly out.refused-not-in-primary\n${dump(h3)}`);
  assert.equal(driver.opens.length, opensBefore, "no window opened");
  assert.equal(fs.readFileSync(env.statePath, "utf8"), before, "state untouched");
});

// ---------------------------------------------------------------------------------------------------------------
// S12 — listConductorDir lists either side
// ---------------------------------------------------------------------------------------------------------------

test("E488 S12: listConductorDir lists .current/history/2026-11 from origin/dev under artifacts repo ([a, b]) and from the primary checkout under artifacts local ([c]), [] for a directory absent on that side; readConductorFile follows the same rule", async () => {
  const C = await loadConductor();
  assert.equal(typeof C.listConductorDir, "function", "listConductorDir is exported");
  assert.equal(typeof C.readConductorFile, "function", "readConductorFile is exported");
  const { listConductorDir, readConductorFile } = C;

  const env = makeEnv();
  devOnly(env);
  const dir = ".current/history/2026-11";
  moveRemote(env, "dev", (clone) => {
    writeAt(clone, `${dir}/b/report.md`, "remote b\n");
    writeAt(clone, `${dir}/a/report.md`, "remote a\n");
    writeAt(clone, MANIFEST_REL, fs.readFileSync(path.join(clone, MANIFEST_REL), "utf8") + "\nremote edit\n");
  });
  writeAt(env.primary, `${dir}/c/report.md`, "local c\n");
  fs.appendFileSync(env.manifest, "\nlocal edit\n");
  writeAt(env.dir, "outside/x/report.md", "outside\n"); // a real directory beside the primary
  gitOk(["fetch", "-q", "origin", "dev"], env.primary);
  assert.equal(fs.existsSync(path.join(env.primary, dir, "a")), false, "precondition: a is not in the primary");

  const p = env.primary;
  const repo = { target: "dev", config: { artifacts: "repo" } };
  const local = { target: "dev", config: { artifacts: "local" } };
  const knowledgeOnly = { target: "dev", config: { knowledge: "local" } };

  // Directories: one side only, sorted names, [] when absent.
  assert.deepEqual(listConductorDir(p, dir, git, repo), ["a", "b"], "origin/dev tree, <dir>/ stripped, sorted");
  assert.deepEqual(listConductorDir(p, dir, git, local), ["c"], "the primary checkout's directory");
  assert.deepEqual(listConductorDir(p, dir, git, knowledgeOnly), ["a", "b"], "a .current/ key follows artifacts only");
  assert.deepEqual(listConductorDir(p, ".current/history/2026-12", git, repo), [], "absent on origin/dev");
  assert.deepEqual(listConductorDir(p, ".current/history/2026-12", git, local), [], "absent in the primary");
  assert.deepEqual(listConductorDir(p, "../outside", git, repo), [], "outside the primary: absent");
  assert.deepEqual(listConductorDir(p, "../outside", git, local), [], "outside the primary: absent");

  // Files: text or undefined; a directory counts as absent; never the other side.
  assert.equal(readConductorFile(p, `${dir}/a/report.md`, git, repo), "remote a\n");
  assert.equal(readConductorFile(p, `${dir}/a/report.md`, git, local), undefined, "not in the primary");
  assert.equal(readConductorFile(p, `${dir}/c/report.md`, git, local), "local c\n");
  assert.equal(readConductorFile(p, `${dir}/c/report.md`, git, repo), undefined, "not on origin/dev");
  assert.equal(readConductorFile(p, dir, git, repo), undefined, "a directory is absent (origin/dev)");
  assert.equal(readConductorFile(p, dir, git, local), undefined, "a directory is absent (primary)");
  assert.equal(readConductorFile(p, ".current/nope.json", git, repo), undefined);
  assert.equal(readConductorFile(p, ".current/nope.json", git, local), undefined);

  // The manifest (outside .current/) follows knowledge.
  const remoteManifest = gitOk(["show", `refs/remotes/origin/dev:${MANIFEST_REL}`], p);
  assert.equal(readConductorFile(p, MANIFEST_REL, git, knowledgeOnly), fs.readFileSync(env.manifest, "utf8"), "knowledge local: the working tree");
  assert.match(readConductorFile(p, MANIFEST_REL, git, repo) ?? "", /remote edit/, "knowledge repo: origin/dev");
  assert.doesNotMatch(readConductorFile(p, MANIFEST_REL, git, repo) ?? "", /local edit/);
  assert.match(remoteManifest, /remote edit/, "sanity: origin/dev holds the remote edit");
  assert.equal(readConductorFile(p, MANIFEST_REL, git, local), readConductorFile(p, MANIFEST_REL, git, repo), "artifacts does not move a key outside .current/");

  // Boundary: keys outside the primary are absent on both sides.
  fs.writeFileSync(path.join(env.dir, "outside.md"), "outside\n");
  for (const run of [repo, local, knowledgeOnly]) {
    assert.equal(readConductorFile(p, "../outside.md", git, run), undefined, `../outside.md under ${JSON.stringify(run.config)}`);
    assert.equal(readConductorFile(p, "", git, run), undefined, "empty key");
  }
});
