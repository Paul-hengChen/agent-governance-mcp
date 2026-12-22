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
/**
 * Lock-free core of the flat->lane migration. The caller MUST already hold
 * `withFileLock(resolveLaneLockPath(workspacePath, lane))` and pass that lane
 * as `opts.lane` (absent, it defaults to resolveCurrentLane); calling the
 * public wrapper instead self-deadlocks. Moves the present flat LANE_FILES
 * entries into `.current/<lane>/`, handoff.md last.
 * Refusal and resume rules: specs/e260b-rationale.md (tools/lane-migrate.ts).
 */
export declare function migrateFlatToLaneLocked(workspacePath: string, opts?: FlatToLaneOptions): FlatToLaneResult;
/**
 * Own-workspace migration trigger: true iff ANY LANE_FILES entry (handoff.md
 * or a sidecar) still exists as a file at the flat `<ws>/.current/<filename>`.
 * Read-only. Shared by tools/handoff-parse.ts (readHandoffState) and
 * tools/handoff-write.ts (writeHandoffStateCore) so both entry points use the
 * same predicate before calling migrateFlatToLaneLocked on
 * resolveCurrentLane's lane. (E123)
 */
export declare function hasFlatLaneFiles(workspacePath: string): boolean;
/**
 * Public, lock-acquiring wrapper around migrateFlatToLaneLocked, for callers
 * that do not hold the lane lock. The synchronous read path does not use it:
 * migrateOwnWorkspaceIfFlat in tools/handoff-parse.ts calls the lock-free core
 * directly. `lane` defaults to resolveCurrentLane(ws), i.e. "_primary" off a
 * feat branch. Creates the lane dir to host the lock and removes it again if
 * the run is refused and the dir is still empty.
 */
export declare function migrateFlatToLane(workspacePath: string, opts?: FlatToLaneOptions): Promise<FlatToLaneResult>;
//# sourceMappingURL=lane-migrate.d.ts.map