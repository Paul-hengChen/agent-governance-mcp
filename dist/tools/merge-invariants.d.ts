export declare const MERGE_INVARIANTS_EXIT: {
    readonly PASS: 0;
    readonly FAIL: 1;
    readonly NOT_A_MERGE_COMMIT: 2;
    readonly NO_MERGE_BASE: 3;
    readonly USAGE_ERROR: 4;
};
export type MergeInvariantsCode = keyof typeof MERGE_INVARIANTS_EXIT;
export declare const MERGE_INVARIANTS_USAGE: string;
export type RowState = " " | "x" | "-";
export declare const SIDECAR_KINDS: readonly ["dispatch", "telemetry", "metrics", "usage"];
export type SidecarKind = (typeof SIDECAR_KINDS)[number];
export interface TaskRow {
    taskId: string;
    state: RowState;
    file: string;
    section: string | null;
}
export interface ManifestEntry {
    done: number;
    voided: number;
}
export interface LedgerSnapshot {
    file: string;
    rows: TaskRow[];
    manifest: Map<string, ManifestEntry> | null;
}
export interface SidecarCount {
    kind: SidecarKind;
    lane: string | null;
    records: number;
    paths: string[];
}
export interface CommitSnapshot {
    label: string;
    sha: string;
    ledgers: Map<string, LedgerSnapshot>;
    rowsById: Map<string, TaskRow[]>;
    sidecars: Map<string, SidecarCount>;
}
export declare class MergeInvariantsUsageError extends Error {
}
export declare function isLedgerPath(p: string): boolean;
export interface SidecarPathInfo {
    kind: SidecarKind;
    lane: string | null;
    source: "flat" | "live" | "history";
}
export declare function classifySidecarPath(p: string): SidecarPathInfo | null;
export declare function sidecarKey(kind: SidecarKind, lane: string | null): string;
export declare function parseLedger(file: string, content: string, taskRegex: RegExp): LedgerSnapshot;
export declare function readCommitSnapshot(repoRoot: string, sha: string, label: string, taskRegex: RegExp, blobCache?: Map<string, Buffer>): CommitSnapshot;
export declare const HISTORY_COMMIT_CAP = 256;
export type HistoryFallbackReason = "shallow" | "unreadable" | "cap" | "unreconciled";
export interface HistoryRequest {
    parent: CommitSnapshot;
    file: string;
    sections: string[];
}
export interface SectionHistory {
    parent: string;
    parentSha: string;
    file: string;
    section: string;
    summarized: Map<string, RowState> | null;
    fallback: {
        reason: HistoryFallbackReason;
        detail: string;
    } | null;
}
export interface HistoryFallback {
    parent: string;
    parentSha: string;
    file: string;
    section: string;
    reason: HistoryFallbackReason;
    detail: string;
}
export declare function compactionHistoryRequests(p1: CommitSnapshot, p2: CommitSnapshot, _base: CommitSnapshot, merge: CommitSnapshot): HistoryRequest[];
export declare function historyFallbackAll(req: HistoryRequest, reason: HistoryFallbackReason, detail: string): SectionHistory[];
export declare function historyErrorDetail(err: unknown, subcommand: string): string;
export declare function gitVersionAllowsNoLazyFetch(versionText: string): boolean;
export declare function probeHistoryReadable(repoRoot: string): {
    reason: "shallow" | "unreadable";
    detail: string;
} | null;
export declare function readCompactionHistory(repoRoot: string, baseSha: string, req: HistoryRequest, blobCache: Map<string, Buffer>, opts: {
    cap: number;
    shallow: boolean;
    taskRegex: RegExp;
}): SectionHistory[];
export interface ParentRowRef extends TaskRow {
    parent: string;
    parentSha: string;
}
export interface MissingRow {
    taskId: string;
    foundAt: ParentRowRef[];
    checkedAtMerge: string[];
    reasons: string[];
}
export interface LostCompletion {
    taskId: string;
    doneAt: ParentRowRef[];
    atMerge: TaskRow[];
}
export interface CompactedRow {
    taskId: string;
    occurrences: ParentRowRef[];
}
export interface SidecarShortfall {
    kind: SidecarKind;
    lane: string | null;
    merge: number;
    parent1: number;
    parent2: number;
    base: number;
    expectedMin: number;
}
export interface MergeInvariantsFindings {
    rowsChecked: number;
    missing: MissingRow[];
    lostCompletions: LostCompletion[];
    compacted: CompactedRow[];
    sidecarsChecked: number;
    sidecarShortfalls: SidecarShortfall[];
    historyFallbacks: HistoryFallback[];
}
export declare function evaluateMergeInvariants(p1: CommitSnapshot, p2: CommitSnapshot, base: CommitSnapshot, merge: CommitSnapshot, history?: SectionHistory[]): MergeInvariantsFindings;
export declare function renderMergeInvariantsReport(shas: {
    merge: string;
    parent1: string;
    parent2: string;
    base: string;
}, f: MergeInvariantsFindings): string;
export interface MergeInvariantsResult {
    code: MergeInvariantsCode;
    exitCode: (typeof MERGE_INVARIANTS_EXIT)[MergeInvariantsCode];
    report: string;
    findings?: MergeInvariantsFindings;
}
export declare function runMergeInvariants(ref?: string, repoRoot?: string, opts?: {
    historyCommitCap?: number;
}): MergeInvariantsResult;
export declare function runMergeInvariantsCli(argv: string[], cwd: string): MergeInvariantsResult;
//# sourceMappingURL=merge-invariants.d.ts.map