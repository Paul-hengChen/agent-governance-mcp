export declare const SECTION_HEADING_RE: RegExp;
/**
 * The lane ledger is absent but the legacy file proves one must exist — a
 * `_primary` v2+ index, `tasks_moved` markers for this feat lane, or a
 * newer-server schema. Thrown instead of reporting an empty task list. `.code` stays outside the error-code-contract harvest.
 */
export declare class TasksLedgerAbsentError extends Error {
    readonly code = "TASKS_LEDGER_ABSENT";
    constructor(lane: string, lanePath: string, legacyPath: string, reason: string);
}
export declare class TasksMigrationBusyError extends Error {
    readonly code = "TASKS_MIGRATION_BUSY";
    constructor(lockPath: string);
}
export declare function primaryIndexReceiptSha(body: string): string;
/**
 * true iff `git check-ignore -q <lanePath>` exits 0 in `workspacePath`
 * (read-only; stderr suppressed, the tools/feature-rollup.ts precedent).
 * Exit 1, no `.git`, no git binary, exit 128 or any error: NOT ignored.
 */
export declare function isLanePathIgnored(workspacePath: string, lanePath: string): boolean;
/**
 * The file tw_* reads and writes as the task ledger (every tools/tasks-file.ts
 * reader and writer resolves through here): the lane ledger, except in a
 * workspace whose absent lane path is git-ignored. There the legacy file stays
 * the ledger (E125a option A). For a feat lane in a linked git worktree a
 * git-tracked legacy file never counts, so lane rows are never written into
 * (and committed with) a team's tracked TODO.md or tasks.md (E388); with no
 * other legacy file that lane still gets its lane ledger, so `agc feature
 * finish` harvests it with `.current/<lane>/` (E383). Anywhere else (a primary
 * checkout, or the `_primary` lane) it is the first taskPaths candidate.
 */
export declare function resolveTasksLedgerPath(workspacePath: string, laneTasksPath: string): string;
/** The one-line option-A advisory (Copy `tasks.ignored-lane-advisory`), or null. */
export declare function tasksLaneAdvisory(workspacePath: string): string | null;
/**
 * CORE: the caller MUST hold `${laneTasksPath}.lock`, where `laneTasksPath` is
 * `resolveCurrentLanePaths(ws).tasksPath` resolved ONCE by the caller, so the
 * lock held and the ledger written never diverge (spec AC1 routes every caller
 * through resolveCurrentLanePaths). Takes only the inner legacy-file lock.
 * True iff THIS call migrated; false on an existing ledger, no legacy file, a
 * git-ignored lane path or nothing to move. Throws TasksLedgerAbsentError and
 * TasksMigrationBusyError.
 */
export declare function ensureTasksMigratedLocked(workspacePath: string, laneTasksPath: string): boolean;
/**
 * Self-acquiring wrapper for callers holding NO lock (parseTasksFromFile,
 * getNextTaskFromFile). Steady state (lane ledger present, nothing to
 * migrate, or an ignored lane path) touches no lock. Otherwise takes the
 * lane's tasks lock, then delegates to ensureTasksMigratedLocked. Returns
 * true iff this call migrated. Throws TasksLedgerAbsentError (AC6b) and
 * TasksMigrationBusyError (D14) — callers let both propagate.
 */
export declare function ensureTasksMigrated(workspacePath: string): boolean;
//# sourceMappingURL=tasks-lane-migrate.d.ts.map