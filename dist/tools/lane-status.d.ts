import type { LaneInfo, LaneListProvider, LaneListResult } from "./feature-rollup.js";
import type { HandoffState } from "./handoff-types.js";
export interface LaneCommits {
    list: string[] | null;
    count: number | null;
    error?: string;
}
export interface LaneGitStatus {
    clean: boolean | null;
    changedFiles: number | null;
    error?: string;
}
export interface LaneEvidenceCheck {
    claimedIds: string[];
    evidenceIds: string[];
    claimedCount: number;
    evidenceCount: number;
    claimedWithoutEvidence: string[];
    evidenceWithoutClaim: string[];
    mismatch: boolean;
    ticketToken: string | null;
    excludedVoided: string[];
    scope: string;
}
export interface LaneStatusRow {
    workspacePath: string;
    lane: string;
    laneId: string | null;
    branch: string | null;
    readable: boolean;
    reason?: string;
    activeFeature: string | null;
    status: string | null;
    lastAgent: string | null;
    lastUpdated: string | null;
    hopCount: number | null;
    reviewRound: number | null;
    completedTasks: string[];
    commits: LaneCommits;
    gitStatus: LaneGitStatus;
    evidence: LaneEvidenceCheck | null;
    cutPrereview?: CutPrereviewCheck;
}
export type CutPrereviewState = "sent" | "missing" | "no-mailbox" | "n/a" | "not-checked";
export interface CutPrereviewCheck {
    state: CutPrereviewState;
    text: string;
    specFile: string | null;
    mailboxFile: string | null;
    mailboxFileExists: boolean;
    seq?: string;
    re?: string;
    reason?: string;
}
export interface LaneStatusReport {
    repoRoot: string;
    baseRef: string;
    source: LaneListResult["source"];
    lanes: LaneStatusRow[];
    degraded: boolean;
    degradedReason?: string;
    listDegraded: boolean;
    listDegradedReason?: string;
}
export interface ComputeLaneStatusOptions {
    repoRoot?: string;
    baseRef?: string;
    laneListProvider?: LaneListProvider;
    handoffReader?: (workspacePath: string) => HandoffState | null;
    gitTimeoutMs?: number;
    mailboxRoot?: string;
}
export interface CapCheck {
    metric: "hop" | "review_round";
    capName: "HOP_CAP_EXPORTED" | "REVIEW_ROUND_CAP_EXPORTED";
    cap: number;
    value: number;
    over: boolean;
    atCap: boolean;
}
export interface RollupTotals {
    tickets: number;
    hop: number;
    reviewRounds: number;
}
export interface SameFeatureRollup {
    mode: "feature";
    featureId: string;
    matchingLanes: LaneStatusRow[];
    allLanes: LaneStatusRow[];
    totals: RollupTotals;
    capChecks: CapCheck[];
    evidenceMismatches: LaneStatusRow[];
    degraded: boolean;
    degradedReason?: string;
}
export interface CrossLaneRollup {
    mode: "cross";
    lanes: LaneStatusRow[];
    missing: string[];
    distinctFeatures: string[];
    perLaneCaps: {
        lane: string;
        activeFeature: string | null;
        checks: CapCheck[];
    }[];
    combined: RollupTotals;
    evidenceMismatches: LaneStatusRow[];
    degraded: boolean;
    degradedReason?: string;
}
export declare const TOKEN_NOT_DERIVABLE_NOTE = "ticket token not derivable \u2014 comparing completed_tasks only";
export declare function featureTicketToken(activeFeature: string | null): string | null;
export declare function idCarriesTicketToken(id: string, token: string): boolean;
export declare function checkLaneEvidence(workspacePath: string, activeFeature: string | null, completedTasks: string[], lane?: string): LaneEvidenceCheck;
export declare const LANE_TO_INTEGRATOR_FILE = "to-integrator.md";
export declare function parseMailboxHeaders(text: string): Record<string, string>[];
export declare function isCutPrereviewMessage(headers: Record<string, string>): boolean;
export interface CutPrereviewInput {
    workspacePath: string;
    lane: string;
    activeFeature: string | null;
    readable: boolean;
    mailboxRoot: string;
}
export declare function checkCutPrereview(input: CutPrereviewInput): CutPrereviewCheck;
export declare function computeLaneStatus(opts?: ComputeLaneStatusOptions): LaneStatusReport;
export declare function rollupSameFeature(report: LaneStatusReport, featureId: string): SameFeatureRollup;
export declare function laneMatchesName(row: LaneStatusRow, name: string): boolean;
export declare function rollupAcrossLanes(report: LaneStatusReport, selection: {
    all: true;
} | {
    lanes: string[];
}): CrossLaneRollup;
export declare function renderLaneStatus(report: LaneStatusReport): string;
export declare function renderSameFeatureRollup(r: SameFeatureRollup): string;
export declare const CROSS_FEATURE_BANNER: readonly ["CROSS-FEATURE ROLL-UP — the lanes below carry their own (possibly different) active_feature values; the sum spans features.", "Caps are evaluated PER LANE — never a shared cap across differing features.", "The combined total is informational only; it is not compared against any cap."];
export declare function renderCrossLaneRollup(r: CrossLaneRollup): string;
export declare const LANE_STATUS_USAGE: string;
export interface LaneStatusArgs {
    mode: "status" | "rollup" | "cross" | "watch";
    featureId?: string;
    lanes?: string[];
    all?: boolean;
    baseRef?: string;
    repoRoot?: string;
    json: boolean;
    watch?: boolean;
    intervalSeconds?: number;
    deadlineMinutes?: number;
    baseline?: string;
    mailboxRoot?: string;
}
export declare function parseLaneStatusArgs(argv: string[]): LaneStatusArgs;
export declare function runLaneStatusCli(argv: string[], opts?: Omit<ComputeLaneStatusOptions, "repoRoot" | "baseRef">): {
    output: string;
    exitCode: number;
    stream: "stdout" | "stderr";
};
export declare const WATCH_DEFAULT_DEADLINE_MINUTES = 29;
export declare const WATCH_DEFAULT_INTERVAL_SECONDS = 30;
export declare const WATCH_EXIT_ERROR = 1;
export declare const WATCH_EXIT_EXPIRED = 3;
export declare const WATCH_EXIT_USAGE = 64;
export declare const WATCH_FINGERPRINT_LENGTH = 12;
export declare const WATCH_STATE_KEYS: readonly ["feature", "status", "last_agent", "next_role", "hop", "review_round"];
export declare const WATCH_PREREVIEW_KEY = "cut_prereview";
export declare const WATCH_GONE_STATE = "gone";
export interface LaneWatchState {
    lane: string;
    workspacePath: string;
    readable: boolean;
    reason?: string;
    fields: [string, string][];
}
export interface LaneWatchIo {
    out: (line: string) => void;
    err: (line: string) => void;
    now: () => number;
    sleep: (ms: number) => Promise<void>;
}
export interface LaneWatchOptions {
    laneListProvider?: LaneListProvider;
    handoffReader?: (workspacePath: string) => HandoffState | null;
    io?: Partial<LaneWatchIo>;
}
export declare function formatWatchState(s: LaneWatchState | null): string;
export declare function watchFingerprint(stateLine: string): string;
export declare function diffWatchState(prev: LaneWatchState, next: LaneWatchState): string[];
export declare function readLaneWatchState(key: string, info: LaneInfo, readHandoff: (workspacePath: string) => HandoffState | null, mailboxRoot?: string): LaneWatchState;
export declare function parseWatchBaseline(value: string | undefined, keys: readonly string[], opts?: {
    unknownIsGone?: boolean;
}): Map<string, string>;
export interface WatchRearmArgs {
    lanes?: string[];
    intervalSeconds: number;
    deadlineMinutes: number;
    mailboxRoot?: string;
    repoRoot?: string;
}
export declare function formatWatchRearmCommand(lastRead: [string, string][], a: WatchRearmArgs): string;
export declare function runLaneWatch(argv: string[], opts?: LaneWatchOptions): Promise<number>;
//# sourceMappingURL=lane-status.d.ts.map