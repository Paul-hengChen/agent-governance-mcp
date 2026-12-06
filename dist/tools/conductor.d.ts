import { type WaveDoneAt, type WorkspaceArtifactsMode, type WorkspaceKnowledgeMode } from "./config.js";
import { type DispatchableLane } from "./fanout-manifest.js";
import { type Clock, type GitRunner, type LaunchDeps, type MailboxMessage, type WindowDriver } from "./lane-launch.js";
import { type PrHostResolution } from "./pr-host.js";
export declare const CONDUCTOR_STATE_FILE = "agc-conductor.json";
export declare const CONDUCTOR_MAILBOX_DIR = "agc-conductor";
export declare const CONDUCTOR_STATE_VERSION = 1;
export declare const INTEGRATOR_SLASH_LINE: string;
export declare const CONDUCTOR_SLASH_LINE: string;
export declare const CONDUCTOR_USAGE = "usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | close | wake | wave-done [--pr-confirmed] | check";
export declare const fanoutLine: (record: string) => string;
export declare const takeoverLine: (manifest: string, n: number) => string;
/** Sent to a fresh conductor session after the `conductor` slash line; `n` is the wave just closed. */
export declare const conductorTakeoverLine: (manifest: string, n: number) => string;
export declare const CONDUCTOR_STEPS: readonly ["opening", "integrator-open", "wave-closed", "integrator-gone", "done"];
export type ConductorStep = (typeof CONDUCTOR_STEPS)[number];
export interface ConductorState {
    version: 1;
    /** Discussion record of the first wave, primary-relative; null when the run started from `open --manifest`. */
    record: string | null;
    /** Fan-out manifest, primary-relative; null until the first met wave-done report names it. */
    manifest: string | null;
    wave: number;
    windowId: string | null;
    step: ConductorStep;
    /** `to-lane.md` message count when the current integrator opened; older messages never count as its report. */
    reportFloor: number;
    /** The run's target branch; a state file written before this field existed reads as `main`. */
    target: string;
    /** The conductor window the script opened most recently; null when the script did not open the current conductor. */
    conductorWindowId: string | null;
    /** The conductor window the next wave-done run at `wave-closed` closes; null when none. */
    previousConductorWindowId: string | null;
    /** True only while a reminder to close a conductor window the script did not open is still owed to the human. */
    conductorReminderDue: boolean;
    updatedAt: string;
}
/** The three conductor-window fields; a state file written before them reads as null, null, false. */
export type ConductorWindowFields = Pick<ConductorState, "conductorWindowId" | "previousConductorWindowId" | "conductorReminderDue">;
export declare const CONDUCTOR_OUT: {
    opened: (n: number, id: string) => string;
    closed: (id: string) => string;
    notClosed: (id: string) => string;
    woken: (id: string) => string;
    unmet: (n: number, fact: string) => string;
    allDone: (manifest: string) => string;
    conductorOpened: (id: string) => string;
    conductorClosed: (id: string) => string;
    conductorNotClosed: (id: string) => string;
    conductorReminder: string;
    conductorNotOpened: (why: string) => string;
    skipped: (n: number) => string;
    closedManifest: (manifest: string) => string;
    gone: (n: number, what: string, id: string) => string;
    ok: (n: number, id: string) => string;
    unknown: (n: number, id: string) => string;
    waiting: (id: string, seq: string, question: string) => string;
    factPr: (pr: number, state: string, waveDoneAt: WaveDoneAt) => string;
    factHandoff: (manifest: string, code: number) => string;
    factReport: (n: number | string, manifest: string, pr: number | string) => string;
    replyUnmet: (n: number, facts: string[]) => string;
    stateLine: typeof stateLine;
    refused: (reason: string) => string;
    refusedOpen: (id: string) => string;
    refusedNoWindow: string;
    refusedWindowGone: (id: string) => string;
    refusedStart: (id: string, why: string) => string;
    refusedStep: (step: string) => string;
    refusedNotRepo: (dir: string) => string;
    refusedNotOnTarget: (key: string, branch: string) => string;
    refusedNotInPrimary: (key: string) => string;
    refusedFetch: (branch: string, why: string) => string;
    refusedLauncher: (reason: string) => string;
    targetGiven: (branch: string) => string;
    targetOriginDefault: (branch: string) => string;
    targetFallback: (why: string) => string;
    targetManifest: (branch: string) => string;
    factTarget: (manifestTarget: string, runTarget: string) => string;
    prUnverifiable: (pr: number, why: string) => string;
    prHostUnknown: (originHost: string) => string;
    prHostNone: string;
    prConfirmed: (pr: number) => string;
    refusedNoRemote: (record: string) => string;
};
export declare function stateLine(state: ConductorState | undefined, paths: ConductorPaths): string;
export type PrStateResult = {
    ok: true;
    state: string;
} | {
    ok: false;
    why: string;
};
/** A pull-request host the conductor has a tool for. */
export type PrToolHost = "github" | "azure-devops";
export interface ConductorDeps {
    driver: WindowDriver;
    clock: Clock;
    git: GitRunner;
    /** The PR state in `cwd`, read with the host's tool (gh or az). */
    prState: (pr: number, cwd: string, host: PrToolHost) => PrStateResult;
    /** `resolvePrHost` over the run's config and the primary's origin. */
    prHost: (primary: string, run: ConductorRun) => PrHostResolution;
    /** `fanout.mjs handoff --check <manifestAbs>` in `primary`; its exit code. */
    handoffCheck: (manifestAbs: string, primary: string) => number;
    /** The launcher's close-finished run for the manifest; its exit code. */
    closeFinished: (manifestAbs: string) => Promise<number>;
    /** The lane launcher's config and host refusal reasons for `primary`, in its order and text; [] when all pass. */
    launcherChecks: (primary: string) => string[];
    out: (line: string) => void;
    err: (line: string) => void;
    now: () => Date;
}
export interface ConductorPaths {
    state: string;
    mailboxDir: string;
    toLane: string;
    toIntegrator: string;
}
export interface ConductorContext {
    primary: string;
    gitCommonDir: string;
}
/** Same two git calls as resolveLaunchContext, from `cwd`. */
export declare function resolveConductorContext(cwd: string, git: GitRunner): ConductorContext | {
    error: string;
};
export declare function conductorPaths(gitCommonDir: string): ConductorPaths;
/** Absent file → no run recorded; anything unreadable is refused, never overwritten. */
export declare function readConductorState(file: string): {
    ok: true;
    state: ConductorState | undefined;
} | {
    ok: false;
    error: string;
};
export declare function writeConductorState(file: string, state: ConductorState): void;
export declare function ensureConductorMailbox(paths: ConductorPaths): void;
/** Primary-relative, `/`-separated key of `p` (realpath on both sides). */
export declare function toPrimaryKey(primary: string, p: string): string;
export declare const DEFAULT_TARGET = "main";
/** The run a read belongs to: its target branch and the primary checkout's working-tree config. */
export interface ConductorRun {
    target: string;
    config: {
        artifacts?: WorkspaceArtifactsMode;
        knowledge?: WorkspaceKnowledgeMode;
    };
}
export type ConductorReadSide = "primary" | "target";
/** The run for `target`, with the config read the way the lane launcher reads it. */
export declare function conductorRun(primary: string, target: string): ConductorRun;
/**
 * The reasons the lane launcher would refuse a run from `primary` before reading any manifest: the tier, then the
 * host checks for the primary checkout alone. Reads only; it never changes a setting.
 */
export declare function launcherRefusals(primary: string, host: Pick<LaunchDeps, "itermInstalled" | "host">): string[];
/** `git fetch -q -- origin <branch>` in primary; the refusal reason when it fails. */
export declare function fetchOriginTarget(primary: string, git: GitRunner, branch: string): {
    ok: true;
} | {
    ok: false;
    why: string;
};
/** The branch `git ls-remote --symref origin HEAD` names, asked of the server; `main` with the reason otherwise. */
export declare function resolveOriginDefault(primary: string, git: GitRunner): {
    branch: string;
    line: string;
};
/** Where a key is read: the primary checkout when git does not track it under the run's config, else the target. */
export declare function conductorReadSide(key: string, run: ConductorRun): ConductorReadSide;
/** Text of a primary-relative file on its side; undefined when absent there, a directory, or outside the primary. */
export declare function readConductorFile(primary: string, key: string, git: GitRunner, run: ConductorRun): string | undefined;
/** Sorted entry names (files and directories) of a primary-relative directory on its side; [] when absent. */
export declare function listConductorDir(primary: string, dir: string, git: GitRunner, run: ConductorRun): string[];
/** `resolveWaveDoneAt` over the run's config; none there → the default. */
export declare function resolveConductorWaveDoneAt(primary: string, git: GitRunner, run: ConductorRun): {
    waveDoneAt: WaveDoneAt;
    rejected?: unknown;
};
/** `resolvePrHost` over the run's config; none there → origin decides. */
export declare function resolveConductorPrHost(primary: string, git: GitRunner, run: ConductorRun): PrHostResolution;
export interface WaveDoneReport {
    index: number;
    seq: string | undefined;
    wave: number;
    manifest: string;
    prs: number[];
}
/** The first item's wave, manifest and pull requests: report order, a repeated number kept once. */
export declare function parseWaveDoneFirstItem(body: string): {
    wave: number;
    manifest: string;
    prs: number[];
} | undefined;
/** The newest wave-done report at index >= floor. */
export declare function findWaveDoneReport(messages: MailboxMessage[], floor: number): {
    index: number;
    msg: MailboxMessage;
} | undefined;
/** Every `type: question` message at index >= floor, in file order, as the waiting-line fields. */
export declare function findQuestions(messages: MailboxMessage[], floor: number): {
    seq: string;
    question: string;
}[];
export declare function hasWaveDoneReport(messages: MailboxMessage[], floor: number): boolean;
export declare function prFactMet(state: string, waveDoneAt: WaveDoneAt): boolean;
/** Smallest 波次 above `wave` among the manifest's dispatchable lanes. */
export declare function nextWave(manifestText: string, wave: number): number | undefined;
/** 波次 above `wave` among the manifest's dispatchable lanes, ascending, each with its lanes. */
export declare function laterWaves(manifestText: string, wave: number): {
    wave: number;
    lanes: DispatchableLane[];
}[];
/** Entry names across the run's `.current/history/<YYYY-MM>/` buckets, read on the side the run reads them. */
export declare function finishRecordNames(primary: string, git: GitRunner, run: ConductorRun): Set<string>;
/** Same block format as `mailbox-watch.mjs --send`, with `from: conductor`, `type: reply`, `hop: —`. */
export declare function appendConductorReply(file: string, input: {
    re: string;
    body: string;
    time: Date;
}): void;
/** `branch` is the `--target` the human gave; absent → the origin's default branch, else `main`. */
export type OpenTarget = {
    record: string;
    branch?: string;
} | {
    manifest: string;
    wave: number;
};
export declare function conductorOpen(ctx: ConductorContext, deps: ConductorDeps, target: OpenTarget): Promise<number>;
export declare function conductorClose(ctx: ConductorContext, deps: ConductorDeps): Promise<number>;
export declare function conductorWake(ctx: ConductorContext, deps: ConductorDeps): Promise<number>;
export declare function conductorState(ctx: ConductorContext, deps: ConductorDeps): number;
/** `--pr-confirmed`: the human confirmed the wave's pull requests in this session. */
export interface WaveDoneOptions {
    prConfirmed?: boolean;
}
/**
 * Checks the wave-done report; closes the integrator when every fact holds.
 * A PR state it cannot read goes to the human, never to the integrator,
 * which cannot fix it: no reply for it, the integrator stays open.
 */
export declare function conductorWaveDone(ctx: ConductorContext, deps: ConductorDeps, options?: WaveDoneOptions): Promise<number>;
export declare function conductorCheck(ctx: ConductorContext, deps: ConductorDeps): Promise<number>;
export type ConductorCommand = {
    cmd: "state";
} | {
    cmd: "close";
} | {
    cmd: "wake";
} | {
    cmd: "wave-done";
    prConfirmed?: true;
} | {
    cmd: "check";
} | {
    cmd: "open";
    target: OpenTarget;
};
export declare function parseConductorArgv(argv: string[]): ConductorCommand | undefined;
/** argv → exit code 0 / 1 / 2; exit-1 lines go to `deps.err`. */
export declare function runConductorCli(argv: string[], deps: ConductorDeps, cwd: string): Promise<number>;
/** Real seams: iTerm2, gh / az, fanout.mjs, the real launcher and checks. */
export declare function createConductorHostDeps(): ConductorDeps;
//# sourceMappingURL=conductor.d.ts.map