import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, dump, conduct, sendWaveDone, handOver, writeLaunchRecords, OUT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const configFile = (env) => path.join(env.primary, ".current", ".config.json");
const setLocalConfig = (env, config) => fs.writeFileSync(configFile(env), `${JSON.stringify({ schema_version: 2, ...config }, null, 2)}\n`);
const warning = (reason) => `unattendedAfterMinutes is set but ${reason}: every pull request waits for a person to merge it`;
const isWarning = (line) => line.includes("unattendedAfterMinutes");
const openArgs = (env) => ["open", "--manifest", env.manifest, "--wave", "1"];

test("E699-S11: open warns with the reason when unattendedAfterMinutes is set and no pull request merges by itself, and still opens the window", async () => {
  const C = await loadConductor();
  const cases = [
    [{ unattendedAfterMinutes: 30, prAutoMerge: false }, "prAutoMerge is not true"],
    [{ unattendedAfterMinutes: 30 }, "prAutoMerge is not true"],
    [{ unattendedAfterMinutes: 30, prAutoMerge: true, waveDoneAt: "pr-open" }, "waveDoneAt is pr-open"],
    [{ unattendedAfterMinutes: 30, waveDoneAt: "pr-open" }, "prAutoMerge is not true and waveDoneAt is pr-open"],
    [{ unattendedAfterMinutes: 30, prAutoMerge: true }, undefined],
    [{ prAutoMerge: false, waveDoneAt: "pr-open" }, undefined],
  ];
  for (const [config, reason] of cases) {
    const env = makeEnv();
    setLocalConfig(env, config);
    const h = await conduct(C, env, openArgs(env));
    const why = `${JSON.stringify(config)}, only in the primary checkout\n${dump(h)}`;
    assert.equal(h.code, 0, why);
    assert.equal(h.driver.opens.length, 1, `the window opens: ${why}`);
    assert.ok(h.out.includes(OUT.opened(1, h.driver.opens[0].id)), why);
    assert.deepEqual(h.err.filter(isWarning), reason === undefined ? [] : [warning(reason)], why);
    assert.deepEqual(h.out.filter(isWarning), [], `the warning goes to stderr: ${why}`);
    if (reason !== undefined) {
      const at = (kind, match) => h.timeline.findIndex((e) => e.kind === kind && match(e));
      assert.ok(at("open", () => true) < at("err", (e) => isWarning(e.line)), `the window opens first: ${why}`);
    }
  }

  const env = makeEnv({ config: { unattendedAfterMinutes: 30 } });
  const first = await conduct(C, env, openArgs(env));
  writeLaunchRecords(env, { t1: 1 });
  sendWaveDone(env, { wave: 1, pr: 42 });
  const { s } = await handOver(C, env, makeDeps({ driver: first.driver }), { wave: 1 });
  assert.ok(s.out.some((l) => l.startsWith("opened integrator — wave 2")), dump(s));
  assert.deepEqual([...s.out, ...s.err].filter(isWarning), [], "only the command open warns, not wave-done");
});

test("E699-S12: state prints unattendedAfterMinutes from the primary checkout's config when it is set, and only its own line without the key", async () => {
  const C = await loadConductor();
  const none = (env) => OUT.stateLine({ manifest: "—", record: "—", wave: 0, window: "—", step: "none", mailbox: env.mailbox });
  const recorded = (env, window) =>
    OUT.stateLine({ manifest: env.manifestKey, record: "—", wave: 1, window, step: "integrator-open", mailbox: env.mailbox });

  const pushed = { env: makeEnv({ config: { unattendedAfterMinutes: 30 } }), extra: ["unattendedAfterMinutes: 30"] };
  const local = { env: makeEnv(), extra: ["unattendedAfterMinutes: 30"] };
  setLocalConfig(local.env, { unattendedAfterMinutes: 30 });
  const without = { env: makeEnv(), extra: [] };
  const removedLocally = { env: makeEnv({ config: { unattendedAfterMinutes: 30 } }), extra: [] };
  setLocalConfig(removedLocally.env, {});

  for (const [name, { env, extra }] of Object.entries({ pushed, local, without, removedLocally })) {
    const before = await conduct(C, env, ["state"]);
    assert.equal(before.code, 0, `${name}\n${dump(before)}`);
    assert.deepEqual(before.lines, [none(env), ...extra], `${name}, no recorded run`);
    assert.deepEqual(before.err, [], name);

    const h = makeDeps();
    assert.equal(await cli(C, env, openArgs(env), h), 0, `${name}\n${dump(h)}`);
    const run = await conduct(C, env, ["state"], { driver: h.driver });
    assert.equal(run.code, 0, `${name}\n${dump(run)}`);
    assert.deepEqual(run.lines, [recorded(env, h.driver.opens[0].id), ...extra], `${name}, a recorded run`);
  }
});
