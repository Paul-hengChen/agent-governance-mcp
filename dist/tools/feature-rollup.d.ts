export interface LaneInfo {
    workspacePath: string;
    branch: string | null;
    activeFeature: string | null;
    status: string | null;
    hopCount: number | null;
    lastAgent: string | null;
    lastUpdated: string | null;
    readable: boolean;
    error?: string;
    completedTasks?: string[] | null;
    featureHistory?: string[] | null;
}
export interface LaneListResult {
    source: "lane-registry" | "local-fallback";
    lanes: LaneInfo[];
    degraded: boolean;
    degradedReason?: string;
}
export type LaneListProvider = (repoRoot: string) => LaneListResult;
export declare function localFallbackLaneList(repoRoot: string, opts?: {
    timeoutMs?: number;
}): LaneListResult;
export interface RollupReportLane {
    workspacePath: string;
    activeFeature: string | null;
    ticketsCompleted: string[];
    status: string | null;
    hopCount: number | null;
    readable: boolean;
    featureHistory?: string[] | null;
}
export interface RollupReport {
    featureId: string;
    lanes: RollupReportLane[];
    totals: {
        hopCount: number;
        ticketCount: number;
    };
    capComparison: {
        hopCap: number;
        totalHop: number;
        overCapBy: number;
        anySingleLaneReportsOverCap: boolean;
    };
    degraded: boolean;
    degradedReason?: string;
}
export declare function computeFeatureRollup(featureId: string, opts?: {
    repoRoot?: string;
    laneListProvider?: LaneListProvider;
}): RollupReport;
export declare function renderRollupReport(report: RollupReport): string;
//# sourceMappingURL=feature-rollup.d.ts.map