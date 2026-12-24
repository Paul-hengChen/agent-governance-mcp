import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import * as launcher from "./fixtures/e443b/harness.mjs";
import * as conductor from "./fixtures/e466/harness.mjs";

after(() => {
  launcher.cleanup();
  conductor.cleanup();
});

const SETTINGS = { permissions: { denyInsteadOfPrompting: true } };
const CONFIGS = [
  ["without unattendedAfterMinutes", {}],
  ["with unattendedAfterMinutes", { unattendedAfterMinutes: 30 }],
];

function readOptions(args, label) {
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    assert.ok(args[i].startsWith("-") && i + 1 < args.length, `${label}: options come as flag and value: ${JSON.stringify(args)}`);
    assert.ok(!(args[i] in options), `${label}: ${args[i]} is given once`);
    options[args[i]] = args[i + 1];
  }
  return options;
}

function assertOptions(args, name, label) {
  const options = readOptions(args, label);
  assert.deepEqual(Object.keys(options).sort(), ["--permission-mode", "--settings", "-n"], `${label}: the options Claude Code is started with`);
  assert.equal(options["--permission-mode"], "bypassPermissions", `${label}: bypass permission mode`);
  assert.equal(options["-n"], name, `${label}: the window's name`);
  assert.deepEqual(JSON.parse(options["--settings"]), SETTINGS, `${label}: the one setting and nothing else`);
}

function assertOpenedWith(command, dir, name, label) {
  const prefix = `cd '${dir}' && claude `;
  assert.ok(command.startsWith(prefix), `${label}: Claude Code starts in ${dir}: ${command}`);
  const args = [...command.slice(prefix.length).matchAll(/'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2]);
  assertOptions(args, name, label);
}

async function openLane(config) {
  const L = await launcher.loadLaunch();
  const env = launcher.makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"], wave: 1, deps: [] }], config });
  const h = launcher.makeDeps(env, { onPoll: () => launcher.laneReport(env, "t1") });
  await launcher.runCore(L, env, h.deps);
  assert.equal(h.driver.opens.length, 1, h.out.join("\n"));
  return { command: h.driver.opens[0].command, dir: env.worktree("t1") };
}

async function openIntegratorThenConductor(config) {
  const C = await conductor.loadConductor();
  const env = conductor.makeEnv({ config });
  const opened = conductor.makeDeps();
  const argv = ["open", "--manifest", env.manifest, "--wave", "1"];
  assert.equal(await conductor.cli(C, env, argv, opened), 0, conductor.dump(opened));
  conductor.sendWaveDone(env, { wave: 1, pr: 42 });
  const handover = conductor.makeDeps({ driver: opened.driver });
  assert.equal(await conductor.cli(C, env, ["wave-done"], handover), 0, conductor.dump(handover));
  const commands = opened.driver.opens.map((o) => o.command);
  assert.equal(commands.length, 2, `the integrator, then the fresh conductor\n${conductor.dump(handover)}`);
  return { integrator: commands[0], conductor: commands[1], dir: env.primary };
}

test("E701 S1: a lane, an integrator and a fresh conductor each start in bypass permission mode with their name and with --settings holding only permissions.denyInsteadOfPrompting true, with and without unattendedAfterMinutes", async (t) => {
  for (const [label, config] of CONFIGS) {
    await t.test(`the launcher's lane, ${label}`, async () => {
      const lane = await openLane(config);
      assertOpenedWith(lane.command, lane.dir, "t1", "lane");
    });
    await t.test(`the conductor's integrator and fresh conductor, ${label}`, async () => {
      const windows = await openIntegratorThenConductor(config);
      assertOpenedWith(windows.integrator, windows.dir, "integrator", "integrator");
      assertOpenedWith(windows.conductor, windows.dir, "conductor", "fresh conductor");
    });
  }
});

test("E701 S2: a shell hands the setting to Claude Code as one argument, with the name after -n, in a worktree whose path has spaces, quotes and a $(…)", async (t) => {
  if (process.platform === "win32") return t.skip("POSIX shell behaviour");
  const L = await launcher.loadLaunch();
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e701-s2-")));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const worktree = path.join(tmp, `wt it's a "q" $(touch PWNED) dir`);
  const bin = path.join(tmp, "bin");
  const mark = path.join(tmp, "claude-ran");
  fs.mkdirSync(worktree);
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, "claude"), '#!/bin/sh\nprintf \'%s\\0\' "$(pwd -P)" "$@" > "$E701_MARK"\n', { mode: 0o755 });

  const r = spawnSync("/bin/sh", ["-c", L.launchCommand(worktree, "lane-a")], {
    cwd: tmp,
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, E701_MARK: mark },
    timeout: 20_000,
  });
  assert.equal(r.status, 0, r.stderr);
  const [cwd, ...args] = fs.readFileSync(mark, "utf8").split("\0").slice(0, -1);
  assert.equal(cwd, worktree, "Claude Code runs in the worktree");
  assertOptions(args, "lane-a", "arguments the shell handed over");
  for (const dir of [tmp, worktree]) assert.ok(!fs.existsSync(path.join(dir, "PWNED")), "the $(…) in the path did not run");
});
