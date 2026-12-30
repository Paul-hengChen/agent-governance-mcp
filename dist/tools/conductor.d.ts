import { type WaveDoneAt, type WindowLaunchOptions, type WorkspaceArtifactsMode, type WorkspaceKnowledgeMode } from "./config.js";
import { type ConductorEventLog } from "./conductor-events.js";
import { type DispatchableLane } from "./fanout-manifest.js";
import { type Clock, type GitRunner, type LaunchDeps, type MailboxMessage, type WindowDriver } from "./lane-launch.js";
import { type PrHostResolution } from "./pr-host.js";
import { type OutsideChoice, type UnattendedCommand } from "./unattended.js";
export declare const CONDUCTOR_STATE_FILE = "agc-conductor.json";
export declare const CONDUCTOR_MAILBOX_DIR = "agc-conductor";
export declare const CONDUCTOR_START_FILE = "agc-conductor-start.json";
export declare const CONDUCTOR_REPLIES_FILE = "agc-conductor-replies.json";
export declare const CONDUCTOR_STATE_VERSION = 1;
export declare const INTEGRATOR_SLASH_LINE: string;
export declare const CONDUCTOR_SLASH_LINE: string;
export declare const CONDUCTOR_USAGE = "usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | precheck --record <record> [--target <branch>] | start --record <record> [--by <label>] | close | wake | wave-done [--pr-confirmed] | check | list [--ticket <id>] [--manifest <manifest>] | cap [--manifest <manifest>] | answer (--ratify | --overturn <n> --text <reply> | --ticket <id> --text <reply> | --accept <id> [--scenarios <ids>] --text <reply> | --topic <topic> --text <reply>) [--manifest <manifest>] | reply (--mail <n> (--recommended | --pick <token>) | (--ratify <n>[,<n>\u2026] | --overturn <n> | --accept <id> [--scenarios <ids>]) [--manifest <manifest>]) [--by <label>] | take-answers [--manifest <manifest>] | record-of --ticket <id>";
export declare const fanoutLine: (record: string) => string;
export declare const takeoverLine: (manifest: string, n: number) => string;
export declare const conductorTakeoverLine: (manifest: string, n: number) => string;
export declare const conductorRepliesLine: (manifest: string) => string;
export declare const CONDUCTOR_STEPS: readonly ["opening", "integrator-open", "wave-closed", "integrator-gone", "done"];
export type ConductorStep = (typeof CONDUCTOR_STEPS)[number];
export interface ConductorState {
    version: 1;
    record: string | null;
    manifest: string | null;
    wave: number;
    windowId: string | null;
    step: ConductorStep;
    reportFloor: number;
    target: string;
    conductorWindowId: string | null;
    previousConductorWindowId: string | null;
    conductorReminderDue: boolean;
    startedBy?: string;
    updatedAt: string;
}
export type ConductorWindowFields = Pick<ConductorState, "conductorWindowId" | "previousConductorWindowId" | "conductorReminderDue">;
export declare const CONDUCTOR_OUT: {
    opened: (n: number, id: string) => string;
    closed: (id: string) => string;
    notClosed: (id: string) => string;
    woken: (id: string) => string;
    unmet: (n: number, fact: string) => string;
    allDone: (manifest: string) => string;
    noWaveOpen: (manifest: string, waiting: WaitingLane[]) => string;
    whyStopped: (ticket: string, status: string) => string;
    whyHuman: string;
    whyDependency: (lane: string) => string;
    conductorOpened: (id: string) => string;
    conductorClosed: (id: string) => string;
    conductorNotClosed: (id: string) => string;
    conductorReminder: string;
    conductorNotOpened: (why: string) => string;
    conductorTold: (id: string, manifest: string) => string;
    conductorOpenedForReplies: (id: string, manifest: string) => string;
    conductorBeingOpened: string;
    stateNotWritten: (why: string) => string;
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
    unattendedMinutes: (minutes: number) => string;
    mergesWaitForAPerson: (reasons: string[]) => string;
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
    notReady: (reason: string) => string;
    ready: (record: string) => string;
    recordNotOnTarget: (key: string, branch: string) => string;
    recordDiffers: (key: string, branch: string) => string;
    recordNotInPrimary: (key: string) => string;
    startBadPath: string;
    startBadLabel: string;
    replyBadToken: string;
    replyBadId: string;
    replyBadManifest: string;
    replyBadLabel: string;
    replyNeedsMode: (reasons: string[]) => string;
    replySwitchedOff: string;
    replyNeedsEvents: string;
    integratorNotMailed: (why: string) => string;
    startNotRepo: string;
    started: (id: string, record: string) => string;
    runUnderWay: (record: string, wave: number, step: string) => string;
    earlierStart: (id: string | undefined, record: string) => string;
    endedRecord: (record: string) => string;
    runBeforeNotClosed: (manifest: string) => string;
    laneStillWaits: (manifest: string, lane: string, tickets: string[]) => string;
    notFastForwarded: (branch: string, why: string) => string;
    recordNotInCheckout: (record: string, branch: string) => string;
    noApproval: (record: string) => string;
    noTicketFile: (id: string, ticketDir: string) => string;
    allTicketsDone: (record: string) => string;
    conductorWindow: (id: string, why: string) => string;
    conductorWindowNotOpened: (why: string) => string;
    startNoteGone: string;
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
export type PrToolHost = "github" | "azure-devops";
export interface ConductorDeps {
    driver: WindowDriver;
    clock: Clock;
    git: (args: string[], cwd: string, maxBuffer?: number) => ReturnType<GitRunner>;
    prState: (pr: number, cwd: string, host: PrToolHost) => PrStateResult;
    prHost: (primary: string, run: ConductorRun) => PrHostResolution;
    handoffCheck: (manifestAbs: string, primary: string) => number;
    closeFinished: (manifestAbs: string) => Promise<number>;
    launcherChecks: (primary: string) => string[];
    out: (line: string) => void;
    err: (line: string) => void;
    now: () => Date;
    events?: ConductorEventLog;
}
export interface ConductorPaths {
    state: string;
    startNote: string;
    openNote: string;
    mailboxDir: string;
    toLane: string;
    toIntegrator: string;
}
export interface ConductorContext {
    primary: string;
    gitCommonDir: string;
}
export declare function resolveConductorContext(cwd: string, git: GitRunner): ConductorContext | {
    error: string;
};
export declare function conductorPaths(gitCommonDir: string): ConductorPaths;
type StateRead = {
    ok: true;
    state: ConductorState | undefined;
} | {
    ok: false;
    error: string;
};
export declare function readConductorState(file: string): StateRead;
export declare function writeConductorState(file: string, state: ConductorState): void;
export declare function ensureConductorMailbox(paths: ConductorPaths): void;
export declare function toPrimaryKey(primary: string, p: string): string;
export declare const DEFAULT_TARGET = "main";
export interface ConductorRun {
    target: string;
    config: {
        artifacts?: WorkspaceArtifactsMode;
        knowledge?: WorkspaceKnowledgeMode;
    };
}
export type ConductorReadSide = "primary" | "target";
export declare function conductorRun(primary: string, target: string): ConductorRun;
export declare function launcherRefusals(primary: string, host: Pick<LaunchDeps, "windowFacts" | "host">): string[];
export declare function fetchOriginTarget(primary: string, git: GitRunner, branch: string): {
    ok: true;
} | {
    ok: false;
    why: string;
};
export declare function resolveOriginDefault(primary: string, git: GitRunner): {
    branch: string;
    line: string;
};
export declare function conductorReadSide(key: string, run: ConductorRun): ConductorReadSide;
export declare function readConductorFile(primary: string, key: string, git: GitRunner, run: ConductorRun): string | undefined;
export declare function listConductorDir(primary: string, dir: string, git: GitRunner, run: ConductorRun): string[];
export declare function resolveConductorWaveDoneAt(primary: string, git: GitRunner, run: ConductorRun): {
    waveDoneAt: WaveDoneAt;
    rejected?: unknown;
};
export declare function resolveConductorLaunchOptions(primary: string, git: GitRunner, run: ConductorRun): {
    launchOptions: WindowLaunchOptions;
    unusable: string[];
};
export declare function resolveConductorPrHost(primary: string, git: GitRunner, run: ConductorRun): PrHostResolution;
export interface WaveDoneReport {
    index: number;
    seq: string | undefined;
    wave: number;
    manifest: string;
    prs: number[];
}
export declare function parseWaveDoneFirstItem(body: string): {
    wave: number;
    manifest: string;
    prs: number[];
} | undefined;
export declare function findWaveDoneReport(messages: MailboxMessage[], floor: number): {
    index: number;
    msg: MailboxMessage;
} | undefined;
export declare function findQuestions(messages: MailboxMessage[], floor: number): {
    seq: string;
    question: string;
}[];
export declare function hasWaveDoneReport(messages: MailboxMessage[], floor: number): boolean;
export declare function prFactMet(state: string, waveDoneAt: WaveDoneAt): boolean;
export declare function nextWave(manifestText: string, wave: number): number | undefined;
export declare function laterWaves(manifestText: string, wave: number): {
    wave: number;
    lanes: DispatchableLane[];
}[];
export declare function finishRecordNames(primary: string, git: GitRunner, run: ConductorRun): Set<string>;
export declare function appendConductorReply(file: string, input: {
    re: string;
    body: string;
    time: Date;
}): void;
export type RecordTarget = {
    record: string;
    branch?: string;
};
export type OpenTarget = RecordTarget | {
    manifest: string;
    wave: number;
};
export declare function conductorOpen(ctx: ConductorContext, deps: ConductorDeps, target: OpenTarget): Promise<number>;
export declare function conductorPrecheck(ctx: ConductorContext, deps: ConductorDeps, target: RecordTarget): Promise<number>;
export interface StartRequest {
    record: string;
    by?: string;
}
export declare function conductorStart(ctx: ConductorContext, deps: ConductorDeps, request: StartRequest): Promise<number>;
export declare function conductorClose(ctx: ConductorContext, deps: ConductorDeps): Promise<number>;
export declare function conductorWake(ctx: ConductorContext, deps: ConductorDeps): Promise<number>;
export declare function conductorState(ctx: ConductorContext, deps: ConductorDeps): number;
export interface WaveDoneOptions {
    prConfirmed?: boolean;
}
export declare function conductorWaveDone(ctx: ConductorContext, deps: ConductorDeps, options?: WaveDoneOptions): Promise<number>;
interface WaitingLane {
    lane: string;
    why: string[];
}
export declare function conductorCheck(ctx: ConductorContext, deps: ConductorDeps): Promise<number>;
type OutsideAnswer = {
    kind: "pick";
    mail: number;
    token: string;
} | {
    kind: "recommended";
    mail: number;
} | Extract<OutsideChoice, {
    kind: "ratify" | "overturn" | "accept";
}>;
interface OutsideRequest {
    answer: OutsideAnswer;
    manifest?: string;
    by?: string;
}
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
} | {
    cmd: "precheck";
    target: RecordTarget;
} | {
    cmd: "start";
    request: StartRequest;
} | {
    cmd: "unattended";
    command: UnattendedCommand;
    manifest?: string;
} | {
    cmd: "reply";
    request: OutsideRequest;
} | {
    cmd: "record-of";
    id: string;
};
export declare function parseConductorArgv(argv: string[]): ConductorCommand | undefined;
export declare function runConductorCli(argv: string[], deps: ConductorDeps, cwd: string): Promise<number>;
export declare function createConductorHostDeps(): ConductorDeps;
export {};
//# sourceMappingURL=conductor.d.ts.map