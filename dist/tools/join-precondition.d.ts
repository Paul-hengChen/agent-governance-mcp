export interface LaneAncestryResult {
    branch: string;
    isAncestor: boolean;
    error?: string;
}
export declare function checkLaneAncestry(branches: string[], repoRoot: string, ref: string): LaneAncestryResult[];
export interface LaneIdentityMismatch {
    declaredFeatureIds: string[];
    actual: string;
}
export interface LaneIdentityCheckResult {
    compared: boolean;
    reason?: string;
    mismatches: LaneIdentityMismatch[];
}
export declare function checkDeclaredVsActualLaneIdentity(repoRoot: string): LaneIdentityCheckResult;
export declare function renderJoinPreconditionReport(ancestry: LaneAncestryResult[], identity: LaneIdentityCheckResult): string;
//# sourceMappingURL=join-precondition.d.ts.map