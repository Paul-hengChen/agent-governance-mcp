export interface FlatToLaneResult {
    lane: string;
    moved: string[];
    skipped: string[];
    merged: string[];
    alreadyMigrated: boolean;
}
export interface FlatToLaneOptions {
    lane?: string;
    allowMissingRequired?: boolean;
}
export declare function migrateFlatToLaneLocked(workspacePath: string, opts?: FlatToLaneOptions): FlatToLaneResult;
export declare function hasFlatLaneFiles(workspacePath: string): boolean;
export declare function migrateFlatToLane(workspacePath: string, opts?: FlatToLaneOptions): Promise<FlatToLaneResult>;
//# sourceMappingURL=lane-migrate.d.ts.map