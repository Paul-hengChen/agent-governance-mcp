import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import {
  SCRIPT as LAUNCHER, loadLaunch, makeEnv, makeDeps, runCli, cleanup, gitOk, writeConfig, writeJson, standInPrograms, makeHome, machineEnv, onMachine,
} from "./fixtures/e443b/harness.mjs";
import { SCRIPT as CONDUCTOR, makeEnv as makeRunEnv, cleanup as cleanupRuns } from "./fixtures/e466/harness.mjs";

after(() => {
  cleanup();
  cleanupRuns();
});

const NEITHER = "neither iTerm2 nor tmux is installed; the windows open in one of them";
const LINUX_NO_TMUX = "tmux is not installed; on Linux the windows open only in tmux";
const SWITCH_TMUX = "agc.windowDriver is tmux, and tmux is not installed";
const SWITCH_ITERM2 = "agc.windowDriver is iterm2, and iTerm2 is not installed";
const SWITCH_VALUE = (value) => `agc.windowDriver is "${value}"; it is iterm2 or tmux`;
const OTHER_SYSTEM = "on this system the launcher opens no windows; it opens them on macOS and on Linux";
const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const WOULD_REFUSE = (reason) => `not ready — the lane launcher would refuse: ${reason}`;
const SWITCH = "agc.windowDriver";
const TIER_ON = { cutApprovalAutoTier: { manifest: true } };

const opens = (kind) => ({ ok: true, kind });
const refuses = (reason) => ({ ok: false, reason });
const BOOLEANS = [true, false];

async function chooser() {
  const { chooseWindowDriver } = await loadLaunch();
  return (system, iterm2, tmux, setting = "") => chooseWindowDriver({ system, iterm2, tmux, setting });
}

test("S1: a Mac with iTerm2 and no switch opens iTerm2 windows, with tmux installed and without", async () => {
  const choose = await chooser();
  for (const tmux of BOOLEANS) assert.deepEqual(choose("darwin", true, tmux), opens("iterm2"), `tmux installed: ${tmux}`);
});

test("S2: without iTerm2 and without a switch the windows are tmux windows where tmux is installed, and otherwise macOS and Linux each refuse with their own sentence", async () => {
  const choose = await chooser();
  assert.deepEqual(choose("darwin", false, true), opens("tmux"), "macOS with tmux");
  assert.deepEqual(choose("darwin", false, false), refuses(NEITHER), "macOS with neither");
  for (const iterm2 of BOOLEANS) {
    assert.deepEqual(choose("linux", iterm2, true), opens("tmux"), `Linux with tmux, iTerm2 ${iterm2}`);
    assert.deepEqual(choose("linux", iterm2, false), refuses(LINUX_NO_TMUX), `Linux without tmux, iTerm2 ${iterm2}`);
  }
});

test("S3: the switch decides before the machine, refuses for a program that is not installed and for any other value, and counts as not set when it is empty or white space", async () => {
  const choose = await chooser();
  for (const other of BOOLEANS) {
    for (const system of ["darwin", "linux"]) {
      assert.deepEqual(choose(system, other, true, "tmux"), opens("tmux"), `tmux on ${system}, iTerm2 ${other}`);
      assert.deepEqual(choose(system, other, false, "tmux"), refuses(SWITCH_TMUX), `tmux on ${system} without tmux, iTerm2 ${other}`);
      assert.deepEqual(choose(system, false, other, "iterm2"), refuses(SWITCH_ITERM2), `iterm2 on ${system} without iTerm2, tmux ${other}`);
      for (const value of ["Tmux", "iTerm2", "screen", "tmux iterm2"]) {
        assert.deepEqual(choose(system, other, other, value), refuses(SWITCH_VALUE(value)), `${value} on ${system}, both programs ${other}`);
      }
    }
    assert.deepEqual(choose("darwin", true, other, "iterm2"), opens("iterm2"), `iterm2 on macOS, tmux ${other}`);
  }
  for (const blank of ["", " ", " \t\n"]) {
    assert.deepEqual(choose("darwin", true, true, blank), opens("iterm2"), `${JSON.stringify(blank)} on a Mac with both`);
    assert.deepEqual(choose("darwin", false, false, blank), refuses(NEITHER), `${JSON.stringify(blank)} on a Mac with neither`);
    assert.deepEqual(choose("linux", false, true, blank), opens("tmux"), `${JSON.stringify(blank)} on Linux with tmux`);
  }
});

test("S4: a system that is neither macOS nor Linux is refused, whatever the switch and the installed programs are", async () => {
  const choose = await chooser();
  for (const system of ["win32", "freebsd"]) {
    for (const setting of ["tmux", "", "iterm2", "screen"]) {
      for (const installed of BOOLEANS) {
        assert.deepEqual(choose(system, installed, installed, setting), refuses(OTHER_SYSTEM), `${system}, switch "${setting}", both programs ${installed}`);
      }
    }
  }
});

function clone({ tmux, gitConfig } = {}) {
  const env = makeRunEnv({ config: TIER_ON });
  const linked = path.join(env.dir, "linked");
  gitOk(["worktree", "add", "-q", "-b", "linked", linked], env.primary);
  const outside = path.join(env.dir, "outside");
  fs.mkdirSync(outside);
  const programs = standInPrograms(env.dir, { tmux });
  const machine = { programs, home: makeHome(env.dir, { gitConfig }) };
  const run = (script, args, cwd, variables = {}) => {
    const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8", timeout: 60_000, env: { ...machineEnv(machine), ...variables } });
    assert.equal(r.status, 1, `refused, exit 1\n${r.stdout}${r.stderr}`);
    return r.stderr.split("\n");
  };
  const launcher = (variables) => run(LAUNCHER, [env.manifest], outside, variables);
  const precheck = (cwd = env.primary, variables = {}) => run(CONDUCTOR, ["precheck", "--record", env.record], cwd, variables);
  const setSwitch = (value) => gitOk(["config", SWITCH, value], env.primary);
  const everyone = (variables) => ({ launcher: launcher(variables), primary: precheck(env.primary, variables), "linked worktree": precheck(linked, variables) });
  return { ...env, programs, launcher, precheck, setSwitch, everyone };
}

const namesSwitch = (lines) => lines.filter((line) => line.includes("windowDriver"));
const TRUST_MISSING = "the primary checkout has no trust entry of its own";

function assertNamesNoSwitch(printed, what) {
  for (const [who, lines] of Object.entries(printed)) {
    assert.deepEqual(namesSwitch(lines), [], `${what}: ${who}`);
    assert.ok(lines.some((line) => line.includes(TRUST_MISSING)), `${what}: ${who} came to the host check\n${lines.join("\n")}`);
  }
}

test("S5: the switch is read from git's config of the clone, by the launcher from outside the repository and by precheck in every worktree, and from no config key and no environment variable", () => {
  const c = clone();
  c.setSwitch("tmux");
  const { launcher, ...prechecks } = c.everyone();
  assert.deepEqual(namesSwitch(launcher), [REFUSED(SWITCH_TMUX)], launcher.join("\n"));
  for (const [where, lines] of Object.entries(prechecks)) {
    const named = namesSwitch(lines);
    assert.equal(named.length, 1, `${where}\n${lines.join("\n")}`);
    assert.ok(named[0].startsWith(WOULD_REFUSE(SWITCH_TMUX)), `${where}: ${named[0]}`);
  }

  gitOk(["config", "--unset", SWITCH], c.primary);
  assertNamesNoSwitch(c.everyone(), "no switch");

  writeConfig(c.primary, { ...TIER_ON, windowDriver: "tmux" });
  assertNamesNoSwitch(c.everyone({ AGC_WINDOW_DRIVER: "tmux" }), "a config key and an environment variable");
});

test("S6: the launcher prints the refusal of the choice before the other reasons of the host check, exits 1, opens no window and starts no lane", async () => {
  const L = await loadLaunch();
  const cases = {
    [NEITHER]: { system: "darwin", iterm2: false, tmux: false, setting: "" },
    [LINUX_NO_TMUX]: { system: "linux", iterm2: false, tmux: false, setting: "" },
    [SWITCH_TMUX]: { system: "darwin", iterm2: true, tmux: false, setting: "tmux" },
    [SWITCH_ITERM2]: { system: "linux", iterm2: false, tmux: true, setting: "iterm2" },
    [SWITCH_VALUE("screen")]: { system: "darwin", iterm2: true, tmux: true, setting: "screen" },
    [OTHER_SYSTEM]: { system: "win32", iterm2: false, tmux: true, setting: "tmux" },
  };
  for (const [reason, facts] of Object.entries(cases)) {
    for (const alone of BOOLEANS) {
      const env = makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"] }], trust: alone });
      if (!alone) writeJson(env.host.userSettings, { fallbackModel: "sonnet" });
      const others = alone ? [] : [L.OUT.refusedTrust, L.OUT.refusedFallback(env.host.userSettings)];
      const h = makeDeps(env, { facts, maxPolls: 1 });
      const { code } = await runCli(L, [env.manifest], h.deps);
      assert.deepEqual(h.err, [reason, ...others].map(REFUSED), "the refusal of the choice comes first");
      assert.deepEqual([code, h.out], [1, []], reason);
      assert.deepEqual([h.driver.opens, h.calls.featureStart], [[], []], `${reason}: no window and no lane`);
      assert.ok(!fs.existsSync(env.statePath) && !fs.existsSync(env.lockPath) && !fs.existsSync(env.worktree("t1")), `${reason}: nothing is written`);
      assert.deepEqual([...new Set(h.calls.windowFacts)], [env.primary], "the facts are asked for the manifest's clone");
    }
  }
});

test("S9: the host check reads the managed settings of Claude Code under /etc/claude-code on Linux and under /Library on macOS, and the person's files under the home directory", async () => {
  const L = await loadLaunch();
  const { dir } = makeEnv({ lanes: [] });
  const programs = standInPrograms(dir);
  const home = makeHome(dir);
  const pathsOn = (system) => onMachine({ programs, home, system }, () => L.createHostDeps().host);
  const own = { claudeJson: path.join(home, ".claude.json"), userSettings: path.join(home, ".claude", "settings.json") };
  assert.deepEqual(await pathsOn("linux"), {
    ...own, managedSettings: "/etc/claude-code/managed-settings.json", managedDropInDir: "/etc/claude-code/managed-settings.d",
  });
  assert.deepEqual(await pathsOn("darwin"), {
    ...own,
    managedSettings: "/Library/Application Support/ClaudeCode/managed-settings.json",
    managedDropInDir: "/Library/Application Support/ClaudeCode/managed-settings.d",
  });
});

test("S18: a tmux that exits 1 for tmux -V counts as not installed, and one that exits 0 as installed, for the launcher and for precheck", () => {
  for (const [exit, lines] of [[1, 1], [0, 0]]) {
    const c = clone({ tmux: exit });
    c.setSwitch("tmux");
    const launcher = c.launcher();
    const precheck = c.precheck();
    assert.deepEqual(namesSwitch(launcher), Array(lines).fill(REFUSED(SWITCH_TMUX)), `exit ${exit}, launcher\n${launcher.join("\n")}`);
    const named = namesSwitch(precheck);
    assert.equal(named.length, lines, `exit ${exit}, precheck\n${precheck.join("\n")}`);
    assert.ok(named.every((line) => line.startsWith(WOULD_REFUSE(SWITCH_TMUX))), named.join("\n"));
    const asked = c.programs.calls("tmux");
    assert.ok(asked.length > 0, `exit ${exit}: tmux was asked`);
    assert.ok(asked.every((args) => args.length === 1 && args[0] === "-V"), `exit ${exit}: tmux was asked for its version only\n${JSON.stringify(asked)}`);
  }
});

test("S19: a switch in the user's global git config counts, the clone's own value comes before it, and white space around the value is dropped", () => {
  const c = clone({ gitConfig: "[agc]\n\twindowDriver = tmux\n" });
  const assertNamed = (reason, what) => {
    const lines = c.precheck();
    const named = namesSwitch(lines);
    assert.equal(named.length, 1, `${what}\n${lines.join("\n")}`);
    assert.ok(named[0].startsWith(WOULD_REFUSE(reason)), `${what}: ${named[0]}`);
  };
  assertNamed(SWITCH_TMUX, "the global value alone");
  c.setSwitch("screen");
  assertNamed(SWITCH_VALUE("screen"), "the clone's own value before the global one");
  c.setSwitch(" tmux ");
  assert.equal(fs.readFileSync(path.join(c.gitCommonDir, "config"), "utf8").includes('" tmux "'), true, "git keeps the white space in its file");
  assertNamed(SWITCH_TMUX, "white space around the value");
});
