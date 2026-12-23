import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  ROOT, loadConductor, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, sendWaveDone, messages, gitOk, git,
  INTEGRATOR_SLASH, EXIT, OUT, takeoverLine, MANIFEST_REL, handOver,
} from "./fixtures/e466/harness.mjs";
import { manifestText } from "./fixtures/e443b/harness.mjs";

const extra = [];
after(() => {
  cleanup();
  for (const d of extra) fs.rmSync(d, { recursive: true, force: true });
});

const CONFIG_REL = ".current/.config.json";

const refusedNotOnMain = (key) => `conductor: refused — ${key} is not on origin/main`;
const refusedFetchPrefix = "conductor: refused — git fetch origin main failed: ";
const SOP_ANCHOR = "The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`.";
const SOP_READS =
  "**Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`. A file git does not track in this workspace — the manifest under `\"knowledge\": \"local\"`, `.current/.config.json` under `\"artifacts\": \"local\"` — is read from the primary checkout; any other is read from `origin/<target>` after a fetch, never from the working tree, since the integrator switches this checkout between branches. `<target>` is the run's target branch: `open --record <record> --target <branch>` when the human names one, else the origin's default branch, else `main`; `open` prints it and refuses when the fetch fails or the manifest is not there.";
const TOOL_CALLS_HEAD = "**Tool calls**: `node <agc install>/scripts/conductor.mjs <command>`";

const writeConfig = (dir, obj) =>
  fs.writeFileSync(path.join(dir, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...obj }, null, 2) + "\n");

function moveOriginMain(env, change) {
  const clone = path.join(env.dir, `clone-${extra.length}-${Date.now()}`);
  gitOk(["clone", "-q", "--branch", "main", path.join(env.dir, "origin.git"), clone], env.dir);
  gitOk(["config", "user.email", "qa@example.invalid"], clone);
  gitOk(["config", "user.name", "qa"], clone);
  gitOk(["config", "commit.gpgsign", "false"], clone);
  change(clone);
  gitOk(["add", "-A"], clone);
  gitOk(["commit", "-q", "-m", "origin/main moves"], clone);
  gitOk(["push", "-q", "origin", "main"], clone);
}

async function openWave1(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h), 0, dump(h));
  return { h, driver: h.driver, id: h.driver.opens.at(-1).id };
}

test("S1: on a checked-out branch whose manifest and .current/.config.json differ from origin/main, wave-done takes the wave list and waveDoneAt from origin/main and opens the next wave's integrator", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const { driver, id: id1 } = await openWave1(C, env);
  const win1 = driver.win(id1);
  const openWrites = win1.writes.length;

  moveOriginMain(env, (clone) => writeConfig(clone, { waveDoneAt: "pr-open" }));

  gitOk(["checkout", "-q", "-b", "integration"], env.primary);
  const baseSha = gitOk(["rev-parse", "HEAD~1"], env.primary);
  fs.writeFileSync(env.manifest, manifestText({ base: baseSha, lanes: [{ lane: "t1", tickets: ["T1"], wave: 1 }] }));
  writeConfig(env.primary, { waveDoneAt: "merged" });
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "integration branch: one wave, merged"], env.primary);
  const wtManifest = fs.readFileSync(env.manifest, "utf8");
  const wtConfig = fs.readFileSync(path.join(env.primary, CONFIG_REL), "utf8");

  sendWaveDone(env, { wave: 1, pr: 42 });
  const h = makeDeps({ driver, answers: { pr: "OPEN", handoff: 0 } });
  const { s } = await handOver(C, env, h);

  assert.ok(!h.err.some((l) => l.includes("pull request #42 is")), `no unmet pull-request fact\n${dump(h)}`);
  assert.equal(messages(env.toIntegrator).length, 0, "no reply.unmet to the integrator");
  assert.deepEqual(win1.writes.slice(openWrites), sent(EXIT), "the wave-1 integrator is closed");
  assert.equal(s.calls.closeFinished.length, 1, "one launcher close-finished run");
  assert.equal(driver.opens.length, 3, "the conductor window, then the wave-2 integrator (origin/main has two waves)");
  const id2 = driver.opens.at(-1).id;
  assert.deepEqual(driver.win(id2).writes, sent(INTEGRATOR_SLASH, takeoverLine(MANIFEST_REL, 2)), "wave 2 take-over line");
  assert.ok(s.out.includes(OUT.opened(2, id2)), dump(s));
  assert.ok(!h.out.includes(OUT.allDone(MANIFEST_REL)) && !s.out.includes(OUT.allDone(MANIFEST_REL)), "not all waves done: the working tree's one-wave list is not read");
  const st = readState(env);
  assert.deepEqual([st.wave, st.windowId, st.step, st.manifest], [2, id2, "integrator-open", MANIFEST_REL]);

  assert.equal(gitOk(["rev-parse", "--abbrev-ref", "HEAD"], env.primary), "integration", "still on the integrator's branch");
  assert.equal(fs.readFileSync(env.manifest, "utf8"), wtManifest, "working-tree manifest untouched");
  assert.equal(fs.readFileSync(path.join(env.primary, CONFIG_REL), "utf8"), wtConfig, "working-tree config untouched");
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "no file left in the working tree");
});

test("S2: open --manifest of a manifest that exists in the working tree but not on origin/main is refused naming the path, and no window opens", async () => {
  const C = await loadConductor();
  const env = makeEnv();
  const key = "specs/fanout-e476-fixture.md";
  const abs = path.join(env.primary, key);
  fs.copyFileSync(env.manifest, abs);

  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", abs, "--wave", "1"], h), 1, dump(h));
  assert.deepEqual(h.err, [refusedNotOnMain(key)], `exactly the refusal naming the manifest path\n${dump(h)}`);
  assert.equal(h.driver.opens.length, 0, "no window opened");
  assert.equal(fs.existsSync(env.statePath), false, "no state written");
  assert.equal(h.calls.prState.length + h.calls.handoffCheck.length + h.calls.closeFinished.length, 0, "no seam runs");

  gitOk(["add", key], env.primary);
  gitOk(["commit", "-q", "-m", "local only"], env.primary);
  const hl = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", abs, "--wave", "1"], hl), 1, dump(hl));
  assert.deepEqual(hl.err, [refusedNotOnMain(key)], dump(hl));
  assert.equal(hl.driver.opens.length, 0);

  gitOk(["push", "-q", "origin", "main"], env.primary);
  const hp = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", abs, "--wave", "1"], hp), 0, dump(hp));
  assert.equal(hp.driver.opens.length, 1);
  assert.equal(readState(env).manifest, key, "state records the primary-relative key");

  const envO = makeEnv();
  const outside = path.join(envO.dir, "outside.md");
  fs.copyFileSync(envO.manifest, outside);
  const ho = makeDeps();
  assert.equal(await cli(C, envO, ["open", "--manifest", outside, "--wave", "1"], ho), 1, dump(ho));
  assert.deepEqual(ho.err, [refusedNotOnMain("../outside.md")], dump(ho));
  assert.equal(ho.driver.opens.length, 0);
  assert.equal(fs.existsSync(envO.statePath), false);

  const envF = makeEnv();
  gitOk(["remote", "remove", "origin"], envF.primary);
  const why = git(["fetch", "-q", "origin", "main"], envF.primary).stderr.split("\n")[0];
  assert.ok(why.length > 0, "git explains the failed fetch");
  const hf = makeDeps();
  assert.equal(await cli(C, envF, ["open", "--manifest", envF.manifest, "--wave", "1"], hf), 1, dump(hf));
  assert.deepEqual(hf.err, [refusedFetchPrefix + why], dump(hf));
  assert.equal(hf.driver.opens.length, 0);
  assert.equal(fs.existsSync(envF.statePath), false);
});

test("S3: the composed conductor prompt and the SOP file say the manifest and .current/.config.json are read only through conductor.mjs, from the primary checkout or origin/<target>, never from the working tree", async () => {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-conductor.md"), "utf8");
  const toolCalls = raw.split("\n").filter((l) => l.startsWith(TOOL_CALLS_HEAD));
  assert.equal(toolCalls.length, 1, "the SOP has one Tool calls line");
  assert.ok(toolCalls[0].includes(SOP_ANCHOR + " " + SOP_READS), "sop.reads sits on the Tool calls line, after the anchor and one space");

  const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
  const { fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e476-prompt-"));
  extra.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  const text = buildPromptForRole("skill-conductor.md", "Conductor", ws).messages[0].content.text;
  const servedToolCalls = text.split("\n").filter((l) => l.startsWith(fillInstallRoot(TOOL_CALLS_HEAD)));
  assert.equal(servedToolCalls.length, 1, "the composed prompt serves one Tool calls line (install path filled)");
  assert.ok(servedToolCalls[0].includes(fillInstallRoot(SOP_ANCHOR + " " + SOP_READS)), "the composed Tool calls line serves sop.reads after the anchor");
  assert.ok(text.includes("never from the working tree"), "composed prompt: never from the working tree");
});

test("S4: with waveDoneAt pr-open in the working tree and no .current/.config.json on origin/main, wave-done uses the default merged, reports the open pull request unmet and keeps the integrator open", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { waveDoneAt: "pr-open" } });
  const { driver, id: id1 } = await openWave1(C, env);
  const win1 = driver.win(id1);
  const openWrites = win1.writes.length;

  moveOriginMain(env, (clone) => fs.rmSync(path.join(clone, ".current", ".config.json")));
  assert.match(fs.readFileSync(path.join(env.primary, CONFIG_REL), "utf8"), /"waveDoneAt": "pr-open"/);

  sendWaveDone(env, { wave: 1, pr: 42 });
  const h = makeDeps({ driver, answers: { pr: "OPEN", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], h), 1, dump(h));
  const fact = OUT.factPr(42, "OPEN", "merged", "MERGED");
  assert.ok(h.err.includes(OUT.unmet(1, fact)), `the default waveDoneAt merged decides\n${dump(h)}`);
  assert.equal(win1.writes.length, openWrites, "no /exit: the integrator is kept open");
  assert.equal(h.calls.closeFinished.length, 0, "no close-finished run");
  assert.equal(driver.opens.length, 1, "no window opened");
  const replies = messages(env.toIntegrator);
  assert.equal(replies.length, 1, "one reply to the integrator");
  assert.equal(replies[0].body.trim(), OUT.replyUnmet(1, [fact]));
  assert.equal(readState(env).step, "integrator-open", "state untouched");
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "the working-tree config is not rewritten");
});
