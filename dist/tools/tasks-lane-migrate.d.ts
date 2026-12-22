export declare const SECTION_HEADING_RE: RegExp;
export declare class TasksLedgerAbsentError extends Error {
    readonly code = "TASKS_LEDGER_ABSENT";
    constructor(lane: string, lanePath: string, legacyPath: string, reason: string);
}
export declare class TasksMigrationBusyError extends Error {
    readonly code = "TASKS_MIGRATION_BUSY";
    constructor(lockPath: string);
}
export declare function primaryIndexReceiptSha(body: string): string;
export declare function isLanePathIgnored(workspacePath: string, lanePath: string): boolean;
export declare function resolveTasksLedgerPath(workspacePath: string, laneTasksPath: string): string;
export declare function tasksLaneAdvisory(workspacePath: string): string | null;
export declare function ensureTasksMigratedLocked(workspacePath: string, laneTasksPath: string): boolean;
export declare function ensureTasksMigrated(workspacePath: string): boolean;
//# sourceMappingURL=tasks-lane-migrate.d.ts.map