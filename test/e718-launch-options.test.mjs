import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import {
  cleanup, cli, dump, claudeArgs, gitOk, loadConductor, loadLaunch, makeDeps, makeEnv, openIntegratorThenConductor, openLane,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const CONFIG_REL = path.join(".current", ".config.json");
const unusableLine = (name) => `lane-launch: ${name} in .current/.config.json cannot be used; it is left out`;
const optionLines = (err) => err.filter((line) => line.includes("launchOptions"));

function withoutSettings(args, label) {
  const at = args.indexOf("--settings");
  assert.ok(at !== -1, `${label}: the window has settings: ${JSON.stringify(args)}`);
  return args.toSpliced(at, 2);
}

function assertWindow(window, name, options, label) {
  assert.deepEqual(
    withoutSettings(window.args, label),
    ["--permission-mode", "bypassPermissions", ...options, "-n", name],
    `${label}: bypass permission mode, exactly the options the config names, and the window's name last`,
  );
}

async function openAll(config) {
  return { lane: await openLane(config), ...(await openIntegratorThenConductor(config)) };
}

function assertWindows(windows, { lane = [], integrator = [], conductor = [] }, label = "") {
  assertWindow(windows.lane, "t1", lane, `${label} lane`);
  assertWindow(windows.integrator, "integrator", integrator, `${label} integrator`);
  assertWindow(windows.conductor, "conductor", conductor, `${label} fresh conductor`);
}

test("E718 S1: a lane, an integrator and a fresh conductor each start with the model and the effort that launchOptions names for that kind of window, and with no option it does not name", async () => {
  const windows = await openAll({ launchOptions: { lane: { model: "sonnet", effort: "high" }, integrator: { model: "opus" } } });
  assertWindows(windows, { lane: ["--model", "sonnet", "--effort", "high"], integrator: ["--model", "opus"] });
  for (const [kind, { err }] of Object.entries(windows)) assert.deepEqual(optionLines(err), [], `${kind}: usable values are not reported`);
});

test("E718 S2: without launchOptions in the config no window names a model or an effort", async () => {
  const windows = await openAll({});
  assertWindows(windows, {});
  for (const [kind, { err }] of Object.entries(windows)) assert.deepEqual(optionLines(err), [], `${kind}: an absent key is not reported`);
});

test("E718 S3: a launchOptions value that cannot be used is left out and named on standard error by its place in the file, every usable value still counts, every window opens, and an undefined kind or field is not named", async () => {
  const cases = [
    {
      label: "single values",
      launchOptions: {
        lane: { model: "", effort: "high", temperature: "warm" },
        integrator: { model: 7, effort: "   " },
        conductor: "opus",
        reviewer: { model: "haiku" },
      },
      used: { lane: ["--effort", "high"] },
      named: ["launchOptions.lane.model", "launchOptions.integrator.model", "launchOptions.integrator.effort", "launchOptions.conductor"],
    },
    { label: "a list as the key", launchOptions: ["opus"], used: {}, named: ["launchOptions"] },
    { label: "null as the key", launchOptions: null, used: {}, named: ["launchOptions"] },
    {
      label: "null and a list below the key",
      launchOptions: { lane: null, integrator: ["opus"], conductor: { model: "sonnet", effort: null } },
      used: { conductor: ["--model", "sonnet"] },
      named: ["launchOptions.lane", "launchOptions.integrator", "launchOptions.conductor.effort"],
    },
  ];
  for (const { label, launchOptions, used, named } of cases) {
    const windows = await openAll({ launchOptions });
    assertWindows(windows, used, label);
    for (const [kind, { err }] of Object.entries(windows)) {
      assert.deepEqual(optionLines(err), named.map(unusableLine), `${label}: opening the ${kind} names each unusable value once and nothing else`);
    }
  }
});

test("E718 S4: a shell hands the model, the effort and the settings to Claude Code as one unchanged argument each, with the name after -n, in a worktree whose path has spaces", async (t) => {
  if (process.platform === "win32") return t.skip("POSIX shell behaviour");
  const model = "opus[1m]";
  const effort = ` it's "high" $(touch PWNED)`;
  const L = await loadLaunch();
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e718-s4-")));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const worktree = path.join(tmp, "a worktree with spaces");
  const bin = path.join(tmp, "bin");
  const mark = path.join(tmp, "claude-ran");
  fs.mkdirSync(worktree);
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, "claude"), '#!/bin/sh\nprintf \'%s\\0\' "$(pwd -P)" "$@" > "$E718_MARK"\n', { mode: 0o755 });

  const command = L.launchCommand(worktree, "lane-a", "lane", { model, effort });
  const r = spawnSync("/bin/sh", ["-c", command], {
    cwd: tmp,
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, E718_MARK: mark },
    timeout: 20_000,
  });
  assert.equal(r.status, 0, r.stderr);
  const [cwd, ...args] = fs.readFileSync(mark, "utf8").split("\0").slice(0, -1);
  assert.equal(cwd, worktree, "Claude Code runs in the worktree");
  assertWindow({ args }, "lane-a", ["--model", model, "--effort", effort], "arguments the shell handed over");
  assert.equal(typeof JSON.parse(args[args.indexOf("--settings") + 1]), "object", "the settings arrive as one argument that parses");
  for (const dir of [tmp, worktree]) assert.ok(!fs.existsSync(path.join(dir, "PWNED")), "the $(…) in the effort did not run");
});

test("E718 S6: the conductor takes the integrator's model from the config on origin/<target>, and from the primary checkout's config under artifacts local", async () => {
  const C = await loadConductor();
  const naming = (model, extra = {}) => ({ schema_version: 2, ...extra, launchOptions: { integrator: { model } } });
  for (const { label, extra, expected } of [
    { label: "tracked config", extra: {}, expected: "opus" },
    { label: "artifacts local", extra: { artifacts: "local" }, expected: "sonnet" },
  ]) {
    const env = makeEnv({ config: naming("opus", extra) });
    fs.writeFileSync(path.join(env.primary, CONFIG_REL), `${JSON.stringify(naming("sonnet", extra), null, 2)}\n`);
    const onTarget = JSON.parse(gitOk(["show", "origin/main:.current/.config.json"], env.primary));
    assert.equal(onTarget.launchOptions.integrator.model, "opus", "sanity: the target branch names another model than the primary checkout");

    const h = makeDeps();
    assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h), 0, `${label}\n${dump(h)}`);
    assert.equal(h.driver.opens.length, 1, `${label}: one window`);
    const args = claudeArgs(h.driver.opens[0].command, env.primary);
    assertWindow({ args }, "integrator", ["--model", expected], label);
  }
});
