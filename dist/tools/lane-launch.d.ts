import { type LaunchWindowKind, type LaunchWindowOptions, type WaveDoneAt, type WorkspaceConfig } from "./config.js";
import { type DispatchableLane, type Manifest } from "./fanout-manifest.js";
import { type LaneAncestryResult } from "./join-precondition.js";
export declare const DEFAULT_LANE_LAUNCH_LIMIT = 3;
export declare const LAUNCH_STATE_FILE = "agc-lane-launch.json";
export declare const LAUNCH_LOCK_FILE = "agc-lane-launch.lock";
export declare const LAUNCH_STATE_VERSION = 1;
export declare const LAUNCH_STATUSES: readonly ["running", "paused-weekly", "paused-stopped", "finished", "window-gone", "start-failed"];
export type LaunchStatus = (typeof LAUNCH_STATUSES)[number];
export declare const POLL_INTERVAL_MS = 15000;
export declare const oldSlashLine: (promptName: string) => string;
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
export declare const BACKGROUND_MARKER = "Background work is running";
export declare const BACKGROUND_ANSWER = "1";
export declare const CLOSE_WAIT_MS = 20000;
export declare const CLOSE_POLL_MS = 1000;
export declare const CLOSE_RECHECKS = 3;
export declare const WAKE_LINE = "\u984D\u5EA6\u5DF2\u6062\u5FA9\uFF1A\u5148 tw_get_state\uFF0C\u7167 Crash-Resume \u6D41\u7A0B\u6838\u5C0D\u5F8C\u5F9E\u4E2D\u65B7\u8655\u63A5\u7E8C\u3002";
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
export declare const LINUX_MANAGED_SETTINGS_FILE = "/etc/claude-code/managed-settings.json";
export declare const WINDOW_DRIVER_SETTING = "agc.windowDriver";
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
    refusedNoWindowProgram: string;
    refusedLinuxNoTmux: string;
    refusedSetTmux: string;
    refusedSetIterm: string;
    refusedSetting: (value: string) => string;
    refusedSystem: string;
    refusedTrust: string;
    refusedAutocontinue: (file: string) => string;
    refusedFallback: (file: string) => string;
    started: (lane: string, id: string) => string;
    queued: (lane: string, limit: number) => string;
    waiting: (lane: string, dep: string, why: string) => string;
    notStarted: (lane: string, why: string) => string;
    whyApprovalHuman: string;
    whyNoTicketFile: (id: string) => string;
    whyNotInWave: (wave: number) => string;
    whyNoSharedCommit: (branch: string) => string;
    sharedCommit: (branch: string, commit: string) => string;
    whyBehind: (what: string, ref: string) => string;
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
    launchOptionUnusable: (name: string) => string;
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
    refManifestUnreadable: (file: string, why: string) => string;
    refRulingUnknown: (lane: string) => string;
    refRulingNotTicket: (ticket: string, lane: string) => string;
    refRulingNotStopped: (ticket: string, lane: string, status: string) => string;
    refRulingNone: (ticket: string) => string;
    refRulingNoneUnattended: (ticket: string) => string;
    refRulingUsed: (row: number, ticket: string) => string;
    refRulingNoSource: (ticket: string, source: string) => string;
};
export declare function sendBackParagraph(toLaneFile: string, seq: number, report: number): string;
export declare function rulingParagraph(ticket: string, manifestAbs: string, row: number, rowLine: string): string;
export declare function agentRulingParagraph(ticket: string, manifestAbs: string, row: number, rowLine: string): string;
export declare function acceptParagraph(tickets: string, manifestAbs: string, rowLines: string[]): string;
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
export interface RelaunchRef {
    toLane: number;
    report: number;
}
export interface RulingRef {
    ticket: string;
    row: number;
}
export interface UsedRuling {
    ticket: string;
    text: string;
}
export interface ManifestLaunchState {
    lanes: Record<string, LaneLaunchRecord>;
}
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
export interface WindowFacts {
    system: NodeJS.Platform;
    iterm2: boolean;
    tmux: boolean;
    setting: string;
}
export type WindowChoice = {
    ok: true;
    kind: WindowKind;
} | {
    ok: false;
    reason: string;
};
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
export interface LaunchContext {
    manifestPath: string;
    manifestKey: string;
    primary: string;
    gitCommonDir: string;
}
export interface ResumeRuledRequest {
    lane: string;
    ticket: string;
    source?: string;
}
export interface LaunchOptions {
    wakeWeekly?: boolean;
    closeFinished?: boolean;
    relaunch?: string;
    resumeRuled?: ResumeRuledRequest;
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
export type LockResult = {
    ok: true;
    release: () => void;
} | {
    ok: false;
    pid: number;
    manifest?: string;
};
export declare function acquireLaunchLock(lockFile: string, pid: number, isPidAlive: (pid: number) => boolean, now: number, manifest?: string): LockResult;
export declare const LAUNCH_REQUEST_DIR = "agc-lane-launch.requests";
export interface LaunchRequest {
    manifest: string;
    relaunch?: string;
    resumeRuled?: ResumeRuledRequest;
}
export declare function launchRequestDir(gitCommonDir: string): string;
export declare function writeLaunchRequest(dir: string, req: LaunchRequest, now: number, pid: number): string;
export declare function removeDeadRequestTemps(dir: string, isPidAlive: (pid: number) => boolean): void;
export declare function launchRequestTime(file: string): number | undefined;
export declare function pendingLaunchRequests(dir: string, manifest: string): string[];
export declare function claimLaunchRequest(file: string): LaunchRequest | undefined;
export declare function sameWaveDependencies(m: Manifest): {
    dependent: string;
    dependedOn: string;
    wave: number;
}[];
export declare function manifestRefusals(text: string, config: WorkspaceConfig): string[];
export interface MailboxMessage {
    headers: Record<string, string>;
    body: string;
}
export declare function parseMailboxMessages(text: string): MailboxMessage[];
export declare function isLaneReport(msg: MailboxMessage): boolean;
export declare function laneTicketStatuses(worktree: string, ticketDirRel: string, ids: string[]): Map<string, string | undefined>;
export declare function ticketsSettled(statuses: Map<string, string | undefined>): boolean;
export declare function refTicketStatuses(primary: string, ref: string, ticketDirRel: string, ids: string[], git: GitRunner): Map<string, string | undefined>;
export declare function integrationRef(primary: string, branch: string, git: GitRunner): string | undefined;
export declare function anyTicketStopped(statuses: Map<string, string | undefined>): boolean;
export declare function laneStoppedTickets(primary: string, lane: DispatchableLane, ticketDirRel: string): {
    id: string;
    status: string;
}[];
export declare function hasFinishRecord(primary: string, names: string[]): boolean;
export interface FinishedProbe {
    finished: FinishedHow | undefined;
    reportCount: number;
    raiseFloor: boolean;
    statuses?: Map<string, string | undefined>;
}
export declare function probeFinished(input: {
    primary: string;
    lane: DispatchableLane;
    worktree: string;
    mailboxFile: string | undefined;
    ticketDirRel: string;
    reportFloor: number;
    sessionTickets?: string[];
    relaunched?: boolean;
    sentBack?: boolean;
}): FinishedProbe;
export declare function lastReportNumber(toIntegrator: string): number | undefined;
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
export declare function branchTip(primary: string, branch: string, git: GitRunner): string | undefined;
export declare function dependencyMet(input: {
    primary: string;
    dep: DispatchableLane;
    startRef: string;
    knowledgeLocal: boolean;
    git: GitRunner;
    ancestry: AncestryFn;
    waveDoneAt?: WaveDoneAt;
    recordedTip?: string;
    integrationBranch?: string;
}): DepCheck;
export interface HeldLaneFacts {
    lanes: DispatchableLane[];
    launched: (lane: DispatchableLane) => boolean;
    finished: (lane: DispatchableLane) => boolean;
    stopped: (lane: DispatchableLane) => boolean;
    merged: (dep: DispatchableLane, dependent: DispatchableLane) => boolean;
}
export declare function heldLanes(facts: HeldLaneFacts): Map<string, string[]>;
export declare function startRefFor(m: Manifest, wave: number): string;
export declare function shellQuote(s: string): string;
export declare function launchCommand(worktree: string, name: string, kind?: LaunchWindowKind, options?: LaunchWindowOptions): string;
export declare function sessionOpenCommand(command: string): string;
export declare function runLaneLaunch(ctx: LaunchContext, hostDeps: LaunchDeps, opts?: LaunchOptions): Promise<number>;
export declare function signalLines(contents: string): string[];
export declare function signalCounts(contents: string): SignalCounts;
export interface NewSignals {
    weekly: boolean;
    stopped: boolean;
    enter: boolean;
    unknown: boolean;
}
export declare function newSignals(contents: string, baseline: SignalCounts): NewSignals;
export declare function sendText(driver: WindowDriver, clock: Clock, windowId: string, text: string): Promise<SignalCounts>;
export declare function sendEnter(driver: WindowDriver, windowId: string): Promise<SignalCounts>;
export type StartOutcome = {
    ok: true;
    signals: SignalCounts;
} | {
    ok: false;
    why: string;
};
export declare function startSession(driver: WindowDriver, clock: Clock, windowId: string, prompt: string, promptName?: string): Promise<StartOutcome>;
export declare function closeWindow(driver: WindowDriver, clock: Clock, windowId: string): Promise<"closed" | "not closed">;
export declare function featureStartArgv(installRoot: string, req: FeatureStartRequest): string[];
export declare function chooseWindowDriver({ system, iterm2, tmux, setting }: WindowFacts): WindowChoice;
export declare function hostRefusals(ctx: {
    primary: string;
    laneWorktrees: string[];
}, deps: Pick<LaunchDeps, "windowFacts" | "host">): string[];
export type OsascriptRunner = (scriptLines: string[], args: string[]) => string;
export declare const OSASCRIPT_TIMEOUT_MS = 30000;
export declare const runOsascript: OsascriptRunner;
export declare function createItermDriver(run?: OsascriptRunner): WindowDriver;
export declare function itermInstalled(home?: string): boolean;
export declare function readWindowFacts(primary: string): WindowFacts;
export declare function createChosenDriver(facts: () => WindowFacts): WindowDriver;
export declare const LANE_LAUNCH_USAGE = "usage: node scripts/lane-launch.mjs <manifest> [--wake-weekly] [--close-finished | --relaunch <lane> | --resume-ruled <lane> <ticket> [--source <\u51FA\u8655>]]";
export declare const WAKE_WEEKLY_FLAG = "--wake-weekly";
export declare const CLOSE_FINISHED_FLAG = "--close-finished";
export declare const RELAUNCH_FLAG = "--relaunch";
export declare const RESUME_RULED_FLAG = "--resume-ruled";
export declare const SOURCE_FLAG = "--source";
export declare function parseLaneLaunchArgv(argv: string[]): {
    manifest: string;
    opts: LaunchOptions;
} | undefined;
export declare function createHostDeps(primary?: string): LaunchDeps;
export declare function runLaneLaunchCli(argv: string[], deps: LaunchDeps): Promise<number>;
//# sourceMappingURL=lane-launch.d.ts.map