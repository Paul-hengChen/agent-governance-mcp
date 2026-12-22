import type { LaneListResult } from "./feature-rollup.js";
export interface LaneFeatureHistory {
    featureHistory: string[] | null;
}
export declare function getLaneFeatureHistory(workspacePath: string): LaneFeatureHistory;
export declare function laneRegistryList(repoRoot: string): LaneListResult;
export interface LaneRegistryAdvisoryLane {
    workspace_path: string;
    active_feature: string | null;
    status: string | null;
    last_agent: string | null;
}
export interface LaneRegistryAdvisory {
    lanes: LaneRegistryAdvisoryLane[];
    degraded: boolean;
    degraded_reason?: string;
}
export declare function getLaneRegistrySummary(repoRoot: string, opts?: {
    timeoutMs?: number;
}): LaneRegistryAdvisory | null;
//# sourceMappingURL=lane-registry.d.ts.map