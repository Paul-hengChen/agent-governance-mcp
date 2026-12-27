import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  loadConductor, loadLaunch, makeEnv, makeDeps, cleanup, cli, dump, git, gitOk, readState,
  FakeDriver, USAGE, RECORD_REL, MAC_WITH_ITERM2,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const TIER_ON = { cutApprovalAutoTier: { manifest: true } };
const NOT_READY = "not ready — ";
const TIER_REASON =
  'the lane launcher would refuse: cutApprovalAutoTier.manifest is not true in .current/.config.json; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it';
const PRECHECK_USAGE = "precheck --record <record> [--target <branch>]";
const TEXT = {
  ready: (record) => `ready — start the conductor prompt, then send ${record} as the next message`,
  launcher: (reason) => `the lane launcher would refuse: ${reason}`,
  open: (id) => `an integrator is already open — window ${id}; close it first`,
  windowCheck: (id, why) => `integrator window ${id}: ${why}`,
  noRemote: (record) =>
    `no origin remote (prHost none): the conductor does not support this workspace yet; open a session with the integrator prompt and type fan-out ${record} — the integrator runs the lane launcher itself`,
  fetch: (branch, why) => `git fetch origin ${branch} failed: ${why}`,
  badState: (file) => `the conductor state ${file} does not parse; move it aside`,
  notOnTarget: (key, branch) => `${key} is not on origin/${branch}; fix: merge the record into ${branch}`,
  differs: (key, branch) =>
    `origin/${branch} has another version of ${key}; fix: bring the checkout up to date with origin/${branch}, or merge the change into ${branch}`,
  notInPrimary: (key) => `${key} is not in the primary checkout; fix: name the copy of the record in the primary checkout`,
};

function standInHost(env, userSettings) {
  const home = path.join(env.dir, "home");
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  const claudeJson = path.join(home, ".claude.json");
  fs.writeFileSync(claudeJson, JSON.stringify({ projects: { [env.primary]: { hasTrustDialogAccepted: true } } }));
  const userSettingsFile = path.join(home, ".claude", "settings.json");
  if (userSettings !== undefined) fs.writeFileSync(userSettingsFile, JSON.stringify(userSettings));
  const managedDir = path.join(env.dir, "managed");
  return {
    windowFacts: () => MAC_WITH_ITERM2,
    itermInstalled: () => true,
    host: {
      claudeJson,
      userSettings: userSettingsFile,
      managedSettings: path.join(managedDir, "managed-settings.json"),
      managedDropInDir: path.join(managedDir, "managed-settings.d"),
    },
  };
}

function checkedDeps(C, env, { driver, userSettings, realPrHost = false } = {}) {
  const h = makeDeps({ driver });
  const host = standInHost(env, userSettings);
  h.deps.launcherChecks = (primary) => C.launcherRefusals(primary, host);
  if (realPrHost) h.deps.prHost = (primary, run) => C.resolveConductorPrHost(primary, h.deps.git, run);
  return h;
}

async function precheck(C, env, { args = ["--record", env.record], cwd = env.primary, ...options } = {}) {
  const h = checkedDeps(C, env, options);
  const code = await C.runConductorCli(["precheck", ...args], h.deps, cwd);
  return { ...h, code };
}

const reasons = (h) => h.err.filter((l) => l.startsWith(NOT_READY)).map((l) => l.slice(NOT_READY.length));

function assertNotReady(h, expected, what) {
  assert.equal(h.code, 1, `${what}: exit 1\n${dump(h)}`);
  assert.deepEqual(reasons(h), expected, `${what}: one line per unmet condition, on stderr\n${dump(h)}`);
  assert.deepEqual(h.out.filter((l) => /ready — /.test(l)), [], `${what}: no verdict on stdout\n${dump(h)}`);
}

function assertReady(h, record, what) {
  assert.equal(h.code, 0, `${what}: exit 0\n${dump(h)}`);
  assert.equal(h.out.at(-1), TEXT.ready(record), `${what}: the ready line on stdout\n${dump(h)}`);
  assert.deepEqual(h.err, [], `${what}: nothing on stderr\n${dump(h)}`);
}

const bytesOf = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined);
const snapshot = (env) => ({
  state: bytesOf(env.statePath),
  mailbox: fs.existsSync(env.mailbox),
  toLane: bytesOf(env.toLane),
  toIntegrator: bytesOf(env.toIntegrator),
  workingTree: gitOk(["status", "--porcelain"], env.primary),
  head: gitOk(["rev-parse", "HEAD"], env.primary),
});
const ABSENT = { state: undefined, mailbox: false, toLane: undefined, toIntegrator: undefined };

function addRecord(env, { commit = false } = {}) {
  const key = "docs/discussions/2026-12-24-second-fixture.md";
  const file = path.join(env.primary, key);
  fs.copyFileSync(env.record, file);
  if (commit) {
    gitOk(["add", "--", key], env.primary);
    gitOk(["commit", "-q", "-m", "a second record"], env.primary);
  }
  return { key, file };
}

function editRecord(env) {
  fs.appendFileSync(env.record, "\nA ruling that was added later.\n");
}

function commitRecord(env) {
  gitOk(["add", "--", RECORD_REL], env.primary);
  gitOk(["commit", "-q", "-m", "the record changes"], env.primary);
}

async function openRun(C, env) {
  const h = makeDeps();
  assert.equal(await cli(C, env, ["open", "--record", env.record], h), 0, `the fixture run opens\n${dump(h)}`);
  return { driver: h.driver, id: h.driver.opens[0].id };
}

const windowEvents = (h) => h.timeline.filter((e) => ["open", "write", "close", "gone"].includes(e.kind));

test("S1: one run of precheck names every unmet condition with its fix, so that a person repairs them all before the next try", async () => {
  const C = await loadConductor();
  const L = await loadLaunch();
  const env = makeEnv();
  const { key, file } = addRecord(env, { commit: true });
  const settings = path.join(env.dir, "home", ".claude", "settings.json");

  const h = await precheck(C, env, { args: ["--record", file], userSettings: { fallbackModel: "x" } });
  assertNotReady(h, [
    TIER_REASON,
    TEXT.launcher(L.OUT.refusedFallback(settings)),
    TEXT.notOnTarget(key, "main"),
  ], "no tier, a fallback model, a record committed only locally");
});

test("S2: precheck says ready, with the record's path from the repository root, exactly where open would open a window", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: TIER_ON });

  const h = await precheck(C, env);
  assertReady(h, RECORD_REL, "every condition is met");
  assert.equal(h.out.length, 2, `the target line, then the ready line\n${dump(h)}`);
  assert.match(h.out[0], /^target main \(/);

  const below = await precheck(C, env, { args: ["--record", path.basename(env.record)], cwd: path.dirname(env.record) });
  assertReady(below, RECORD_REL, "a relative path from a folder below the root");

  const opened = checkedDeps(C, env);
  assert.equal(await cli(C, env, ["open", "--record", env.record], opened), 0, `open agrees\n${dump(opened)}`);
  assert.equal(opened.driver.opens.length, 1, `open agrees\n${dump(opened)}`);

  const other = makeEnv({ config: TIER_ON });
  const { key, file } = addRecord(other, { commit: true });
  gitOk(["push", "-q", "origin", "main:refs/heads/dev"], other.primary);
  const dev = await precheck(C, other, { args: ["--record", file, "--target", "dev"] });
  assertReady(dev, key, "the record is on the branch that --target names");
  assert.equal(dev.out[0], "target dev (given)", dump(dev));
  assertNotReady(
    await precheck(C, other, { args: ["--record", file, "--target", "main"] }),
    [TEXT.notOnTarget(key, "main")],
    "the record is not on the branch that --target names",
  );
});

test("S3: precheck opens no window, types into none and leaves the conductor's state file and mailbox as they were, whatever it finds", async () => {
  const C = await loadConductor();

  for (const [what, config, code] of [["unmet conditions", {}, 1], ["all conditions met", TIER_ON, 0]]) {
    const env = makeEnv({ config });
    const before = snapshot(env);
    const h = await precheck(C, env);
    assert.equal(h.code, code, `${what}\n${dump(h)}`);
    assert.deepEqual(h.timeline.filter((e) => !["out", "err"].includes(e.kind)), [], `${what}: no window is touched`);
    assert.deepEqual(snapshot(env), { ...before, ...ABSENT }, `${what}: nothing is created`);
  }

  const env = makeEnv({ config: TIER_ON });
  const { driver, id } = await openRun(C, env);
  fs.appendFileSync(env.toLane, "a line that waits for the conductor\n");
  fs.appendFileSync(env.toIntegrator, "a line that waits for the integrator\n");
  const before = snapshot(env);
  const writes = driver.win(id).writes.length;

  const h = await precheck(C, env, { driver });
  assertNotReady(h, [TEXT.open(id)], "the integrator window of a recorded run is open");
  assert.deepEqual(windowEvents(h), [], "the open window is only looked at");
  assert.equal(driver.opens.length, 1, "no second window");
  assert.equal(driver.win(id).writes.length, writes, "no line typed into the open window");
  assert.deepEqual(snapshot(env), before, "the state file and the mailbox keep their bytes");

  driver.win(id).exists = false;
  const gone = await precheck(C, env, { driver });
  assertReady(gone, RECORD_REL, "the recorded window is gone");
  assert.deepEqual(windowEvents(gone), [], "no window takes the place of the one that is gone");
  assert.deepEqual(snapshot(env), before, "a run whose window is gone stays recorded as it was");
});

test("S4: without an origin, and with a fetch that fails, precheck gives that reason and the launcher's, and does not judge where the record is", async () => {
  const C = await loadConductor();

  const none = makeEnv();
  gitOk(["remote", "remove", "origin"], none.primary);
  const h = await precheck(C, none, { realPrHost: true });
  assertNotReady(h, [TEXT.noRemote(RECORD_REL), TIER_REASON], "no origin");
  assert.deepEqual(h.out, [], `no origin: no target branch is named\n${dump(h)}`);

  const configured = makeEnv({ config: { prHost: "none" } });
  assertNotReady(
    await precheck(C, configured, { realPrHost: true }),
    [TEXT.noRemote(RECORD_REL), TIER_REASON],
    "prHost none counts as no origin",
  );

  const unreachable = makeEnv();
  gitOk(["remote", "set-url", "origin", path.join(unreachable.dir, "nowhere.git")], unreachable.primary);
  const { key, file } = addRecord(unreachable);
  const why = git(["fetch", "-q", "--", "origin", "main"], unreachable.primary).stderr.split("\n")[0];
  assert.notEqual(why, "", "the fixture's fetch fails with a reason");
  const failed = await precheck(C, unreachable, { args: ["--record", file], realPrHost: true });
  assertNotReady(failed, [TIER_REASON, TEXT.fetch("main", why)], "the fetch fails");
  assert.ok(![...failed.out, ...failed.err].some((l) => l.includes(key)), `nothing is said about the record\n${dump(failed)}`);
});

test("S5: a record that stays in the primary checkout is not looked for on the target branch, and wrong arguments print the usage that names precheck and exit 2", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: { ...TIER_ON, knowledge: "local" } });
  const { key, file } = addRecord(env);
  assertReady(await precheck(C, env, { args: ["--record", file] }), key, "a record that git does not track");
  editRecord(env);
  assertReady(await precheck(C, env), RECORD_REL, "a record that differs from the target branch");

  assert.ok(USAGE.includes(` | ${PRECHECK_USAGE} | `), "the usage names precheck and its arguments");
  const before = snapshot(env);
  for (const args of [
    [],
    ["--manifest", env.manifest],
    ["--manifest", env.manifest, "--wave", "1"],
    ["--record", env.record, "--manifest", env.manifest],
    ["--record", env.record, "--wave", "1"],
    ["--record"],
    ["--record", ""],
    ["--record", env.record, "--record", env.record],
    ["--record", env.record, "--target", ""],
    ["--record", env.record, "--target", "--upload-pack=x"],
    ["--target", "main"],
  ]) {
    const h = await precheck(C, env, { args });
    assert.equal(h.code, 2, `precheck ${args.join(" ")}\n${dump(h)}`);
    assert.deepEqual(h.err, [USAGE], `precheck ${args.join(" ")}\n${dump(h)}`);
    assert.deepEqual(h.out, [], `precheck ${args.join(" ")}\n${dump(h)}`);
  }

  const missing = await precheck(C, env, { args: ["--record", "docs/discussions/none.md"] });
  assert.equal(missing.code, 2, dump(missing));
  assert.equal(missing.err.length, 2, dump(missing));
  assert.ok(missing.err[0].startsWith("conductor: cannot read docs/discussions/none.md: "), dump(missing));
  assert.equal(missing.err[1], USAGE, dump(missing));
  assert.deepEqual(missing.out, [], dump(missing));
  assert.deepEqual(snapshot(env), before, "wrong arguments leave no trace");
});

test("S7: a record whose version in the checkout is not the one on the target branch is not ready, because the run reads the target branch", async () => {
  const C = await loadConductor();
  const env = makeEnv({ config: TIER_ON });

  editRecord(env);
  assertNotReady(await precheck(C, env), [TEXT.differs(RECORD_REL, "main")], "a change that is not committed");
  commitRecord(env);
  assertNotReady(await precheck(C, env), [TEXT.differs(RECORD_REL, "main")], "a change that is committed only locally");
  gitOk(["push", "-q", "origin", "main"], env.primary);
  assertReady(await precheck(C, env), RECORD_REL, "the change is on the target branch");

  const behind = makeEnv({ config: TIER_ON });
  const clone = path.join(behind.dir, "clone");
  gitOk(["clone", "-q", "--branch", "main", path.join(behind.dir, "origin.git"), clone], behind.dir);
  gitOk(["config", "user.email", "qa@example.invalid"], clone);
  gitOk(["config", "user.name", "qa"], clone);
  gitOk(["config", "commit.gpgsign", "false"], clone);
  fs.appendFileSync(path.join(clone, RECORD_REL), "\nA ruling merged by another session.\n");
  gitOk(["commit", "-q", "-a", "-m", "the record moves on"], clone);
  gitOk(["push", "-q", "origin", "main"], clone);
  assertNotReady(
    await precheck(C, behind),
    [TEXT.differs(RECORD_REL, "main")],
    "the target branch moved on since the checkout last fetched",
  );
});

test("S8: a state file that does not parse, and a window check that fails, are reported beside the launcher's reason and hide no other check", async () => {
  const C = await loadConductor();

  const broken = makeEnv();
  fs.writeFileSync(broken.statePath, "{ not json\n");
  const beforeBroken = snapshot(broken);
  assertNotReady(await precheck(C, broken), [TEXT.badState(broken.statePath), TIER_REASON], "the state file does not parse");
  assert.deepEqual(snapshot(broken), beforeBroken, "the broken state file stays for the person to move aside");

  class DeafDriver extends FakeDriver {
    async exists() {
      throw new Error("the window check timed out");
    }
  }
  const env = makeEnv();
  await openRun(C, env);
  const id = readState(env).windowId;
  const before = snapshot(env);
  const driver = new DeafDriver([]);
  const h = await precheck(C, env, { driver });
  assertNotReady(h, [TEXT.windowCheck(id, "the window check timed out"), TIER_REASON], "the window check fails");
  assert.deepEqual(windowEvents(h), [], "no window is opened or typed into");
  assert.deepEqual(snapshot(env), before, "the recorded run stays as it was");
});

test("S9: a record in another worktree is reported as outside the primary checkout, because the run would not read that copy", async () => {
  const C = await loadConductor();
  for (const config of [TIER_ON, { ...TIER_ON, knowledge: "local" }]) {
    for (const place of ["../second", ".claude/worktrees/second"]) {
      const env = makeEnv({ config });
      const second = path.join(env.primary, place);
      gitOk(["worktree", "add", "-q", "-b", "other", second], env.primary);
      const copy = path.join(second, RECORD_REL);
      for (const cwd of [env.primary, second]) {
        assertNotReady(
          await precheck(C, env, { args: ["--record", copy], cwd }),
          [TEXT.notInPrimary(`${place}/${RECORD_REL}`)],
          `knowledge ${config.knowledge ?? "not set"}, worktree at ${place}, started in ${cwd === second ? "it" : "the primary checkout"}`,
        );
      }
      assertReady(await precheck(C, env, { cwd: second }), RECORD_REL, `worktree at ${place}: the copy in the primary checkout`);
    }

    const env = makeEnv({ config });
    gitOk(["worktree", "add", "-q", "-b", "other", path.join(env.primary, ".claude/worktrees/second")], env.primary);
    const key = ".claude/worktrees/record.md";
    const file = path.join(env.primary, key);
    fs.copyFileSync(env.record, file);
    gitOk(["add", "--", key], env.primary);
    gitOk(["commit", "-q", "-m", "a record beside a worktree"], env.primary);
    gitOk(["push", "-q", "origin", "main"], env.primary);
    assertReady(
      await precheck(C, env, { args: ["--record", file] }),
      key,
      `knowledge ${config.knowledge ?? "not set"}: a record of the primary checkout in the folder that holds the worktree`,
    );
  }
});
