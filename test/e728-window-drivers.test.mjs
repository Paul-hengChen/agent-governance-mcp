import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { createItermDriver } from "../dist/tools/lane-launch.js";
import { createTmuxDriver } from "../dist/tools/window-tmux.js";
import * as launching from "./fixtures/e443b/harness.mjs";
import {
  loadConductor, makeEnv, makeDeps, makeStartEnv, command, readState, cleanup, dump, gitOk, standInPrograms, makeHome, onMachine, NOT_READY, OUT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const TIER_ON = { cutApprovalAutoTier: { manifest: true } };
const ACTIONS = ["close", "exists", "open", "read", "type"];
const ITERM_ID = launching.ITERM_WINDOW;
const TMUX_ID = "agc-3f9c12ab";
const TMUX_ID_FORM = /^agc-[0-9a-f]{8}$/;
const PROGRAMS = { iterm2: "osascript", tmux: "tmux" };
const otherThan = (kind) => (kind === "tmux" ? "iterm2" : "tmux");
const one = (lane, ticket) => ({ lane, tickets: [ticket], wave: 1, deps: [] });

function assertOnly(programs, kind, expected, what) {
  assert.deepEqual(programs.actions(PROGRAMS[kind]), expected, `${what}: the stand-in for ${PROGRAMS[kind]} got every call`);
  assert.deepEqual(programs.calls(PROGRAMS[otherThan(kind)]).filter((args) => args[0] !== "-V"), [], `${what}: none went to ${PROGRAMS[otherThan(kind)]}`);
  const onOwnServer = programs.calls("tmux").filter((args) => args[0] !== "-V").every((args) => args[0] === "-L" && args[1] === "agc");
  assert.ok(onOwnServer, `${what}: every tmux window is on agc's own server`);
}

async function useWindow(driver, kind, what) {
  const id = await driver.open("true");
  assert.match(id, kind === "tmux" ? TMUX_ID_FORM : /^7341$/, `${what}: the window's id`);
  assert.ok((await driver.contents(id)).includes(launching.READY_LINE), `${what}: the screen`);
  await driver.writeText(id, "text", true);
  assert.equal(await driver.exists(id), true, `${what}: the window is there`);
  await driver.close(id);
  assert.equal(await driver.exists(id), false, `${what}: the window is gone`);
}

async function runLane({ L, C }, env, machine, closer, what) {
  const h = launching.makeDeps(env, { onPoll: () => launching.laneReport(env, "t1") });
  const { clock, out, err, featureStart } = h.deps;
  const launch = (...flags) =>
    launching.runCli(L, [env.manifest, ...flags], { ...L.createHostDeps(), clock, out, err, featureStart, host: env.host });
  assert.equal((await onMachine(machine, () => launch())).code, 0, `${what}\n${h.err.join("\n")}`);
  const { windowId } = launching.laneRecord(env, "t1");
  assert.ok(h.out.includes(`started t1 — window ${windowId}`), `${what}\n${h.out.join("\n")}`);
  const close = {
    launcher: async () => (await launch("--close-finished")).code,
    conductor: () => C.createConductorHostDeps().closeFinished(env.manifest),
  }[closer];
  assert.equal(await onMachine(machine, close), 0, `${what}\n${h.err.join("\n")}`);
  assert.equal(launching.laneRecord(env, "t1").windowClosed, true, `${what}: the ${closer} closed the window`);
}

test("S7: the launcher and the conductor each hold the driver of the chosen kind, and when the choice refuses every action on a window is rejected with its sentence", async () => {
  const L = await launching.loadLaunch();
  const C = await loadConductor();
  const env = launching.makeEnv({ lanes: [one("t1", "T1")] });
  const elsewhere = makeEnv();
  const set = (dir, setting) => (setting === "" ? gitOk(["config", "--unset-all", "agc.windowDriver"], dir) : gitOk(["config", "agc.windowDriver", setting], dir));
  const machineOf = (options, cwd, system = "darwin") => {
    const programs = standInPrograms(env.dir, { osascript: true, ...options });
    return { programs, home: makeHome(env.dir, { iterm2: true, trusts: env.primary }), system, cwd };
  };
  const holders = {
    launcher: [elsewhere.primary, () => L.createHostDeps(env.primary).driver],
    conductor: [env.primary, () => C.createConductorHostDeps().driver],
  };

  for (const [setting, kind, system] of [["tmux", "tmux", "darwin"], ["tmux", "tmux", "linux"], ["iterm2", "iterm2", "darwin"], ["", "iterm2", "darwin"], ["", "tmux", "linux"]]) {
    set(env.primary, setting);
    set(elsewhere.primary, otherThan(kind));
    for (const [who, [cwd, driverOf]] of Object.entries(holders)) {
      const what = `${who}, switch "${setting}" on ${system}`;
      const machine = machineOf({ tmux: 0 }, cwd, system);
      await onMachine(machine, () => useWindow(driverOf(), kind, what));
      assertOnly(machine.programs, kind, ACTIONS, what);
    }
    if (setting === "") set(env.primary, "tmux");
  }

  for (const kind of ["tmux", "iterm2"]) {
    for (const closer of ["launcher", "conductor"]) {
      const run = launching.makeEnv({ lanes: [one("t1", "T1")] });
      set(run.primary, kind);
      set(elsewhere.primary, otherThan(kind));
      const machine = { ...machineOf({ tmux: 0 }, elsewhere.primary), home: makeHome(env.dir, { iterm2: true, trusts: run.primary }) };
      const what = `a lane of a clone with ${kind}, from a clone with ${otherThan(kind)}, closed by the ${closer}`;
      await runLane({ L, C }, run, machine, closer, what);
      assertOnly(machine.programs, kind, ["exists", "open", "read", "type"], what);
    }
  }

  for (const [setting, tmux, reason] of [
    ["screen", 0, 'agc.windowDriver is "screen"; it is iterm2 or tmux'],
    ["tmux", 1, "agc.windowDriver is tmux, and tmux is not installed"],
  ]) {
    set(env.primary, setting);
    set(elsewhere.primary, "iterm2");
    for (const [who, [cwd, driverOf]] of Object.entries(holders)) {
      const { programs, ...rest } = machineOf({ tmux }, cwd);
      await onMachine({ programs, ...rest }, async () => {
        const driver = driverOf();
        const rejected = (action, what) => assert.rejects(action, { message: reason }, `${who}, ${reason}: ${what}`);
        await rejected(driver.open("true"), "open");
        for (const id of [ITERM_ID, TMUX_ID]) {
          await rejected(driver.contents(id), `read ${id}`);
          await rejected(driver.writeText(id, "text", true), `type into ${id}`);
          await rejected(driver.exists(id), `ask for ${id}`);
          await rejected(driver.close(id), `close ${id}`);
        }
      });
      assert.deepEqual([programs.actions("tmux"), programs.actions("osascript")], [[], []], `${who}, ${reason}: neither program is asked for a window`);
    }
  }
});

test("S8: precheck, open --record and start each name what the lane launcher would refuse, followed by the fix of that reason where it has one, and open no window", async () => {
  const C = await loadConductor();
  const env = makeStartEnv({ config: TIER_ON });
  const { host } = launching.makeEnv({ lanes: [] });
  fs.writeFileSync(host.claudeJson, JSON.stringify({ projects: { [env.primary]: { hasTrustDialogAccepted: true } } }));
  const cases = [
    [{ system: "darwin", iterm2: false, tmux: false, setting: "" },
      "neither iTerm2 nor tmux is installed; the windows open in one of them", "; fix: install iTerm2 or tmux"],
    [{ system: "linux", iterm2: false, tmux: false, setting: "" },
      "tmux is not installed; on Linux the windows open only in tmux", "; fix: install tmux"],
    [{ system: "darwin", iterm2: true, tmux: false, setting: "tmux" },
      "agc.windowDriver is tmux, and tmux is not installed", "; fix: install tmux, or run git config --unset agc.windowDriver"],
    [{ system: "linux", iterm2: false, tmux: true, setting: "iterm2" },
      "agc.windowDriver is iterm2, and iTerm2 is not installed", "; fix: install iTerm2 on a Mac, or run git config --unset agc.windowDriver"],
    [{ system: "darwin", iterm2: true, tmux: true, setting: "screen" }, 'agc.windowDriver is "screen"; it is iterm2 or tmux', ""],
    [{ system: "win32", iterm2: false, tmux: true, setting: "tmux" }, "on this system the launcher opens no windows; it opens them on macOS and on Linux", ""],
  ];
  const files = () => fs.readdirSync(env.gitCommonDir).filter((name) => name.startsWith("agc-"));
  const before = files();
  for (const [facts, reason, fix] of cases) {
    const asked = [];
    const windowFacts = (primary) => {
      asked.push(primary);
      return facts;
    };
    const patch = (deps) => { deps.launcherChecks = (primary) => C.launcherRefusals(primary, { windowFacts, host }); };
    const line = `the lane launcher would refuse: ${reason}${fix}`;
    for (const [argv, printed] of [
      [["precheck", "--record", env.recordKey], `${NOT_READY}${line}`],
      [["open", "--record", env.recordKey], OUT.refused(line)],
      [["start", "--record", env.recordKey], `${NOT_READY}${line}`],
    ]) {
      const h = await command(C, env, argv, { patch });
      const what = `${argv[0]}, ${reason}\n${dump(h)}`;
      assert.equal(h.code, 1, what);
      assert.deepEqual(h.err, [printed], what);
      assert.deepEqual(h.driver.opens, [], what);
    }
    assert.deepEqual([...new Set(asked)], [env.primary], "the facts are asked for the conductor's clone");
  }
  assert.deepEqual(files(), before, "no state, no note and no mailbox is left");
});

function goneTmux() {
  const calls = [];
  const run = (args) => {
    calls.push(args);
    throw Object.assign(new Error("Command failed: tmux"), { status: 1, stderr: `can't find session: ${TMUX_ID}\n` });
  };
  return { calls, driver: createTmuxDriver({ run }) };
}

function goneIterm() {
  const calls = [];
  const run = (lines, args) => {
    calls.push([...lines, ...args]);
    return "false\n";
  };
  return { calls, driver: createItermDriver(run) };
}

test("S12: a window of the other kind is never taken for gone, neither a lane's by the launcher nor an integrator's by check", async () => {
  const L = await launching.loadLaunch();
  const C = await loadConductor();
  const kinds = [
    ["an iTerm2 id, tmux windows", ITERM_ID, goneTmux, { system: "darwin", iterm2: true, tmux: true, setting: "tmux" }],
    ["a tmux id, iTerm2 windows", TMUX_ID, goneIterm, launching.MAC_WITH_ITERM2],
  ];
  for (const [what, id, windows, facts] of kinds) {
    const env = launching.makeEnv({ lanes: [one("t1", "T1")] });
    await launching.runCore(L, env, launching.makeDeps(env, { maxPolls: 1 }).deps);
    const launch = launching.readState(env);
    const record = launch.manifests[env.manifestKey].lanes.t1;
    assert.equal(record.status, "running", `${what}: the lane runs`);
    record.windowId = id;
    launching.writeJson(env.statePath, launch);

    const lane = windows();
    const h = launching.makeDeps(env, { driver: lane.driver, facts, maxPolls: 3 });
    const { stopped } = await launching.runCore(L, env, h.deps);
    assert.equal(stopped, true, `${what}: the launcher goes on watching the lane\n${h.err.join("\n")}`);
    assert.equal(h.clock.polls, 4, `${what}: it looked at the lane more than once`);
    assert.deepEqual([...h.out, ...h.err].filter((line) => line.startsWith("window gone") || line.startsWith("started ") || line.startsWith("resumed ")), [], what);
    const { status, windowId } = launching.laneRecord(env, "t1");
    assert.deepEqual([status, windowId], ["running", id], `${what}: the lane's record`);
    assert.deepEqual(lane.calls, [], `${what}: no window is opened, and none is asked for by an id of the other form`);

    const run = makeEnv();
    const opened = makeDeps();
    assert.equal(await C.runConductorCli(["open", "--manifest", run.manifest, "--wave", "1"], opened.deps, run.primary), 0, dump(opened));
    fs.writeFileSync(run.statePath, `${JSON.stringify({ ...readState(run), windowId: id }, null, 2)}\n`);
    assert.equal(readState(run).step, "integrator-open");
    const bytes = fs.readFileSync(run.statePath, "utf8");
    const integrator = windows();
    const checked = makeDeps({ driver: integrator.driver });
    await C.runConductorCli(["check"], checked.deps, run.primary).catch((error) => checked.err.push(error.message));
    assert.ok(checked.err.some((line) => line.includes(id)), `${what}: check fails for the window's id\n${dump(checked)}`);
    assert.deepEqual([...checked.out, ...checked.err].filter((line) => line.includes("integrator gone")), [], what);
    assert.equal(fs.readFileSync(run.statePath, "utf8"), bytes, `${what}: the state file is as it was`);
    assert.deepEqual(integrator.calls, [], `${what}: no window is opened or asked for`);
  }
});
