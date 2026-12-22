import type Database from "better-sqlite3";
export interface SqliteMigrationResult {
    readonly fromVersion: number;
    readonly toVersion: number;
    readonly applied: number[];
}
export declare function runSqliteMigrations(db: Database.Database): SqliteMigrationResult;
//# sourceMappingURL=migrations-sqlite.d.ts.map