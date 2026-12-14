// Coded by @sr-engineer
// Lane launcher core (scripts/lane-launch.mjs): starts the batch lanes of the
// current wave of a fan-out manifest under a parallel limit, waits on lane
// dependencies, and keeps a launch state in the git common dir. It only reads
// the manifest; it never writes a tracked path or anything under a lane worktree.
// Why: specs/e443b-lane-launcher-architecture.md

import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, resolveTicketDir, resolveWaveDoneAt, type WaveDoneAt, type WorkspaceConfig } from "./config.js";
import {
  FANOUT_CODES, lanesSectionsWithoutWave, lookupTicketFiles, parseManifest, renderPrompt, resolveMailboxHeader, resolveWorktree,
  ticketIds, validateManifest, type DispatchableLane, type Manifest,
} from "./fanout-manifest.js";
import { integrationBranchOf } from "./fanout-handoff.js";
import { checkLaneAncestry, type LaneAncestryResult } from "./join-precondition.js";
import { HISTORY_BUCKET_RE, resolveLaneName } from "./lane-paths.js";
import { parseTicketFile } from "./ticket-file.js";

// --- §A constants, output lines, launch-state shape --------------------------

export const DEFAULT_LANE_LAUNCH_LIMIT = 3;
export const LAUNCH_STATE_FILE = "agc-lane-launch.json";
export const LAUNCH_LOCK_FILE = "agc-lane-launch.lock";
export const LAUNCH_STATE_VERSION = 1;
export const LAUNCH_STATUSES = ["running", "paused-weekly", "paused-stopped", "finished", "window-gone", "start-failed"] as const;
export type LaunchStatus = (typeof LAUNCH_STATUSES)[number];
export const POLL_INTERVAL_MS = 15_000;
/** Old slash form of an agc prompt (`/mcp__agent-governance-mcp__<prompt>`), sent first. */
export const oldSlashLine = (promptName: string): string => `/mcp__agent-governance-mcp__${promptName}`;
/** New slash form (`/agent-governance-mcp:<prompt>`), sent on every resend after an `Unknown command`. */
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
/** Line Claude Code shows when `/exit` meets running background work; option 1 is *Exit and stop tasks*. */
export const BACKGROUND_MARKER = "Background work is running";
export const BACKGROUND_ANSWER = "1";
/** The bound a close waits after `/exit` for the window to disappear before forcing it closed. */
export const CLOSE_WAIT_MS = 20_000;
/** Sleep between window checks while closing; never POLL_INTERVAL_MS (a close-only run does not poll lanes). */
export const CLOSE_POLL_MS = 1_000;
/** Checks after the forced close before a window is reported not closed. */
export const CLOSE_RECHECKS = 3;
export const WAKE_LINE = "額度已恢復：先 tw_get_state，照 Crash-Resume 流程核對後從中斷處接續。";
/** The one table of host line prefixes the launcher matches in a window. */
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
export type SignalCounts = Record<HostSignal, number>;
/** Statuses that hold a parallel-limit slot. */
const SLOT_STATUSES: ReadonlySet<LaunchStatus> = new Set(["running", "paused-weekly", "paused-stopped"]);
/** Statuses a run resumes in a new window. */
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
  refusedIterm: "iTerm2 is not installed; only iTerm2 is supported",
  refusedTrust: 'the primary checkout has no trust entry of its own in ~/.claude.json; run claude once in the primary checkout and choose "Yes, I trust this folder"',
  refusedAutocontinue: (file: string) => `${file} sets autoContinueAtUsageLimit; remove it (a project or local settings file that sets it turns automatic continue off)`,
  refusedFallback: (file: string) => `${file} sets fallbackModel; remove it (a lane never switches its role's model)`,
  started: (lane: string, id: string) => `started ${lane} — window ${id}`,
  queued: (lane: string, limit: number) => `queued ${lane} — parallel limit ${limit}`,
  waiting: (lane: string, dep: string, why: string) => `waiting ${lane} — depends on ${dep}: ${why}`,
  notStarted: (lane: string, why: string) => `not started ${lane} — ${why}`,
  finished: (lane: string, how: FinishedHow) => `finished ${lane} — ${how}`,
  laterWave: (n: number, m: number) => `wave ${n} waits until every lane of wave ${m} is finished`,
  exit: (n: number) => `lane-launch: no lane of wave ${n} is running — exiting`,
  startFailed: (lane: string, why: string) => `start failed ${lane} — ${why}`,
  resumed: (lane: string, id: string) => `resumed ${lane} — window ${id} (its window was gone)`,
  woken: (lane: string, id: string) => `woken ${lane} — window ${id}`,
  entered: (lane: string) => `entered ${lane} — Press enter to continue`,
  pausedWeekly: (lane: string) => `paused ${lane} — weekly limit, no automatic wake`,
  pausedStopped: (lane: string) => `paused ${lane} — automatic continue stopped; re-run the launcher after the limit resets`,
  windowGone: (lane: string) => `window gone ${lane} — not finished; the next run resumes it`,
  waveDoneInvalid: (value: unknown) => `lane-launch: waveDoneAt ${JSON.stringify(value)} is neither "merged" nor "pr-open"; using "merged"`,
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
  refRulingUnknown: (lane: string) => `--resume-ruled names ${lane}, which is not a lane of the manifest`,
  refRulingNotTicket: (ticket: string, lane: string) => `--resume-ruled names ${ticket}, which is not a ticket of ${lane}`,
  refRulingNotStopped: (ticket: string, lane: string, status: string) =>
    `${ticket} is not stopped on a question in ${lane}'s worktree (status: ${status}); --resume-ruled resumes only a ticket at stopped — <reason>`,
  refRulingNone: (ticket: string) => `the manifest has no 人類 Decisions row whose 內容 begins 裁決 ${ticket}：; record the ruling there, then re-run`,
};

/** The send-back paragraph a relaunched session's prompt ends with (after one blank line). */
export function sendBackParagraph(toLaneFile: string, seq: number, report: number): string {
  return `退回：整合者在 ${toLaneFile} 第 ${seq} 則（type: reply，re: to-integrator#${report}）退回了這條 lane 的收工回報。` +
    "這個 session 只處理這則退回：先 tw_get_state，讀那則訊息，照它修正並 commit，再照 lane protocol §6 送一份收工回報，然後結束 session，不等 close。";
}

/** The ruling paragraph a resumed-ruled session's prompt ends with (after one blank line); `rowLine` is the manifest's line, byte for byte. */
export function rulingParagraph(ticket: string, manifestAbs: string, row: number, rowLine: string): string {
  return [
    `裁決：人類已裁決停下的票 ${ticket}，記在 ${manifestAbs} 的 Decisions 表第 ${row} 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    rowLine,
    `這個 session 第一步：先 tw_get_state，把 ${ticket} 的票檔 status 改回 \`not started\`，這條 lane 裡 status 是 \`stopped — waiting on ${ticket}\` 的票也改回 \`not started\`，commit；然後照那一列的裁決做 ${ticket}。`,
  ].join("\n");
}

/**
 * The acceptance paragraph an accepted lane's relaunched prompt ends with (after one blank line); `tickets` are the
 * accepted ids joined with `, ` in 票 order, `rowLines` each acceptance row's manifest line, byte for byte, in 票 order.
 */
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
  /** Window id as text (a record is first written right after the window opens). */
  windowId: string;
  /** Full sha the lane's render used; a resume re-renders with it, so the prompt is byte-identical. */
  baseSha: string;
  /** Count of each host signal line in the window just before the last send to it. */
  signals: SignalCounts;
  /** `type: report` messages seen at the last observation of the lane's tickets not settled. */
  reportFloor: number;
  /** `start-failed` only: why the start failed. */
  reason?: string;
  /** Tip of the lane's branch last seen while the branch existed (the `pr-open` dependency check once it is gone). */
  tip?: string;
  /** True once a close-finished run saw the window gone (the shared close routine reported it closed). */
  windowClosed?: boolean;
  /** Tickets the current session's prompt lists, in 票 order; absent means every ticket of the lane. */
  sessionTickets?: string[];
  /** Set by `--relaunch`: the integrator's reply (`to-lane.md` seq) and the lane report it answers (`to-integrator#<n>`). */
  relaunch?: RelaunchRef;
  /** Set by `--resume-ruled`: the resumed ticket and the Decisions data row (1-based) that rules on it. */
  ruling?: RulingRef;
  /** Set by `--relaunch` on an accepted lane: the accepted tickets, in 票 order. */
  accepted?: string[];
  updatedAt: string;
}
export interface RelaunchRef { toLane: number; report: number }
export interface RulingRef { ticket: string; row: number }
export interface ManifestLaunchState { lanes: Record<string, LaneLaunchRecord> }
export interface LaunchState {
  version: 1;
  /** Keyed by the manifest path relative to primary, `/`-separated. */
  manifests: Record<string, ManifestLaunchState>;
}

// --- §A seams -----------------------------------------------------------------

/** The session opener (iTerm2 in production; a stand-in in every automated test). */
export interface WindowDriver {
  open(command: string): Promise<string>;
  contents(windowId: string): Promise<string>;
  writeText(windowId: string, text: string, newline: boolean): Promise<void>;
  exists(windowId: string): Promise<boolean>;
  /** Forced close of the window (iTerm2 `close`). */
  close(windowId: string): Promise<void>;
}
export interface HostPaths { claudeJson: string; userSettings: string; managedSettings: string; managedDropInDir: string }
export interface FeatureStartRequest { primary: string; slug: string; base: string; worktree: string }
export type FeatureStartResult = { ok: true } | { ok: false; firstLine: string };
export interface Clock { now(): number; sleep(ms: number): Promise<void> }
export interface GitResult { status: number; stdout: string; stderr: string }
export type GitRunner = (args: string[], cwd: string) => GitResult;
export type AncestryFn = (branches: string[], repoRoot: string, ref: string) => LaneAncestryResult[];
export interface LaunchDeps {
  driver: WindowDriver;
  itermInstalled: () => boolean;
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
/**
 * `wakeWeekly`: the wake pass also wakes paused-weekly lanes. `closeFinished`: the run is the close pass alone.
 * `relaunch`: a finished lane to give a new session after a send-back, before the usual run.
 * `resumeRuled`: a finished lane and its stopped ticket to give a new session after a recorded human ruling, before the usual run.
 */
export interface LaunchOptions { wakeWeekly?: boolean; closeFinished?: boolean; relaunch?: string; resumeRuled?: { lane: string; ticket: string } }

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

// --- §B launch state and lock -------------------------------------------------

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

/** `manifest`: the holder's manifest realpath; absent on a lock written before the request queue (counts as another manifest). */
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

/** A lock with no readable pid this young (by the injected clock) may be a run between its create and its write. */
const NO_PID_LOCK_GRACE_MS = 10_000;

/** Own O_EXCL lock recording the run's manifest; staleness is pid liveness, or age past the grace with no pid. */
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

// --- §B2 request queue ----------------------------------------------------------
// A --relaunch / --resume-ruled made while a live run of the same manifest holds the lock is written here as one
// JSON file per request; the holder claims each by unlinking it, so a request is handled at most once.

export const LAUNCH_REQUEST_DIR = "agc-lane-launch.requests";
export interface LaunchRequest { manifest: string; relaunch?: string; resumeRuled?: { lane: string; ticket: string } }

export function launchRequestDir(gitCommonDir: string): string {
  return path.join(gitCommonDir, LAUNCH_REQUEST_DIR);
}

function parseRequest(text: string): LaunchRequest | undefined {
  let v: unknown;
  try { v = JSON.parse(text); } catch { return undefined; }
  if (!isObj(v) || typeof v.manifest !== "string") return undefined;
  if (typeof v.relaunch === "string") return { manifest: v.manifest, relaunch: v.relaunch };
  const r = v.resumeRuled;
  if (isObj(r) && typeof r.lane === "string" && typeof r.ticket === "string") {
    return { manifest: v.manifest, resumeRuled: { lane: r.lane, ticket: r.ticket } };
  }
  return undefined;
}

let requestSeq = 0;
/** Atomic write (tmp + rename); names sort in queue order. Returns the request file. */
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
/** Removes request temp files whose writer pid is dead (a crash between write and rename); others stay. */
export function removeDeadRequestTemps(dir: string, isPidAlive: (pid: number) => boolean): void {
  let names: string[];
  try { names = fs.readdirSync(dir); } catch { return; }
  for (const n of names) {
    const m = REQUEST_TMP.exec(n);
    if (m !== null && !isPidAlive(Number(m[2]))) fs.rmSync(path.join(dir, n), { force: true });
  }
}

/** The request's write time: the leading 16-digit field of its file name. */
export function launchRequestTime(file: string): number | undefined {
  const m = /^(\d{16})-/.exec(path.basename(file));
  return m === null ? undefined : Number(m[1]);
}

/** Request files of `manifest`, in queue order. */
export function pendingLaunchRequests(dir: string, manifest: string): string[] {
  let names: string[] = [];
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith(".json") && !n.startsWith(".")).sort(); } catch { return []; }
  return names.map((n) => path.join(dir, n)).filter((f) => parseRequest(readText(f))?.manifest === manifest);
}

/** Reads and unlinks one request; undefined when another process unlinked it first (handled or taken back). */
export function claimLaunchRequest(file: string): LaunchRequest | undefined {
  const req = parseRequest(readText(file));
  try { fs.unlinkSync(file); } catch { return undefined; }
  return req;
}

/** The next request of `manifest` this process claimed, or undefined when none is left; `onClaim` sees its file first. */
function nextLaunchRequest(dir: string, manifest: string, onClaim?: (file: string) => void): LaunchRequest | undefined {
  for (const file of pendingLaunchRequests(dir, manifest)) {
    const req = claimLaunchRequest(file);
    if (req !== undefined) { onClaim?.(file); return req; }
  }
  return undefined;
}

// --- §C manifest refusals -----------------------------------------------------

export function sameWaveDependencies(m: Manifest): { dependent: string; dependedOn: string; wave: number }[] {
  const waveOf = new Map(m.dispatchable.map((l) => [l.lane, l.wave]));
  return m.dispatchable.flatMap((l) =>
    (l.depLanes ?? []).filter((d) => l.wave !== undefined && waveOf.get(d) === l.wave)
      .map((d) => ({ dependent: l.lane, dependedOn: d, wave: l.wave as number })));
}

/** Manifest-phase refusal reasons, in order: no-wave, each validation error, no-human, tier, each same-wave pair. */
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

// --- §D finished signals ------------------------------------------------------

export interface MailboxMessage { headers: Record<string, string>; body: string }
/** `--- msg` blocks: header closes at the first bare `---`, first key wins; body runs to the next `--- msg` line. */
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
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith(".md") && n.toLowerCase() !== "readme.md"); } catch { /* no worktree yet */ }
  for (const name of names) {
    let fields: Record<string, string | string[]>;
    try { fields = parseTicketFile(fs.readFileSync(path.join(dir, name), "utf8")).fields; } catch { continue; }
    if (typeof fields.id === "string" && typeof fields.status === "string") found.set(fields.id, fields.status);
  }
  return new Map(ids.map((id) => [id, found.get(id)]));
}

const isStopped = (s: string | undefined): boolean => s !== undefined && /^stopped\s+—\s+\S/.test(s);
const AWAITING_VERIFICATION = "stopped — awaiting manual verification";
/** `stopped — <reason>` on a question: stopped, and not `stopped — waiting on …`. */
const isQuestionStop = (s: string | undefined): boolean => isStopped(s) && !/^stopped\s+—\s+waiting on /.test(s as string);
/** `done` or `stopped — …`. */
const isSettled = (s: string | undefined): boolean => s === "done" || isStopped(s);

export function ticketsSettled(statuses: Map<string, string | undefined>): boolean {
  const all = [...statuses.values()];
  return all.length > 0 && all.every((s) => s === "done" || isStopped(s)) && all.some(isStopped);
}

/**
 * Statuses of `ids` in the ticket directory at commit `ref`.
 * Matched by `id`, not file name; an unreadable file is skipped.
 */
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

/**
 * The commit of local `branch`, else of `origin/<branch>`; no fetch.
 * `origin` is read only when no local branch exists.
 */
export function integrationRef(primary: string, branch: string, git: GitRunner): string | undefined {
  const local = branchTip(primary, branch, git);
  if (local !== undefined) return local;
  const r = git(["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${branch}^{commit}`], primary);
  const sha = r.stdout.trim();
  return r.status === 0 && sha !== "" ? sha : undefined;
}

export function anyTicketStopped(statuses: Map<string, string | undefined>): boolean {
  return [...statuses.values()].some(isStopped);
}

export function hasFinishRecord(primary: string, names: string[]): boolean {
  const root = path.join(primary, ".current", "history");
  let buckets: string[] = [];
  try { buckets = fs.readdirSync(root).filter((b) => HISTORY_BUCKET_RE.test(b)); } catch { return false; }
  return buckets.some((b) => names.some((n) => isDir(path.join(root, b, n))));
}

/** The lane id and the name `agc feature finish` derives from the branch slug. */
const recordNames = (lane: DispatchableLane): string[] => [lane.lane, resolveLaneName(lane.branch.replace(/^feat\//, ""))];

/**
 * `raiseFloor`: the report floor is raised at this observation. `statuses`: set only for a multi-ticket lane whose
 * worktree resolves (one session per ticket); each ticket's status there, in 票 order.
 */
export interface FinishedProbe {
  finished: FinishedHow | undefined; reportCount: number; raiseFloor: boolean; statuses?: Map<string, string | undefined>;
}
/**
 * A multi-ticket lane with a resolved worktree finishes once every ticket is settled and a report arrived above the
 * floor (`lane report` when a new one is a lane report, else `batch stop`); its floor rises while none of the
 * session's tickets (`sessionTickets`, absent = every ticket) is settled. Any other lane keeps the one-session rule;
 * a `relaunched` one (relaunched, relaunched on an acceptance, or resumed on a ruling) counts only the lane reports above the floor, so its old
 * final report does not finish it.
 */
export function probeFinished(input: {
  primary: string; lane: DispatchableLane; worktree: string; mailboxFile: string | undefined; ticketDirRel: string; reportFloor: number;
  sessionTickets?: string[]; relaunched?: boolean;
}): FinishedProbe {
  let text = "";
  try { if (input.mailboxFile !== undefined) text = fs.readFileSync(input.mailboxFile, "utf8"); } catch { /* no messages yet */ }
  const reports = parseMailboxMessages(text).filter(isReport);
  const ids = ticketIds(input.lane.ticket);
  const above = reports.length > input.reportFloor;
  let finished: FinishedHow | undefined;
  if (ids.length > 1 && input.worktree !== "" && isDir(input.worktree)) {
    const statuses = laneTicketStatuses(input.worktree, input.ticketDirRel, ids);
    const settled = (id: string): boolean => isSettled(statuses.get(id));
    if (ids.every(settled) && above) finished = reports.slice(input.reportFloor).some(isLaneReport) ? "lane report" : "batch stop";
    else if (hasFinishRecord(input.primary, recordNames(input.lane))) finished = "finish record";
    return { finished, reportCount: reports.length, raiseFloor: !(input.sessionTickets ?? ids).some(settled), statuses };
  }
  const settled = input.worktree !== "" && ticketsSettled(laneTicketStatuses(input.worktree, input.ticketDirRel, ids));
  if ((input.relaunched === true ? reports.slice(input.reportFloor) : reports).some(isLaneReport)) finished = "lane report";
  else if (settled && above) finished = "batch stop";
  else if (hasFinishRecord(input.primary, recordNames(input.lane))) finished = "finish record";
  return { finished, reportCount: reports.length, raiseFloor: !settled };
}

const readText = (file: string): string => { try { return fs.readFileSync(file, "utf8"); } catch { return ""; } };
/** An integer `seq:` header, else the message's 1-based position in its file. */
const messageNumber = (msg: MailboxMessage, index: number): number => {
  const seq = msg.headers.seq?.trim() ?? "";
  return /^\d+$/.test(seq) ? Number(seq) : index + 1;
};

/** The number of the last `type: report` message of a lane's `to-integrator.md`, or undefined when it has none. */
export function lastReportNumber(toIntegrator: string): number | undefined {
  const msgs = parseMailboxMessages(toIntegrator);
  for (let i = msgs.length - 1; i >= 0; i--) if (isReport(msgs[i])) return messageNumber(msgs[i], i);
  return undefined;
}

/** The last `reply` or `close` in `to-lane.md` whose `re:` names `to-integrator#<report>` (not followed by a digit). */
export function latestAnswer(toLane: string, report: number): { type: "reply" | "close"; seq: number } | undefined {
  const names = new RegExp(`to-integrator#${report}(?!\\d)`);
  const msgs = parseMailboxMessages(toLane);
  for (let i = msgs.length - 1; i >= 0; i--) {
    const type = msgs[i].headers.type?.trim();
    if ((type === "reply" || type === "close") && names.test(msgs[i].headers.re ?? "")) return { type, seq: messageNumber(msgs[i], i) };
  }
  return undefined;
}

// --- §E dependencies and waves ------------------------------------------------

export type DepCheck = { met: true } | { met: false; why: string };

/** The full sha of `branch`, or undefined when the branch does not exist. */
export function branchTip(primary: string, branch: string, git: GitRunner): string | undefined {
  const r = git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}^{commit}`], primary);
  const sha = r.stdout.trim();
  return r.status === 0 && sha !== "" ? sha : undefined;
}

/**
 * `merged` (default): a gone branch with a finish record counts as merged. `pr-open`: the dependency's work
 * (its branch, or once gone the `recordedTip`) must be an ancestor of `startRef`; a finish record alone never counts.
 */
export function dependencyMet(input: {
  primary: string; dep: DispatchableLane; startRef: string; knowledgeLocal: boolean; git: GitRunner; ancestry: AncestryFn;
  waveDoneAt?: WaveDoneAt; recordedTip?: string;
}): DepCheck {
  const { primary, dep, startRef } = input;
  const prOpen = input.waveDoneAt === "pr-open";
  const recorded = hasFinishRecord(primary, recordNames(dep));
  if (input.knowledgeLocal && !recorded) return { met: false, why: `agc feature finish --shipped has not run for ${dep.lane}` };
  if (input.knowledgeLocal && !prOpen) return { met: true };
  const exists = input.git(["show-ref", "--verify", "--quiet", `refs/heads/${dep.branch}`], primary).status === 0;
  if (!exists && !prOpen) {
    return recorded ? { met: true } : { met: false, why: `branch ${dep.branch} is gone and ${dep.lane} has no finish record` };
  }
  if (!exists && input.recordedTip === undefined) return { met: false, why: OUT.depNoTip(dep.lane, dep.branch, startRef) };
  const r = input.ancestry([exists ? dep.branch : input.recordedTip as string], primary, startRef)[0];
  if (r?.isAncestor) return { met: true };
  if (r?.error !== undefined) return { met: false, why: `git: ${firstLine(r.error)}` };
  return { met: false, why: prOpen ? OUT.depNotMerged(dep.lane, startRef) : `branch ${dep.branch} is not an ancestor of ${startRef}` };
}

/** The manifest's `base:` for the lowest 波次; its `target:` branch (default `main`) for any later one. */
export function startRefFor(m: Manifest, wave: number): string {
  const lowest = Math.min(...m.dispatchable.map((l) => l.wave ?? Infinity));
  return wave === lowest && m.base !== undefined ? m.base : m.target ?? "main";
}

// --- §F the run ---------------------------------------------------------------

export function shellQuote(s: string): string {
  return `'${s.replace(/'/g, "'\\''")}'`;
}
export function launchCommand(worktree: string, lane: string): string {
  return `cd ${shellQuote(worktree)} && claude --permission-mode bypassPermissions -n ${lane}`;
}
/** What the iTerm2 driver types into a new session: `command`, then the shell ends, so the window closes with the session. */
export function sessionOpenCommand(command: string): string {
  return `${command}; exit`;
}
const zeroSignals = (): SignalCounts => ({ weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 });

class LaunchRun {
  private readonly records: Record<string, LaneLaunchRecord>;
  private readonly limit: number;
  private readonly ticketDirRel: string;
  private readonly mailboxRoot: string | undefined;
  /** Lanes given a session by a queued request; polled until they settle whatever wave the run is on. */
  private readonly watched = new Set<string>();

  constructor(
    private readonly ctx: LaunchContext, private readonly deps: LaunchDeps, private readonly config: WorkspaceConfig,
    private readonly m: Manifest, private readonly state: LaunchState, private readonly stateFile: string,
    private readonly waveDoneAt: WaveDoneAt, private readonly opts: LaunchOptions,
    private readonly integrationBranch: string | undefined, private readonly manifestText: string,
    private readonly onClaim: (file: string) => void = () => {},
  ) {
    this.records = (state.manifests[ctx.manifestKey] ??= { lanes: {} }).lanes;
    this.limit = launchLimit(config);
    this.ticketDirRel = path.relative(ctx.primary, resolveTicketDir(ctx.primary));
    const mb = m.mailbox !== undefined ? resolveMailboxHeader(m.mailbox, ctx.primary) : undefined;
    this.mailboxRoot = mb?.ok ? mb.path : undefined;
  }

  private update(lane: string, patch: Partial<LaneLaunchRecord>): void {
    Object.assign(this.records[lane], patch, { updatedAt: new Date(this.deps.clock.now()).toISOString() });
    writeLaunchState(this.stateFile, this.state, this.deps.clock.now(), this.deps.pid);
  }

  /** Records the lane's branch tip while the branch exists; a lane without a launch record is left alone. */
  private recordTip(lane: DispatchableLane): void {
    const rec = this.records[lane.lane];
    if (rec === undefined) return;
    const tip = branchTip(this.ctx.primary, lane.branch, this.deps.git);
    if (tip !== undefined && tip !== rec.tip) this.update(lane.lane, { tip });
  }

  private probe(lane: DispatchableLane): FinishedProbe {
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    return probeFinished({
      primary: this.ctx.primary, lane, worktree: wt.ok ? wt.path : "", ticketDirRel: this.ticketDirRel,
      mailboxFile: this.mailboxRoot && path.join(this.mailboxRoot, lane.lane, "to-integrator.md"),
      reportFloor: this.records[lane.lane]?.reportFloor ?? 0, sessionTickets: this.records[lane.lane]?.sessionTickets,
      relaunched: this.records[lane.lane]?.relaunch !== undefined || this.records[lane.lane]?.ruling !== undefined ||
        this.records[lane.lane]?.accepted !== undefined,
    });
  }

  private isFinished(lane: DispatchableLane): boolean {
    return this.records[lane.lane]?.status === "finished" || this.probe(lane).finished !== undefined;
  }

  /**
   * One look at a recorded lane: finished frees it; unsettled tickets raise the report floor; a slot holder of a
   * multi-ticket lane whose session settled a ticket and reported gets its next session; a slot holder whose window
   * is gone becomes window-gone; a running lane's new signals pause it or get an Enter.
   */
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
    // A failed probe is not a closed window: only a definite false marks it gone.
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

  /** The wake line into a paused lane's own window (observe just saw it exists); a weekly pause only with the weekly-wake option. */
  private async wake(lane: DispatchableLane): Promise<void> {
    const rec = this.records[lane.lane];
    if (rec?.status !== "paused-stopped" && !(rec?.status === "paused-weekly" && this.opts.wakeWeekly === true)) return;
    const signals = await sendText(this.deps.driver, this.deps.clock, rec.windowId, WAKE_LINE);
    this.update(lane.lane, { status: "running", signals, reportFloor: this.probe(lane).reportCount });
    this.deps.out(OUT.woken(lane.lane, rec.windowId));
  }

  private slotsOpen(wave: number): number {
    return this.limit - this.m.dispatchable.filter((l) => l.wave === wave && SLOT_STATUSES.has(this.records[l.lane]?.status ?? "finished")).length;
  }

  /** New lanes of `wave` that may start: no record, not finished, every dependency met, batch lanes only. */
  private plan(wave: number): DispatchableLane[] {
    const startRef = startRefFor(this.m, wave);
    const queue: DispatchableLane[] = [];
    for (const lane of this.m.dispatchable.filter((l) => l.wave === wave)) {
      if (this.records[lane.lane] !== undefined || this.isFinished(lane)) continue;
      let met = true;
      for (const id of lane.depLanes ?? []) {
        const dep = this.m.dispatchable.find((d) => d.lane === id);
        if (dep === undefined) continue;
        this.recordTip(dep);
        const c = dependencyMet({
          primary: this.ctx.primary, dep, startRef, knowledgeLocal: this.config.knowledge === "local", git: this.deps.git,
          ancestry: this.deps.ancestry, waveDoneAt: this.waveDoneAt, recordedTip: this.records[dep.lane]?.tip,
        });
        if (!c.met) { this.deps.out(OUT.waiting(lane.lane, id, c.why)); met = false; }
      }
      if (!met) continue;
      if (lane.approval === "human") { this.deps.out(OUT.notStarted(lane.lane, "approval is human")); continue; }
      const absent = ticketIds(lane.ticket).find((id) => {
        const r = lookupTicketFiles(this.ctx.primary, [id]);
        return !r.ok && r.errors.some((e) => e.code === FANOUT_CODES.ticketFileAbsent);
      });
      if (absent !== undefined) { this.deps.out(OUT.notStarted(lane.lane, `no ticket file for ${absent}`)); continue; }
      queue.push(lane);
    }
    return queue;
  }

  private worktreeListed(worktree: string): boolean {
    const r = this.deps.git(["worktree", "list", "--porcelain"], this.ctx.primary);
    const want = realOr(worktree);
    return r.stdout.split("\n").some((l) => l.startsWith("worktree ") && realOr(l.slice("worktree ".length)) === want);
  }

  private async start(lane: DispatchableLane, wave: number): Promise<void> {
    const { primary } = this.ctx;
    const startRef = startRefFor(this.m, wave);
    const sha = this.deps.git(["rev-parse", "--verify", "--quiet", `${startRef}^{commit}`], primary);
    const baseSha = sha.status === 0 && sha.stdout.trim() !== "" ? sha.stdout.trim() : startRef;
    const r = renderPrompt(this.m, lane.lane, { batch: true, base: baseSha, primary });
    const wt = resolveWorktree(lane.worktree, primary);
    if (!r.ok || !wt.ok) return this.deps.out(OUT.notStarted(lane.lane, `render failed: ${!r.ok ? r.errors[0]?.code : wt.ok ? "" : wt.code}`));
    if (!this.worktreeListed(wt.path)) {
      const fsr = this.deps.featureStart({ primary, slug: lane.branch.replace(/^feat\//, ""), base: startRef, worktree: wt.path });
      if (!fsr.ok) return this.deps.out(OUT.notStarted(lane.lane, `agc feature start failed: ${fsr.firstLine}`));
    }
    await this.session(lane, wave, baseSha, wt.path, r.prompt, OUT.started);
  }

  /**
   * A window-gone or start-failed lane in a new window with the recorded baseSha; no feature start. The worktree's
   * settled tickets are left out of the prompt while at least one ticket is left; with none left it lists every ticket.
   */
  private async resume(lane: DispatchableLane, rec: LaneLaunchRecord): Promise<void> {
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    const ids = ticketIds(lane.ticket);
    const statuses = wt.ok && isDir(wt.path) ? laneTicketStatuses(wt.path, this.ticketDirRel, ids) : new Map<string, string | undefined>();
    const remaining = ids.filter((id) => !isSettled(statuses.get(id)));
    const filtered = remaining.length > 0 && remaining.length < ids.length;
    const skipTickets = filtered ? ids.filter((id) => !remaining.includes(id)) : undefined;
    const r = renderPrompt(this.m, lane.lane, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    if (!r.ok || !wt.ok) return this.deps.out(OUT.notStarted(lane.lane, `render failed: ${!r.ok ? r.errors[0]?.code : wt.ok ? "" : wt.code}`));
    const ruled = rec.ruling !== undefined ? this.rulingRow(rec.ruling.ticket, rec.ruling.row) : undefined;
    const accepted = rec.accepted !== undefined ? this.acceptanceRows(rec.accepted) : undefined;
    const prompt = rec.relaunch !== undefined && this.mailboxRoot !== undefined
      ? this.withSendBack(r.prompt, lane.lane, rec.relaunch)
      : ruled !== undefined ? this.withRuling(r.prompt, (rec.ruling as RulingRef).ticket, ruled)
      : accepted !== undefined ? this.withAcceptance(r.prompt, rec.accepted as string[], accepted) : r.prompt;
    await this.session(lane, rec.wave, rec.baseSha, wt.path, prompt, OUT.resumed, filtered ? remaining : undefined, rec.relaunch, rec.ruling,
      rec.accepted);
  }

  /**
   * The Decisions row that rules on `ticket`: a `人類` row whose 內容 begins `裁決 <ticket>：` (the full-width colon
   * makes the id a whole token). `row` given: that data row, if it still rules; else the last such row in table order.
   */
  private rulingRow(ticket: string, row?: number): { row: number; line: string } | undefined {
    const rules = (d: Manifest["decisions"]["rows"][number]): boolean => d.decider === "人類" && d.content.startsWith(`裁決 ${ticket}：`);
    const rows = this.m.decisions.rows.filter((d) => rules(d) && (row === undefined || d.row === row));
    const d = rows.at(-1);
    if (d === undefined) return undefined;
    const line = (this.manifestText.split("\n")[d.line - 1] ?? "").replace(/\r$/, "");
    return { row: d.row, line };
  }

  /**
   * The acceptance row of each ticket, in the given order: a `人類` row whose 內容 begins `驗收 <ticket>` followed by
   * `：` or a space (the id a whole token), the last such row in table order. Undefined when any ticket has none.
   */
  private acceptanceRows(tickets: string[]): string[] | undefined {
    const lines = this.manifestText.split("\n");
    const found: string[] = [];
    for (const ticket of tickets) {
      const prefix = `驗收 ${ticket}`;
      const d = this.m.decisions.rows.filter((r) =>
        r.decider === "人類" && r.content.startsWith(prefix) && ["：", " "].includes(r.content.charAt(prefix.length))).at(-1);
      if (d === undefined) return undefined;
      found.push((lines[d.line - 1] ?? "").replace(/\r$/, ""));
    }
    return found;
  }

  private withAcceptance(prompt: string, tickets: string[], rowLines: string[]): string {
    return `${prompt}\n\n${acceptParagraph(tickets.join(", "), this.ctx.manifestPath, rowLines)}`;
  }

  private withRuling(prompt: string, ticket: string, ruled: { row: number; line: string }): string {
    return `${prompt}\n\n${rulingParagraph(ticket, this.ctx.manifestPath, ruled.row, ruled.line)}`;
  }

  /**
   * `--resume-ruled <lane> <ticket>`: checks in order (dispatchable lane, the lane's ticket, recorded finished,
   * worktree, the ticket at `stopped — <reason>` not waiting on another, a 人類 ruling row); then the shared close
   * routine on the old window and a new session listing the ticket and the tickets at exactly
   * `stopped — waiting on <ticket>` (plus any unsettled ones), its prompt ending with the ruling paragraph.
   * Returns the refusal reason, or undefined once the session was started.
   */
  private async resumeRuled(laneId: string, ticket: string): Promise<string | undefined> {
    const lane = this.m.dispatchable.find((l) => l.lane === laneId);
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
    const ruled = this.rulingRow(ticket);
    if (ruled === undefined) return OUT.refRulingNone(ticket);
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") return OUT.refRelaunchNotClosed(laneId, rec.windowId);
    const waiting = `stopped — waiting on ${ticket}`;
    const listed = ids.filter((id) => id === ticket || statuses.get(id) === waiting || !isSettled(statuses.get(id)));
    const filtered = listed.length < ids.length;
    const skipTickets = filtered ? ids.filter((id) => !listed.includes(id)) : undefined;
    const r = renderPrompt(this.m, laneId, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    if (!r.ok) return `render failed: ${r.errors[0]?.code}`;
    const ref: RulingRef = { ticket, row: ruled.row };
    await this.session(lane, rec.wave, rec.baseSha, wt.path, this.withRuling(r.prompt, ticket, ruled),
      (l, id) => OUT.ruled(l, id, ticket, ref.row), filtered ? listed : undefined, undefined, ref);
    return undefined;
  }

  private withSendBack(prompt: string, lane: string, ref: RelaunchRef): string {
    return `${prompt}\n\n${sendBackParagraph(path.join(this.mailboxRoot as string, lane, "to-lane.md"), ref.toLane, ref.report)}`;
  }

  /**
   * `--relaunch <lane>`: checks in order (dispatchable lane, recorded finished, mailbox, worktree, no stopped ticket,
   * a lane report, the integrator's latest answer to the last report is a reply); then the shared close routine on
   * the old window and a new session rendered as resume renders it, plus the send-back paragraph. A lane whose every
   * stopped ticket is awaiting manual verification and has an acceptance row skips the report and reply checks; its
   * session, rendered in full with the recorded base, ends with the acceptance paragraph. Returns the refusal reason,
   * or undefined once the session was started.
   */
  private async relaunch(laneId: string): Promise<string | undefined> {
    const lane = this.m.dispatchable.find((l) => l.lane === laneId);
    if (lane === undefined) return OUT.refRelaunchUnknown(laneId);
    const rec = this.records[laneId];
    if (rec?.status !== "finished") return OUT.refRelaunchNotFinished(laneId, rec?.status ?? "none");
    if (this.mailboxRoot === undefined) return OUT.refRelaunchNoMailbox(laneId);
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    if (!wt.ok || !isDir(wt.path)) return OUT.refRelaunchNoWorktree(laneId, wt.ok ? wt.path : lane.worktree);
    const ids = ticketIds(lane.ticket);
    const statuses = laneTicketStatuses(wt.path, this.ticketDirRel, ids);
    const stopped = ids.filter((id) => isStopped(statuses.get(id)));
    const acceptedRows = stopped.length > 0 && stopped.every((id) => statuses.get(id) === AWAITING_VERIFICATION)
      ? this.acceptanceRows(stopped) : undefined;
    if (acceptedRows !== undefined) {
      if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") return OUT.refRelaunchNotClosed(laneId, rec.windowId);
      const r = renderPrompt(this.m, laneId, { batch: true, base: rec.baseSha, primary: this.ctx.primary });
      if (!r.ok) return `render failed: ${r.errors[0]?.code}`;
      await this.session(lane, rec.wave, rec.baseSha, wt.path, this.withAcceptance(r.prompt, stopped, acceptedRows),
        (l, id) => OUT.accepted(l, id, stopped.join(", ")), undefined, undefined, undefined, stopped);
      return undefined;
    }
    if (anyTicketStopped(statuses)) return OUT.refRelaunchStopped(laneId);
    const report = lastReportNumber(readText(path.join(this.mailboxRoot, laneId, "to-integrator.md")));
    if (report === undefined) return OUT.refRelaunchNoReport(laneId);
    const answer = latestAnswer(readText(path.join(this.mailboxRoot, laneId, "to-lane.md")), report);
    if (answer === undefined) return OUT.refRelaunchNoReply(laneId, report);
    if (answer.type === "close") return OUT.refRelaunchClosed(laneId, report);
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") return OUT.refRelaunchNotClosed(laneId, rec.windowId);
    const remaining = ids.filter((id) => !isSettled(statuses.get(id)));
    const filtered = remaining.length > 0 && remaining.length < ids.length;
    const skipTickets = filtered ? ids.filter((id) => !remaining.includes(id)) : undefined;
    const r = renderPrompt(this.m, laneId, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    if (!r.ok) return `render failed: ${r.errors[0]?.code}`;
    const ref: RelaunchRef = { toLane: answer.seq, report };
    await this.session(lane, rec.wave, rec.baseSha, wt.path, this.withSendBack(r.prompt, laneId, ref),
      (l, id) => OUT.relaunched(l, id, ref.toLane), filtered ? remaining : undefined, ref);
    return undefined;
  }

  /**
   * The next ticket's session of a multi-ticket lane: the shared close routine first (not closed → retried at the
   * next poll, so two sessions never share the worktree), then a new window in the same worktree whose prompt,
   * rendered with the recorded baseSha, leaves out the settled tickets.
   */
  private async nextTicket(
    lane: DispatchableLane, rec: LaneLaunchRecord, statuses: Map<string, string | undefined>, line: (lane: string, id: string) => string,
  ): Promise<void> {
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") {
      return this.deps.out(OUT.notClosed(lane.lane, rec.windowId));
    }
    const ids = [...statuses.keys()];
    const remaining = ids.filter((id) => !isSettled(statuses.get(id)));
    const skipTickets = ids.filter((id) => isSettled(statuses.get(id)));
    const r = renderPrompt(this.m, lane.lane, { batch: true, base: rec.baseSha, primary: this.ctx.primary, skipTickets });
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    if (!r.ok || !wt.ok) {
      const why = `render failed: ${!r.ok ? r.errors[0]?.code : wt.ok ? "" : wt.code}`;
      this.update(lane.lane, { status: "start-failed", reason: why });
      return this.deps.out(OUT.startFailed(lane.lane, why));
    }
    await this.session(lane, rec.wave, rec.baseSha, wt.path, r.prompt, line, remaining);
  }

  /** Opens the window, records `running` at once, then startSession; a failure records start-failed and frees the slot. */
  private async session(
    lane: DispatchableLane, wave: number, baseSha: string, worktree: string, prompt: string, line: (lane: string, id: string) => string,
    sessionTickets?: string[], relaunch?: RelaunchRef, ruling?: RulingRef, accepted?: string[],
  ): Promise<void> {
    const windowId = await this.deps.driver.open(launchCommand(worktree, lane.lane));
    this.records[lane.lane] = {
      status: "running", wave, windowId, baseSha, signals: zeroSignals(), reportFloor: this.probe(lane).reportCount,
      ...(sessionTickets !== undefined ? { sessionTickets } : {}), ...(relaunch !== undefined ? { relaunch } : {}),
      ...(ruling !== undefined ? { ruling } : {}), ...(accepted !== undefined ? { accepted } : {}), updatedAt: "",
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

  /** Resumes and new starts in queue order while a slot is open; a lane finished while queued is dropped. */
  private async fill(queue: DispatchableLane[], wave: number): Promise<void> {
    while (queue.length > 0 && this.slotsOpen(wave) > 0) {
      const lane = queue.shift() as DispatchableLane;
      const rec = this.records[lane.lane];
      if (rec === undefined) await this.start(lane, wave);
      else if (RESUME_STATUSES.has(rec.status)) await this.resume(lane, rec);
    }
  }

  /**
   * Whether every id reads `done` on the integration branch.
   * Under `knowledge: local` the primary checkout is read instead; an unnamed or unreadable branch is false.
   */
  private doneElsewhere(ids: string[]): boolean {
    let statuses: Map<string, string | undefined>;
    if (this.config.knowledge === "local") {
      statuses = laneTicketStatuses(this.ctx.primary, this.ticketDirRel, ids);
    } else {
      if (this.integrationBranch === undefined) return false;
      const ref = integrationRef(this.ctx.primary, this.integrationBranch, this.deps.git);
      if (ref === undefined) return false;
      statuses = refTicketStatuses(this.ctx.primary, ref, this.ticketDirRel, ids, this.deps.git);
    }
    const all = [...statuses.values()];
    return all.length > 0 && all.every((s) => s === "done");
  }

  /**
   * A finished lane goes through closeWindow until it reports closed.
   * One with a `stopped — …` worktree ticket closes only when doneElsewhere holds, else prints `kept`; a gone
   * worktree counts as no stopped ticket.
   */
  private async close(lane: DispatchableLane): Promise<void> {
    const rec = this.records[lane.lane];
    if (rec?.status !== "finished" || rec.windowClosed === true) return;
    const wt = resolveWorktree(lane.worktree, this.ctx.primary);
    const ids = ticketIds(lane.ticket);
    const stopped = wt.ok && isDir(wt.path) && anyTicketStopped(laneTicketStatuses(wt.path, this.ticketDirRel, ids));
    if (stopped && !this.doneElsewhere(ids)) return this.deps.out(OUT.kept(lane.lane));
    if ((await closeWindow(this.deps.driver, this.deps.clock, rec.windowId)) !== "closed") {
      return this.deps.out(OUT.notClosed(lane.lane, rec.windowId));
    }
    this.update(lane.lane, { windowClosed: true });
    this.deps.out(OUT.closed(lane.lane, rec.windowId));
  }

  /**
   * Handles every queued request of this manifest in queue order, as the direct `--relaunch` / `--resume-ruled`
   * would; a refusal prints the direct refusal line and the run goes on.
   */
  private async drain(): Promise<void> {
    const dir = launchRequestDir(this.ctx.gitCommonDir);
    const next = (): LaunchRequest | undefined => nextLaunchRequest(dir, this.ctx.manifestPath, this.onClaim);
    for (let req = next(); req !== undefined; req = next()) {
      const lane = req.relaunch ?? req.resumeRuled?.lane;
      const refused = req.relaunch !== undefined ? await this.relaunch(req.relaunch)
        : req.resumeRuled !== undefined ? await this.resumeRuled(req.resumeRuled.lane, req.resumeRuled.ticket) : undefined;
      if (refused !== undefined) this.deps.err(OUT.refused(refused));
      else if (lane !== undefined) this.watched.add(lane);
    }
  }

  /**
   * Polls the lanes `polled` selects plus the watched ones until none is running, draining requests on each pass;
   * a final drain that starts a session keeps it polling. `fill` refills the current wave after each pass.
   */
  private async poll(polled: (l: DispatchableLane) => boolean, fill?: () => Promise<void>): Promise<void> {
    const lanes = this.m.dispatchable;
    const looked = (l: DispatchableLane): boolean => polled(l) || this.watched.has(l.lane);
    const running = (): boolean => lanes.some((l) => looked(l) && this.records[l.lane]?.status === "running");
    for (;;) {
      while (running()) {
        await this.deps.clock.sleep(POLL_INTERVAL_MS);
        await this.drain();
        for (const lane of lanes) if (looked(lane)) await this.observe(lane);
        if (fill !== undefined) await fill();
      }
      await this.drain();
      if (!running()) return;
    }
  }

  /** The queued requests alone: drained, and the lanes they started polled until they settle. */
  async serve(): Promise<void> {
    await this.poll(() => false);
  }

  async run(): Promise<number> {
    const code = await this.main();
    await this.serve();
    return code;
  }

  private async main(): Promise<number> {
    const lanes = this.m.dispatchable;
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
      const refused = await this.resumeRuled(this.opts.resumeRuled.lane, this.opts.resumeRuled.ticket);
      if (refused !== undefined) {
        this.deps.err(OUT.refused(refused));
        return 1;
      }
    }
    for (const lane of lanes) await this.wake(lane);
    const waves = [...new Set(lanes.map((l) => l.wave ?? 0))].sort((a, b) => a - b);
    const wave = waves.find((w) => lanes.some((l) => l.wave === w && !this.isFinished(l)));
    if (wave === undefined) {
      this.deps.out(OUT.exit(waves.at(-1) ?? 0));
      return 0;
    }
    for (const w of waves) if (w > wave) this.deps.out(OUT.laterWave(w, wave));
    const resumable = lanes.filter((l) => l.wave === wave && RESUME_STATUSES.has(this.records[l.lane]?.status ?? "finished"));
    const queue = [...resumable, ...this.plan(wave)];
    await this.fill(queue, wave);
    for (const l of queue) this.deps.out(OUT.queued(l.lane, this.limit));
    await this.poll((l) => l.wave === wave, () => this.fill(queue, wave));
    this.deps.out(OUT.exit(wave));
    return 0;
  }
}

/**
 * Lock refused by a live run: a `--relaunch` / `--resume-ruled` for the holder's own manifest is queued for it
 * (exit 0), anything else is today's busy refusal (exit 1). Undefined: the lock came free, take it and run directly.
 * Synchronous on purpose: the lock check, the request write and the re-check run with no await between them.
 * Why the re-check closes the exit race: the holder releases its lock and only then looks for requests once more
 * (runLaneLaunch). A re-check that still sees the holder therefore precedes that last look, which will find the
 * request. A re-check that does not see it takes the request back by unlinking it: success means no run claimed it,
 * so this invocation runs directly; ENOENT means a run already claimed it and handles it.
 */
function enqueueOrRefuse(
  ctx: LaunchContext, deps: LaunchDeps, opts: LaunchOptions, lockFile: string, busy: { pid: number; manifest?: string },
): number | undefined {
  const refuseBusy = (): number => { deps.err(OUT.refused(OUT.refusedBusy(busy.pid))); return 1; };
  const flag = opts.relaunch !== undefined ? `${RELAUNCH_FLAG} ${opts.relaunch}`
    : opts.resumeRuled !== undefined ? `${RESUME_RULED_FLAG} ${opts.resumeRuled.lane} ${opts.resumeRuled.ticket}` : undefined;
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

/** Attempts at the lock before a queuing invocation gives up as busy (each failed one took its request back). */
const LOCK_ATTEMPTS = 3;

/**
 * Whole run: refusals, lock, launch state, then the wave. Returns 0, or 1 on a refusal; a run error propagates after
 * the queued requests are handled, and an error while handling them goes to stderr.
 */
export async function runLaneLaunch(ctx: LaunchContext, deps: LaunchDeps, opts: LaunchOptions = {}): Promise<number> {
  const text = fs.readFileSync(ctx.manifestPath, "utf8");
  const config = loadConfig(ctx.primary);
  const waveDone = resolveWaveDoneAt(ctx.primary);
  if (Object.hasOwn(waveDone, "rejected")) deps.err(OUT.waveDoneInvalid(waveDone.rejected));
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
        const run = new LaunchRun(ctx, deps, config, m, read.state, files.state, waveDone.waveDoneAt, opts, integrationBranchOf(text), text, onClaim);
        if (first) code = await run.run();
        else await run.serve();
      }
    } catch (e) {
      if (held === undefined) held = { error: e };
      else deps.err(String(e));
    } finally {
      lock.release();
    }
    // Released first, looked at after: a request whose writer still saw this lock is found here (enqueueOrRefuse).
    if (pendingLaunchRequests(requests, ctx.manifestPath).length === 0) return end();
    const again = lockNow();
    if (!again.ok) {
      // A live run of this manifest drains them on its next poll; a run of another manifest never would.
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

// --- §G window sends and lane start ------------------------------------------

/** Lines of a window's text, leading whitespace and UI glyphs (box drawing, bullets) stripped. */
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
/** A signal is new when its count is above `baseline`; a new weekly line counts only with no `continuing` line after the last weekly line. */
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

/** Phase 0 send method: text with newline NO, 0.5 s, then an empty write text. Returns the counts read just before (the new baseline). */
export async function sendText(driver: WindowDriver, clock: Clock, windowId: string, text: string): Promise<SignalCounts> {
  const before = signalCounts(await driver.contents(windowId));
  await driver.writeText(windowId, text, false);
  await clock.sleep(SEND_GAP_MS);
  await driver.writeText(windowId, "", true);
  return before;
}

/** One empty write text; returns the new baseline. */
export async function sendEnter(driver: WindowDriver, windowId: string): Promise<SignalCounts> {
  const before = signalCounts(await driver.contents(windowId));
  await driver.writeText(windowId, "", true);
  return before;
}

export type StartOutcome = { ok: true; signals: SignalCounts } | { ok: false; why: string };
/**
 * Ready wait, settle, the old slash line for `promptName`, then on each new `Unknown command` the new slash line
 * (at most RESEND_BOUND resends), then the prompt in one send.
 */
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

/**
 * The shared close routine (launcher and conductor): `/exit`, `1` when a new background-work prompt shows,
 * a bounded wait for the window to disappear, then a forced close and a re-check. Only a definite "window gone"
 * from the driver counts as closed; a failed probe is not. Never throws.
 */
export async function closeWindow(driver: WindowDriver, clock: Clock, windowId: string): Promise<"closed" | "not closed"> {
  const gone = async (): Promise<boolean> => !(await driver.exists(windowId).catch(() => true));
  const read = (): Promise<string | undefined> => driver.contents(windowId).catch(() => undefined);
  const send = async (text: string): Promise<void> => {
    try { await sendText(driver, clock, windowId, text); } catch { /* the window may have ended mid-send; exists decides */ }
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

/** Argv for the real `agc feature start` runner, spawned with process.execPath from primary. */
export function featureStartArgv(installRoot: string, req: FeatureStartRequest): string[] {
  return [path.join(installRoot, "bin", "agc-init.mjs"), "feature", "start", req.slug, "--base", req.base, "--path", req.worktree];
}

// --- §K host pre-checks and the iTerm2 driver ---------------------------------

/** A JSON object file, or undefined when it is absent or does not parse (the CLI itself rejects a bad settings file). */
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

/** Host-phase refusal reasons, in order: iTerm2, trust, each autoContinue file, each fallbackModel file. */
export function hostRefusals(ctx: { primary: string; laneWorktrees: string[] }, deps: Pick<LaunchDeps, "itermInstalled" | "host">): string[] {
  const out: string[] = [];
  if (!deps.itermInstalled()) out.push(OUT.refusedIterm);
  if (!hasTrustEntry(deps.host.claudeJson, ctx.primary)) out.push(OUT.refusedTrust);
  const dirs = [...new Set([ctx.primary, ...ctx.laneWorktrees])];
  const projectFiles = dirs.flatMap(projectSettingsFiles);
  for (const file of projectFiles) {
    const settings = readJsonObject(file);
    if (settings !== undefined && Object.hasOwn(settings, AUTOCONTINUE_SETTING)) out.push(OUT.refusedAutocontinue(file));
  }
  let dropIns: string[] = [];
  try { dropIns = fs.readdirSync(deps.host.managedDropInDir).filter((n) => n.endsWith(".json")).sort(); } catch { /* no drop-in dir */ }
  const anyFiles = [deps.host.userSettings, deps.host.managedSettings, ...dropIns.map((n) => path.join(deps.host.managedDropInDir, n)), ...projectFiles];
  for (const file of anyFiles) if (fallbackSet(file)) out.push(OUT.refusedFallback(file));
  return out;
}

/** Runs one AppleScript program given as lines; `args` reach its `on run argv` handler. Returns stdout. */
export type OsascriptRunner = (scriptLines: string[], args: string[]) => string;
/** Upper bound of one iTerm window call, in ms: a hung iTerm makes the call throw (`code` `ETIMEDOUT`) instead of blocking. */
export const OSASCRIPT_TIMEOUT_MS = 30000;
export const runOsascript: OsascriptRunner = (scriptLines, args) =>
  execFileSync("osascript", [...scriptLines.flatMap((l) => ["-e", l]), ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: OSASCRIPT_TIMEOUT_MS });

// Fixed programs: every text arrives through argv, never through a script line.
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

/** iTerm2 window ids are integers; anything else never reaches osascript. */
function windowArg(windowId: string): string {
  if (!/^\d+$/.test(windowId)) throw new Error(`not an iTerm2 window id: ${windowId}`);
  return windowId;
}

/** The iTerm2 session opener over osascript argv. */
export function createItermDriver(run: OsascriptRunner = runOsascript): WindowDriver {
  return {
    open: async (command) => windowArg(run(OSA_OPEN, [sessionOpenCommand(command)]).trim()),
    contents: async (windowId) => run(OSA_CONTENTS, [windowArg(windowId)]).replace(/\n$/, ""),
    writeText: async (windowId, text, newline) => { run(OSA_WRITE, [windowArg(windowId), text, newline ? "1" : "0"]); },
    exists: async (windowId) => run(OSA_EXISTS, [windowArg(windowId)]).trim() === "true",
    close: async (windowId) => { run(OSA_CLOSE, [windowArg(windowId)]); },
  };
}

/** True on macOS when iTerm.app is in /Applications or ~/Applications. */
export function itermInstalled(home: string = os.homedir()): boolean {
  return process.platform === "darwin" &&
    [path.join("/Applications", "iTerm.app"), path.join(home, "Applications", "iTerm.app")].some(isDir);
}

// --- §L CLI -------------------------------------------------------------------

export const LANE_LAUNCH_USAGE =
  "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket>]";
export const WAKE_WEEKLY_FLAG = "--wake-weekly";
export const CLOSE_FINISHED_FLAG = "--close-finished";
export const RELAUNCH_FLAG = "--relaunch";
export const RESUME_RULED_FLAG = "--resume-ruled";

/**
 * One manifest plus each option at most once, options after the manifest; `--relaunch` takes one lane id and
 * `--resume-ruled` a lane id then a ticket id (none starting with `-`); `--close-finished`, `--relaunch` and
 * `--resume-ruled` exclude each other. Anything else is undefined.
 */
export function parseLaneLaunchArgv(argv: string[]): { manifest: string; opts: LaunchOptions } | undefined {
  const [manifest, ...rest] = argv;
  if (manifest === undefined || manifest.startsWith("-")) return undefined;
  const flags: string[] = [];
  let relaunch: string | undefined;
  let resumeRuled: { lane: string; ticket: string } | undefined;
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
    } else flags.push(rest[i]);
  }
  if (new Set(flags).size !== flags.length || !flags.every((a) => a === WAKE_WEEKLY_FLAG || a === CLOSE_FINISHED_FLAG)) return undefined;
  const closeFinished = flags.includes(CLOSE_FINISHED_FLAG);
  if ([closeFinished, relaunch !== undefined, resumeRuled !== undefined].filter(Boolean).length > 1) return undefined;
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

/** Real seams: iTerm2 driver, host paths under os.homedir(), feature-start runner, real clock, git, checkLaneAncestry, process pid and streams. */
export function createHostDeps(): LaunchDeps {
  const home = os.homedir();
  return {
    driver: createItermDriver(),
    itermInstalled: () => itermInstalled(home),
    host: {
      claudeJson: path.join(home, ".claude.json"),
      userSettings: path.join(home, ".claude", "settings.json"),
      managedSettings: MANAGED_SETTINGS_FILE,
      managedDropInDir: path.join(path.dirname(MANAGED_SETTINGS_FILE), "managed-settings.d"),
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

/** argv → exit code 0 / 1 / 2. While a run is active, SIGINT / SIGTERM release its lock and exit 130 / 143. */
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
