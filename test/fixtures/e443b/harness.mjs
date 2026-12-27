import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const FIX = path.join(ROOT, "test", "fixtures", "e443b");
export const SCRIPT = path.join(ROOT, "scripts", "lane-launch.mjs");
export const MANIFEST_REL = "specs/fanout-e443b-fixture.md";

export const STATE_FILE = "agc-lane-launch.json";
export const LOCK_FILE = "agc-lane-launch.lock";
export const SLASH = "/mcp__agent-governance-mcp__teamwork";
export const OLD_SLASH_PREFIX = "/mcp__agent-governance-mcp__";
export const NEW_SLASH_PREFIX = "/agent-governance-mcp:";
export const oldSlash = (prompt) => `${OLD_SLASH_PREFIX}${prompt}`;
export const newSlash = (prompt) => `${NEW_SLASH_PREFIX}${prompt}`;
export const SLASH_NEW = newSlash("teamwork");
export const WAKE = "額度已恢復：先 tw_get_state，照 Crash-Resume 流程核對後從中斷處接續。";
export const POLL_MS = 15_000;
export const READY_LINE = "  ⏵⏵ bypass permissions on (shift+tab to cycle)";
export const SIG = {
  weekly: "  ⎿ You've hit your weekly limit · resets Dec 1, 9am",
  continuing: "  ⎿ Continuing automatically at Dec 1, 9am",
  stopped: "● Automatic continue stopped after repeated usage-limit hits",
  enter: "  Press enter to continue",
  unknown: "  ⎿ Unknown command: /mcp__agent-governance-mcp__teamwork",
};
export const EXIT_LINE = "/exit";
export const BACKGROUND_MARKER = "Background work is running";
export const BACKGROUND_ANSWER = "1";
export const BACKGROUND_PROMPT = [
  `╭─ ${BACKGROUND_MARKER}`,
  "│ ❯ 1. Exit and stop tasks",
  "│   2. Exit and keep tasks running",
  "│   3. Cancel",
].join("\n");

export const loadLaunch = () => import(path.join(ROOT, "dist", "tools", "lane-launch.js"));
export const loadManifestTools = () => import(path.join(ROOT, "dist", "tools", "fanout-manifest.js"));

export class StopRun extends Error {
  constructor(why = "fake clock: poll budget spent") {
    super(why);
    this.name = "StopRun";
  }
}

export function git(args, cwd) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? (r.error ? String(r.error) : "") };
}
export function gitOk(args, cwd) {
  const r = git(args, cwd);
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr}`);
  return r.stdout.trim();
}

const TMP = fs.realpathSync(os.tmpdir());
const made = [];
export function cleanup() {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) copyDir(path.join(from, e.name), path.join(to, e.name));
    else fs.copyFileSync(path.join(from, e.name), path.join(to, e.name));
  }
}

export const branchOf = (lane) => `feat/${lane}-fx`;

export function manifestText({ base, lanes, wave = true, approval = false, human = true }) {
  const head = ["lane", "票", "branch", "worktree", "擁有", "禁止", "範圍切線", "相依"];
  if (wave) head.push("波次");
  if (approval) head.push("approval");
  const rows = lanes.map((l) => {
    const cells = [
      l.lane,
      l.tickets.join("、"),
      l.branch ?? branchOf(l.lane),
      `../wt/${l.lane}`,
      `\`src/${l.lane}.ts\``,
      "`src/forbidden.ts`",
      `做：${l.lane}　不做：其他`,
      l.deps && l.deps.length > 0 ? l.deps.join("、") : "無",
    ];
    if (wave) cells.push(String(l.wave ?? 1));
    if (approval) cells.push(l.approval ?? "");
    return `| ${cells.join(" | ")} |`;
  });
  return [
    "# Fan-out: e443b launcher fixture",
    `base: ${base}    integration branch: integ/e443b-fixture`,
    "mailbox: ../mailbox",
    "",
    "Synthetic manifest for test/e443b-*.test.mjs; every lane's worktree and the mailbox sit beside the temp primary.",
    "",
    "## Lanes",
    `| ${head.join(" | ")} |`,
    `|${head.map(() => "---").join("|")}|`,
    ...rows,
    "",
    "## Dispatch pins",
    `- ${lanes.map((l) => l.lane).join("、")}：無 pin。`,
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    human ? "| 2026-11-27 | 人類 | fixture approval | test fixture |" : "| 2026-11-27 | 整合者 | fixture plan | test fixture |",
    "",
  ].join("\n");
}

export function makeEnv({ lanes, config = {}, tier = true, trust = true, tickets, ...manifestOpts }) {
  const dir = fs.mkdtempSync(path.join(TMP, "e443b-"));
  made.push(dir);
  const primary = path.join(dir, "primary");
  fs.mkdirSync(primary);
  gitOk(["-c", "init.defaultBranch=main", "init", "-q"], primary);
  gitOk(["config", "user.email", "qa@example.invalid"], primary);
  gitOk(["config", "user.name", "qa"], primary);
  gitOk(["config", "commit.gpgsign", "false"], primary);
  copyDir(tickets ?? path.join(FIX, "tickets"), path.join(primary, "docs", "tickets"));
  fs.mkdirSync(path.join(primary, "src"), { recursive: true });
  fs.writeFileSync(path.join(primary, "src", "keep.ts"), "export {};\n");
  writeConfig(primary, { cutApprovalAutoTier: { manifest: tier }, ...config });
  gitOk(["add", "-A"], primary);
  gitOk(["commit", "-q", "-m", "init"], primary);
  const baseSha = gitOk(["rev-parse", "HEAD"], primary);
  const manifest = path.join(primary, MANIFEST_REL);
  fs.mkdirSync(path.dirname(manifest), { recursive: true });
  fs.writeFileSync(manifest, manifestText({ base: baseSha, lanes, ...manifestOpts }));
  gitOk(["add", "-A"], primary);
  gitOk(["commit", "-q", "-m", "manifest"], primary);

  const hostDir = path.join(dir, "host");
  fs.mkdirSync(path.join(hostDir, "managed"), { recursive: true });
  const host = {
    claudeJson: path.join(hostDir, "claude.json"),
    userSettings: path.join(hostDir, "settings.json"),
    managedSettings: path.join(hostDir, "managed", "managed-settings.json"),
    managedDropInDir: path.join(hostDir, "managed", "managed-settings.d"),
  };
  fs.writeFileSync(host.claudeJson, JSON.stringify({ projects: trust ? { [primary]: { hasTrustDialogAccepted: true } } : {} }));
  const gitCommonDir = fs.realpathSync(path.join(primary, ".git"));
  return {
    dir,
    primary,
    baseSha,
    manifest,
    manifestKey: MANIFEST_REL,
    mailbox: path.join(dir, "mailbox"),
    host,
    gitCommonDir,
    statePath: path.join(gitCommonDir, STATE_FILE),
    lockPath: path.join(gitCommonDir, LOCK_FILE),
    worktree: (lane) => path.join(dir, "wt", lane),
    home: path.join(dir, "home"),
  };
}

export function writeConfig(primary, extra) {
  fs.mkdirSync(path.join(primary, ".current"), { recursive: true });
  fs.writeFileSync(path.join(primary, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...extra }, null, 2) + "\n");
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}

export class FakeDriver {
  constructor(timeline = []) {
    this.timeline = timeline;
    this.windows = new Map();
    this.opens = [];
    this.writes = [];
    this.closes = [];
    this.nextId = 100;
    this.unknownOnSlash = new Map();
    this.unknownOnNewSlash = new Map();
    this.ready = true;
    this.backgroundOnExit = new Set();
    this.stayAfterExit = new Set();
    this.stayAfterClose = new Set();
  }
  async open(command) {
    const id = String(this.nextId++);
    const m = / -n (\S+)$/.exec(command);
    const w = { id, command, lane: m ? m[1] : undefined, text: `$ ${command}\n`, exists: true, writes: [], slashes: 0, newSlashes: 0 };
    if (this.ready) w.text += `${READY_LINE}\n`;
    this.windows.set(id, w);
    this.opens.push({ id, command, lane: w.lane });
    this.timeline.push({ kind: "open", id, command });
    return id;
  }
  async contents(id) {
    const w = this.windows.get(id);
    if (!w || !w.exists) throw new Error(`fake driver: window ${id} is gone`);
    return w.text;
  }
  async writeText(id, text, newline) {
    const w = this.windows.get(id);
    if (!w || !w.exists) throw new Error(`fake driver: window ${id} is gone`);
    w.writes.push([text, newline]);
    this.writes.push({ id, text, newline });
    this.timeline.push({ kind: "write", id, text, newline });
    if (text.startsWith(OLD_SLASH_PREFIX) && !/\s/.test(text)) {
      w.slashes++;
      const budget = this.unknownOnSlash.get(w.lane) ?? 0;
      if (w.slashes <= budget) w.text += `  ⎿ Unknown command: ${text}\n`;
    } else if (text.startsWith(NEW_SLASH_PREFIX) && !/\s/.test(text)) {
      w.newSlashes++;
      const budget = this.unknownOnNewSlash.get(w.lane) ?? 0;
      if (w.newSlashes <= budget) w.text += `  ⎿ Unknown command: ${text}\n`;
    }
    if (!newline) {
      w.pending = (w.pending ?? "") + text;
      return;
    }
    const line = (w.pending ?? "") + text;
    w.pending = undefined;
    if (line === EXIT_LINE) {
      if (this.backgroundOnExit.has(w.lane)) {
        w.text += `${BACKGROUND_PROMPT}\n`;
        w.backgroundShown = true;
      } else if (!this.stayAfterExit.has(w.lane)) w.exists = false;
    } else if (line === BACKGROUND_ANSWER && w.backgroundShown) {
      w.backgroundShown = false;
      if (!this.stayAfterExit.has(w.lane)) w.exists = false;
    }
  }
  async exists(id) {
    return this.windows.get(id)?.exists === true;
  }
  async close(id) {
    this.closes.push(id);
    this.timeline.push({ kind: "close", id });
    const w = this.windows.get(id);
    if (w && !this.stayAfterClose.has(w.lane)) w.exists = false;
  }
  of(lane) {
    return [...this.windows.values()].filter((w) => w.lane === lane);
  }
  show(lane, line) {
    const ws = this.of(lane);
    ws[ws.length - 1].text += `${line}\n`;
  }
}

export class FakeClock {
  constructor({ onPoll = () => {}, maxPolls = 25, timeline = [] } = {}) {
    this.t = Date.parse("2026-11-27T09:00:00.000Z");
    this.onPoll = onPoll;
    this.maxPolls = maxPolls;
    this.polls = 0;
    this.sleeps = [];
    this.timeline = timeline;
  }
  now() {
    return this.t;
  }
  async sleep(ms) {
    this.t += ms;
    this.sleeps.push(ms);
    this.timeline.push({ kind: "sleep", ms });
    if (this.sleeps.length > 20000) throw new StopRun("fake clock: runaway sleeps");
    if (ms === POLL_MS) {
      this.polls++;
      if (this.polls > this.maxPolls) throw new StopRun();
      await this.onPoll(this.polls);
    }
  }
}

export const MAC_WITH_ITERM2 = { system: "darwin", iterm2: true, tmux: false, setting: "" };
export const MAC_WITH_NEITHER = { system: "darwin", iterm2: false, tmux: false, setting: "" };
export const ITERM_WINDOW = "7341";

const shellQuote = (word) => `'${String(word).replaceAll("'", "'\\''")}'`;

function findProgram(name) {
  const found = (process.env.PATH ?? "").split(path.delimiter).map((dir) => path.join(dir, name)).find((file) => fs.existsSync(file));
  if (found === undefined) throw new Error(`${name} is not on the PATH of this test`);
  return found;
}

const STAND_IN_TMUX = `
if [ "$1" = -V ]; then echo 'tmux 3.4'; exit "$VERSION_EXIT"; fi
action=; id=; previous=; leaves=
for word in "$@"; do
  case "$word" in
    new-session|capture-pane|copy-mode|has-session|kill-session) if [ -z "$action" ]; then action=$word; fi ;;
    =agc-*) id=\${word#=}; id=\${id%:} ;;
    /exit) leaves=yes ;;
  esac
  if [ "$previous" = -s ]; then id=$word; fi
  previous=$word
done
state="$STATE-$id"
case "$action" in
  new-session) echo open > "$state" ;;
  capture-pane) echo "$SCREEN" ;;
  copy-mode) if [ -n "$leaves" ]; then echo gone > "$state"; fi ;;
  has-session) now=; if [ -f "$state" ]; then read -r now < "$state"; fi; if [ "$now" != open ]; then echo "can't find session: $id" >&2; exit 1; fi ;;
  kill-session) echo gone > "$state" ;;
esac
`;

const STAND_IN_OSASCRIPT = `
state="$STATE-${ITERM_WINDOW}"
case "$*" in
  *'create window'*) echo open > "$state"; echo ${ITERM_WINDOW} ;;
  *'return contents'*) echo "$SCREEN" ;;
  *'return (exists'*) now=; if [ -f "$state" ]; then read -r now < "$state"; fi; if [ "$now" = open ]; then echo true; else echo false; fi ;;
  *'to close'*) echo gone > "$state" ;;
  *'write text'*' /exit '*) echo gone > "$state" ;;
esac
`;

const WINDOW_ACTIONS = {
  tmux: [["new-session", "open"], ["capture-pane", "read"], ["send-keys", "type"], ["has-session", "exists"], ["kill-session", "close"]],
  osascript: [
    ["create window", "open"], ["return contents", "read"], ["return (exists", "exists"], ["to close", "close"], ["write text", "type"],
  ],
};

export function standInPrograms(parent, { tmux, osascript = false } = {}) {
  const dir = fs.mkdtempSync(path.join(parent, "programs-"));
  const bin = path.join(dir, "bin");
  fs.mkdirSync(bin);
  const logOf = (name) => path.join(dir, `${name}.calls`);
  const put = (name, ...lines) => fs.writeFileSync(path.join(bin, name), ["#!/bin/sh", ...lines, ""].join("\n"), { mode: 0o755 });
  const standIn = (name, body, versionExit = 0) => put(
    name,
    `for word in "$@"; do printf '%s\\037' "$word"; done >> ${shellQuote(logOf(name))}`,
    `printf '\\036' >> ${shellQuote(logOf(name))}`,
    `STATE=${shellQuote(path.join(dir, `${name}.window`))}`,
    `SCREEN=${shellQuote(READY_LINE)}`,
    `VERSION_EXIT=${versionExit}`,
    body,
  );
  put("git", `exec ${shellQuote(findProgram("git"))} "$@"`);
  if (tmux !== undefined) standIn("tmux", STAND_IN_TMUX, tmux);
  if (osascript) standIn("osascript", STAND_IN_OSASCRIPT);
  const calls = (name) => (fs.existsSync(logOf(name)) ? fs.readFileSync(logOf(name), "utf8") : "")
    .split("\u001e").slice(0, -1).map((call) => call.split("\u001f").slice(0, -1));
  const actions = (name) => [...new Set(calls(name).map((args) => WINDOW_ACTIONS[name].find(([word]) => args.join(" ").includes(word))?.[1]))]
    .filter((action) => action !== undefined).sort();
  return { bin, calls, actions };
}

export function makeHome(parent, { iterm2 = false, trusts, gitConfig = "" } = {}) {
  const home = fs.mkdtempSync(path.join(parent, "home-"));
  if (iterm2) fs.mkdirSync(path.join(home, "Applications", "iTerm.app"), { recursive: true });
  if (trusts !== undefined) writeJson(path.join(home, ".claude.json"), { projects: { [trusts]: { hasTrustDialogAccepted: true } } });
  fs.writeFileSync(path.join(home, ".gitconfig"), gitConfig);
  return home;
}

export const machineEnv = ({ programs, home }) => ({
  PATH: programs.bin, HOME: home, USERPROFILE: home, TMPDIR: TMP, GIT_CONFIG_GLOBAL: path.join(home, ".gitconfig"), GIT_CONFIG_NOSYSTEM: "1",
});

export async function onMachine({ programs, home, system = process.platform, cwd }, act) {
  const env = machineEnv({ programs, home });
  const saved = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
  const platform = Object.getOwnPropertyDescriptor(process, "platform");
  const from = process.cwd();
  Object.assign(process.env, env);
  Object.defineProperty(process, "platform", { ...platform, value: system });
  if (cwd !== undefined) process.chdir(cwd);
  try {
    return await act();
  } finally {
    process.chdir(from);
    Object.defineProperty(process, "platform", platform);
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

export const alivePids = new Set();
let nextPid = 700001;

export function makeDeps(env, { onPoll, maxPolls, facts = MAC_WITH_ITERM2, driver, featureStartFails } = {}) {
  const timeline = [];
  const drv = driver ?? new FakeDriver(timeline);
  if (driver) drv.timeline = timeline;
  const clock = new FakeClock({ onPoll, maxPolls, timeline });
  const out = [];
  const err = [];
  const calls = { windowFacts: [], featureStart: [], ancestry: [] };
  const deps = {
    driver: drv,
    windowFacts: (primary) => {
      calls.windowFacts.push(primary);
      return facts;
    },
    itermInstalled: () => {
      calls.windowFacts.push(undefined);
      return facts.iterm2;
    },
    host: env.host,
    featureStart: (req) => {
      calls.featureStart.push(req);
      if (featureStartFails) return { ok: false, firstLine: featureStartFails };
      const r = git(["worktree", "add", "-q", "-b", `feat/${req.slug}`, req.worktree, req.base], req.primary);
      return r.status === 0 ? { ok: true } : { ok: false, firstLine: r.stderr.split("\n")[0] };
    },
    clock,
    git: (args, cwd) => git(args, cwd),
    ancestry: (branches, repoRoot, ref) => {
      calls.ancestry.push({ branches, repoRoot, ref });
      return branches.map((branch) => {
        const r = git(["merge-base", "--is-ancestor", branch, ref], repoRoot);
        if (r.status === 0) return { branch, isAncestor: true };
        if (r.status === 1) return { branch, isAncestor: false };
        return { branch, isAncestor: false, error: r.stderr.trim() || "git merge-base failed" };
      });
    },
    isPidAlive: (pid) => alivePids.has(pid),
    pid: nextPid++,
    out: (line) => out.push(line),
    err: (line) => err.push(line),
  };
  return { deps, driver: drv, clock, out, err, calls, timeline };
}

export async function runCore(L, env, deps) {
  const ctx = L.resolveLaunchContext(env.manifest, deps.git);
  if ("error" in ctx) throw new Error(`resolveLaunchContext: ${ctx.error}`);
  try {
    return { code: await L.runLaneLaunch(ctx, deps), stopped: false };
  } catch (e) {
    if (e instanceof StopRun) return { code: undefined, stopped: true };
    throw e;
  }
}

export async function runCli(L, argv, deps) {
  try {
    return { code: await L.runLaneLaunchCli(argv, deps), stopped: false };
  } catch (e) {
    if (e instanceof StopRun) return { code: undefined, stopped: true };
    throw e;
  }
}

export function spawnCli(env, args) {
  fs.mkdirSync(env.home, { recursive: true });
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: env.primary,
    encoding: "utf8",
    env: { ...process.env, HOME: env.home, USERPROFILE: env.home },
    timeout: 60_000,
  });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

export function readState(env) {
  if (!fs.existsSync(env.statePath)) return undefined;
  return JSON.parse(fs.readFileSync(env.statePath, "utf8"));
}
export function laneRecord(env, lane) {
  return readState(env)?.manifests?.[env.manifestKey]?.lanes?.[lane];
}
export const laneStatus = (env, lane) => laneRecord(env, lane)?.status;

export function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

export function treeSnapshot(dir) {
  const out = {};
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out[path.relative(dir, p)] = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
    }
  };
  walk(dir);
  return out;
}

const seqs = new Map();
export function postMessage(env, lane, { type = "report", re = "progress", body }) {
  const file = path.join(env.mailbox, lane, "to-integrator.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const key = file;
  const seq = (seqs.get(key) ?? 0) + 1;
  seqs.set(key, seq);
  const block = [
    "--- msg",
    `seq: ${seq}`,
    `from: ${lane}`,
    `type: ${type}`,
    `re: ${re}`,
    "time: 2026-11-27T09:00:00Z",
    "hop: 3/14",
    "---",
    body,
    "",
  ].join("\n");
  fs.appendFileSync(file, block);
}
export const laneReport = (env, lane) =>
  postMessage(env, lane, { re: "lane report", body: `## Lane report: ${lane} / T\n\n- outcome: code-reviewer PASS\n` });
export const progressReport = (env, lane, hop = 3) =>
  postMessage(env, lane, { body: `progress: hop ${hop}/14 — sr-engineer handed to code-reviewer` });

export function setTicketStatus(env, lane, id, status) {
  const file = path.join(env.worktree(lane), "docs", "tickets", `${id.toLowerCase()}.md`);
  const text = fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, text.replace(/^status: .*$/m, `status: ${status}`));
}

export function makeBranch(env, branch, { merge = false } = {}) {
  gitOk(["checkout", "-q", "-b", branch], env.primary);
  fs.writeFileSync(path.join(env.primary, "src", `${branch.replace(/\W+/g, "-")}.ts`), "export const x = 1;\n");
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", `work on ${branch}`], env.primary);
  gitOk(["checkout", "-q", "main"], env.primary);
  if (merge) gitOk(["merge", "-q", "--no-ff", "-m", `merge ${branch}`, branch], env.primary);
}

export function historyRecord(env, lane) {
  const d = path.join(env.primary, ".current", "history", "2026-11", lane);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, "tasks.md"), "<!-- schema_version: 2 -->\n# Tasks\n");
}

export function concurrencyTracker(driver) {
  const reported = new Set();
  const atOpen = [];
  const orig = driver.open.bind(driver);
  driver.open = async (command) => {
    const id = await orig(command);
    const lane = driver.windows.get(id).lane;
    const live = new Set(driver.opens.map((o) => o.lane).filter((l) => !reported.has(l)));
    atOpen.push({ lane, live: live.size });
    return id;
  };
  return { reported, atOpen };
}
