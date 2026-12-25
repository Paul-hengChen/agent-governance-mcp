import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as launcher from "../e443b/harness.mjs";

const { manifestText } = launcher;

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const FIX = path.join(ROOT, "test", "fixtures", "e466");
export const SCRIPT = path.join(ROOT, "scripts", "conductor.mjs");
export const MANIFEST_REL = "specs/fanout-e466-fixture.md";
export const RECORD_REL = "docs/discussions/2026-11-27-e466-fixture.md";

export const STATE_FILE = "agc-conductor.json";
export const MAILBOX_DIR = "agc-conductor";
export const INTEGRATOR_SLASH = "/mcp__agent-governance-mcp__integrator";
export const INTEGRATOR_SLASH_NEW = "/agent-governance-mcp:integrator";
export const EXIT = "/exit";
export const WAKE = "額度已恢復：先 tw_get_state，照 Crash-Resume 流程核對後從中斷處接續。";
export const READY_LINE = "  ⏵⏵ bypass permissions on (shift+tab to cycle)";
export const fanoutLine = (record) => `fan-out ${record}`;
export const takeoverLine = (manifest, n) => `接手 ${manifest}，開始第 ${n} 波次`;
export const OUT = {
  opened: (n, id) => `opened integrator — wave ${n}, window ${id}`,
  closed: (id) => `closed integrator — window ${id}`,
  notClosed: (id) => `not closed integrator — window ${id}`,
  refused: (reason) => `conductor: refused — ${reason}`,
  refusedStart: (id, why) => `integrator window ${id}: ${why}`,
  woken: (id) => `woken integrator — window ${id}`,
  unmet: (n, fact) => `wave ${n} not done — ${fact}; integrator kept open`,
  factPr: (num, state, value, needs) => `pull request #${num} is ${state}, waveDoneAt ${value} needs ${needs}`,
  allDone: (m) => `all waves done — ${m}`,
  gone: (n, what, id) => `integrator gone — wave ${n} of ${what}, window ${id}; no new window opened`,
  ok: (n, id) => `integrator alive — wave ${n}, window ${id}`,
  stateLine: ({ manifest, record, wave, window, step, mailbox }) =>
    `conductor: manifest ${manifest} record ${record} wave ${wave} window ${window} step ${step} mailbox ${mailbox}`,
  replyUnmet: (n, facts) => `Wave ${n} is not done yet: ${facts.join("; ")}. Fix it and send the wave-done report again.`,
};
export const USAGE = "usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | precheck --record <record> [--target <branch>] | close | wake | wave-done [--pr-confirmed] | check | list [--ticket <id>] [--manifest <manifest>] | cap [--manifest <manifest>] | answer (--ratify | --overturn <n> --text <reply> | --ticket <id> --text <reply> | --accept <id> [--scenarios <ids>] --text <reply> | --topic <topic> --text <reply>) [--manifest <manifest>] | take-answers [--manifest <manifest>]";

export const loadConductor = () => import(path.join(ROOT, "dist", "tools", "conductor.js"));
export const loadLaunch = () => import(path.join(ROOT, "dist", "tools", "lane-launch.js"));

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
  launcher.cleanup();
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
}

export function makeEnv({ config = {}, waves = 2 } = {}) {
  const dir = fs.mkdtempSync(path.join(TMP, "e466-"));
  made.push(dir);
  const primary = path.join(dir, "primary");
  fs.mkdirSync(primary);
  gitOk(["-c", "init.defaultBranch=main", "init", "-q"], primary);
  gitOk(["config", "user.email", "qa@example.invalid"], primary);
  gitOk(["config", "user.name", "qa"], primary);
  gitOk(["config", "commit.gpgsign", "false"], primary);
  fs.mkdirSync(path.join(primary, ".current"), { recursive: true });
  fs.writeFileSync(path.join(primary, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...config }, null, 2) + "\n");
  fs.mkdirSync(path.join(primary, "src"), { recursive: true });
  fs.writeFileSync(path.join(primary, "src", "keep.ts"), "export {};\n");
  gitOk(["add", "-A"], primary);
  gitOk(["commit", "-q", "-m", "init"], primary);
  const baseSha = gitOk(["rev-parse", "HEAD"], primary);
  const lanes = [{ lane: "t1", tickets: ["T1"], wave: 1 }];
  if (waves >= 2) lanes.push({ lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] });
  const manifest = path.join(primary, MANIFEST_REL);
  fs.mkdirSync(path.dirname(manifest), { recursive: true });
  fs.writeFileSync(manifest, manifestText({ base: baseSha, lanes }));
  const record = path.join(primary, RECORD_REL);
  fs.mkdirSync(path.dirname(record), { recursive: true });
  fs.copyFileSync(path.join(FIX, "discussion-record.md"), record);
  gitOk(["add", "-A"], primary);
  gitOk(["commit", "-q", "-m", "manifest + record"], primary);
  const origin = path.join(dir, "origin.git");
  gitOk(["init", "-q", "--bare", origin], dir);
  gitOk(["remote", "add", "origin", origin], primary);
  gitOk(["push", "-q", "origin", "main"], primary);
  const gitCommonDir = fs.realpathSync(path.resolve(primary, gitOk(["rev-parse", "--git-common-dir"], primary)));
  const mailbox = path.join(gitCommonDir, MAILBOX_DIR);
  return {
    dir,
    primary,
    manifest,
    manifestKey: MANIFEST_REL,
    record,
    recordKey: RECORD_REL,
    gitCommonDir,
    statePath: path.join(gitCommonDir, STATE_FILE),
    mailbox,
    toLane: path.join(mailbox, "to-lane.md"),
    toIntegrator: path.join(mailbox, "to-integrator.md"),
  };
}

export const readState = (env) => JSON.parse(fs.readFileSync(env.statePath, "utf8"));

export function sendWaveDone(env, { wave, manifest = env.manifestKey, pr, firstItem }) {
  const text = fs.existsSync(env.toLane) ? fs.readFileSync(env.toLane, "utf8") : "";
  const seq = (text.match(/^--- msg/gm) ?? []).length + 1;
  const item = firstItem ?? `- 做了什麼：wave ${wave} of ${manifest}, pull request #${pr}`;
  const body = fs.readFileSync(path.join(FIX, "wave-done-report.md"), "utf8").replace("{{FIRST_ITEM}}", item).trimEnd();
  const sep = text === "" ? "" : text.endsWith("\n\n") ? "" : text.endsWith("\n") ? "\n" : "\n\n";
  const block = `--- msg\nseq: ${seq}\nfrom: integrator\ntype: report\nre: wave-done ${wave}\ntime: 2026-11-28T10:00:0${seq}Z\nhop: —\n---\n${body}\n`;
  fs.mkdirSync(path.dirname(env.toLane), { recursive: true });
  fs.writeFileSync(env.toLane, text + sep + block);
}

export function messages(file) {
  if (!fs.existsSync(file)) return [];
  const out = [];
  for (const chunk of fs.readFileSync(file, "utf8").split(/^--- msg[^\n]*\n/m).slice(1)) {
    const end = chunk.indexOf("\n---\n");
    const headers = {};
    for (const l of chunk.slice(0, end).split("\n")) {
      const m = /^([a-z]+):\s?(.*)$/.exec(l);
      if (m && !(m[1] in headers)) headers[m[1]] = m[2];
    }
    out.push({ headers, body: chunk.slice(end + 5) });
  }
  return out;
}

export const BACKGROUND_PROMPT = "  Background work is running. Exit anyway?";
export class FakeDriver {
  constructor(timeline) {
    this.timeline = timeline;
    this.windows = new Map();
    this.opens = [];
    this.closes = [];
    this.windowDefaults = {};
    this.nextId = 100;
  }
  async open(command) {
    const id = String(this.nextId++);
    const knobs = { onExit: "vanish", stuck: false, ready: true, slashUnknown: false, ...this.windowDefaults };
    const text = knobs.ready ? `$ ${command}\n${READY_LINE}\n` : `$ ${command}\n`;
    const w = { id, command, text, exists: true, writes: [], pending: "", ...knobs };
    this.windows.set(id, w);
    this.opens.push({ id, command });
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
    this.timeline.push({ kind: "write", id, text, newline });
    w.pending += text;
    if (newline) {
      const line = w.pending;
      w.pending = "";
      this.#submit(w, line);
    }
  }
  #submit(w, line) {
    if (line === EXIT) {
      if (w.onExit === "vanish") this.#vanish(w);
      else if (w.onExit === "background") w.text += `${BACKGROUND_PROMPT}\n`;
      return;
    }
    if (line === "1" && w.onExit === "background" && w.text.includes(BACKGROUND_PROMPT)) {
      this.#vanish(w);
      return;
    }
    const oldForm = line.startsWith("/mcp__agent-governance-mcp__");
    const slash = oldForm || line.startsWith("/agent-governance-mcp:");
    if (slash && (w.slashUnknown === "always" || (w.slashUnknown === true && oldForm))) w.text += `  ⎿  Unknown command: ${line}\n`;
  }
  #vanish(w) {
    w.exists = false;
    this.timeline.push({ kind: "gone", id: w.id });
  }
  async exists(id) {
    const r = this.windows.get(id)?.exists === true;
    this.timeline.push({ kind: "exists", id, result: r });
    return r;
  }
  async close(id) {
    this.closes.push(id);
    this.timeline.push({ kind: "close", id });
    const w = this.windows.get(id);
    if (w && w.exists && !w.stuck) this.#vanish(w);
  }
  win(id) {
    return this.windows.get(id);
  }
}

export class FakeClock {
  constructor() {
    this.t = Date.parse("2026-11-28T09:00:00.000Z");
    this.sleeps = 0;
  }
  now() {
    return this.t;
  }
  async sleep(ms) {
    this.t += ms;
    if (++this.sleeps > 10000) throw new Error("fake clock: runaway sleeps");
  }
}

export function makeDeps({ driver, answers = {} } = {}) {
  const timeline = [];
  const drv = driver ?? new FakeDriver(timeline);
  if (driver) drv.timeline = timeline;
  const out = [];
  const err = [];
  const calls = { prState: [], handoffCheck: [], closeFinished: [], prHost: [] };
  const a = { pr: "MERGED", handoff: 0, closeFinished: 0, prHost: { host: "github", source: "config" }, ...answers };
  const deps = {
    driver: drv,
    clock: new FakeClock(),
    git: (args, cwd) => git(args, cwd),
    prState: (pr, cwd, host) => {
      calls.prState.push({ pr, cwd, host });
      timeline.push({ kind: "prState", pr });
      return typeof a.pr === "string" ? { ok: true, state: a.pr } : a.pr;
    },
    handoffCheck: (manifestAbs, primary) => {
      calls.handoffCheck.push({ manifestAbs, primary });
      timeline.push({ kind: "handoffCheck", manifestAbs });
      return a.handoff;
    },
    closeFinished: async (manifestAbs) => {
      calls.closeFinished.push({ manifestAbs });
      timeline.push({ kind: "closeFinished", manifestAbs });
      return a.closeFinished;
    },
    out: (line) => {
      out.push(line);
      timeline.push({ kind: "out", line });
    },
    err: (line) => {
      err.push(line);
      timeline.push({ kind: "err", line });
    },
    now: () => new Date("2026-11-28T10:30:00.000Z"),
    launcherChecks: () => [],
    prHost: (primary, run) => {
      calls.prHost.push({ primary, run });
      return { ...a.prHost };
    },
  };
  return { deps, driver: drv, out, err, calls, timeline, answers: a };
}

export async function cli(C, env, argv, h) {
  const code = await C.runConductorCli(argv, h.deps, env.primary);
  return code;
}

export const sent = (...lines) => lines.flatMap((l) => [[l, false], ["", true]]);

export const dump = (h) => `out:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`;

export const CONDUCTOR_SLASH = "/mcp__agent-governance-mcp__conductor";
export const conductorTakeoverLine = (manifest, n) => `接手調節 ${manifest}，第 ${n} 波次已關閉`;
export const RULES_EVERY_WINDOW = [
  "Bash(git reset:*)",
  "Bash(git clean:*)",
  "Bash(git rebase:*)",
  "Bash(git stash drop:*)",
  "Bash(git stash clear:*)",
  "Bash(git commit --amend:*)",
  "Bash(git commit * --amend*)",
  "Bash(git push --force*)",
  "Bash(git push -f:*)",
  "Bash(git push * --force*)",
  "Bash(git push * -f)",
  "Bash(git checkout -- *)",
  "Bash(git checkout --force:*)",
  "Bash(git checkout -f:*)",
];
export const RULES_PUSH_AND_PULL_REQUEST = [
  "Bash(git push:*)",
  "Bash(gh pr create:*)",
  "Bash(gh pr merge:*)",
  "Bash(az repos pr create:*)",
  "Bash(az repos pr update:*)",
];
export const LANE_SETTINGS = JSON.stringify({
  permissions: { denyInsteadOfPrompting: true, deny: [...RULES_EVERY_WINDOW, ...RULES_PUSH_AND_PULL_REQUEST] },
});
export const conductorCommand = (primary) => `cd '${primary}' && claude --permission-mode bypassPermissions --settings '${LANE_SETTINGS}' -n conductor`;

export function claudeArgs(command, dir) {
  const prefix = `cd '${dir}' && claude `;
  if (!command.startsWith(prefix)) throw new Error(`Claude Code does not start in ${dir}: ${command}`);
  return [...command.slice(prefix.length).matchAll(/'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2]);
}

export async function openLane(config) {
  const L = await launcher.loadLaunch();
  const env = launcher.makeEnv({ lanes: [{ lane: "t1", tickets: ["T1"], wave: 1, deps: [] }], config });
  const h = launcher.makeDeps(env, { onPoll: () => launcher.laneReport(env, "t1") });
  const { code } = await launcher.runCore(L, env, h.deps);
  if (code !== 0 || h.driver.opens.length !== 1) throw new Error(`the launcher opened no single lane\n${dump(h)}`);
  const { command } = h.driver.opens[0];
  const dir = env.worktree("t1");
  return { command, dir, args: claudeArgs(command, dir), err: h.err };
}

export async function openIntegratorThenConductor(config) {
  const C = await loadConductor();
  const env = makeEnv({ config });
  const opened = makeDeps();
  const opening = await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], opened);
  sendWaveDone(env, { wave: 1, pr: 42 });
  const handover = makeDeps({ driver: opened.driver });
  const closing = await cli(C, env, ["wave-done"], handover);
  const commands = opened.driver.opens.map((o) => o.command);
  if (opening !== 0 || closing !== 0 || commands.length !== 2) {
    throw new Error(`the conductor did not open an integrator, then a conductor\n${dump(opened)}\n${dump(handover)}`);
  }
  const [integrator, conductor] = commands.map((command) => ({ command, dir: env.primary, args: claudeArgs(command, env.primary) }));
  return { integrator: { ...integrator, err: opened.err }, conductor: { ...conductor, err: handover.err } };
}
export const HANDOVER = {
  opened: (id) => `opened conductor — window ${id}; this conductor stops now`,
  prevClosed: (id) => `closed conductor — window ${id}`,
  prevNotClosed: (id) => `not closed conductor — window ${id}; close it by hand`,
  reminder: "close the earlier conductor's window by hand — the conductor script did not open it",
  failed: (why) => `conductor not opened — ${why}; open a conductor session by hand`,
};
export const isHandoverFailed = (line) => line.startsWith("conductor not opened — ") && line.endsWith("; open a conductor session by hand");
export const conductorFields = (st) => ({
  conductorWindowId: st.conductorWindowId ?? null,
  previousConductorWindowId: st.previousConductorWindowId ?? null,
  conductorReminderDue: st.conductorReminderDue ?? false,
});

export async function handOver(C, env, h, { argv = ["wave-done"], wave } = {}) {
  const { default: assert } = await import("node:assert/strict");
  const before = h.driver.opens.length;
  assert.equal(await cli(C, env, argv, h), 0, `hand-over call\n${dump(h)}`);
  assert.equal(h.driver.opens.length, before + 1, `the hand-over opens one window\n${dump(h)}`);
  const conductorId = h.driver.opens.at(-1).id;
  assert.ok(h.out.includes(HANDOVER.opened(conductorId)), `opened conductor line\n${dump(h)}`);
  assert.equal(h.calls.closeFinished.length, 0, "the hand-over call runs no close-finished");
  assert.equal(readState(env).step, "wave-closed", "the hand-over leaves step wave-closed");
  if (wave !== undefined) {
    assert.deepEqual(h.driver.win(conductorId).writes, sent(CONDUCTOR_SLASH, conductorTakeoverLine(env.manifestKey, wave)), "the conductor window gets the conductor prompt and the hand-over line");
  }
  const s = makeDeps({ driver: h.driver, answers: h.answers });
  assert.equal(await cli(C, env, ["wave-done"], s), 0, `successor wave-done\n${dump(s)}`);
  return { s, conductorId };
}

export function makeThreeWaveEnv(opts = {}) {
  const env = makeEnv(opts);
  const base = gitOk(["rev-parse", "HEAD~1"], env.primary);
  const lanes = [
    { lane: "t1", tickets: ["T1"], wave: 1 },
    { lane: "t2", tickets: ["T2"], wave: 2, deps: ["t1"] },
    { lane: "t3", tickets: ["T3"], wave: 3, deps: ["t2"] },
  ];
  fs.writeFileSync(env.manifest, manifestText({ base, lanes }));
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", "three-wave manifest"], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);
  return env;
}

export const LAUNCH_STATE_FILE = "agc-lane-launch.json";
export const launchStatePath = (env) => path.join(env.gitCommonDir, LAUNCH_STATE_FILE);
export const laneWorktree = (env, lane) => path.join(env.dir, "wt", lane);

export function makeLanesEnv(lanes, { approval = false, ...opts } = {}) {
  const env = makeEnv(opts);
  const base = gitOk(["rev-parse", "HEAD~1"], env.primary);
  fs.writeFileSync(env.manifest, manifestText({ base, lanes, approval }));
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "--allow-empty", "-m", "lanes manifest"], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);
  return env;
}

export function writeLaunchRecords(env, waves, { manifestKey = env.manifestKey, status = "finished" } = {}) {
  const file = launchStatePath(env);
  const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { version: 1, manifests: {} };
  const { lanes } = (state.manifests[manifestKey] ??= { lanes: {} });
  for (const [lane, wave] of Object.entries(waves)) {
    lanes[lane] = {
      status,
      wave,
      windowId: `lane-${lane}`,
      baseSha: "0".repeat(40),
      signals: { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 },
      reportFloor: 0,
      updatedAt: "2026-11-28T09:00:00.000Z",
    };
  }
  fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
}

export function writeWorktreeTicket(env, lane, id, status, { ticketDir = "docs/tickets" } = {}) {
  const file = path.join(laneWorktree(env, lane), ticketDir, `${id}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `---\nid: ${id}\ntitle: Conductor fixture ticket ${id}\nstatus: ${status}\n---\n`);
}

export function writeFinishRecord(checkout, lane) {
  const file = path.join(checkout, ".current", "history", "2026-11", lane, "handoff.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# ${lane} finished\n`);
}

export function pushFinishRecords(env, lanes) {
  for (const lane of lanes) writeFinishRecord(env.primary, lane);
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", `finish records: ${lanes.join(", ")}`], env.primary);
  gitOk(["push", "-q", "origin", "main"], env.primary);
}

export const HUMAN = "人類";
export const AGENT = "代理";
export const INTEGRATOR = "整合者";

export async function conduct(C, env, argv, { driver, now, cwd = env.primary } = {}) {
  const h = makeDeps({ driver });
  if (now !== undefined) h.deps.now = () => new Date(now);
  const code = await C.runConductorCli(argv, h.deps, cwd);
  return { ...h, code, lines: h.out.flatMap((l) => l.split("\n")), errLines: h.err.flatMap((l) => l.split("\n")) };
}

export const readManifest = (env) => fs.readFileSync(env.manifest, "utf8");

export const decisionRow = ([date, decider, content, source = "fixture"]) => `| ${date} | ${decider} | ${content} | ${source} |`;

export function insertRows(text, rows, eol = "\n") {
  const lines = text.split(eol);
  const heading = lines.indexOf("## Decisions");
  if (heading === -1) throw new Error("fixture manifest: no ## Decisions section");
  let last = lines.findIndex((l, i) => i > heading && l.startsWith("|"));
  while (lines[last + 1]?.startsWith("|")) last++;
  lines.splice(last + 1, 0, ...rows.map(decisionRow));
  return lines.join(eol);
}

export function addDecisions(env, ...rows) {
  fs.writeFileSync(env.manifest, insertRows(readManifest(env), rows));
}

export function writeHandoffSection(env, pending) {
  const section = [
    "## 接手步驟",
    "### 核對 primary",
    "- git status：乾淨",
    "### 已結案",
    "- 第 1 波",
    "### 待人類決定",
    ...pending,
    "### 進行中的背景工作",
    "無",
    "",
    "",
  ].join("\n");
  fs.writeFileSync(env.manifest, readManifest(env).replace("## Decisions\n", `${section}## Decisions\n`));
}

export function writeTicketFile(checkout, { id, status, question, scenarios = [["S1", "It works", "automated test"]] }) {
  const file = path.join(checkout, "docs", "tickets", `${id}-fixture.md`);
  const byPerson = scenarios.some(([, , verification]) => verification.startsWith("device-or-person"));
  const text = [
    "---",
    `id: ${id}`,
    `title: Conductor fixture ticket ${id}`,
    "priority: P2",
    "depends on: []",
    "allowed paths: [src/keep.ts]",
    `needs device or person: ${byPerson ? "yes" : "no"}`,
    `status: ${status}`,
    "---",
    "",
    "## Context",
    "",
    "A fixture ticket.",
    "",
    ...(question === undefined ? [] : ["## Open question", "", question, ""]),
    "## Scenarios",
    "",
    ...scenarios.flatMap(([sid, title, verification]) => [
      `### ${sid} — ${title}`,
      "",
      "- Given a start",
      "- When it runs",
      "- Then it works",
      `- Verification: ${verification}`,
      "",
    ]),
  ].join("\n");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

const SECTION_HEADINGS = {
  rulings: "一、代理的決定，還沒追認",
  waiting: "二、停著等你",
  pending: "三、不擋流程的待決事項",
  stored: "已記下、等整合者搬進清單",
};
const isSectionHeading = (line) => Object.values(SECTION_HEADINGS).some((h) => line.startsWith(`${h}（`));

export function listSection(lines, name) {
  const heading = SECTION_HEADINGS[name];
  const at = lines.findIndex((l) => l.startsWith(`${heading}（`));
  if (at === -1) return undefined;
  const after = lines.slice(at + 1);
  const end = after.findIndex(isSectionHeading);
  return { count: Number(/（(\d+)）$/.exec(lines[at])?.[1]), lines: end === -1 ? after : after.slice(0, end) };
}

export const LIST = {
  title: (m) => `無人值守清單 — ${m}`,
  empty: (m) => `無人值守清單 — ${m}：沒有等你的事`,
  warning: (k) => `⚠ 已連續代理 ${k} 次，到上限了：新的問題會停下來等你。切票或波次安排可能有問題。`,
  heading: (name, count) => `${SECTION_HEADINGS[name]}（${count}）`,
  cap: (k) => `agent rulings since the last human answer: ${k} of 10`,
  stored: (row) => `stored reply: ${row}`,
  recorded: (n, row) => `recorded as reply #${n}: ${row}`,
  appended: (row) => `appended: ${row}`,
  nothing: "nothing to ratify — every ruling the last list printed has an answer",
  openCommand: (m, wave) => `no integrator is open — open one with: conductor.mjs open --manifest ${m} --wave ${wave}`,
  waveClosed: (wave) => `wave ${wave} is closed — conductor.mjs wave-done opens the next integrator, which takes the replies`,
  noManifest: "no manifest is recorded yet; name it with --manifest <manifest>",
  unreadable: (m) => `cannot read ${m} in the primary checkout`,
  noTable: (m) => `${m} has no readable ## Decisions table`,
  noTicket: (m, id) => `no lane and no ruling row of ${m} names ${id}`,
};
