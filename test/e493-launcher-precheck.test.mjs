import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  ROOT, loadConductor, loadLaunch, makeEnv, makeDeps, cleanup, cli, sent, dump, readState, gitOk,
  INTEGRATOR_SLASH, OUT, fanoutLine, RECORD_REL,
} from "./fixtures/e466/harness.mjs";

after(() => cleanup());

const LAUNCHER_PREFIX = "refused — the lane launcher would refuse: ";
const TIER_REASON = "cutApprovalAutoTier.manifest is not true in .current/.config.json";
const TIER_FIX = '; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it';
const ITERM_REASON = "iTerm2 is not installed; only iTerm2 is supported";
const ITERM_FIX = "; fix: install iTerm2 — the launcher opens lane windows only there";
const FALLBACK_FIX = "remove it (a lane never switches its role's model)";
const S1_LINE = "refused — the lane launcher would refuse: cutApprovalAutoTier.manifest is not true in .current/.config.json; fix: the human sets \"cutApprovalAutoTier\": { \"manifest\": true } in .current/.config.json — the conductor never sets it";
const SOP_PRECHECK = "Before any window opens, `open` runs the lane launcher's config and host checks and refuses with each reason; pass them on to the human and stop.";

const START_STEP_HEAD = "1. **Start**: `conductor.mjs state`.";

const TIER_ON = { cutApprovalAutoTier: { manifest: true } };

const launcherLines = (h) => [...h.out, ...h.err].filter((l) => l.includes(LAUNCHER_PREFIX));

function standInHost(env, { iterm = true, trust = true, userSettings } = {}) {
  const home = path.join(env.dir, "home");
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  const claudeJson = path.join(home, ".claude.json");
  const projects = trust ? { [env.primary]: { hasTrustDialogAccepted: true } } : {};
  fs.writeFileSync(claudeJson, JSON.stringify({ projects }, null, 2) + "\n");
  const userSettingsFile = path.join(home, ".claude", "settings.json");
  if (userSettings !== undefined) fs.writeFileSync(userSettingsFile, JSON.stringify(userSettings, null, 2) + "\n");
  const managedDir = path.join(env.dir, "managed");
  return {
    itermInstalled: () => iterm,
    host: {
      claudeJson,
      userSettings: userSettingsFile,
      managedSettings: path.join(managedDir, "managed-settings.json"),
      managedDropInDir: path.join(managedDir, "managed-settings.d"),
    },
  };
}

function depsWithChecks(C, host) {
  const h = makeDeps();
  h.checked = [];
  h.deps.launcherChecks = (primary) => {
    h.checked.push(primary);
    return C.launcherRefusals(primary, host);
  };
  return h;
}

function assertNothingOpened(env, h, what) {
  assert.equal(h.driver.opens.length, 0, `${what}: no window opens\n${dump(h)}`);
  assert.equal(fs.existsSync(env.statePath), false, `${what}: no state file is written`);
  assert.equal(fs.existsSync(env.mailbox), false, `${what}: no conductor mailbox is written`);
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", `${what}: no file left in the working tree`);
}

const configText = (env) => fs.readFileSync(path.join(env.primary, ".current", ".config.json"), "utf8");

test("E493 S1: open --record on a primary whose config has no cutApprovalAutoTier prints exactly the tier refusal line with its fix, opens no window, writes no state file and exits 1", async () => {
  const C = await loadConductor();
  assert.equal(typeof C.launcherRefusals, "function", "tools/conductor.ts exports launcherRefusals(primary, host)");

  const env = makeEnv();
  const before = configText(env);
  const h = depsWithChecks(C, standInHost(env));
  assert.equal(await cli(C, env, ["open", "--record", env.record], h), 1, `exit status 1\n${dump(h)}`);

  assert.deepEqual(launcherLines(h), [OUT.refused(S1_LINE.slice("refused — ".length))], `exactly the S1 line\n${dump(h)}`);
  assert.ok(h.err.includes(`conductor: ${S1_LINE}`), `the refusal goes to stderr through the conductor's refused wrapper\n${dump(h)}`);
  assert.ok(h.checked.length >= 1, "open ran the launcher checks");
  for (const p of h.checked) assert.equal(fs.realpathSync(p), fs.realpathSync(env.primary), "the checks run for the primary checkout");
  assertNothingOpened(env, h, "S1");
  assert.equal(configText(env), before, "the conductor never sets the tier (R15)");

  for (const tier of [{}, { manifest: false }, { manifest: "true" }, { manifest: 1 }, null]) {
    const e = makeEnv({ config: { cutApprovalAutoTier: tier } });
    const hb = depsWithChecks(C, standInHost(e));
    assert.equal(await cli(C, e, ["open", "--record", e.record], hb), 1, `tier ${JSON.stringify(tier)}: exit 1\n${dump(hb)}`);
    assert.deepEqual(launcherLines(hb), [`conductor: ${S1_LINE}`], `tier ${JSON.stringify(tier)}: the S1 line\n${dump(hb)}`);
    assertNothingOpened(e, hb, `tier ${JSON.stringify(tier)}`);
  }
});

test("E493 S2: with a passing tier and a stand-in user settings file setting fallbackModel, open --record prints one out.refused-launcher line naming that file and ending with the launcher's own fix, and opens no window", async () => {
  const C = await loadConductor();
  const L = await loadLaunch();
  assert.equal(typeof C.launcherRefusals, "function", "tools/conductor.ts exports launcherRefusals(primary, host)");

  const env = makeEnv({ config: TIER_ON });
  const host = standInHost(env, { userSettings: { fallbackModel: "x" } });
  const file = host.host.userSettings;
  const h = depsWithChecks(C, host);
  assert.equal(await cli(C, env, ["open", "--record", env.record], h), 1, `exit status 1\n${dump(h)}`);

  const lines = launcherLines(h);
  assert.equal(lines.length, 1, `one out.refused-launcher line\n${dump(h)}`);
  assert.equal(lines[0], `conductor: ${LAUNCHER_PREFIX}${L.OUT.refusedFallback(file)}`, "the launcher's refusedFallback text verbatim, nothing appended");
  assert.ok(lines[0].includes(file), "the line names the stand-in settings file");
  assert.ok(lines[0].endsWith(FALLBACK_FIX), "the line ends with the launcher's own fix");
  assert.ok(h.err.includes(lines[0]), "on stderr");
  assertNothingOpened(env, h, "S2");
  assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), { fallbackModel: "x" }, "the conductor never changes a settings file (R15)");

  const e2 = makeEnv({ config: TIER_ON });
  const host2 = standInHost(e2, { iterm: false, trust: false, userSettings: { fallbackModel: "x" } });
  const h2 = depsWithChecks(C, host2);
  assert.equal(await cli(C, e2, ["open", "--record", e2.record], h2), 1, dump(h2));
  assert.deepEqual(launcherLines(h2), [
    `conductor: ${LAUNCHER_PREFIX}${ITERM_REASON}${ITERM_FIX}`,
    `conductor: ${LAUNCHER_PREFIX}${L.OUT.refusedTrust}`,
    `conductor: ${LAUNCHER_PREFIX}${L.OUT.refusedFallback(host2.host.userSettings)}`,
  ], `one line per reason, in order\n${dump(h2)}`);
  assert.equal(L.OUT.refusedIterm, ITERM_REASON, "the iTerm2 reason is the launcher's own text");
  assertNothingOpened(e2, h2, "S2 several reasons");

  const e3 = makeEnv();
  const host3 = standInHost(e3, { userSettings: { fallbackModel: "x" } });
  const h3 = depsWithChecks(C, host3);
  assert.equal(await cli(C, e3, ["open", "--record", e3.record], h3), 1, dump(h3));
  assert.deepEqual(launcherLines(h3), [
    `conductor: ${LAUNCHER_PREFIX}${TIER_REASON}${TIER_FIX}`,
    `conductor: ${LAUNCHER_PREFIX}${L.OUT.refusedFallback(host3.host.userSettings)}`,
  ], `tier first, then the host reason\n${dump(h3)}`);
  assertNothingOpened(e3, h3, "S2 tier and host");
});

test("E493 S3: open --manifest <manifest> --wave 2 with a config without the tier refuses with out.refused-launcher and opens no window", async () => {
  const C = await loadConductor();
  assert.equal(typeof C.launcherRefusals, "function", "tools/conductor.ts exports launcherRefusals(primary, host)");

  const env = makeEnv();
  const h = depsWithChecks(C, standInHost(env));
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], h), 1, `exit status 1\n${dump(h)}`);
  assert.deepEqual(launcherLines(h), [`conductor: ${S1_LINE}`], `the tier refusal line\n${dump(h)}`);
  assert.ok(h.err.includes(`conductor: ${S1_LINE}`), "on stderr");
  assertNothingOpened(env, h, "S3");
});

test("E493 S4: with a passing tier and no host refusal, launcherRefusals returns no reason and open --record opens the integrator window as before", async () => {
  const C = await loadConductor();
  assert.equal(typeof C.launcherRefusals, "function", "tools/conductor.ts exports launcherRefusals(primary, host)");

  const env = makeEnv({ config: TIER_ON });
  const host = standInHost(env);
  assert.deepEqual(C.launcherRefusals(env.primary, host), [], "every check passes: no reason");

  const h = depsWithChecks(C, host);
  assert.equal(await cli(C, env, ["open", "--record", env.record], h), 0, dump(h));
  assert.deepEqual(h.err, [], dump(h));
  assert.deepEqual(launcherLines(h), [], "no out.refused-launcher line");
  assert.ok(h.checked.length >= 1, "open ran the launcher checks");

  assert.equal(h.driver.opens.length, 1, "one integrator window");
  const id = h.driver.opens[0].id;
  assert.deepEqual(h.driver.win(id).writes, sent(INTEGRATOR_SLASH, fanoutLine(RECORD_REL)), "integrator prompt line, then fan-out <record>");
  assert.ok(h.out.includes(OUT.opened(1, id)), dump(h));
  const st = readState(env);
  assert.deepEqual([st.record, st.wave, st.windowId, st.step], [RECORD_REL, 1, id, "integrator-open"]);
  assert.equal(gitOk(["status", "--porcelain"], env.primary), "", "no file left in the working tree");
});

test("E493 S5: content/skill-conductor.md's Loop Start step holds sop.precheck once, and the SOP holds it nowhere else", () => {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-conductor.md"), "utf8");
  const lines = raw.split("\n");
  const loopAt = lines.indexOf("## Loop");
  assert.ok(loopAt >= 0, "the SOP has a ## Loop section");
  const loopEnd = lines.findIndex((l, i) => i > loopAt && l.startsWith("## "));
  const start = lines.slice(loopAt + 1, loopEnd < 0 ? lines.length : loopEnd).filter((l) => l.startsWith(START_STEP_HEAD));
  assert.equal(start.length, 1, "the Loop section has one Start step");
  assert.equal(start[0].split(SOP_PRECHECK).length - 1, 1, `sop.precheck appears once on the Start step\n${start[0]}`);
  assert.equal(raw.split(SOP_PRECHECK).length - 1, 1, "sop.precheck appears once in the SOP");
  assert.doesNotMatch(SOP_PRECHECK, /\b[A-Z]\d{3,}\b/, "the shipped line carries no bare ticket id");
});
