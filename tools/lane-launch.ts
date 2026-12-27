import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadConfig, resolveLaunchOptions, resolveTicketDir, resolveWaveDoneAt, type LaunchWindowKind, type LaunchWindowOptions, type WaveDoneAt,
  type WorkspaceConfig,
} from "./config.js";
import {
  AGENT_DECIDER, APPROVAL_COLUMN, FANOUT_CODES, WAVE_COLUMN, lanesSectionsWithoutWave, lookupTicketFiles, parseManifest, renderPrompt,
  resolveMailboxHeader, resolveWorktree, ticketIds, validateManifest, type DispatchableLane, type Manifest,
} from "./fanout-manifest.js";
import { integrationBranchOf } from "./fanout-handoff.js";
import { checkLaneAncestry, type LaneAncestryResult } from "./join-precondition.js";
import { HISTORY_BUCKET_RE, resolveLaneName } from "./lane-paths.js";
import { parseTicketFile } from "./ticket-file.js";
import { TMUX_TIMEOUT_MS, createTmuxDriver } from "./window-tmux.js";

export const DEFAULT_LANE_LAUNCH_LIMIT = 3;
export const LAUNCH_STATE_FILE = "agc-lane-launch.json";
export const LAUNCH_LOCK_FILE = "agc-lane-launch.lock";
export const LAUNCH_STATE_VERSION = 1;
export const LAUNCH_STATUSES = ["running", "paused-weekly", "paused-stopped", "finished", "window-gone", "start-failed"] as const;
export type LaunchStatus = (typeof LAUNCH_STATUSES)[number];
export const POLL_INTERVAL_MS = 15_000;
export const oldSlashLine = (promptName: string): string => `/mcp__agent-governance-mcp__${promptName}`;
export const newSlashLine = (promptName: string): string => `/agent-governance-mcp:${promptName}`;
export const SLASH_LINE = oldSlashLine("teamwork");
export const SEND_GAP_MS = 500;
export const READY_MARKER = "permissions on";
export const RESEND_BOUND = 3;
export const READY_TIMEOUT_MS = 120_000;
export const READY_POLL_MS = 1_000;
export const READY_SETTLE_MS = 6_000;
export const UNKNOWN_CHECK_MS = 5_000;
export const RESEND_GAP_MS = 10_000;
export const EXIT_LINE = "/exit";
export const BACKGROUND_MARKER = "Background work is running";
export const BACKGROUND_ANSWER = "1";
export const CLOSE_WAIT_MS = 20_000;
export const CLOSE_POLL_MS = 1_000;
export const CLOSE_RECHECKS = 3;
export const WAKE_LINE = "額度已恢復：先 tw_get_state，照 Crash-Resume 流程核對後從中斷處接續。";
export const HOST_SIGNALS = {
  weekly: "You've hit your weekly limit",
  continuing: "Continuing automatically at",
  stopped: "Automatic continue stopped after repeated usage-limit hits",
  enter: "Press enter to continue",
  unknown: "Unknown command",
} as const;
export type HostSignal = keyof typeof HOST_SIGNALS;
export const TRUST_KEY = "hasTrustDialogAccepted";
export const FALLBACK_SETTING = "fallbackModel";
export const AUTOCONTINUE_SETTING = "autoContinueAtUsageLimit";
export const MANAGED_SETTINGS_FILE = "/Library/Application Support/ClaudeCode/managed-settings.json";
export const LINUX_MANAGED_SETTINGS_FILE = "/etc/claude-code/managed-settings.json";
export const WINDOW_DRIVER_SETTING = "agc.windowDriver";
export type SignalCounts = Record<HostSignal, number>;
const SLOT_STATUSES: ReadonlySet<LaunchStatus> = new Set(["running", "paused-weekly", "paused-stopped"]);
const RESUME_STATUSES: ReadonlySet<LaunchStatus> = new Set(["window-gone", "start-failed"]);

export type FinishedHow = "lane report" | "batch stop" | "finish record";
export const OUT = {
  refused: (reason: string) => `lane-launch: refused — ${reason}`,
  refusedNoWave: "the manifest has no 波次 column; add it at Stage 1 or start the lanes by hand",
  refusedNoHuman: "the manifest has no 人類 Decisions row",
  refusedTier: "cutApprovalAutoTier.manifest is not true in .current/.config.json",
  refusedSameWave: (lane: string, dep: string, wave: number) => `lane ${lane} depends on ${dep} in the same wave ${wave}; move ${lane} to a later wave`,
  refusedInvalid: (code: string, message: string) => `the manifest does not validate: ${code} ${message}`,
  refusedBusy: (pid: number) => `another lane-launch run is active (pid ${pid}); stop it first`,
  queuedRequest: (flag: string, pid: number) =>
    `lane-launch: queued ${flag} for the running lane-launch run (pid ${pid}); it handles the request on its next poll`,
  queuedBeforeRun: (iso: string) => `lane-launch: handling a request queued at ${iso}, before this run started`,
  refusedNoWindowProgram: "neither iTerm2 nor tmux is installed; the windows open in one of them",
  refusedLinuxNoTmux: "tmux is not installed; on Linux the windows open only in tmux",
  refusedSetTmux: `${WINDOW_DRIVER_SETTING} is tmux, and tmux is not installed`,
  refusedSetIterm: `${WINDOW_DRIVER_SETTING} is iterm2, and iTerm2 is not installed`,
  refusedSetting: (value: string) => `${WINDOW_DRIVER_SETTING} is "${value}"; it is iterm2 or tmux`,
  refusedSystem: "on this system the launcher opens no windows; it opens them on macOS and on Linux",
  refusedTrust: 'the primary checkout has no trust entry of its own in ~/.claude.json; run claude once in the primary checkout and choose "Yes, I trust this folder"',
  refusedAutocontinue: (file: string) => `${file} sets autoContinueAtUsageLimit; remove it (a project or local settings file that sets it turns automatic continue off)`,
  refusedFallback: (file: string) => `${file} sets fallbackModel; remove it (a lane never switches its role's model)`,
  started: (lane: string, id: string) => `started ${lane} — window ${id}`,
  queued: (lane: string, limit: number) => `queued ${lane} — parallel limit ${limit}`,
  waiting: (lane: string, dep: string, why: string) => `waiting ${lane} — depends on ${dep}: ${why}`,
  notStarted: (lane: string, why: string) => `not started ${lane} — ${why}`,
  whyApprovalHuman: "approval is human",
  whyNoTicketFile: (id: string) => `no ticket file for ${id}`,
  whyNotInWave: (wave: number) => `its row is no longer in wave ${wave}`,
  whyNoSharedCommit: (branch: string) => `${branch} shares no commit with the primary checkout`,
  sharedCommit: (branch: string, commit: string) => `the commit ${branch} shares with the primary checkout (${commit.slice(0, 7)})`,
  whyBehind: (what: string, ref: string) =>
    `${what} changed on ${ref} and the primary checkout does not have the change; bring ${ref} into its branch first`,
  finished: (lane: string, how: FinishedHow) => `finished ${lane} — ${how}`,
  laterWave: (n: number, m: number) => `wave ${n} waits until every lane of wave ${m} that can start is finished`,
  exit: (n: number) => `lane-launch: no lane of wave ${n} is running — exiting`,
  startFailed: (lane: string, why: string) => `start failed ${lane} — ${why}`,
  resumed: (lane: string, id: string) => `resumed ${lane} — window ${id} (its window was gone)`,
  woken: (lane: string, id: string) => `woken ${lane} — window ${id}`,
  entered: (lane: string) => `entered ${lane} — Press enter to continue`,
  pausedWeekly: (lane: string) => `paused ${lane} — weekly limit, no automatic wake`,
  pausedStopped: (lane: string) => `paused ${lane} — automatic continue stopped; re-run the launcher after the limit resets`,
  windowGone: (lane: string) => `window gone ${lane} — not finished; the next run resumes it`,
  waveDoneInvalid: (value: unknown) => `lane-launch: waveDoneAt ${JSON.stringify(value)} is neither "merged" nor "pr-open"; using "merged"`,
  launchOptionUnusable: (name: string) => `lane-launch: ${name} in .current/.config.json cannot be used; it is left out`,
  depNotMerged: (dep: string, startRef: string) => `${dep}'s work has not merged into ${startRef}`,
  depNoTip: (dep: string, branch: string, startRef: string) =>
    `branch ${branch} is gone and the launcher recorded no tip for ${dep}, so it cannot tell whether ${dep}'s work has merged into ${startRef}`,
  closed: (lane: string, id: string) => `closed ${lane} — window ${id}`,
  notClosed: (lane: string, id: string) => `not closed ${lane} — window ${id}`,
  kept: (lane: string) => `kept ${lane} — ticket stopped`,
  nextTicket: (lane: string, id: string, ticket: string, how: "done" | "stopped") => `next ticket ${lane} — window ${id} (after ${ticket} ${how})`,
  relaunched: (lane: string, id: string, seq: number) => `relaunched ${lane} — window ${id} (send-back to-lane#${seq})`,
  accepted: (lane: string, id: string, tickets: string) => `relaunched ${lane} — window ${id} (accepted ${tickets})`,
  refRelaunchUnknown: (lane: string) => `--relaunch names ${lane}, which is not a lane of the manifest`,
  refRelaunchNotFinished: (lane: string, status: string) => `${lane} is not recorded finished (launch status: ${status})`,
  refRelaunchNoMailbox: (lane: string) => `the manifest names no mailbox for ${lane}`,
  refRelaunchNoWorktree: (lane: string, p: string) => `${lane}'s worktree ${p} does not exist`,
  refRelaunchStopped: (lane: string) =>
    `${lane} has a stopped ticket; --relaunch restarts only a lane whose tickets are all done, or whose every stopped ticket is awaiting manual verification and accepted by a 人類 Decisions row whose 內容 begins 驗收 <id>`,
  refRelaunchNoReport: (lane: string) => `${lane} has sent no type: report to to-integrator.md`,
  refRelaunchNoReply: (lane: string, n: number) => `the integrator has not answered ${lane}'s last report (to-integrator#${n}) with type: reply`,
  refRelaunchClosed: (lane: string, n: number) => `the integrator closed ${lane}'s last report (to-integrator#${n}); a close does not restart the lane`,
  refRelaunchNotClosed: (lane: string, id: string) => `${lane}'s old window ${id} did not close; close it and re-run`,
  ruled: (lane: string, id: string, ticket: string, row: number) => `ruled ${lane} — window ${id} (resumed ${ticket}, Decisions row ${row})`,
  refManifestUnreadable: (file: string, why: string) => `cannot read ${file}: ${why}`,
  refRulingUnknown: (lane: string) => `--resume-ruled names ${lane}, which is not a lane of the manifest`,
  refRulingNotTicket: (ticket: string, lane: string) => `--resume-ruled names ${ticket}, which is not a ticket of ${lane}`,
  refRulingNotStopped: (ticket: string, lane: string, status: string) =>
    `${ticket} is not stopped on a question in ${lane}'s worktree (status: ${status}); --resume-ruled resumes only a ticket at stopped — <reason>`,
  refRulingNone: (ticket: string) => `the manifest has no 人類 Decisions row whose 內容 begins 裁決 ${ticket}：; record the ruling there, then re-run`,
  refRulingNoneUnattended: (ticket: string) =>
    `the manifest has no 人類 or 代理 Decisions row whose 內容 begins 裁決 ${ticket}：; record the ruling there, then re-run`,
  refRulingUsed: (row: number, ticket: string) =>
    `Decisions row ${row} has already resumed ${ticket}; record a new ruling row or name another one with --source`,
  refRulingNoSource: (ticket: string, source: string) => `no ruling row of ${ticket} has the 出處 ${source}; --source takes the cell as it stands`,
};

export function sendBackParagraph(toLaneFile: string, seq: number, report: number): string {
  return `退回：整合者在 ${toLaneFile} 第 ${seq} 則（type: reply，re: to-integrator#${report}）退回了這條 lane 的收工回報。` +
    "這個 session 只處理這則退回：先 tw_get_state，讀那則訊息，照它修正並 commit，再照 lane protocol §6 送一份收工回報，然後結束 session，不等 close。";
}

const rulingFirstStep = (ticket: string): string =>
  `這個 session 第一步：先 tw_get_state，把 ${ticket} 的票檔 status 改回 \`not started\`，這條 lane 裡 status 是 \`stopped — waiting on ${ticket}\` 的票也改回 \`not started\`，commit；然後照那一列的裁決做 ${ticket}。`;

export function rulingParagraph(ticket: string, manifestAbs: string, row: number, rowLine: string): string {
  return [
    `裁決：人類已裁決停下的票 ${ticket}，記在 ${manifestAbs} 的 Decisions 表第 ${row} 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    rowLine,
    rulingFirstStep(ticket),
  ].join("\n");
}

export function agentRulingParagraph(ticket: string, manifestAbs: string, row: number, rowLine: string): string {
  return [
    `裁決：人類沒有及時回答停下的票 ${ticket} 的問題，由代理裁決，人類之後可能推翻；裁決記在 ${manifestAbs} 的 Decisions 表第 ${row} 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    rowLine,
    rulingFirstStep(ticket),
  ].join("\n");
}

export function acceptParagraph(tickets: string, manifestAbs: string, rowLines: string[]): string {
  return [
    `驗收：人類已驗收停在 \`stopped — awaiting manual verification\` 的票 ${tickets}，記在 ${manifestAbs} 的 Decisions 表；這個 session 以下面各列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    ...rowLines,
    `這個 session 只做這件事：先 tw_get_state，只把 ${tickets} 票檔的 \`status:\` 那一行改成 \`done\`，不改其他東西，commit；再照 lane protocol §6 送一份收工回報，點名那個 commit，然後結束 session，不等 close。`,
  ].join("\n");
}

export interface LaneLaunchRecord {
  status: LaunchStatus;
  wave: number;
  windowId: string;
  baseSha: string;
  signals: SignalCounts;
  reportFloor: number;
  reason?: string;
  tip?: string;
  windowClosed?: boolean;
  sessionTickets?: string[];
  relaunch?: RelaunchRef;
  ruling?: RulingRef;
  accepted?: string[];
  usedRulings?: UsedRuling[];
  updatedAt: string;
}
export interface RelaunchRef { toLane: number; report: number }
export interface RulingRef { ticket: string; row: number }
export interface UsedRuling { ticket: string; text: string }
export interface ManifestLaunchState { lanes: Record<string, LaneLaunchRecord> }
export interface LaunchState {
  version: 1;
  manifests: Record<string, ManifestLaunchState>;
}

export interface WindowDriver {
  open(command: string): Promise<string>;
  contents(windowId: string): Promise<string>;
  writeText(windowId: string, text: string, newline: boolean): Promise<void>;
  exists(windowId: string): Promise<boolean>;
  close(windowId: string): Promise<void>;
}
export type WindowKind = "iterm2" | "tmux";
export interface WindowFacts { system: NodeJS.Platform; iterm2: boolean; tmux: boolean; setting: string }
export type WindowChoice = { ok: true; kind: WindowKind } | { ok: false; reason: string };
export interface HostPaths { claudeJson: string; userSettings: string; managedSettings: string; managedDropInDir: string }
export interface FeatureStartRequest { primary: string; slug: string; base: string; worktree: string }
export type FeatureStartResult = { ok: true } | { ok: false; firstLine: string };
export interface Clock { now(): number; sleep(ms: number): Promise<void> }
export interface GitResult { status: number; stdout: string; stderr: string }
export type GitRunner = (args: string[], cwd: string) => GitResult;
export type AncestryFn = (branches: string[], repoRoot: string, ref: string) => LaneAncestryResult[];
export interface LaunchDeps {
  driver: WindowDriver;
  driverFor?: (primary: string) => WindowDriver;
  windowFacts: (primary: string) => WindowFacts;
  host: HostPaths;
  featureStart: (req: FeatureStartRequest) => FeatureStartResult;
  clock: Clock;
  git: GitRunner;
  ancestry: AncestryFn;
  isPidAlive: (pid: number) => boolean;
  pid: number;
  out: (line: string) => void;
  err: (line: string) => void;
}
export interface LaunchContext { manifestPath: string; manifestKey: string; primary: string; gitCommonDir: string }
export interface ResumeRuledRequest { lane: string; ticket: string; source?: string }
export interface LaunchOptions { wakeWeekly?: boolean; closeFinished?: boolean; relaunch?: string; resumeRuled?: ResumeRuledRequest }

export function launchLimit(config: WorkspaceConfig): number {
  return config.laneLaunchLimit ?? DEFAULT_LANE_LAUNCH_LIMIT;
}

const realOr = (p: string): string => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const firstLine = (s: string): string => s.trim().split("\n")[0] ?? "";
const isDir = (p: string): boolean => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };

export function resolveLaunchContext(manifestPath: string, git: GitRunner): LaunchContext | { error: string } {
  const abs = realOr(manifestPath);
  const notRepo = { error: `${manifestPath} is not inside a git repository` };
  const list = git(["worktree", "list", "--porcelain"], path.dirname(abs));
  const line = list.status === 0 ? list.stdout.split("\n").find((l) => l.startsWith("worktree ")) : undefined;
  if (line === undefined) return notRepo;
  const primary = line.slice("worktree ".length);
  const common = git(["rev-parse", "--git-common-dir"], primary);
  if (common.status !== 0) return notRepo;
  const manifestKey = path.relative(realOr(primary), abs).split(path.sep).join("/");
  return { manifestPath: abs, manifestKey, primary, gitCommonDir: realOr(path.resolve(primary, common.stdout.trim())) };
}

export function launchStatePaths(gitCommonDir: string): { state: string; lock: string } {
  return { state: path.join(gitCommonDir, LAUNCH_STATE_FILE), lock: path.join(gitCommonDir, LAUNCH_LOCK_FILE) };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
function isRecord(v: unknown): v is LaneLaunchRecord {
  if (!isObj(v) || !isObj(v.signals)) return false;
  const signals = v.signals;
  return (LAUNCH_STATUSES as readonly unknown[]).includes(v.status) && typeof v.wave === "number" && typeof v.windowId === "string" &&
    typeof v.baseSha === "string" && typeof v.reportFloor === "number" && typeof v.updatedAt === "string" &&
    (v.reason === undefined || typeof v.reason === "string") && (v.tip === undefined || typeof v.tip === "string") &&
    (v.windowClosed === undefined || typeof v.windowClosed === "boolean") &&
    (v.sessionTickets === undefined || (Array.isArray(v.sessionTickets) && v.sessionTickets.every((t) => typeof t === "string"))) &&
    (v.relaunch === undefined || (isObj(v.relaunch) && Number.isInteger(v.relaunch.toLane) && Number.isInteger(v.relaunch.report))) &&
    (v.ruling === undefined || (isObj(v.ruling) && typeof v.ruling.ticket === "string" && Number.isInteger(v.ruling.row))) &&
    (v.accepted === undefined || (Array.isArray(v.accepted) && v.accepted.every((t) => typeof t === "string"))) &&
    (v.usedRulings === undefined || (Array.isArray(v.usedRulings) &&
      v.usedRulings.every((u) => isObj(u) && typeof u.ticket === "string" && typeof u.text === "string"))) &&
    (Object.keys(HOST_SIGNALS) as HostSignal[]).every((k) => typeof signals[k] === "number");
}

export function readLaunchState(file: string): { ok: true; state: LaunchState } | { ok: false; error: string } {
  if (!fs.existsSync(file)) return { ok: true, state: { version: LAUNCH_STATE_VERSION, manifests: {} } };
  const bad = { ok: false as const, error: `the launch state ${file} does not parse; move it aside` };
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch { return bad; }
  if (!isObj(raw) || raw.version !== LAUNCH_STATE_VERSION || !isObj(raw.manifests)) return bad;
  for (const entry of Object.values(raw.manifests)) {
    if (!isObj(entry) || !isObj(entry.lanes) || !Object.values(entry.lanes).every(isRecord)) return bad;
  }
  return { ok: true, state: raw as unknown as LaunchState };
}

export function writeLaunchState(file: string, state: LaunchState, now: number, pid: number): void {
  const tmp = `${file}.${pid}.${now}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2) + "\n");
  fs.renameSync(tmp, file);
}

export type LockResult = { ok: true; release: () => void } | { ok: false; pid: number; manifest?: string };
function lockHolder(lockFile: string): { pid?: number; manifest?: string } {
  try {
    const v: unknown = JSON.parse(fs.readFileSync(lockFile, "utf8"));
    if (!isObj(v)) return {};
    return {
      ...(typeof v.pid === "number" ? { pid: v.pid } : {}),
      ...(typeof v.manifest === "string" ? { manifest: v.manifest } : {}),
    };
  } catch { return {}; }
}
const lockPid = (lockFile: string): number | undefined => lockHolder(lockFile).pid;

const NO_PID_LOCK_GRACE_MS = 10_000;

export function acquireLaunchLock(
  lockFile: string, pid: number, isPidAlive: (pid: number) => boolean, now: number, manifest?: string,
): LockResult {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const body = { pid, startedAt: new Date(now).toISOString(), ...(manifest !== undefined ? { manifest } : {}) };
      fs.writeFileSync(lockFile, JSON.stringify(body), { flag: "wx" });
      return { ok: true, release: () => { if (lockPid(lockFile) === pid) fs.rmSync(lockFile, { force: true }); } };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      const holder = lockHolder(lockFile);
      if (holder.pid === undefined) {
        let mtimeMs: number;
        try { mtimeMs = fs.statSync(lockFile).mtimeMs; } catch { continue; }
        if (now - mtimeMs <= NO_PID_LOCK_GRACE_MS) return { ok: false, pid: -1 };
      }
      if ((holder.pid !== undefined && isPidAlive(holder.pid)) || attempt === 1) {
        return { ok: false, pid: holder.pid ?? -1, ...(holder.manifest !== undefined ? { manifest: holder.manifest } : {}) };
      }
      fs.rmSync(lockFile, { force: true });
    }
  }
  return { ok: false, pid: -1 };
}

export const LAUNCH_REQUEST_DIR = "agc-lane-launch.requests";
export interface LaunchRequest { manifest: string; relaunch?: string; resumeRuled?: ResumeRuledRequest }

export function launchRequestDir(gitCommonDir: string): string {
  return path.join(gitCommonDir, LAUNCH_REQUEST_DIR);
}

function parseRequest(text: string): LaunchRequest | undefined {
  let v: unknown;
  try { v = JSON.parse(text); } catch { return undefined; }
  if (!isObj(v) || typeof v.manifest !== "string") return undefined;
  if (typeof v.relaunch === "string") return { manifest: v.manifest, relaunch: v.relaunch };
  const r = v.resumeRuled;
  if (isObj(r) && typeof r.lane === "string" && typeof r.ticket === "string" && (r.source === undefined || typeof r.source === "string")) {
    return { manifest: v.manifest, resumeRuled: { lane: r.lane, ticket: r.ticket, ...(r.source !== undefined ? { source: r.source } : {}) } };
  }
  return undefined;
}

let requestSeq = 0;
export function writeLaunchRequest(dir: string, req: LaunchRequest, now: number, pid: number): string {
  fs.mkdirSync(dir, { recursive: true });
  const name = `${String(now).padStart(16, "0")}-${pid}-${requestSeq++}.json`;
  const file = path.join(dir, name);
  const tmp = path.join(dir, `.${name}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(req) + "\n");
  fs.renameSync(tmp, file);
  return file;
}

const REQUEST_TMP = /^\.(\d{16})-(\d+)-\d+\.json\.tmp$/;
export function removeDeadRequestTemps(dir: string, isPidAlive: (pid: number) => boolean): void {
  let names: string[];
  try { names = fs.readdirSync(dir); } catch { return; }
  for (const n of names) {
    const m = REQUEST_TMP.exec(n);
    if (m !== null && !isPidAlive(Number(m[2]))) fs.rmSync(path.join(dir, n), { force: true });
  }
}

export function launchRequestTime(file: string): number | undefined {
  const m = /^(\d{16})-/.exec(path.basename(file));
  return m === null ? undefined : Number(m[1]);
}

export function pendingLaunchRequests(dir: string, manifest: string): string[] {
  let names: string[] = [];
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith(".json") && !n.startsWith(".")).sort(); } catch { return []; }
  return names.map((n) => path.join(dir, n)).filter((f) => parseRequest(readText(f))?.manifest === manifest);
}

export function claimLaunchRequest(file: string): LaunchRequest | undefined {
  const req = parseRequest(readText(file));
  try { fs.unlinkSync(file); } catch { return undefined; }
  return req;
}

function nextLaunchRequest(dir: string, manifest: string, onClaim?: (file: string) => void): LaunchRequest | undefined {
  for (const file of pendingLaunchRequests(dir, manifest)) {
    const req = claimLaunchRequest(file);
    if (req !== undefined) { onClaim?.(file); return req; }
  }
  return undefined;
}

export function sameWaveDependencies(m: Manifest): { dependent: string; dependedOn: string; wave: number }[] {
  const waveOf = new Map(m.dispatchable.map((l) => [l.lane, l.wave]));
  return m.dispatchable.flatMap((l) =>
    (l.depLanes ?? []).filter((d) => l.wave !== undefined && waveOf.get(d) === l.wave)
      .map((d) => ({ dependent: l.lane, dependedOn: d, wave: l.wave as number })));
}

export function manifestRefusals(text: string, config: WorkspaceConfig): string[] {
  const out: string[] = [];
  if (lanesSectionsWithoutWave(text).length > 0) out.push(OUT.refusedNoWave);
  const { manifest, errors } = validateManifest(text);
  out.push(...errors.map((e) => OUT.refusedInvalid(e.code, e.message)));
  if (!manifest.decisions.rows.some((r) => r.decider === "人類")) out.push(OUT.refusedNoHuman);
  if (config.cutApprovalAutoTier?.manifest !== true) out.push(OUT.refusedTier);
  out.push(...sameWaveDependencies(manifest).map((p) => OUT.refusedSameWave(p.dependent, p.dependedOn, p.wave)));
  return out;
}

export interface MailboxMessage { headers: Record<string, string>; body: string }
export function parseMailboxMessages(text: string): MailboxMessage[] {
  const out: MailboxMessage[] = [];
  let cur: { headers: Record<string, string>; body: string[]; inHeader: boolean } | undefined;
  const flush = () => { if (cur) out.push({ headers: cur.headers, body: cur.body.join("\n") }); };
  for (const line of text.split(/\r?\n/)) {
    if (/^--- msg(?:[ \t].*)?$/.test(line)) { flush(); cur = { headers: Object.create(null) as Record<string, string>, body: [], inHeader: true }; continue; }
    if (!cur) continue;
    if (!cur.inHeader) { cur.body.push(line); continue; }
    if (line === "---") { cur.inHeader = false; continue; }
    const h = /^([a-z]+):\s?(.*)$/.exec(line);
    if (h && !Object.hasOwn(cur.headers, h[1])) cur.headers[h[1]] = h[2];
  }
  flush();
  return out;
}

const isReport = (msg: MailboxMessage): boolean => msg.headers.type?.trim() === "report";
export function isLaneReport(msg: MailboxMessage): boolean {
  return isReport(msg) && (msg.body.split("\n").find((l) => l.trim() !== "") ?? "").startsWith("## Lane report:");
}

export function laneTicketStatuses(worktree: string, ticketDirRel: string, ids: string[]): Map<string, string | undefined> {
  const found = new Map<string, string>();
  const dir = path.join(worktree, ticketDirRel);
  let names: string[] = [];
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith(".md") && n.toLowerCase() !== "readme.md"); } catch {}
  for (const name of names) {
    let fields: Record<string, string | string[]>;
    try { fields = parseTicketFile(fs.readFileSync(path.join(dir, name), "utf8")).fields; } catch { continue; }
    if (typeof fields.id === "string" && typeof fields.status === "string") found.set(fields.id, fields.status);
  }
  return new Map(ids.map((id) => [id, found.get(id)]));
}

const isStopped = (s: string | undefined): boolean => s !== undefined && /^stopped\s+—\s+\S/.test(s);
const AWAITING_VERIFICATION = "stopped — awaiting manual verification";
const isQuestionStop = (s: string | undefined): boolean => isStopped(s) && !/^stopped\s+—\s+waiting on /.test(s as string);
const isSettled = (s: string | undefined): boolean => s === "done" || isStopped(s);

const stoppedForPersonOnly = (statuses: Map<string, string | undefined>): boolean => {
  const stopped = [...statuses.values()].filter(isStopped);
  return stopped.length > 0 && stopped.every((s) => s === AWAITING_VERIFICATION);
};

export function ticketsSettled(statuses: Map<string, string | undefined>): boolean {
  const all = [...statuses.values()];
  return all.length > 0 && all.every((s) => s === "done" || isStopped(s)) && all.some(isStopped);
}

export function refTicketStatuses(
  primary: string, ref: string, ticketDirRel: string, ids: string[], git: GitRunner,
): Map<string, string | undefined> {
  const found = new Map<string, string>();
  const dir = ticketDirRel.split(path.sep).join("/").replace(/\/+$/, "");
  const list = git(["ls-tree", "--full-name", "--name-only", ref, "--", `${dir}/`], primary);
  const files = list.status !== 0 ? [] : list.stdout.split("\n").filter((f) => {
    const name = f.slice(f.lastIndexOf("/") + 1);
    return name.endsWith(".md") && name.toLowerCase() !== "readme.md";
  });
  for (const file of files) {
    const blob = git(["cat-file", "blob", `${ref}:${file}`], primary);
    if (blob.status !== 0) continue;
    let fields: Record<string, string | string[]>;
    try { fields = parseTicketFile(blob.stdout).fields; } catch { continue; }
    if (typeof fields.id === "string" && typeof fields.status === "string") found.set(fields.id, fields.status);
  }
  return new Map(ids.map((id) => [id, found.get(id)]));
}

export function integrationRef(primary: string, branch: string, git: GitRunner): string | undefined {
  return branchTip(primary, branch, git) ?? commitOf(primary, `refs/remotes/origin/${branch}`, git);
}

export function anyTicketStopped(statuses: Map<string, string | undefined>): boolean {
  return [...statuses.values()].some(isStopped);
}

export function laneStoppedTickets(primary: string, lane: DispatchableLane, ticketDirRel: string): { id: string; status: string }[] {
  const wt = resolveWorktree(lane.worktree, primary);
  if (!wt.ok) return [];
  return [...laneTicketStatuses(wt.path, ticketDirRel, ticketIds(lane.ticket))]
    .flatMap(([id, status]) => (status !== undefined && isStopped(status) ? [{ id, status }] : []));
}

function finishRecordDirs(primary: string, names: string[]): string[] {
  let buckets: string[] = [];
  try { buckets = fs.readdirSync(path.join(primary, ".current", "history")).filter((b) => HISTORY_BUCKET_RE.test(b)); } catch { return []; }
  return buckets.flatMap((b) => [...new Set(names)].map((n) => `.current/history/${b}/${n}`)).filter((d) => isDir(path.join(primary, d)));
}

export function hasFinishRecord(primary: string, names: string[]): boolean {
  return finishRecordDirs(primary, names).length > 0;
}

const recordNames = (lane: DispatchableLane): string[] => [lane.lane, resolveLaneName(lane.branch.replace(/^feat\//, ""))];

export interface FinishedProbe {
  finished: FinishedHow | undefined; reportCount: number; raiseFloor: boolean; statuses?: Map<string, string | undefined>;
}
export function probeFinished(input: {
  primary: string; lane: DispatchableLane; worktree: string; mailboxFile: string | undefined; ticketDirRel: string; reportFloor: number;
  sessionTickets?: string[]; relaunched?: boolean; sentBack?: boolean;
}): FinishedProbe {
  let text = "";
  try { if (input.mailboxFile !== undefined) text = fs.readFileSync(input.mailboxFile, "utf8"); } catch {}
  const reports = parseMailboxMessages(text).filter(isReport);
  const ids = ticketIds(input.lane.ticket);
  const above = reports.length > input.reportFloor;
  const reportEnds = (statuses: Map<string, string | undefined>): boolean =>
    above && !(input.sentBack === true && input.sessionTickets === undefined && stoppedForPersonOnly(statuses));
  let finished: FinishedHow | undefined;
  if (ids.length > 1 && input.worktree !== "" && isDir(input.worktree)) {
    const statuses = laneTicketStatuses(input.worktree, input.ticketDirRel, ids);
    const settled = (id: string): boolean => isSettled(statuses.get(id));
    if (ids.every(settled) && reports.slice(input.reportFloor).some(isLaneReport)) finished = "lane report";
    else if (ids.every(settled) && reportEnds(statuses)) finished = "batch stop";
    else if (hasFinishRecord(input.primary, recordNames(input.lane))) finished = "finish record";
    return { finished, reportCount: reports.length, raiseFloor: !(input.sessionTickets ?? ids).some(settled), statuses };
  }
  const statuses = input.worktree !== "" ? laneTicketStatuses(input.worktree, input.ticketDirRel, ids) : new Map<string, string | undefined>();
  const settled = ticketsSettled(statuses);
  if ((input.relaunched === true ? reports.slice(input.reportFloor) : reports).some(isLaneReport)) finished = "lane report";
  else if (settled && reportEnds(statuses)) finished = "batch stop";
  else if (hasFinishRecord(input.primary, recordNames(input.lane))) finished = "finish record";
  return { finished, reportCount: reports.length, raiseFloor: !settled };
}

const readText = (file: string): string => { try { return fs.readFileSync(file, "utf8"); } catch { return ""; } };
const messageNumber = (msg: MailboxMessage, index: number): number => {
  const seq = msg.headers.seq?.trim() ?? "";
  return /^\d+$/.test(seq) ? Number(seq) : index + 1;
};

export function lastReportNumber(toIntegrator: string): number | undefined {
  const msgs = parseMailboxMessages(toIntegrator);
  for (let i = msgs.length - 1; i >= 0; i--) if (isReport(msgs[i])) return messageNumber(msgs[i], i);
  return undefined;
}

export function latestAnswer(toLane: string, report: number): { type: "reply" | "close"; seq: number } | undefined {
  const names = new RegExp(`to-integrator#${report}(?!\\d)`);
  const msgs = parseMailboxMessages(toLane);
  for (let i = msgs.length - 1; i >= 0; i--) {
    const type = msgs[i].headers.type?.trim();
    if ((type === "reply" || type === "close") && names.test(msgs[i].headers.re ?? "")) return { type, seq: messageNumber(msgs[i], i) };
  }
  return undefined;
}

export type DepCheck = { met: true } | { met: false; why: string };

function commitOf(cwd: string, ref: string, git: GitRunner): string | undefined {
  const r = git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], cwd);
  const sha = r.stdout.trim();
  return r.status === 0 && sha !== "" ? sha : undefined;
}

export function branchTip(primary: string, branch: string, git: GitRunner): string | undefined {
  return commitOf(primary, `refs/heads/${branch}`, git);
}

function mergeBase(primary: string, a: string, b: string, git: GitRunner): string | undefined {
  const r = git(["merge-base", a, b], primary);
  return r.status === 0 ? firstLine(r.stdout) : undefined;
}

const LANE_CELLS: Record<string, (lane: DispatchableLane) => string> = {
  票: (l) => l.ticket, branch: (l) => l.branch, worktree: (l) => l.worktree, 擁有: (l) => l.owned, 禁止: (l) => l.forbidden,
  範圍切線: (l) => l.scopeCut, 相依: (l) => l.deps, [WAVE_COLUMN]: (l) => String(l.wave), [APPROVAL_COLUMN]: (l) => l.approval ?? "",
};
const START_CELLS = ["票", "擁有", WAVE_COLUMN, APPROVAL_COLUMN];

const differingCells = (a: DispatchableLane, b: DispatchableLane, columns: string[]): string[] =>
  columns.filter((c) => LANE_CELLS[c](a) !== LANE_CELLS[c](b));
const rowName = (lane: string, cells: string[]): string =>
  `the manifest row of ${lane}${cells.length > 0 ? ` (${cells.join(", ")})` : ""}`;

function fileAtCommit(primary: string, commit: string, file: string, git: GitRunner): "same" | "missing" | "differs" {
  const blob = blobAt(primary, commit, file, git);
  if (blob === undefined) return "missing";
  const checkedOut = git(["cat-file", "--filters", `${commit}:${file}`], primary);
  if (checkedOut.status === 0 && checkedOut.stdout === readText(path.join(primary, file))) return "same";
  const hashed = git(["hash-object", "--", file], primary);
  return hashed.status === 0 && hashed.stdout.trim() === blob ? "same" : "differs";
}

const blobAt = (primary: string, commit: string, file: string, git: GitRunner): string | undefined => {
  const r = git(["rev-parse", "--verify", "--quiet", `${commit}:${file}`], primary);
  return r.status === 0 ? r.stdout.trim() : undefined;
};

const outputLines = (r: GitResult): string[] => (r.status === 0 ? r.stdout.split("\n").filter((l) => l !== "") : []);

function rowAtCommit(primary: string, commit: string, manifestKey: string, lane: string, git: GitRunner): DispatchableLane | undefined {
  const blob = git(["cat-file", "blob", `${commit}:${manifestKey}`], primary);
  return blob.status === 0 ? parseManifest(blob.stdout).dispatchable.find((l) => l.lane === lane) : undefined;
}

function squashedInto(primary: string, tip: string, integration: string, start: string, git: GitRunner): boolean {
  const treesOf = (...range: string[]): string[] => outputLines(git(["log", "--no-show-signature", "--format=%T", ...range], primary));
  const forked = mergeBase(primary, tip, start, git);
  const landed = new Set(forked === undefined ? [] : treesOf(`${forked}..${start}`));
  if ([...treesOf("-1", tip), ...treesOf("--ancestry-path", `${tip}..${integration}`)].some((t) => landed.has(t))) return true;
  const shared = mergeBase(primary, integration, start, git);
  if (shared === undefined) return false;
  const identity = ["-c", "user.name=agc", "-c", "user.email=agc@localhost"];
  const squash = git([...identity, "commit-tree", `${integration}^{tree}`, "-p", shared, "-m", "squash"], primary);
  return squash.status === 0 && git(["cherry", start, squash.stdout.trim()], primary).stdout.startsWith("- ");
}

function workLanded(input: {
  primary: string; dep: DispatchableLane; startRef: string; integrationBranch?: string; recordedTip?: string; git: GitRunner;
}): boolean {
  const { primary, git, recordedTip: tip } = input;
  const start = commitOf(primary, input.startRef, git) ?? commitOf(primary, `refs/remotes/origin/${input.startRef}`, git);
  if (start === undefined) return false;
  const integration = input.integrationBranch === undefined ? undefined : integrationRef(primary, input.integrationBranch, git);
  const onCommit = (commit: string, dir: string): boolean => outputLines(git(["ls-tree", commit, "--", dir], primary)).length > 0;
  const tracked = finishRecordDirs(primary, recordNames(input.dep)).filter((dir) =>
    outputLines(git(["ls-files", "--", dir], primary)).length > 0 || (integration !== undefined && onCommit(integration, dir)));
  if (tracked.length > 0) return tracked.every((dir) => onCommit(start, dir));
  if (tip === undefined || integration === undefined) return true;
  const contains = (commit: string): boolean => git(["merge-base", "--is-ancestor", tip, commit], primary).status === 0;
  return !contains(integration) || contains(start) || squashedInto(primary, tip, integration, start, git);
}

export function dependencyMet(input: {
  primary: string; dep: DispatchableLane; startRef: string; knowledgeLocal: boolean; git: GitRunner; ancestry: AncestryFn;
  waveDoneAt?: WaveDoneAt; recordedTip?: string; integrationBranch?: string;
}): DepCheck {
  const { primary, dep, startRef } = input;
  const prOpen = input.waveDoneAt === "pr-open";
  const recorded = hasFinishRecord(primary, recordNames(dep));
  if (input.knowledgeLocal && !recorded) return { met: false, why: `agc feature finish --shipped has not run for ${dep.lane}` };
  const landed = (): DepCheck => (workLanded(input) ? { met: true } : { met: false, why: OUT.depNotMerged(dep.lane, startRef) });
  if (input.knowledgeLocal && !prOpen) return landed();
  const exists = input.git(["show-ref", "--verify", "--quiet", `refs/heads/${dep.branch}`], primary).status === 0;
  if (!exists && !prOpen) {
    return recorded ? landed() : { met: false, why: `branch ${dep.branch} is gone and ${dep.lane} has no finish record` };
  }
  if (!exists && input.recordedTip === undefined) return { met: false, why: OUT.depNoTip(dep.lane, dep.branch, startRef) };
  const r = input.ancestry([exists ? dep.branch : input.recordedTip as string], primary, startRef)[0];
  if (r?.isAncestor) return { met: true };
  if (r?.error !== undefined) return { met: false, why: `git: ${firstLine(r.error)}` };
  return { met: false, why: prOpen ? OUT.depNotMerged(dep.lane, startRef) : `branch ${dep.branch} is not an ancestor of ${startRef}` };
}

export interface HeldLaneFacts {
  lanes: DispatchableLane[];
  launched: (lane: DispatchableLane) => boolean;
  finished: (lane: DispatchableLane) => boolean;
  stopped: (lane: DispatchableLane) => boolean;
  merged: (dep: DispatchableLane, dependent: DispatchableLane) => boolean;
}

export function heldLanes(facts: HeldLaneFacts): Map<string, string[]> {
  const unstarted = facts.lanes.filter((l) => !facts.launched(l) && !facts.finished(l));
  const held = new Map<string, string[]>(unstarted.filter((l) => l.approval === "human").map((l) => [l.lane, []]));
  const holding = facts.lanes.filter((l) => held.has(l.lane) || facts.stopped(l));
  for (const dep of holding) {
    for (const lane of unstarted) {
      if (!(lane.depLanes ?? []).includes(dep.lane) || facts.merged(dep, lane)) continue;
      if (!held.has(lane.lane)) holding.push(lane);
      held.set(lane.lane, [...(held.get(lane.lane) ?? []), dep.lane]);
    }
  }
  return new Map(unstarted.flatMap((l) => {
    const by = held.get(l.lane);
    return by === undefined ? [] : [[l.lane, (l.depLanes ?? []).filter((d) => by.includes(d))] as const];
  }));
}

export function startRefFor(m: Manifest, wave: number): string {
  const lowest = Math.min(...m.dispatchable.map((l) => l.wave ?? Infinity));
  return wave === lowest && m.base !== undefined ? m.base : m.target ?? "main";
}

export function shellQuote(s: string): string {
  return `'${s.replace(/'/g, "'\\''")}'`;
}
const DENY_EVERY_WINDOW = [
  "Bash(git reset:*)",
  "Bash(git clean:*)",
  "Bash(git rebase:*)",
  "Bash(git stash drop:*)",
  "Bash(git stash clear:*)",
  "Bash(git commit --amend:*)", "Bash(git commit * --amend*)",
  "Bash(git push --force*)", "Bash(git push -f:*)", "Bash(git push * --force*)", "Bash(git push * -f)",
  "Bash(git checkout -- *)",
  "Bash(git checkout --force:*)", "Bash(git checkout -f:*)",
];
const DENY_PUSH_AND_PULL_REQUEST = [
  "Bash(git push:*)", "Bash(gh pr create:*)", "Bash(gh pr merge:*)", "Bash(az repos pr create:*)", "Bash(az repos pr update:*)",
];
export function launchCommand(worktree: string, name: string, kind: LaunchWindowKind = "lane", options: LaunchWindowOptions = {}): string {
  const deny = kind === "integrator" ? DENY_EVERY_WINDOW : [...DENY_EVERY_WINDOW, ...DENY_PUSH_AND_PULL_REQUEST];
  const settings = JSON.stringify({ ...options.settings, permissions: { denyInsteadOfPrompting: true, deny } });
  const model = options.model === undefined ? "" : ` --model ${shellQuote(options.model)}`;
  const effort = options.effort === undefined ? "" : ` --effort ${shellQuote(options.effort)}`;
  return `cd ${shellQuote(worktree)} && claude --permission-mode bypassPermissions --settings ${shellQuote(settings)}${model}${effort} -n ${name}`;
}
export function sessionOpenCommand(command: string): string {
  return `${command}; exit`;
}
const zeroSignals = (): SignalCounts => ({ weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 });

interface TicketRef { id: string; file: string }
type StartPoint = { base: string; sha: string } | { why: string };
interface RulingRow { row: number; text: string; source: string; byAgent: boolean }
type SessionPurpose = Pick<LaneLaunchRecord, "sessionTickets" | "relaunch" | "ruling" | "accepted" | "usedRulings">;

interface ManifestCopy { m: Manifest; text: string; integrationBranch: string | undefined; mailboxRoot: string | undefined }
function manifestCopy(text: string, primary: string): ManifestCopy {
  const m = parseManifest(text);
  const mailbox = m.mailbox !== undefined ? resolveMailboxHeader(m.mailbox, primary) : undefined;
  return { m, text, integrationBranch: integrationBranchOf(text), mailboxRoot: mailbox?.ok ? mailbox.path : undefined };
}

class LaunchRun {
  private readonly records: Record<string, LaneLaunchRecord>;
  private readonly limit: number;
  private readonly ticketDirRel: string;
  private readonly unattended: boolean;
  private readonly watched = new Set<string>();
  private readonly inWave = new Set<string>();
  private readonly lastRead = new Map<string, { lane: DispatchableLane; copy: ManifestCopy }>();
  private readonly mailboxOf = new Map<string, string | undefined>();
  private copy: ManifestCopy;
  private wave: number | undefined;

  constructor(
    private readonly ctx: LaunchContext, private readonly deps: LaunchDeps, private readonly config: WorkspaceConfig,
    manifestText: string, private readonly state: LaunchState, private readonly stateFile: string,
    private readonly waveDoneAt: WaveDoneAt, private readonly opts: LaunchOptions,
    private readonly onClaim: (file: string) => void = () => {},
  ) {
    this.records = (state.manifests[ctx.manifestKey] ??= { lanes: {} }).lanes;
    this.limit = launchLimit(config);
    this.unattended = config.unattendedAfterMinutes !== undefined;
    this.ticketDirRel = path.relative(ctx.primary, resolveTicketDir(ctx.primary));
    this.copy = manifestCopy(manifestText, ctx.primary);
    this.noteRows();
  }

  private noteRows(): void {
    for (const lane of this.copy.m.dispatchable) {
      this.lastRead.set(lane.lane, { lane, copy: this.copy });
      if (this.wave !== undefined && lane.wave === this.wave) this.inWave.add(lane.lane);
    }
  }

  private knownLanes(): DispatchableLane[] {
    return [...this.lastRead.values()].map((r) => r.lane);
  }

  private copyFor(lane: DispatchableLane): ManifestCopy {
    return this.lastRead.get(lane.lane)?.copy ?? this.copy;
  }

  private readAgain(): string[] {
    const { manifestPath, primary } = this.ctx;
    let text: string;
    try { text = fs.readFileSync(manifestPath, "utf8"); } catch (e) {
      return [OUT.refManifestUnreadable(manifestPath, firstLine((e as Error).message))];
    }
    if (text === this.copy.text) return [];
    const refusals = manifestRefusals(text, this.config);
    if (refusals.length > 0) return refusals;
    for (const { lane } of this.lastRead.values()) {
      const status = this.records[lane.lane]?.status ?? "finished";
      if (status !== "finished" && !this.mailboxOf.has(lane.lane)) this.mailboxOf.set(lane.lane, this.copyFor(lane).mailboxRoot);
    }
    this.copy = manifestCopy(text, primary);
    this.noteRows();
    return [];
  }

  private update(lane: string, patch: Partial<LaneLaunchRecord>): void {
    Object.assign(this.records[lane], patch, { updatedAt: new Date(this.deps.clock.now()).toISOString() });
    writeLaunchState(this.stateFile, this.state, this.deps.clock.now(), this.deps.pid);
  }

  private recordTip(lane: DispatchableLane): void {
    const rec = this.records[lane.lane];
    if (rec === undefined) return;
    const tip = branchTip(this.ctx.primary, lane.branch, this.deps.git);
    if (tip !== undefined && tip !== rec.tip) this.update(lane.lane, { tip });
  }

  private probe(lane: DispatchableLane): FinishedProbe {
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    const mailboxRoot = this.mailboxOf.has(lane.lane) ? this.mailboxOf.get(lane.lane) : this.copyFor(lane).mailboxRoot;
    return probeFinished({
      primary: this.ctx.primary, lane, worktree: wt.ok ? wt.path : "", ticketDirRel: this.ticketDirRel,
      mailboxFile: mailboxRoot && path.join(mailboxRoot, lane.lane, "to-integrator.md"),
      reportFloor: this.records[lane.lane]?.reportFloor ?? 0, sessionTickets: this.records[lane.lane]?.sessionTickets,
      relaunched: this.records[lane.lane]?.relaunch !== undefined || this.records[lane.lane]?.ruling !== undefined ||
        this.records[lane.lane]?.accepted !== undefined,
      sentBack: this.records[lane.lane]?.relaunch !== undefined,
    });
  }

  private isFinished(lane: DispatchableLane): boolean {
    return this.records[lane.lane]?.status === "finished" || this.probe(lane).finished !== undefined;
  }

  private async observe(lane: DispatchableLane): Promise<void> {
    const rec = this.records[lane.lane];
    if (rec === undefined || rec.status === "finished") return;
    const p = this.probe(lane);
    if (p.finished !== undefined) {
      this.update(lane.lane, { status: "finished" });
      this.recordTip(lane);
      return this.deps.out(OUT.finished(lane.lane, p.finished));
    }
    if (p.raiseFloor && p.reportCount > rec.reportFloor) this.update(lane.lane, { reportFloor: p.reportCount });
    if (!SLOT_STATUSES.has(rec.status)) return;
    if (p.statuses !== undefined && p.reportCount > rec.reportFloor) {
      const statuses = p.statuses;
      const after = (rec.sessionTickets ?? ticketIds(lane.ticket)).find((id) => isSettled(statuses.get(id)));
      const remaining = [...statuses.keys()].filter((id) => !isSettled(statuses.get(id)));
      if (after !== undefined && remaining.length > 0) {
        const how = statuses.get(after) === "done" ? "done" : "stopped";
        return this.nextTicket(lane, rec, statuses, (l, id) => OUT.nextTicket(l, id, after, how));
      }
    }
    if (!(await this.deps.driver.exists(rec.windowId).catch(() => true))) {
      this.update(lane.lane, { status: "window-gone" });
      return this.deps.out(OUT.windowGone(lane.lane));
    }
    if (rec.status !== "running") return;
    let contents: string;
    try { contents = await this.deps.driver.contents(rec.windowId); } catch { return; }
    const s = newSignals(contents, rec.signals);
    if (s.stopped) {
      this.update(lane.lane, { status: "paused-stopped" });
      this.deps.out(OUT.pausedStopped(lane.lane));
    } else if (s.weekly) {
      this.update(lane.lane, { status: "paused-weekly" });
      this.deps.out(OUT.pausedWeekly(lane.lane));
    } else if (s.enter) {
      this.update(lane.lane, { signals: await sendEnter(this.deps.driver, rec.windowId) });
      this.deps.out(OUT.entered(lane.lane));
    }
  }

  private async wake(lane: DispatchableLane): Promise<void> {
    const rec = this.records[lane.lane];
    if (rec?.status !== "paused-stopped" && !(rec?.status === "paused-weekly" && this.opts.wakeWeekly === true)) return;
    const signals = await sendText(this.deps.driver, this.deps.clock, rec.windowId, WAKE_LINE);
    this.update(lane.lane, { status: "running", signals, reportFloor: this.probe(lane).reportCount });
    this.deps.out(OUT.woken(lane.lane, rec.windowId));
  }

  private slotsOpen(): number {
    return this.limit - [...this.inWave].filter((id) => SLOT_STATUSES.has(this.records[id]?.status ?? "finished")).length;
  }

  private checkDependency(lane: DispatchableLane, dep: DispatchableLane): DepCheck {
    this.recordTip(dep);
    return dependencyMet({
      primary: this.ctx.primary, dep, startRef: startRefFor(this.copy.m, lane.wave ?? 0), knowledgeLocal: this.config.knowledge === "local",
      git: this.deps.git, ancestry: this.deps.ancestry, waveDoneAt: this.waveDoneAt, recordedTip: this.records[dep.lane]?.tip,
      integrationBranch: this.copy.integrationBranch,
    });
  }

  private *unmetDependencies(lane: DispatchableLane, ids: string[]): Generator<string> {
    for (const id of ids) {
      const dep = this.copy.m.dispatchable.find((d) => d.lane === id);
      if (dep === undefined) continue;
      const c = this.checkDependency(lane, dep);
      if (!c.met) yield OUT.waiting(lane.lane, id, c.why);
    }
  }

  private held(): Map<string, string[]> {
    return heldLanes({
      lanes: this.copy.m.dispatchable,
      launched: (l) => this.records[l.lane] !== undefined,
      finished: (l) => this.isFinished(l),
      stopped: (l) => this.isFinished(l) && laneStoppedTickets(this.ctx.primary, l, this.ticketDirRel).length > 0,
      merged: (dep, dependent) => this.checkDependency(dependent, dep).met,
    });
  }

  private heldLine(lane: DispatchableLane, heldBy: string[]): string {
    const [first] = this.unmetDependencies(lane, heldBy.length > 0 ? heldBy : lane.depLanes ?? []);
    return first ?? OUT.notStarted(lane.lane, OUT.whyApprovalHuman);
  }

  private plan(wave: number, held: Map<string, string[]>): DispatchableLane[] {
    const queue: DispatchableLane[] = [];
    for (const lane of this.copy.m.dispatchable.filter((l) => l.wave === wave)) {
      const heldBy = held.get(lane.lane);
      if (heldBy !== undefined) { this.deps.out(this.heldLine(lane, heldBy)); continue; }
      if (this.records[lane.lane] !== undefined || this.isFinished(lane)) continue;
      const unmet = [...this.unmetDependencies(lane, lane.depLanes ?? [])];
      for (const line of unmet) this.deps.out(line);
      if (unmet.length > 0) continue;
      const absent = this.absentTicket(lane);
      if (absent !== undefined) { this.deps.out(OUT.notStarted(lane.lane, OUT.whyNoTicketFile(absent))); continue; }
      queue.push(lane);
    }
    return queue;
  }

  private absentTicket(lane: DispatchableLane): string | undefined {
    return ticketIds(lane.ticket).find((id) => {
      const r = lookupTicketFiles(this.ctx.primary, [id]);
      return !r.ok && r.errors.some((e) => e.code === FANOUT_CODES.ticketFileAbsent);
    });
  }

  private ticketFiles(lane: DispatchableLane): TicketRef[] {
    return ticketIds(lane.ticket).flatMap((id) => {
      const r = lookupTicketFiles(this.ctx.primary, [id]);
      return r.ok ? r.tickets.map((t) => ({ id, file: t.file })) : [];
    });
  }

  private misfit(lane: DispatchableLane, files: TicketRef[], commit: string): string | undefined {
    const { primary, manifestKey } = this.ctx;
    for (const { id, file } of files) {
      const found = fileAtCommit(primary, commit, file, this.deps.git);
      if (found !== "same") return `ticket ${id} ${found === "missing" ? "is missing" : "differs"}`;
    }
    const row = rowAtCommit(primary, commit, manifestKey, lane.lane, this.deps.git);
    const cells = row === undefined ? [] : differingCells(lane, row, START_CELLS);
    return cells.length > 0 ? `${rowName(lane.lane, cells)} differs` : undefined;
  }

  private behindTarget(lane: DispatchableLane, files: TicketRef[]): string | undefined {
    const { primary, manifestKey } = this.ctx;
    const { git } = this.deps;
    const target = this.copy.m.target ?? "main";
    const origin = commitOf(primary, `refs/remotes/origin/${target}`, git);
    const there = origin ?? branchTip(primary, target, git);
    const shared = there === undefined ? undefined : mergeBase(primary, there, "HEAD", git);
    if (there === undefined || shared === undefined || shared === there) return undefined;
    const ref = origin !== undefined ? `origin/${target}` : target;
    const heldSince = (file: string, isTargets: (commit: string) => boolean): boolean =>
      outputLines(git(["rev-list", "--full-history", `${shared}..HEAD`, "--", file], primary)).some(isTargets);
    for (const { id, file } of files) {
      const blob = blobAt(primary, there, file, git);
      if (blob === blobAt(primary, shared, file, git) || fileAtCommit(primary, there, file, git) === "same") continue;
      if (!heldSince(file, (commit) => blobAt(primary, commit, file, git) === blob)) return OUT.whyBehind(`ticket ${id}`, ref);
    }
    const rowAt = (commit: string): DispatchableLane | undefined => rowAtCommit(primary, commit, manifestKey, lane.lane, git);
    const sameRow = (a: DispatchableLane | undefined, b: DispatchableLane | undefined): boolean =>
      a === undefined || b === undefined ? a === b : differingCells(a, b, Object.keys(LANE_CELLS)).length === 0;
    const row = rowAt(there);
    const before = rowAt(shared);
    if (sameRow(row, before) || sameRow(row, lane) || heldSince(manifestKey, (commit) => sameRow(rowAt(commit), row))) return undefined;
    const cells = row === undefined ? [] : differingCells(row, before ?? lane, Object.keys(LANE_CELLS));
    return OUT.whyBehind(rowName(lane.lane, cells), ref);
  }

  private sharedCommitProblem(lane: DispatchableLane, files: TicketRef[], worktree: string): string | undefined {
    const { primary } = this.ctx;
    const tip = branchTip(primary, lane.branch, this.deps.git) ?? commitOf(worktree, "HEAD", this.deps.git);
    const shared = tip === undefined ? undefined : mergeBase(primary, tip, "HEAD", this.deps.git);
    if (shared === undefined) return OUT.whyNoSharedCommit(lane.branch);
    const misfit = this.misfit(lane, files, shared);
    return misfit === undefined ? undefined : `${misfit} on ${OUT.sharedCommit(lane.branch, shared)}`;
  }

  private startCandidates(usual: string): { ref: string; base: string; sha: string }[] {
    const { primary } = this.ctx;
    const { m, integrationBranch } = this.copy;
    const named = [usual, m.target ?? "main"].flatMap((ref) => {
      const sha = commitOf(primary, ref, this.deps.git);
      return sha === undefined ? [] : [{ ref, base: ref, sha }];
    });
    if (this.waveDoneAt === "merged" && integrationBranch !== undefined) {
      const sha = integrationRef(primary, integrationBranch, this.deps.git);
      const local = branchTip(primary, integrationBranch, this.deps.git) !== undefined;
      if (sha !== undefined) named.push({ ref: integrationBranch, base: local ? integrationBranch : sha, sha });
    }
    return named.filter((c, i) => named.findIndex((o) => o.sha === c.sha) === i);
  }

  private startPoint(lane: DispatchableLane, wave: number, existing: string | undefined): StartPoint {
    const usual = startRefFor(this.copy.m, wave);
    const today: StartPoint = { base: usual, sha: commitOf(this.ctx.primary, usual, this.deps.git) ?? usual };
    if (this.config.knowledge === "local") return today;
    const files = this.ticketFiles(lane);
    const behind = this.behindTarget(lane, files);
    if (behind !== undefined) return { why: behind };
    if (existing !== undefined) {
      const why = this.sharedCommitProblem(lane, files, existing);
      return why === undefined ? today : { why };
    }
    const misfits: string[] = [];
    for (const { ref, base, sha } of this.startCandidates(usual)) {
      const misfit = this.misfit(lane, files, sha);
      if (misfit === undefined) return { base, sha };
      misfits.push(`${misfit} on ${ref}`);
    }
    return misfits.length === 0 ? today : { why: misfits.join("; ") };
  }

  private worktreeListed(worktree: string): boolean {
    const r = this.deps.git(["worktree", "list", "--porcelain"], this.ctx.primary);
    const want = realOr(worktree);
    return r.stdout.split("\n").some((l) => l.startsWith("worktree ") && realOr(l.slice("worktree ".length)) === want);
  }

  private async start(lane: DispatchableLane, wave: number): Promise<void> {
    const { primary } = this.ctx;
    const wt = resolveWorktree(lane.worktree, primary);
    const existing = wt.ok && this.worktreeListed(wt.path);
    const from = this.startPoint(lane, wave, existing ? wt.path : undefined);
    if ("why" in from) return this.deps.out(OUT.notStarted(lane.lane, from.why));
    const r = renderPrompt(this.copy.m, lane.lane, { batch: true, base: from.sha, primary });
    if (!r.ok || !wt.ok) return this.deps.out(OUT.notStarted(lane.lane, `render failed: ${!r.ok ? r.errors[0]?.code : wt.ok ? "" : wt.code}`));
    if (!existing) {
      const fsr = this.deps.featureStart({ primary, slug: lane.branch.replace(/^feat\//, ""), base: from.base, worktree: wt.path });
      if (!fsr.ok) return this.deps.out(OUT.notStarted(lane.lane, `agc feature start failed: ${fsr.firstLine}`));
    }
    await this.session(lane, wave, from.sha, wt.path, r.prompt, OUT.started);
  }

  private async startWaiting(laneId: string, wave: number): Promise<void> {
    const notStarted = (why: string): void => this.deps.out(OUT.notStarted(laneId, why));
    const [refusal] = this.readAgain();
    if (refusal !== undefined) return notStarted(refusal);
    const lane = this.copy.m.dispatchable.find((l) => l.lane === laneId);
    if (lane?.wave !== wave) return notStarted(OUT.whyNotInWave(wave));
    if (lane.approval === "human") return notStarted(OUT.whyApprovalHuman);
    const [unmet] = this.unmetDependencies(lane, lane.depLanes ?? []);
    if (unmet !== undefined) return this.deps.out(unmet);
    const absent = this.absentTicket(lane);
    if (absent !== undefined) return notStarted(OUT.whyNoTicketFile(absent));
    await this.start(lane, wave);
  }

  private async resume(lane: DispatchableLane, rec: LaneLaunchRecord): Promise<void> {
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    const ids = ticketIds(lane.ticket);
    const statuses = wt.ok && isDir(wt.path) ? laneTicketStatuses(wt.path, this.ticketDirRel, ids) : new Map<string, string | undefined>();
    const remaining = ids.filter((id) => !isSettled(statuses.get(id)));
    const filtered = remaining.length > 0 && remaining.length < ids.length;
    const skipTickets = filtered ? ids.filter((id) => !remaining.includes(id)) : undefined;
    const r = renderPrompt(this.copyFor(lane).m, lane.lane, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    if (!r.ok || !wt.ok) return this.deps.out(OUT.notStarted(lane.lane, `render failed: ${!r.ok ? r.errors[0]?.code : wt.ok ? "" : wt.code}`));
    const ruled = rec.ruling !== undefined ? this.resumedRow(rec, rec.ruling.ticket) : undefined;
    const ruling = rec.ruling !== undefined && ruled !== undefined ? { ticket: rec.ruling.ticket, row: ruled.row } : rec.ruling;
    const accepted = rec.accepted !== undefined ? this.acceptanceRows(rec.accepted) : undefined;
    const prompt = rec.relaunch !== undefined && this.copyFor(lane).mailboxRoot !== undefined
      ? this.withSendBack(r.prompt, lane, rec.relaunch)
      : ruled !== undefined ? this.withRuling(r.prompt, (rec.ruling as RulingRef).ticket, ruled)
      : accepted !== undefined ? this.withAcceptance(r.prompt, rec.accepted as string[], accepted) : r.prompt;
    await this.session(lane, rec.wave, rec.baseSha, wt.path, prompt, OUT.resumed, {
      sessionTickets: filtered ? remaining : undefined, relaunch: rec.relaunch, ruling, accepted: rec.accepted,
    });
  }

  private rulingRows(ticket: string, agentToo = this.unattended): RulingRow[] {
    const lines = this.copy.text.split("\n");
    return this.copy.m.decisions.rows
      .filter((d) => (d.decider === "人類" || (agentToo && d.decider === AGENT_DECIDER)) && d.content.startsWith(`裁決 ${ticket}：`))
      .map((d) => ({
        row: d.row, text: (lines[d.line - 1] ?? "").replace(/\r$/, ""), source: d.source.trim(), byAgent: d.decider === AGENT_DECIDER,
      }));
  }

  private usedRulings(rec: LaneLaunchRecord | undefined): UsedRuling[] {
    if (rec?.usedRulings !== undefined) return rec.usedRulings;
    if (rec?.ruling === undefined) return [];
    const { ticket, row } = rec.ruling;
    return this.rulingRows(ticket, true).filter((r) => r.row === row).map((r) => ({ ticket, text: r.text }));
  }

  private resumedRow(rec: LaneLaunchRecord, ticket: string): RulingRow | undefined {
    const text = this.usedRulings(rec).filter((u) => u.ticket === ticket).at(-1)?.text;
    return this.rulingRows(ticket, true).filter((r) => r.text === text).at(-1);
  }

  private pickRuling(rec: LaneLaunchRecord, ticket: string, source: string | undefined): RulingRow | { refused: string } {
    const rows = this.rulingRows(ticket);
    const picked = (source === undefined ? rows : rows.filter((r) => r.source === source.trim())).at(-1);
    if (picked === undefined) {
      if (source !== undefined) return { refused: OUT.refRulingNoSource(ticket, source) };
      return { refused: this.unattended ? OUT.refRulingNoneUnattended(ticket) : OUT.refRulingNone(ticket) };
    }
    const uses = this.usedRulings(rec).filter((u) => u.ticket === ticket && u.text === picked.text).length;
    return uses >= rows.filter((r) => r.text === picked.text).length ? { refused: OUT.refRulingUsed(picked.row, ticket) } : picked;
  }

  private acceptanceRows(tickets: string[]): string[] | undefined {
    const lines = this.copy.text.split("\n");
    const found: string[] = [];
    for (const ticket of tickets) {
      const prefix = `驗收 ${ticket}`;
      const d = this.copy.m.decisions.rows.filter((r) =>
        r.decider === "人類" && r.content.startsWith(prefix) && ["：", " "].includes(r.content.charAt(prefix.length))).at(-1);
      if (d === undefined) return undefined;
      found.push((lines[d.line - 1] ?? "").replace(/\r$/, ""));
    }
    return found;
  }

  private withAcceptance(prompt: string, tickets: string[], rowLines: string[]): string {
    return `${prompt}\n\n${acceptParagraph(tickets.join(", "), this.ctx.manifestPath, rowLines)}`;
  }

  private withRuling(prompt: string, ticket: string, ruled: RulingRow): string {
    const paragraph = ruled.byAgent ? agentRulingParagraph : rulingParagraph;
    return `${prompt}\n\n${paragraph(ticket, this.ctx.manifestPath, ruled.row, ruled.text)}`;
  }

  private async resumeRuled({ lane: laneId, ticket, source }: ResumeRuledRequest): Promise<string | undefined> {
    const lane = this.copy.m.dispatchable.find((l) => l.lane === laneId);
    if (lane === undefined) return OUT.refRulingUnknown(laneId);
    const ids = ticketIds(lane.ticket);
    if (!ids.includes(ticket)) return OUT.refRulingNotTicket(ticket, laneId);
    const rec = this.records[laneId];
    if (rec?.status !== "finished") return OUT.refRelaunchNotFinished(laneId, rec?.status ?? "none");
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    if (!wt.ok || !isDir(wt.path)) return OUT.refRelaunchNoWorktree(laneId, wt.ok ? wt.path : lane.worktree);
    const statuses = laneTicketStatuses(wt.path, this.ticketDirRel, ids);
    const status = statuses.get(ticket);
    if (!isQuestionStop(status)) return OUT.refRulingNotStopped(ticket, laneId, status ?? "none");
    const ruled = this.pickRuling(rec, ticket, source);
    if ("refused" in ruled) return ruled.refused;
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") return OUT.refRelaunchNotClosed(laneId, rec.windowId);
    const waiting = `stopped — waiting on ${ticket}`;
    const listed = ids.filter((id) => id === ticket || statuses.get(id) === waiting || !isSettled(statuses.get(id)));
    const filtered = listed.length < ids.length;
    const skipTickets = filtered ? ids.filter((id) => !listed.includes(id)) : undefined;
    const r = renderPrompt(this.copy.m, laneId, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    if (!r.ok) return `render failed: ${r.errors[0]?.code}`;
    const ref: RulingRef = { ticket, row: ruled.row };
    await this.session(lane, rec.wave, rec.baseSha, wt.path, this.withRuling(r.prompt, ticket, ruled),
      (l, id) => OUT.ruled(l, id, ticket, ref.row), {
        sessionTickets: filtered ? listed : undefined, ruling: ref, usedRulings: [...this.usedRulings(rec), { ticket, text: ruled.text }],
      });
    return undefined;
  }

  private withSendBack(prompt: string, lane: DispatchableLane, ref: RelaunchRef): string {
    return `${prompt}\n\n${sendBackParagraph(path.join(this.copyFor(lane).mailboxRoot as string, lane.lane, "to-lane.md"), ref.toLane, ref.report)}`;
  }

  private async relaunch(laneId: string): Promise<string | undefined> {
    const lane = this.copy.m.dispatchable.find((l) => l.lane === laneId);
    if (lane === undefined) return OUT.refRelaunchUnknown(laneId);
    const rec = this.records[laneId];
    if (rec?.status !== "finished") return OUT.refRelaunchNotFinished(laneId, rec?.status ?? "none");
    const { mailboxRoot } = this.copy;
    if (mailboxRoot === undefined) return OUT.refRelaunchNoMailbox(laneId);
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    if (!wt.ok || !isDir(wt.path)) return OUT.refRelaunchNoWorktree(laneId, wt.ok ? wt.path : lane.worktree);
    const ids = ticketIds(lane.ticket);
    const statuses = laneTicketStatuses(wt.path, this.ticketDirRel, ids);
    const stopped = ids.filter((id) => isStopped(statuses.get(id)));
    const report = lastReportNumber(readText(path.join(mailboxRoot, laneId, "to-integrator.md")));
    const answer = report === undefined ? undefined : latestAnswer(readText(path.join(mailboxRoot, laneId, "to-lane.md")), report);
    const awaitsPerson = stoppedForPersonOnly(statuses);
    const sendBackFirst = this.unattended && answer?.type === "reply";
    const acceptedRows = awaitsPerson && !sendBackFirst ? this.acceptanceRows(stopped) : undefined;
    if (acceptedRows !== undefined) {
      if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") return OUT.refRelaunchNotClosed(laneId, rec.windowId);
      const r = renderPrompt(this.copy.m, laneId, { batch: true, base: rec.baseSha, primary: this.ctx.primary });
      if (!r.ok) return `render failed: ${r.errors[0]?.code}`;
      await this.session(lane, rec.wave, rec.baseSha, wt.path, this.withAcceptance(r.prompt, stopped, acceptedRows),
        (l, id) => OUT.accepted(l, id, stopped.join(", ")), { accepted: stopped });
      return undefined;
    }
    if (anyTicketStopped(statuses) && !(this.unattended && awaitsPerson)) return OUT.refRelaunchStopped(laneId);
    if (report === undefined) return OUT.refRelaunchNoReport(laneId);
    if (answer === undefined) return OUT.refRelaunchNoReply(laneId, report);
    if (answer.type === "close") return OUT.refRelaunchClosed(laneId, report);
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") return OUT.refRelaunchNotClosed(laneId, rec.windowId);
    const remaining = ids.filter((id) => !isSettled(statuses.get(id)));
    const filtered = remaining.length > 0 && remaining.length < ids.length;
    const skipTickets = filtered ? ids.filter((id) => !remaining.includes(id)) : undefined;
    const r = renderPrompt(this.copy.m, laneId, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    if (!r.ok) return `render failed: ${r.errors[0]?.code}`;
    const ref: RelaunchRef = { toLane: answer.seq, report };
    await this.session(lane, rec.wave, rec.baseSha, wt.path, this.withSendBack(r.prompt, lane, ref),
      (l, id) => OUT.relaunched(l, id, ref.toLane), { sessionTickets: filtered ? remaining : undefined, relaunch: ref });
    return undefined;
  }

  private async nextTicket(
    lane: DispatchableLane, rec: LaneLaunchRecord, statuses: Map<string, string | undefined>, line: (lane: string, id: string) => string,
  ): Promise<void> {
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") {
      return this.deps.out(OUT.notClosed(lane.lane, rec.windowId));
    }
    const ids = [...statuses.keys()];
    const remaining = ids.filter((id) => !isSettled(statuses.get(id)));
    const skipTickets = ids.filter((id) => isSettled(statuses.get(id)));
    const r = renderPrompt(this.copyFor(lane).m, lane.lane, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    if (!r.ok || !wt.ok) {
      const why = `render failed: ${!r.ok ? r.errors[0]?.code : wt.ok ? "" : wt.code}`;
      this.update(lane.lane, { status: "start-failed", reason: why });
      return this.deps.out(OUT.startFailed(lane.lane, why));
    }
    await this.session(lane, rec.wave, rec.baseSha, wt.path, r.prompt, line, { sessionTickets: remaining });
  }

  private async session(
    lane: DispatchableLane, wave: number, baseSha: string, worktree: string, prompt: string, line: (lane: string, id: string) => string,
    purpose: SessionPurpose = {},
  ): Promise<void> {
    const { sessionTickets, relaunch, ruling, accepted, usedRulings = this.usedRulings(this.records[lane.lane]) } = purpose;
    const windowId = await this.deps.driver.open(launchCommand(worktree, lane.lane, "lane", this.config.launchOptions?.lane));
    this.mailboxOf.set(lane.lane, this.copyFor(lane).mailboxRoot);
    this.records[lane.lane] = {
      status: "running", wave, windowId, baseSha, signals: zeroSignals(), reportFloor: this.probe(lane).reportCount,
      ...(sessionTickets !== undefined ? { sessionTickets } : {}), ...(relaunch !== undefined ? { relaunch } : {}),
      ...(ruling !== undefined ? { ruling } : {}), ...(accepted !== undefined ? { accepted } : {}),
      ...(usedRulings.length > 0 ? { usedRulings } : {}), updatedAt: "",
    };
    this.update(lane.lane, {});
    const s = await startSession(this.deps.driver, this.deps.clock, windowId, prompt);
    if (!s.ok) {
      this.update(lane.lane, { status: "start-failed", reason: s.why });
      return this.deps.out(OUT.startFailed(lane.lane, s.why));
    }
    this.update(lane.lane, { signals: s.signals });
    this.deps.out(line(lane.lane, windowId));
  }

  private async fill(queue: DispatchableLane[], wave: number): Promise<void> {
    while (queue.length > 0 && this.slotsOpen() > 0) {
      const queued = queue.shift() as DispatchableLane;
      const rec = this.records[queued.lane];
      if (rec === undefined) await this.startWaiting(queued.lane, wave);
      else if (RESUME_STATUSES.has(rec.status)) await this.resume(this.lastRead.get(queued.lane)?.lane ?? queued, rec);
    }
  }

  private doneElsewhere(ids: string[]): boolean {
    let statuses: Map<string, string | undefined>;
    if (this.config.knowledge === "local") {
      statuses = laneTicketStatuses(this.ctx.primary, this.ticketDirRel, ids);
    } else {
      if (this.copy.integrationBranch === undefined) return false;
      const ref = integrationRef(this.ctx.primary, this.copy.integrationBranch, this.deps.git);
      if (ref === undefined) return false;
      statuses = refTicketStatuses(this.ctx.primary, ref, this.ticketDirRel, ids, this.deps.git);
    }
    const all = [...statuses.values()];
    return all.length > 0 && all.every((s) => s === "done" || (this.unattended && s === AWAITING_VERIFICATION));
  }

  private async close(lane: DispatchableLane): Promise<void> {
    const rec = this.records[lane.lane];
    if (rec?.status !== "finished" || rec.windowClosed === true) return;
    const ids = ticketIds(lane.ticket);
    const stopped = laneStoppedTickets(this.ctx.primary, lane, this.ticketDirRel).length > 0;
    if (stopped && !this.doneElsewhere(ids)) return this.deps.out(OUT.kept(lane.lane));
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") {
      return this.deps.out(OUT.notClosed(lane.lane, rec.windowId));
    }
    this.update(lane.lane, { windowClosed: true });
    this.deps.out(OUT.closed(lane.lane, rec.windowId));
  }

  private async drain(): Promise<void> {
    const dir = launchRequestDir(this.ctx.gitCommonDir);
    const next = (): LaunchRequest | undefined => nextLaunchRequest(dir, this.ctx.manifestPath, this.onClaim);
    for (let req = next(); req !== undefined; req = next()) {
      const unread = this.readAgain();
      for (const reason of unread) this.deps.err(OUT.refused(reason));
      if (unread.length > 0) continue;
      const lane = req.relaunch ?? req.resumeRuled?.lane;
      const refused = req.relaunch !== undefined ? await this.relaunch(req.relaunch)
        : req.resumeRuled !== undefined ? await this.resumeRuled(req.resumeRuled) : undefined;
      if (refused !== undefined) this.deps.err(OUT.refused(refused));
      else if (lane !== undefined) this.watched.add(lane);
    }
  }

  private async poll(fill?: () => Promise<void>): Promise<void> {
    const looked = (): DispatchableLane[] => this.knownLanes().filter((l) => this.inWave.has(l.lane) || this.watched.has(l.lane));
    const running = (): boolean => looked().some((l) => this.records[l.lane]?.status === "running");
    for (;;) {
      while (running()) {
        await this.deps.clock.sleep(POLL_INTERVAL_MS);
        await this.drain();
        for (const lane of looked()) await this.observe(lane);
        if (fill !== undefined) await fill();
      }
      await this.drain();
      if (!running()) return;
    }
  }

  async serve(): Promise<void> {
    this.wave = undefined;
    this.inWave.clear();
    await this.poll();
  }

  async run(): Promise<number> {
    const code = await this.main();
    await this.serve();
    return code;
  }

  private async main(): Promise<number> {
    const lanes = this.copy.m.dispatchable;
    for (const lane of lanes) await this.observe(lane);
    if (this.opts.closeFinished === true) {
      for (const lane of lanes) await this.close(lane);
      return 0;
    }
    if (this.opts.relaunch !== undefined) {
      const refused = await this.relaunch(this.opts.relaunch);
      if (refused !== undefined) {
        this.deps.err(OUT.refused(refused));
        return 1;
      }
    }
    if (this.opts.resumeRuled !== undefined) {
      const refused = await this.resumeRuled(this.opts.resumeRuled);
      if (refused !== undefined) {
        this.deps.err(OUT.refused(refused));
        return 1;
      }
    }
    for (const lane of lanes) await this.wake(lane);
    const waves = [...new Set(lanes.map((l) => l.wave ?? 0))].sort((a, b) => a - b);
    const held = this.held();
    const wave = waves.find((w) => lanes.some((l) => l.wave === w && !held.has(l.lane) && !this.isFinished(l)));
    if (wave !== undefined) for (const w of waves) if (w > wave) this.deps.out(OUT.laterWave(w, wave));
    for (const w of waves) if (w < (wave ?? Infinity)) this.plan(w, held);
    if (wave === undefined) {
      this.deps.out(OUT.exit(waves.at(-1) ?? 0));
      return 0;
    }
    this.wave = wave;
    this.noteRows();
    const resumable = lanes.filter((l) => l.wave === wave && RESUME_STATUSES.has(this.records[l.lane]?.status ?? "finished"));
    const queue = [...resumable, ...this.plan(wave, held)];
    await this.fill(queue, wave);
    for (const l of queue) this.deps.out(OUT.queued(l.lane, this.limit));
    await this.poll(() => this.fill(queue, wave));
    this.deps.out(OUT.exit(wave));
    return 0;
  }
}

const resumeRuledFlag = ({ lane, ticket, source }: ResumeRuledRequest): string =>
  `${RESUME_RULED_FLAG} ${lane} ${ticket}${source !== undefined ? ` ${SOURCE_FLAG} ${shellQuote(source)}` : ""}`;

function enqueueOrRefuse(
  ctx: LaunchContext, deps: LaunchDeps, opts: LaunchOptions, lockFile: string, busy: { pid: number; manifest?: string },
): number | undefined {
  const refuseBusy = (): number => { deps.err(OUT.refused(OUT.refusedBusy(busy.pid))); return 1; };
  const flag = opts.relaunch !== undefined ? `${RELAUNCH_FLAG} ${opts.relaunch}`
    : opts.resumeRuled !== undefined ? resumeRuledFlag(opts.resumeRuled) : undefined;
  if (flag === undefined || opts.closeFinished === true || busy.manifest !== ctx.manifestPath) return refuseBusy();
  const req: LaunchRequest = {
    manifest: ctx.manifestPath, ...(opts.relaunch !== undefined ? { relaunch: opts.relaunch } : {}),
    ...(opts.resumeRuled !== undefined ? { resumeRuled: opts.resumeRuled } : {}),
  };
  const file = writeLaunchRequest(launchRequestDir(ctx.gitCommonDir), req, deps.clock.now(), deps.pid);
  const now = lockHolder(lockFile);
  const queued = (): number => { deps.out(OUT.queuedRequest(flag, busy.pid)); return 0; };
  if (now.pid === busy.pid && now.manifest === ctx.manifestPath && deps.isPidAlive(busy.pid)) return queued();
  try { fs.unlinkSync(file); } catch { return queued(); }
  return undefined;
}

const LOCK_ATTEMPTS = 3;

export async function runLaneLaunch(ctx: LaunchContext, hostDeps: LaunchDeps, opts: LaunchOptions = {}): Promise<number> {
  const deps = { ...hostDeps, driver: hostDeps.driverFor?.(ctx.primary) ?? hostDeps.driver };
  const text = fs.readFileSync(ctx.manifestPath, "utf8");
  const config = loadConfig(ctx.primary);
  const waveDone = resolveWaveDoneAt(ctx.primary);
  if (Object.hasOwn(waveDone, "rejected")) deps.err(OUT.waveDoneInvalid(waveDone.rejected));
  for (const name of resolveLaunchOptions(ctx.primary).unusable) deps.err(OUT.launchOptionUnusable(name));
  const refusals = manifestRefusals(text, config);
  const m = parseManifest(text);
  if (refusals.length === 0) {
    const laneWorktrees = m.dispatchable.flatMap((l) => {
      const wt = resolveWorktree(l.worktree, ctx.primary);
      return wt.ok && isDir(wt.path) ? [wt.path] : [];
    });
    refusals.push(...hostRefusals({ primary: ctx.primary, laneWorktrees }, deps));
  }
  if (refusals.length > 0) {
    for (const r of refusals) deps.err(OUT.refused(r));
    return 1;
  }
  const files = launchStatePaths(ctx.gitCommonDir);
  const requests = launchRequestDir(ctx.gitCommonDir);
  let startedAt: number | undefined;
  const lockNow = (): LockResult => {
    const now = deps.clock.now();
    const got = acquireLaunchLock(files.lock, deps.pid, deps.isPidAlive, now, ctx.manifestPath);
    if (got.ok) {
      startedAt ??= now;
      removeDeadRequestTemps(requests, deps.isPidAlive);
    }
    return got;
  };
  const onClaim = (file: string): void => {
    const at = launchRequestTime(file);
    if (at !== undefined && startedAt !== undefined && at < startedAt) deps.out(OUT.queuedBeforeRun(new Date(at).toISOString()));
  };
  let lock = lockNow();
  for (let attempt = 1; !lock.ok; attempt++) {
    const done = enqueueOrRefuse(ctx, deps, opts, files.lock, lock);
    if (done !== undefined) return done;
    if (attempt === LOCK_ATTEMPTS) {
      deps.err(OUT.refused(OUT.refusedBusy(lock.pid)));
      return 1;
    }
    lock = lockNow();
  }
  let code = 1;
  let held: { error: unknown } | undefined;
  const end = (): number => { if (held !== undefined) throw held.error; return code; };
  for (let first = true; ; first = false) {
    try {
      const read = readLaunchState(files.state);
      if (!read.ok) {
        deps.err(OUT.refused(read.error));
        for (let r = nextLaunchRequest(requests, ctx.manifestPath, onClaim); r !== undefined; r = nextLaunchRequest(requests, ctx.manifestPath, onClaim)) {
          deps.err(OUT.refused(read.error));
        }
      } else {
        const run = new LaunchRun(ctx, deps, config, text, read.state, files.state, waveDone.waveDoneAt, opts, onClaim);
        if (first) code = await run.run();
        else await run.serve();
      }
    } catch (e) {
      if (held === undefined) held = { error: e };
      else deps.err(String(e));
    } finally {
      lock.release();
    }
    if (pendingLaunchRequests(requests, ctx.manifestPath).length === 0) return end();
    const again = lockNow();
    if (!again.ok) {
      if (again.manifest !== ctx.manifestPath) {
        for (let r = nextLaunchRequest(requests, ctx.manifestPath); r !== undefined; r = nextLaunchRequest(requests, ctx.manifestPath)) {
          deps.err(OUT.refused(OUT.refusedBusy(again.pid)));
        }
      }
      return end();
    }
    lock = again;
  }
}

export function signalLines(contents: string): string[] {
  return contents.split(/\r?\n/).map((l) => l.replace(/^[^\p{L}\p{N}]+/u, ""));
}
const SIGNAL_KEYS = Object.keys(HOST_SIGNALS) as HostSignal[];
const signalOf = (line: string): HostSignal | undefined => SIGNAL_KEYS.find((k) => line.startsWith(HOST_SIGNALS[k]));

export function signalCounts(contents: string): SignalCounts {
  const counts = zeroSignals();
  for (const line of signalLines(contents)) {
    const k = signalOf(line);
    if (k !== undefined) counts[k]++;
  }
  return counts;
}

export interface NewSignals { weekly: boolean; stopped: boolean; enter: boolean; unknown: boolean }
export function newSignals(contents: string, baseline: SignalCounts): NewSignals {
  const now = signalCounts(contents);
  const kinds = signalLines(contents).map(signalOf);
  const lastWeekly = kinds.lastIndexOf("weekly");
  const above = (k: HostSignal): boolean => now[k] > baseline[k];
  return {
    weekly: above("weekly") && !kinds.slice(lastWeekly + 1).includes("continuing"),
    stopped: above("stopped"), enter: above("enter"), unknown: above("unknown"),
  };
}

export async function sendText(driver: WindowDriver, clock: Clock, windowId: string, text: string): Promise<SignalCounts> {
  const before = signalCounts(await driver.contents(windowId));
  await driver.writeText(windowId, text, false);
  await clock.sleep(SEND_GAP_MS);
  await driver.writeText(windowId, "", true);
  return before;
}

export async function sendEnter(driver: WindowDriver, windowId: string): Promise<SignalCounts> {
  const before = signalCounts(await driver.contents(windowId));
  await driver.writeText(windowId, "", true);
  return before;
}

export type StartOutcome = { ok: true; signals: SignalCounts } | { ok: false; why: string };
export async function startSession(driver: WindowDriver, clock: Clock, windowId: string, prompt: string, promptName = "teamwork"): Promise<StartOutcome> {
  const deadline = clock.now() + READY_TIMEOUT_MS;
  const read = (): Promise<string> => driver.contents(windowId).catch(() => "");
  while (!(await read()).includes(READY_MARKER)) {
    if (clock.now() >= deadline) return { ok: false, why: `not ready after ${READY_TIMEOUT_MS / 1000} s` };
    await clock.sleep(READY_POLL_MS);
  }
  await clock.sleep(READY_SETTLE_MS);
  let baseline = await sendText(driver, clock, windowId, oldSlashLine(promptName));
  for (let resends = 0; ; resends++) {
    await clock.sleep(UNKNOWN_CHECK_MS);
    if (!newSignals(await read(), baseline).unknown) break;
    if (resends === RESEND_BOUND) return { ok: false, why: `Unknown command after ${RESEND_BOUND} resends` };
    await clock.sleep(RESEND_GAP_MS - UNKNOWN_CHECK_MS);
    baseline = await sendText(driver, clock, windowId, newSlashLine(promptName));
  }
  return { ok: true, signals: await sendText(driver, clock, windowId, prompt) };
}

const backgroundCount = (contents: string): number => signalLines(contents).filter((l) => l.startsWith(BACKGROUND_MARKER)).length;

export async function closeWindow(driver: WindowDriver, clock: Clock, windowId: string): Promise<"closed" | "not closed"> {
  const gone = async (): Promise<boolean> => !(await driver.exists(windowId).catch(() => true));
  const read = (): Promise<string | undefined> => driver.contents(windowId).catch(() => undefined);
  const send = async (text: string): Promise<void> => {
    try { await sendText(driver, clock, windowId, text); } catch {}
  };
  if (await gone()) return "closed";
  let baseline = backgroundCount((await read()) ?? "");
  await send(EXIT_LINE);
  const deadline = clock.now() + CLOSE_WAIT_MS;
  for (;;) {
    if (await gone()) return "closed";
    const contents = await read();
    if (contents !== undefined && backgroundCount(contents) > baseline) {
      baseline = backgroundCount(contents);
      await send(BACKGROUND_ANSWER);
      continue;
    }
    if (clock.now() >= deadline) break;
    await clock.sleep(CLOSE_POLL_MS);
  }
  await driver.close(windowId).catch(() => undefined);
  for (let i = 0; ; i++) {
    if (await gone()) return "closed";
    if (i === CLOSE_RECHECKS) return "not closed";
    await clock.sleep(CLOSE_POLL_MS);
  }
}

export function featureStartArgv(installRoot: string, req: FeatureStartRequest): string[] {
  return [path.join(installRoot, "bin", "agc-init.mjs"), "feature", "start", req.slug, "--base", req.base, "--path", req.worktree];
}

function readJsonObject(file: string): Record<string, unknown> | undefined {
  try {
    const v: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
    return isObj(v) ? v : undefined;
  } catch { return undefined; }
}

const projectSettingsFiles = (dir: string): string[] =>
  [path.join(dir, ".claude", "settings.json"), path.join(dir, ".claude", "settings.local.json")];

function hasTrustEntry(claudeJson: string, primary: string): boolean {
  const projects = readJsonObject(claudeJson)?.projects;
  if (!isObj(projects)) return false;
  return [primary, realOr(primary)].some((key) => {
    const entry = Object.hasOwn(projects, key) ? projects[key] : undefined;
    return isObj(entry) && entry[TRUST_KEY] === true;
  });
}

function fallbackSet(file: string): boolean {
  const settings = readJsonObject(file);
  if (settings === undefined || !Object.hasOwn(settings, FALLBACK_SETTING)) return false;
  const v = settings[FALLBACK_SETTING];
  return !(v === null || v === "" || (Array.isArray(v) && v.length === 0));
}

export function chooseWindowDriver({ system, iterm2, tmux, setting }: WindowFacts): WindowChoice {
  const refuse = (reason: string): WindowChoice => ({ ok: false, reason });
  if (system !== "darwin" && system !== "linux") return refuse(OUT.refusedSystem);
  const value = setting.trim();
  if (value === "tmux") return tmux ? { ok: true, kind: "tmux" } : refuse(OUT.refusedSetTmux);
  if (value === "iterm2") return iterm2 ? { ok: true, kind: "iterm2" } : refuse(OUT.refusedSetIterm);
  if (value !== "") return refuse(OUT.refusedSetting(value));
  if (system === "darwin" && iterm2) return { ok: true, kind: "iterm2" };
  if (tmux) return { ok: true, kind: "tmux" };
  return refuse(system === "linux" ? OUT.refusedLinuxNoTmux : OUT.refusedNoWindowProgram);
}

export function hostRefusals(ctx: { primary: string; laneWorktrees: string[] }, deps: Pick<LaunchDeps, "windowFacts" | "host">): string[] {
  const out: string[] = [];
  const choice = chooseWindowDriver(deps.windowFacts(ctx.primary));
  if (!choice.ok) out.push(choice.reason);
  if (!hasTrustEntry(deps.host.claudeJson, ctx.primary)) out.push(OUT.refusedTrust);
  const dirs = [...new Set([ctx.primary, ...ctx.laneWorktrees])];
  const projectFiles = dirs.flatMap(projectSettingsFiles);
  for (const file of projectFiles) {
    const settings = readJsonObject(file);
    if (settings !== undefined && Object.hasOwn(settings, AUTOCONTINUE_SETTING)) out.push(OUT.refusedAutocontinue(file));
  }
  let dropIns: string[] = [];
  try { dropIns = fs.readdirSync(deps.host.managedDropInDir).filter((n) => n.endsWith(".json")).sort(); } catch {}
  const anyFiles = [deps.host.userSettings, deps.host.managedSettings, ...dropIns.map((n) => path.join(deps.host.managedDropInDir, n)), ...projectFiles];
  for (const file of anyFiles) if (fallbackSet(file)) out.push(OUT.refusedFallback(file));
  return out;
}

export type OsascriptRunner = (scriptLines: string[], args: string[]) => string;
export const OSASCRIPT_TIMEOUT_MS = 30000;
export const runOsascript: OsascriptRunner = (scriptLines, args) =>
  execFileSync("osascript", [...scriptLines.flatMap((l) => ["-e", l]), ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: OSASCRIPT_TIMEOUT_MS });

const WINDOW_BY_ID = "(first window whose id is ((item 1 of argv) as integer))";
const OSA_OPEN = [
  "on run argv", 'tell application "iTerm"', "set w to (create window with default profile)",
  "tell current session of w to write text (item 1 of argv)", "return (id of w) as text", "end tell", "end run",
];
const OSA_CONTENTS = ["on run argv", `tell application "iTerm" to return contents of current session of ${WINDOW_BY_ID}`, "end run"];
const OSA_WRITE = [
  "on run argv", 'tell application "iTerm"', `tell current session of ${WINDOW_BY_ID}`,
  'if (item 3 of argv) is "1" then', "write text (item 2 of argv)", "else", "write text (item 2 of argv) newline NO", "end if",
  "end tell", "end tell", "end run",
];
const OSA_EXISTS = ["on run argv", `tell application "iTerm" to return (exists ${WINDOW_BY_ID}) as text`, "end run"];
const OSA_CLOSE = ["on run argv", `tell application "iTerm" to close ${WINDOW_BY_ID}`, "end run"];

function windowArg(windowId: string): string {
  if (!/^\d+$/.test(windowId)) throw new Error(`not an iTerm2 window id: ${windowId}`);
  return windowId;
}

export function createItermDriver(run: OsascriptRunner = runOsascript): WindowDriver {
  return {
    open: async (command) => windowArg(run(OSA_OPEN, [sessionOpenCommand(command)]).trim()),
    contents: async (windowId) => run(OSA_CONTENTS, [windowArg(windowId)]).replace(/\n$/, ""),
    writeText: async (windowId, text, newline) => { run(OSA_WRITE, [windowArg(windowId), text, newline ? "1" : "0"]); },
    exists: async (windowId) => run(OSA_EXISTS, [windowArg(windowId)]).trim() === "true",
    close: async (windowId) => { run(OSA_CLOSE, [windowArg(windowId)]); },
  };
}

export function itermInstalled(home: string = os.homedir()): boolean {
  return process.platform === "darwin" &&
    [path.join("/Applications", "iTerm.app"), path.join(home, "Applications", "iTerm.app")].some(isDir);
}

export function readWindowFacts(primary: string): WindowFacts {
  return {
    system: process.platform,
    iterm2: itermInstalled(),
    tmux: spawnSync("tmux", ["-V"], { stdio: "ignore", timeout: TMUX_TIMEOUT_MS }).status === 0,
    setting: spawnSync("git", ["config", "--get", WINDOW_DRIVER_SETTING], { cwd: primary, encoding: "utf8" }).stdout ?? "",
  };
}

export function createChosenDriver(facts: () => WindowFacts): WindowDriver {
  let held: WindowDriver | undefined;
  const chosen = (): WindowDriver => {
    if (held !== undefined) return held;
    const choice = chooseWindowDriver(facts());
    if (!choice.ok) throw new Error(choice.reason);
    held = choice.kind === "tmux" ? createTmuxDriver() : createItermDriver();
    return held;
  };
  return {
    open: async (command) => chosen().open(command),
    contents: async (windowId) => chosen().contents(windowId),
    writeText: async (windowId, text, newline) => chosen().writeText(windowId, text, newline),
    exists: async (windowId) => chosen().exists(windowId),
    close: async (windowId) => chosen().close(windowId),
  };
}

export const LANE_LAUNCH_USAGE =
  "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket> [--source <出處>]]";
export const WAKE_WEEKLY_FLAG = "--wake-weekly";
export const CLOSE_FINISHED_FLAG = "--close-finished";
export const RELAUNCH_FLAG = "--relaunch";
export const RESUME_RULED_FLAG = "--resume-ruled";
export const SOURCE_FLAG = "--source";

export function parseLaneLaunchArgv(argv: string[]): { manifest: string; opts: LaunchOptions } | undefined {
  const [manifest, ...rest] = argv;
  if (manifest === undefined || manifest.startsWith("-")) return undefined;
  const flags: string[] = [];
  let relaunch: string | undefined;
  let resumeRuled: ResumeRuledRequest | undefined;
  let source: string | undefined;
  const bad = (v: string | undefined): boolean => v === undefined || v.startsWith("-");
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === RELAUNCH_FLAG) {
      const value = rest[++i];
      if (relaunch !== undefined || bad(value)) return undefined;
      relaunch = value;
    } else if (rest[i] === RESUME_RULED_FLAG) {
      const lane = rest[++i];
      const ticket = rest[++i];
      if (resumeRuled !== undefined || bad(lane) || bad(ticket)) return undefined;
      resumeRuled = { lane, ticket };
    } else if (rest[i] === SOURCE_FLAG) {
      const value = rest[++i];
      if (source !== undefined || bad(value) || value.trim() === "") return undefined;
      source = value;
    } else flags.push(rest[i]);
  }
  if (new Set(flags).size !== flags.length || !flags.every((a) => a === WAKE_WEEKLY_FLAG || a === CLOSE_FINISHED_FLAG)) return undefined;
  const closeFinished = flags.includes(CLOSE_FINISHED_FLAG);
  if ([closeFinished, relaunch !== undefined, resumeRuled !== undefined].filter(Boolean).length > 1) return undefined;
  if (source !== undefined) {
    if (resumeRuled === undefined) return undefined;
    resumeRuled = { ...resumeRuled, source };
  }
  return {
    manifest,
    opts: {
      wakeWeekly: flags.includes(WAKE_WEEKLY_FLAG), closeFinished,
      ...(relaunch !== undefined ? { relaunch } : {}), ...(resumeRuled !== undefined ? { resumeRuled } : {}),
    },
  };
}
const INSTALL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function pidAlive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM"; }
}

export function createHostDeps(primary: string = process.cwd()): LaunchDeps {
  const home = os.homedir();
  const managedSettings = process.platform === "linux" ? LINUX_MANAGED_SETTINGS_FILE : MANAGED_SETTINGS_FILE;
  const driverFor = (clone: string): WindowDriver => createChosenDriver(() => readWindowFacts(clone));
  return {
    driver: driverFor(primary),
    driverFor,
    windowFacts: readWindowFacts,
    host: {
      claudeJson: path.join(home, ".claude.json"),
      userSettings: path.join(home, ".claude", "settings.json"),
      managedSettings,
      managedDropInDir: path.join(path.dirname(managedSettings), "managed-settings.d"),
    },
    featureStart: (req) => {
      const r = spawnSync(process.execPath, featureStartArgv(INSTALL_ROOT, req), { cwd: req.primary, encoding: "utf8" });
      return r.status === 0 ? { ok: true } : { ok: false, firstLine: firstLine(r.stderr || r.stdout || String(r.error ?? `exit ${r.status}`)) };
    },
    clock: { now: () => Date.now(), sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
    git: (args, cwd) => {
      const r = spawnSync("git", args, { cwd, encoding: "utf8" });
      return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
    },
    ancestry: checkLaneAncestry,
    isPidAlive: pidAlive,
    pid: process.pid,
    out: (line) => { process.stdout.write(`${line}\n`); },
    err: (line) => { process.stderr.write(`${line}\n`); },
  };
}

export async function runLaneLaunchCli(argv: string[], deps: LaunchDeps): Promise<number> {
  const parsed = parseLaneLaunchArgv(argv);
  if (parsed === undefined) {
    deps.err(LANE_LAUNCH_USAGE);
    return 2;
  }
  const { manifest, opts } = parsed;
  try {
    fs.readFileSync(manifest);
  } catch (e) {
    deps.err(`lane-launch: cannot read ${manifest}: ${firstLine((e as Error).message)}`);
    deps.err(LANE_LAUNCH_USAGE);
    return 2;
  }
  const ctx = resolveLaunchContext(manifest, deps.git);
  if ("error" in ctx) {
    deps.err(`lane-launch: ${ctx.error}`);
    return 2;
  }
  const lockFile = launchStatePaths(ctx.gitCommonDir).lock;
  const onSignal = (code: number) => (): void => {
    if (lockPid(lockFile) === deps.pid) fs.rmSync(lockFile, { force: true });
    process.exit(code);
  };
  const onInt = onSignal(130);
  const onTerm = onSignal(143);
  process.on("SIGINT", onInt);
  process.on("SIGTERM", onTerm);
  try {
    return await runLaneLaunch(ctx, deps, opts);
  } finally {
    process.off("SIGINT", onInt);
    process.off("SIGTERM", onTerm);
  }
}
