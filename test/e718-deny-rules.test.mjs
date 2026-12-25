import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  cleanup, openIntegratorThenConductor, openLane, RULES_EVERY_WINDOW, RULES_PUSH_AND_PULL_REQUEST,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const LAUNCH_OPTIONS = {
  lane: { model: "sonnet", effort: "high" },
  integrator: { model: "opus", effort: "high" },
  conductor: { model: "sonnet" },
};
const CONFIGS = [
  ["neither unattendedAfterMinutes nor launchOptions", {}],
  ["unattendedAfterMinutes", { unattendedAfterMinutes: 30 }],
  ["launchOptions", { launchOptions: LAUNCH_OPTIONS }],
  ["unattendedAfterMinutes and launchOptions", { unattendedAfterMinutes: 30, launchOptions: LAUNCH_OPTIONS }],
];

function assertRefuses({ args }, rules, label) {
  const at = args.indexOf("--settings");
  assert.ok(at !== -1, `${label}: the window has settings: ${JSON.stringify(args)}`);
  const settings = JSON.parse(args[at + 1]);
  assert.deepEqual(settings, { permissions: { denyInsteadOfPrompting: true, deny: rules } }, `${label}: refuses instead of asking, with exactly these rules`);
  assert.ok(!settings.permissions.deny.some((rule) => rule.includes("git merge")), `${label}: the merge that a ticket names stays possible`);
}

test("E718 S5: a lane, an integrator and a fresh conductor each refuse the git operations that no role may run, and a lane and a conductor also refuse a push and the commands that open or merge a pull request", async () => {
  assert.deepEqual([RULES_EVERY_WINDOW.length, RULES_PUSH_AND_PULL_REQUEST.length], [14, 5], "sanity: the two lists of the ticket");
  const withoutPush = RULES_EVERY_WINDOW;
  const withPush = [...RULES_EVERY_WINDOW, ...RULES_PUSH_AND_PULL_REQUEST];
  for (const [label, config] of CONFIGS) {
    assertRefuses(await openLane(config), withPush, `lane, config with ${label}`);
    const windows = await openIntegratorThenConductor(config);
    assertRefuses(windows.integrator, withoutPush, `integrator, config with ${label}`);
    assertRefuses(windows.conductor, withPush, `fresh conductor, config with ${label}`);
  }
});
