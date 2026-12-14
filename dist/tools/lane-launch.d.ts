import { type WaveDoneAt, type WorkspaceConfig } from "./config.js";
import { type DispatchableLane, type Manifest } from "./fanout-manifest.js";
import { type LaneAncestryResult } from "./join-precondition.js";
export declare const DEFAULT_LANE_LAUNCH_LIMIT = 3;
export declare const LAUNCH_STATE_FILE = "agc-lane-launch.json";
export declare const LAUNCH_LOCK_FILE = "agc-lane-launch.lock";
export declare const LAUNCH_STATE_VERSION = 1;
export declare const LAUNCH_STATUSES: readonly ["running", "paused-weekly", "paused-stopped", "finished", "window-gone", "start-failed"];
export type LaunchStatus = (typeof LAUNCH_STATUSES)[number];
export declare const POLL_INTERVAL_MS = 15000;
/** Old slash form of an agc prompt (`/mcp__agent-governance-mcp__<prompt>`), sent first. */
export declare const oldSlashLine: (promptName: string) => string;
/** New slash form (`/agent-governance-mcp:<prompt>`), sent on every resend after an `Unknown command`. */
export declare const newSlashLine: (promptName: string) => string;
export declare const SLASH_LINE: string;
export declare const SEND_GAP_MS = 500;
export declare const READY_MARKER = "permissions on";
export declare const RESEND_BOUND = 3;
export declare const READY_TIMEOUT_MS = 120000;
export declare const READY_POLL_MS = 1000;
export declare const READY_SETTLE_MS = 6000;
export declare const UNKNOWN_CHECK_MS = 5000;
export declare const RESEND_GAP_MS = 10000;
export declare const EXIT_LINE = "/exit";
/** Line Claude Code shows when `/exit` meets running background work; option 1 is *Exit and stop tasks*. */
export declare const BACKGROUND_MARKER = "Background work is running";
export declare const BACKGROUND_ANSWER = "1";
/** The bound a close waits after `/exit` for the window to disappear before forcing it closed. */
export declare const CLOSE_WAIT_MS = 20000;
/** Sleep between window checks while closing; never POLL_INTERVAL_MS (a close-only run does not poll lanes). */
export declare const CLOSE_POLL_MS = 1000;
/** Checks after the forced close before a window is reported not closed. */
export declare const CLOSE_RECHECKS = 3;
export declare const WAKE_LINE = "\u984D\u5EA6\u5DF2\u6062\u5FA9\uFF1A\u5148 tw_get_state\uFF0C\u7167 Crash-Resume \u6D41\u7A0B\u6838\u5C0D\u5F8C\u5F9E\u4E2D\u65B7\u8655\u63A5\u7E8C\u3002";
/** The one table of host line prefixes the launcher matches in a window. */
export declare const HOST_SIGNALS: {
    readonly weekly: "You've hit your weekly limit";
    readonly continuing: "Continuing automatically at";
    readonly stopped: "Automatic continue stopped after repeated usage-limit hits";
    readonly enter: "Press enter to continue";
    readonly unknown: "Unknown command";
};
export type HostSignal = keyof typeof HOST_SIGNALS;
export declare const TRUST_KEY = "hasTrustDialogAccepted";
export declare const FALLBACK_SETTING = "fallbackModel";
export declare const AUTOCONTINUE_SETTING = "autoContinueAtUsageLimit";
export declare const MANAGED_SETTINGS_FILE = "/Library/Application Support/ClaudeCode/managed-settings.json";
export type SignalCounts = Record<HostSignal, number>;
export type FinishedHow = "lane report" | "batch stop" | "finish record";
export declare const OUT: {
    refused: (reason: string) => string;
    refusedNoWave: string;
    refusedNoHuman: string;
    refusedTier: string;
    refusedSameWave: (lane: string, dep: string, wave: number) => string;
    refusedInvalid: (code: string, message: string) => string;
    refusedBusy: (pid: number) => string;
    queuedRequest: (flag: string, pid: number) => string;
    queuedBeforeRun: (iso: string) => string;
    refusedIterm: string;
    refusedTrust: string;
    refusedAutocontinue: (file: string) => string;
    refusedFallback: (file: string) => string;
    started: (lane: string, id: string) => string;
    queued: (lane: string, limit: number) => string;
    waiting: (lane: string, dep: string, why: string) => string;
    notStarted: (lane: string, why: string) => string;
    finished: (lane: string, how: FinishedHow) => string;
    laterWave: (n: number, m: number) => string;
    exit: (n: number) => string;
    startFailed: (lane: string, why: string) => string;
    resumed: (lane: string, id: string) => string;
    woken: (lane: string, id: string) => string;
    entered: (lane: string) => string;
    pausedWeekly: (lane: string) => string;
    pausedStopped: (lane: string) => string;
    windowGone: (lane: string) => string;
    waveDoneInvalid: (value: unknown) => string;
    depNotMerged: (dep: string, startRef: string) => string;
    depNoTip: (dep: string, branch: string, startRef: string) => string;
    closed: (lane: string, id: string) => string;
    notClosed: (lane: string, id: string) => string;
    kept: (lane: string) => string;
    nextTicket: (lane: string, id: string, ticket: string, how: "done" | "stopped") => string;
    relaunched: (lane: string, id: string, seq: number) => string;
    accepted: (lane: string, id: string, tickets: string) => string;
    refRelaunchUnknown: (lane: string) => string;
    refRelaunchNotFinished: (lane: string, status: string) => string;
    refRelaunchNoMailbox: (lane: string) => string;
    refRelaunchNoWorktree: (lane: string, p: string) => string;
    refRelaunchStopped: (lane: string) => string;
    refRelaunchNoReport: (lane: string) => string;
    refRelaunchNoReply: (lane: string, n: number) => string;
    refRelaunchClosed: (lane: string, n: number) => string;
    refRelaunchNotClosed: (lane: string, id: string) => string;
    ruled: (lane: string, id: string, ticket: string, row: number) => string;
    refRulingUnknown: (lane: string) => string;
    refRulingNotTicket: (ticket: string, lane: string) => string;
    refRulingNotStopped: (ticket: string, lane: string, status: string) => string;
    refRulingNone: (ticket: string) => string;
};
/** The send-back paragraph a relaunched session's prompt ends with (after one blank line). */
export declare function sendBackParagraph(toLaneFile: string, seq: number, report: number): string;
/** The ruling paragraph a resumed-ruled session's prompt ends with (after one blank line); `rowLine` is the manifest's line, byte for byte. */
export declare function rulingParagraph(ticket: string, manifestAbs: string, row: number, rowLine: string): string;
/**
 * The acceptance paragraph an accepted lane's relaunched prompt ends with (after one blank line); `tickets` are the
 * accepted ids joined with `, ` in 票 order, `rowLines` each acceptance row's manifest line, byte for byte, in 票 order.
 */
export declare function acceptParagraph(tickets: string, manifestAbs: string, rowLines: string[]): string;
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
export interface RelaunchRef {
    toLane: number;
    report: number;
}
export interface RulingRef {
    ticket: string;
    row: number;
}
export interface ManifestLaunchState {
    lanes: Record<string, LaneLaunchRecord>;
}
export interface LaunchState {
    version: 1;
    /** Keyed by the manifest path relative to primary, `/`-separated. */
    manifests: Record<string, ManifestLaunchState>;
}
/** The session opener (iTerm2 in production; a stand-in in every automated test). */
export interface WindowDriver {
    open(command: string): Promise<string>;
    contents(windowId: string): Promise<string>;
    writeText(windowId: string, text: string, newline: boolean): Promise<void>;
    exists(windowId: string): Promise<boolean>;
    /** Forced close of the window (iTerm2 `close`). */
    close(windowId: string): Promise<void>;
}
export interface HostPaths {
    claudeJson: string;
    userSettings: string;
    managedSettings: string;
    managedDropInDir: string;
}
export interface FeatureStartRequest {
    primary: string;
    slug: string;
    base: string;
    worktree: string;
}
export type FeatureStartResult = {
    ok: true;
} | {
    ok: false;
    firstLine: string;
};
export interface Clock {
    now(): number;
    sleep(ms: number): Promise<void>;
}
export interface GitResult {
    status: number;
    stdout: string;
    stderr: string;
}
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
export interface LaunchContext {
    manifestPath: string;
    manifestKey: string;
    primary: string;
    gitCommonDir: string;
}
/**
 * `wakeWeekly`: the wake pass also wakes paused-weekly lanes. `closeFinished`: the run is the close pass alone.
 * `relaunch`: a finished lane to give a new session after a send-back, before the usual run.
 * `resumeRuled`: a finished lane and its stopped ticket to give a new session after a recorded human ruling, before the usual run.
 */
export interface LaunchOptions {
    wakeWeekly?: boolean;
    closeFinished?: boolean;
    relaunch?: string;
    resumeRuled?: {
        lane: string;
        ticket: string;
    };
}
export declare function launchLimit(config: WorkspaceConfig): number;
export declare function resolveLaunchContext(manifestPath: string, git: GitRunner): LaunchContext | {
    error: string;
};
export declare function launchStatePaths(gitCommonDir: string): {
    state: string;
    lock: string;
};
export declare function readLaunchState(file: string): {
    ok: true;
    state: LaunchState;
} | {
    ok: false;
    error: string;
};
export declare function writeLaunchState(file: string, state: LaunchState, now: number, pid: number): void;
/** `manifest`: the holder's manifest realpath; absent on a lock written before the request queue (counts as another manifest). */
export type LockResult = {
    ok: true;
    release: () => void;
} | {
    ok: false;
    pid: number;
    manifest?: string;
};
/** Own O_EXCL lock recording the run's manifest; staleness is pid liveness, or age past the grace with no pid. */
export declare function acquireLaunchLock(lockFile: string, pid: number, isPidAlive: (pid: number) => boolean, now: number, manifest?: string): LockResult;
export declare const LAUNCH_REQUEST_DIR = "agc-lane-launch.requests";
export interface LaunchRequest {
    manifest: string;
    relaunch?: string;
    resumeRuled?: {
        lane: string;
        ticket: string;
    };
}
export declare function launchRequestDir(gitCommonDir: string): string;
/** Atomic write (tmp + rename); names sort in queue order. Returns the request file. */
export declare function writeLaunchRequest(dir: string, req: LaunchRequest, now: number, pid: number): string;
/** Removes request temp files whose writer pid is dead (a crash between write and rename); others stay. */
export declare function removeDeadRequestTemps(dir: string, isPidAlive: (pid: number) => boolean): void;
/** The request's write time: the leading 16-digit field of its file name. */
export declare function launchRequestTime(file: string): number | undefined;
/** Request files of `manifest`, in queue order. */
export declare function pendingLaunchRequests(dir: string, manifest: string): string[];
/** Reads and unlinks one request; undefined when another process unlinked it first (handled or taken back). */
export declare function claimLaunchRequest(file: string): LaunchRequest | undefined;
export declare function sameWaveDependencies(m: Manifest): {
    dependent: string;
    dependedOn: string;
    wave: number;
}[];
/** Manifest-phase refusal reasons, in order: no-wave, each validation error, no-human, tier, each same-wave pair. */
export declare function manifestRefusals(text: string, config: WorkspaceConfig): string[];
export interface MailboxMessage {
    headers: Record<string, string>;
    body: string;
}
/** `--- msg` blocks: header closes at the first bare `---`, first key wins; body runs to the next `--- msg` line. */
export declare function parseMailboxMessages(text: string): MailboxMessage[];
export declare function isLaneReport(msg: MailboxMessage): boolean;
export declare function laneTicketStatuses(worktree: string, ticketDirRel: string, ids: string[]): Map<string, string | undefined>;
export declare function ticketsSettled(statuses: Map<string, string | undefined>): boolean;
/**
 * Statuses of `ids` in the ticket directory at commit `ref`.
 * Matched by `id`, not file name; an unreadable file is skipped.
 */
export declare function refTicketStatuses(primary: string, ref: string, ticketDirRel: string, ids: string[], git: GitRunner): Map<string, string | undefined>;
/**
 * The commit of local `branch`, else of `origin/<branch>`; no fetch.
 * `origin` is read only when no local branch exists.
 */
export declare function integrationRef(primary: string, branch: string, git: GitRunner): string | undefined;
export declare function anyTicketStopped(statuses: Map<string, string | undefined>): boolean;
export declare function hasFinishRecord(primary: string, names: string[]): boolean;
/**
 * `raiseFloor`: the report floor is raised at this observation. `statuses`: set only for a multi-ticket lane whose
 * worktree resolves (one session per ticket); each ticket's status there, in 票 order.
 */
export interface FinishedProbe {
    finished: FinishedHow | undefined;
    reportCount: number;
    raiseFloor: boolean;
    statuses?: Map<string, string | undefined>;
}
/**
 * A multi-ticket lane with a resolved worktree finishes once every ticket is settled and a report arrived above the
 * floor (`lane report` when a new one is a lane report, else `batch stop`); its floor rises while none of the
 * session's tickets (`sessionTickets`, absent = every ticket) is settled. Any other lane keeps the one-session rule;
 * a `relaunched` one (relaunched, relaunched on an acceptance, or resumed on a ruling) counts only the lane reports above the floor, so its old
 * final report does not finish it.
 */
export declare function probeFinished(input: {
    primary: string;
    lane: DispatchableLane;
    worktree: string;
    mailboxFile: string | undefined;
    ticketDirRel: string;
    reportFloor: number;
    sessionTickets?: string[];
    relaunched?: boolean;
}): FinishedProbe;
/** The number of the last `type: report` message of a lane's `to-integrator.md`, or undefined when it has none. */
export declare function lastReportNumber(toIntegrator: string): number | undefined;
/** The last `reply` or `close` in `to-lane.md` whose `re:` names `to-integrator#<report>` (not followed by a digit). */
export declare function latestAnswer(toLane: string, report: number): {
    type: "reply" | "close";
    seq: number;
} | undefined;
export type DepCheck = {
    met: true;
} | {
    met: false;
    why: string;
};
/** The full sha of `branch`, or undefined when the branch does not exist. */
export declare function branchTip(primary: string, branch: string, git: GitRunner): string | undefined;
/**
 * `merged` (default): a gone branch with a finish record counts as merged. `pr-open`: the dependency's work
 * (its branch, or once gone the `recordedTip`) must be an ancestor of `startRef`; a finish record alone never counts.
 */
export declare function dependencyMet(input: {
    primary: string;
    dep: DispatchableLane;
    startRef: string;
    knowledgeLocal: boolean;
    git: GitRunner;
    ancestry: AncestryFn;
    waveDoneAt?: WaveDoneAt;
    recordedTip?: string;
}): DepCheck;
/** The manifest's `base:` for the lowest 波次; its `target:` branch (default `main`) for any later one. */
export declare function startRefFor(m: Manifest, wave: number): string;
export declare function shellQuote(s: string): string;
export declare function launchCommand(worktree: string, lane: string): string;
/** What the iTerm2 driver types into a new session: `command`, then the shell ends, so the window closes with the session. */
export declare function sessionOpenCommand(command: string): string;
/**
 * Whole run: refusals, lock, launch state, then the wave. Returns 0, or 1 on a refusal; a run error propagates after
 * the queued requests are handled, and an error while handling them goes to stderr.
 */
export declare function runLaneLaunch(ctx: LaunchContext, deps: LaunchDeps, opts?: LaunchOptions): Promise<number>;
/** Lines of a window's text, leading whitespace and UI glyphs (box drawing, bullets) stripped. */
export declare function signalLines(contents: string): string[];
export declare function signalCounts(contents: string): SignalCounts;
export interface NewSignals {
    weekly: boolean;
    stopped: boolean;
    enter: boolean;
    unknown: boolean;
}
/** A signal is new when its count is above `baseline`; a new weekly line counts only with no `continuing` line after the last weekly line. */
export declare function newSignals(contents: string, baseline: SignalCounts): NewSignals;
/** Phase 0 send method: text with newline NO, 0.5 s, then an empty write text. Returns the counts read just before (the new baseline). */
export declare function sendText(driver: WindowDriver, clock: Clock, windowId: string, text: string): Promise<SignalCounts>;
/** One empty write text; returns the new baseline. */
export declare function sendEnter(driver: WindowDriver, windowId: string): Promise<SignalCounts>;
export type StartOutcome = {
    ok: true;
    signals: SignalCounts;
} | {
    ok: false;
    why: string;
};
/**
 * Ready wait, settle, the old slash line for `promptName`, then on each new `Unknown command` the new slash line
 * (at most RESEND_BOUND resends), then the prompt in one send.
 */
export declare function startSession(driver: WindowDriver, clock: Clock, windowId: string, prompt: string, promptName?: string): Promise<StartOutcome>;
/**
 * The shared close routine (launcher and conductor): `/exit`, `1` when a new background-work prompt shows,
 * a bounded wait for the window to disappear, then a forced close and a re-check. Only a definite "window gone"
 * from the driver counts as closed; a failed probe is not. Never throws.
 */
export declare function closeWindow(driver: WindowDriver, clock: Clock, windowId: string): Promise<"closed" | "not closed">;
/** Argv for the real `agc feature start` runner, spawned with process.execPath from primary. */
export declare function featureStartArgv(installRoot: string, req: FeatureStartRequest): string[];
/** Host-phase refusal reasons, in order: iTerm2, trust, each autoContinue file, each fallbackModel file. */
export declare function hostRefusals(ctx: {
    primary: string;
    laneWorktrees: string[];
}, deps: Pick<LaunchDeps, "itermInstalled" | "host">): string[];
/** Runs one AppleScript program given as lines; `args` reach its `on run argv` handler. Returns stdout. */
export type OsascriptRunner = (scriptLines: string[], args: string[]) => string;
/** Upper bound of one iTerm window call, in ms: a hung iTerm makes the call throw (`code` `ETIMEDOUT`) instead of blocking. */
export declare const OSASCRIPT_TIMEOUT_MS = 30000;
export declare const runOsascript: OsascriptRunner;
/** The iTerm2 session opener over osascript argv. */
export declare function createItermDriver(run?: OsascriptRunner): WindowDriver;
/** True on macOS when iTerm.app is in /Applications or ~/Applications. */
export declare function itermInstalled(home?: string): boolean;
export declare const LANE_LAUNCH_USAGE = "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket>]";
export declare const WAKE_WEEKLY_FLAG = "--wake-weekly";
export declare const CLOSE_FINISHED_FLAG = "--close-finished";
export declare const RELAUNCH_FLAG = "--relaunch";
export declare const RESUME_RULED_FLAG = "--resume-ruled";
/**
 * One manifest plus each option at most once, options after the manifest; `--relaunch` takes one lane id and
 * `--resume-ruled` a lane id then a ticket id (none starting with `-`); `--close-finished`, `--relaunch` and
 * `--resume-ruled` exclude each other. Anything else is undefined.
 */
export declare function parseLaneLaunchArgv(argv: string[]): {
    manifest: string;
    opts: LaunchOptions;
} | undefined;
/** Real seams: iTerm2 driver, host paths under os.homedir(), feature-start runner, real clock, git, checkLaneAncestry, process pid and streams. */
export declare function createHostDeps(): LaunchDeps;
/** argv → exit code 0 / 1 / 2. While a run is active, SIGINT / SIGTERM release its lock and exit 130 / 143. */
export declare function runLaneLaunchCli(argv: string[], deps: LaunchDeps): Promise<number>;
//# sourceMappingURL=lane-launch.d.ts.map