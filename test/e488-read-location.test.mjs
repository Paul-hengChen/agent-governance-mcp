import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, gitOk, git,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, MANIFEST_REL, handOver, writeLaunchRecords,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

after(() => cleanup());

const refusedNotInPrimary = (key) => OUT.refused(`${key} is not in the primary checkout`);
const isTargetLine = (l) => /^target \S+ \(/.test(l);

const originOf = (env) => path.join(env.dir, "origin.git");

function devOnly(env) {
  const p = env.primary;
  gitOk(["branch", "-m", "main", "dev"], p);
  gitOk(["push", "-q", "origin", "dev"], p);
  gitOk(["--git-dir", originOf(env), "symbolic-ref", "HEAD", "refs/heads/dev"], env.dir);
  gitOk(["push", "-q", "origin", "--delete", "main"], p);
}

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

test("E488 S5: with artifacts and knowledge local, a manifest present only (untracked) in the primary checkout is accepted by open --manifest and by a wave-done report in a run with target dev; once removed, open --manifest refuses with is not in the primary checkout", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { artifacts: "local", knowledge: "local" } });
  devOnly(env);

  const h0 = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record, "--target", "dev"], h0), 0, dump(h0));
  const driver = h0.driver;
  assert.equal(await cli(C, env, ["close"], makeDeps({ driver })), 0);
  assert.equal(readState(env).target, "dev");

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

  const h1 = makeDeps({ driver });
  assert.equal(await cli(C, env, ["open", "--manifest", abs, "--wave", "2"], h1), 0, dump(h1));
  assert.deepEqual(h1.err, [], dump(h1));
  assert.deepEqual(h1.out.filter(isTargetLine), [], "run recorded: no target line");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(key, 2)));
  let st = readState(env);
  assert.deepEqual([st.manifest, st.wave, st.step, st.target], [key, 2, "integrator-open", "dev"]);

  const win2 = driver.win(id2);
  const openWrites = win2.writes.length;
  writeLaunchRecords(env, { t1: 1, t2: 2 }, { manifestKey: key });
  sendWaveDone(env, { wave: 2, manifest: key, pr: 42 });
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
  writeAt(env.dir, "outside/x/report.md", "outside\n");
  gitOk(["fetch", "-q", "origin", "dev"], env.primary);
  assert.equal(fs.existsSync(path.join(env.primary, dir, "a")), false, "precondition: a is not in the primary");

  const p = env.primary;
  const repo = { target: "dev", config: { artifacts: "repo" } };
  const local = { target: "dev", config: { artifacts: "local" } };
  const knowledgeOnly = { target: "dev", config: { knowledge: "local" } };

  assert.deepEqual(listConductorDir(p, dir, git, repo), ["a", "b"], "origin/dev tree, <dir>/ stripped, sorted");
  assert.deepEqual(listConductorDir(p, dir, git, local), ["c"], "the primary checkout's directory");
  assert.deepEqual(listConductorDir(p, dir, git, knowledgeOnly), ["a", "b"], "a .current/ key follows artifacts only");
  assert.deepEqual(listConductorDir(p, ".current/history/2026-12", git, repo), [], "absent on origin/dev");
  assert.deepEqual(listConductorDir(p, ".current/history/2026-12", git, local), [], "absent in the primary");
  assert.deepEqual(listConductorDir(p, "../outside", git, repo), [], "outside the primary: absent");
  assert.deepEqual(listConductorDir(p, "../outside", git, local), [], "outside the primary: absent");

  assert.equal(readConductorFile(p, `${dir}/a/report.md`, git, repo), "remote a\n");
  assert.equal(readConductorFile(p, `${dir}/a/report.md`, git, local), undefined, "not in the primary");
  assert.equal(readConductorFile(p, `${dir}/c/report.md`, git, local), "local c\n");
  assert.equal(readConductorFile(p, `${dir}/c/report.md`, git, repo), undefined, "not on origin/dev");
  assert.equal(readConductorFile(p, dir, git, repo), undefined, "a directory is absent (origin/dev)");
  assert.equal(readConductorFile(p, dir, git, local), undefined, "a directory is absent (primary)");
  assert.equal(readConductorFile(p, ".current/nope.json", git, repo), undefined);
  assert.equal(readConductorFile(p, ".current/nope.json", git, local), undefined);

  const remoteManifest = gitOk(["show", `refs/remotes/origin/dev:${MANIFEST_REL}`], p);
  assert.equal(readConductorFile(p, MANIFEST_REL, git, knowledgeOnly), fs.readFileSync(env.manifest, "utf8"), "knowledge local: the working tree");
  assert.match(readConductorFile(p, MANIFEST_REL, git, repo) ?? "", /remote edit/, "knowledge repo: origin/dev");
  assert.doesNotMatch(readConductorFile(p, MANIFEST_REL, git, repo) ?? "", /local edit/);
  assert.match(remoteManifest, /remote edit/, "sanity: origin/dev holds the remote edit");
  assert.equal(readConductorFile(p, MANIFEST_REL, git, local), readConductorFile(p, MANIFEST_REL, git, repo), "artifacts does not move a key outside .current/");

  fs.writeFileSync(path.join(env.dir, "outside.md"), "outside\n");
  for (const run of [repo, local, knowledgeOnly]) {
    assert.equal(readConductorFile(p, "../outside.md", git, run), undefined, `../outside.md under ${JSON.stringify(run.config)}`);
    assert.equal(readConductorFile(p, "", git, run), undefined, "empty key");
  }
});
