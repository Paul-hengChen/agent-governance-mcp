import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  claudeArgs, cleanup, loadLaunch, openIntegratorThenConductor, openLane, RULES_EVERY_WINDOW, RULES_PUSH_AND_PULL_REQUEST,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const unusableLine = (name) => `lane-launch: ${name} in .current/.config.json cannot be used; it is left out`;
const optionLines = (err) => err.filter((line) => line.includes("launchOptions"));
const WITHOUT_PUSH = { denyInsteadOfPrompting: true, deny: RULES_EVERY_WINDOW };
const WITH_PUSH = { denyInsteadOfPrompting: true, deny: [...RULES_EVERY_WINDOW, ...RULES_PUSH_AND_PULL_REQUEST] };
const PERMISSIONS = { lane: WITH_PUSH, integrator: WITHOUT_PUSH, conductor: WITH_PUSH };
const KINDS = ["lane", "integrator", "conductor"];
const FOUR_KEYS = {
  disableClaudeAiConnectors: true,
  enableArtifact: false,
  autoMemoryEnabled: false,
  disableBundledSkills: true,
};

function argAfter({ args }, option, label) {
  const at = args.indexOf(option);
  assert.ok(at !== -1, `${label}: the window has ${option}: ${JSON.stringify(args)}`);
  return args[at + 1];
}

async function openAll(config) {
  return { lane: await openLane(config), ...(await openIntegratorThenConductor(config)) };
}

function assertSettings(windows, expected, label) {
  for (const kind of KINDS) {
    assert.deepEqual(
      JSON.parse(argAfter(windows[kind], "--settings", `${label} ${kind}`)),
      { ...expected[kind], permissions: PERMISSIONS[kind] },
      `${label} ${kind}: the keys the config names for this kind, beside the rules agc sets itself`,
    );
  }
}

test("E722 S9: a lane, an integrator and a fresh conductor each start with the settings keys that launchOptions names for that kind of window, beside the rules agc sets itself", async () => {
  const integrator = { enableArtifact: true, disableBundledSkills: false };
  const windows = await openAll({ launchOptions: { lane: { model: "sonnet", settings: FOUR_KEYS }, integrator: { settings: integrator }, conductor: { effort: "high" } } });
  assertSettings(windows, { lane: FOUR_KEYS, integrator, conductor: {} }, "settings for two kinds");
  assert.equal(argAfter(windows.lane, "--model", "lane"), "sonnet", "the model of the same kind still counts");
  assert.equal(argAfter(windows.conductor, "--effort", "conductor"), "high", "the effort of a kind without settings still counts");
  for (const kind of KINDS) assert.deepEqual(windows[kind].err, [], `${kind}: nothing is written to standard error`);
});

test("E722 S10: a kind without settings, and one whose settings are empty, start with the rules agc sets itself and nothing else", async () => {
  const windows = await openAll({ launchOptions: { lane: { model: "sonnet" }, integrator: { settings: {} } } });
  assertSettings(windows, { lane: {}, integrator: {}, conductor: {} }, "no settings");
  for (const kind of KINDS) assert.deepEqual(windows[kind].err, [], `${kind}: nothing is written to standard error`);
});

test("E722 S11: a key that is not one of the four, permissions among them, is left out and named on standard error, the four still count, and the window refuses what it refused before", async () => {
  const asked = {
    permissions: { allow: ["Bash(git push:*)"], deny: [], denyInsteadOfPrompting: false },
    autoMemoryEnabled: false,
    model: "opus",
    syncClaudeAiSkills: false,
    syncClaudeAiPlugins: false,
    "two words": true,
    "\u001b[31mred": true,
    "": true,
    enableArtifact: false,
  };
  const kept = { autoMemoryEnabled: false, enableArtifact: false };
  const windows = await openAll({ launchOptions: { lane: { settings: asked }, integrator: { settings: asked }, conductor: { settings: asked } } });
  assertSettings(windows, { lane: kept, integrator: kept, conductor: kept }, "other keys asked for");
  const named = KINDS.flatMap((kind) => [
    unusableLine(`launchOptions.${kind}.settings.permissions`),
    unusableLine(`launchOptions.${kind}.settings.model`),
    unusableLine(`launchOptions.${kind}.settings.syncClaudeAiSkills`),
    unusableLine(`launchOptions.${kind}.settings.syncClaudeAiPlugins`),
    unusableLine(`a key of launchOptions.${kind}.settings`),
  ]);
  for (const kind of KINDS) {
    assert.deepEqual(optionLines(windows[kind].err), named, `opening the ${kind} names each left-out key once, a key that is not letters, digits, _ and - without its text, and nothing else`);
  }

  const L = await loadLaunch();
  for (const kind of KINDS) {
    const args = claudeArgs(L.launchCommand("/work/tree", kind, kind, { settings: { permissions: asked.permissions, autoMemoryEnabled: false } }), "/work/tree");
    assert.deepEqual(JSON.parse(argAfter({ args }, "--settings", `${kind} built directly`)), { autoMemoryEnabled: false, permissions: PERMISSIONS[kind] }, `${kind}: a caller that hands permissions to the command itself gets the rules of agc too`);
  }
});

test("E722 S12: settings that are not an object are left out and named on standard error, the model and the effort of that kind still count, and every window opens", async () => {
  for (const [label, value] of [["a string", "autoMemoryEnabled"], ["a list", [{ autoMemoryEnabled: false }]], ["null", null], ["a number", 7], ["true", true]]) {
    const windows = await openAll({ launchOptions: { lane: { model: "sonnet", effort: "high", settings: value }, integrator: { settings: { enableArtifact: false } } } });
    assertSettings(windows, { lane: {}, integrator: { enableArtifact: false }, conductor: {} }, label);
    assert.equal(argAfter(windows.lane, "--model", label), "sonnet", `${label}: the model still counts`);
    assert.equal(argAfter(windows.lane, "--effort", label), "high", `${label}: the effort still counts`);
    for (const kind of KINDS) {
      assert.deepEqual(optionLines(windows[kind].err), [unusableLine("launchOptions.lane.settings")], `${label}: opening the ${kind} names the unusable settings once and nothing else`);
    }
  }
});

test("E722 S13: a value of one of the four keys that is not true or false is left out and named on standard error, and the other keys still count", async () => {
  for (const [label, value] of [["a string", "false"], ["a number", 0], ["null", null], ["a list", [false]], ["an object", { value: false }]]) {
    const windows = await openAll({ launchOptions: { lane: { model: "sonnet", settings: { autoMemoryEnabled: value, enableArtifact: false } }, conductor: { settings: { disableBundledSkills: true } } } });
    assertSettings(windows, { lane: { enableArtifact: false }, integrator: {}, conductor: { disableBundledSkills: true } }, label);
    assert.equal(argAfter(windows.lane, "--model", label), "sonnet", `${label}: the model still counts`);
    for (const kind of KINDS) {
      assert.deepEqual(optionLines(windows[kind].err), [unusableLine("launchOptions.lane.settings.autoMemoryEnabled")], `${label}: opening the ${kind} names the value once and nothing else`);
    }
  }
});

test("E722 S18: a left-out key of 64 characters is named with its text, and one of 65 characters without it", async () => {
  const longestNamed = "Az09_-".padEnd(64, "k");
  const tooLong = "Az09_-".padEnd(65, "k");
  const asked = { [longestNamed]: true, [tooLong]: true, enableArtifact: false };
  const kept = { enableArtifact: false };
  const windows = await openAll({ launchOptions: { lane: { settings: asked }, integrator: { settings: asked }, conductor: { settings: asked } } });
  assertSettings(windows, { lane: kept, integrator: kept, conductor: kept }, "long keys asked for");
  const named = KINDS.flatMap((kind) => [
    unusableLine(`launchOptions.${kind}.settings.${longestNamed}`),
    unusableLine(`a key of launchOptions.${kind}.settings`),
  ]);
  for (const kind of KINDS) {
    assert.deepEqual(windows[kind].err, named, `opening the ${kind} writes a key of 64 allowed characters to standard error, never one of 65, and nothing else`);
  }
});
