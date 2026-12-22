export interface LaneFileEntry {
    readonly key: string;
    readonly filename: string;
    readonly required: boolean;
    readonly noFlatCounterpart?: true;
}
export declare const LANE_FILES: readonly [{
    readonly key: "handoff";
    readonly filename: "handoff.md";
    readonly required: true;
}, {
    readonly key: "telemetry";
    readonly filename: "telemetry.jsonl";
    readonly required: false;
}, {
    readonly key: "metrics";
    readonly filename: "metrics.jsonl";
    readonly required: false;
}, {
    readonly key: "usage";
    readonly filename: "usage.jsonl";
    readonly required: false;
}, {
    readonly key: "dispatch";
    readonly filename: "dispatch.jsonl";
    readonly required: false;
}, {
    readonly key: "pendingTickets";
    readonly filename: "pending-tickets.md";
    readonly required: false;
}, {
    readonly key: "tasks";
    readonly filename: "tasks.md";
    readonly required: false;
    readonly noFlatCounterpart: true;
}, {
    readonly key: "baseSha";
    readonly filename: "base-sha";
    readonly required: false;
}, {
    readonly key: "knowledgeSeed";
    readonly filename: "knowledge-seed.json";
    readonly required: false;
    readonly noFlatCounterpart: true;
}];
export type LaneFileKey = (typeof LANE_FILES)[number]["key"];
export interface LanePaths {
    handoffPath: string;
    telemetryPath: string;
    metricsPath: string;
    usagePath: string;
    dispatchLogPath: string;
    pendingTicketsPath: string;
    tasksPath: string;
    baseShaPath: string;
    knowledgeSeedPath: string;
}
export declare function laneFile(key: LaneFileKey): LaneFileEntry;
export declare const HANDOFF_LOCK_FILENAME = ".handoff.lock";
export declare const LEGACY_LANE = "_legacy";
export declare const PRIMARY_LANE = "_primary";
export declare function resolveLaneName(activeFeature: string | undefined): string;
export declare function isSafeLaneName(lane: unknown): lane is string;
export declare function resolveLaneDir(workspacePath: string, lane: string): string;
export declare function resolveHistoryBucket(now?: Date): string;
export declare function resolveHistoryLaneDir(workspacePath: string, bucket: string, lane: string): string;
export declare function hasHistoryLedger(workspacePath: string, lane: string, filename: string): boolean;
export declare function resolveLanePaths(workspacePath: string, lane: string): LanePaths;
export declare function resolveLaneLockPath(workspacePath: string, lane: string): string;
export declare function resolveCurrentLane(workspacePath: string): string;
export declare function resolveCurrentLanePaths(workspacePath: string): LanePaths;
export declare function resolveFlatLanePaths(workspacePath: string): LanePaths;
export declare function isBytePrefix(candidate: Buffer, authority: Buffer): boolean;
export declare const NON_LANE_DIRS: ReadonlySet<string>;
export declare const HISTORY_BUCKET_RE: RegExp;
export type LaneSidecarSourceKind = "live" | "history" | "flat";
export interface LaneSidecarSource {
    path: string;
    kind: LaneSidecarSourceKind;
    lane: string | null;
    bytes: Buffer;
}
export interface SkippedLaneSidecarSource {
    path: string;
    kind: "history" | "flat";
    lane: string | null;
    authorityPath: string;
}
export interface LaneSidecarSources {
    sources: LaneSidecarSource[];
    skipped: SkippedLaneSidecarSource[];
}
export declare function enumerateLaneSidecarSources(workspacePath: string, key: LaneFileKey): LaneSidecarSources;
//# sourceMappingURL=lane-paths.d.ts.map