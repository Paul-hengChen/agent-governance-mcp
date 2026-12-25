import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { LANE_SETTINGS, loadLaunch } from "./fixtures/e466/harness.mjs";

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
  assert.deepEqual(JSON.parse(options["--settings"]), JSON.parse(LANE_SETTINGS), `${label}: a lane's settings and nothing else`);
}

test("E701 S2: a shell hands the setting to Claude Code as one argument, with the name after -n, in a worktree whose path has spaces, quotes and a $(…)", async (t) => {
  if (process.platform === "win32") return t.skip("POSIX shell behaviour");
  const L = await loadLaunch();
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
