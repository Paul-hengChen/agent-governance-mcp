import type Database from "better-sqlite3";
import { CURRENT_VERSIONS } from "./versions.js";

interface SqliteMigrationStep {
  readonly from: number;
  readonly to: number;
  up(db: Database.Database): void;
}

const STEPS: readonly SqliteMigrationStep[] = [
  {
    from: 0,
    to: 1,
    up: () => {
    },
  },
  {
    from: 1,
    to: 2,
    up: (db) => {
      const cols = db.prepare("PRAGMA table_info(handoff_state)").all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === "review_round")) {
        db.exec("ALTER TABLE handoff_state ADD COLUMN review_round INTEGER NOT NULL DEFAULT 0");
      }
      db.exec(`CREATE TABLE IF NOT EXISTS code_review_reports (
        workspace_path TEXT NOT NULL,
        task_id        TEXT NOT NULL,
        verdict        TEXT NOT NULL CHECK (verdict IN ('APPROVED', 'CHANGES_REQUESTED')),
        reviewer       TEXT NOT NULL,
        notes          TEXT NOT NULL,
        created_at     TEXT NOT NULL,
        PRIMARY KEY (workspace_path, task_id, created_at)
      )`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_code_review_reports_ws_task
        ON code_review_reports (workspace_path, task_id, verdict)`);
    },
  },
];

export interface SqliteMigrationResult {
  readonly fromVersion: number;
  readonly toVersion: number;
  readonly applied: number[];
}

export function runSqliteMigrations(db: Database.Database): SqliteMigrationResult {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_meta (
    kind    TEXT NOT NULL PRIMARY KEY,
    version INTEGER NOT NULL
  )`);

  const selectVersion = db.prepare<[string]>(
    "SELECT version FROM schema_meta WHERE kind = ?",
  );
  const row = selectVersion.get("sqlite") as { version: number } | undefined;
  const current = row?.version ?? 0;
  const target = CURRENT_VERSIONS.sqlite;

  if (current > target) {
    throw new Error(
      `⛔ schema-versioning: sqlite on-disk version ${current} > server max ${target}. ` +
        `This database was written by a newer server. Upgrade the server or migrate manually.`,
    );
  }

  const upsertVersion = db.prepare<[string, number]>(
    "INSERT INTO schema_meta (kind, version) VALUES (?, ?) " +
      "ON CONFLICT(kind) DO UPDATE SET version = excluded.version",
  );

  if (current === target) {
    upsertVersion.run("sqlite", target);
    return { fromVersion: current, toVersion: target, applied: [] };
  }

  const applied: number[] = [];
  for (let v = current; v < target; v++) {
    const step = STEPS.find((s) => s.from === v);
    if (!step) {
      throw new Error(
        `⛔ schema-versioning: missing migration step sqlite v${v}→v${v + 1}. ` +
          `Add an entry to schema/migrations-sqlite.ts before bumping CURRENT_VERSIONS.sqlite.`,
      );
    }
    db.transaction(() => {
      step.up(db);
      upsertVersion.run("sqlite", step.to);
    })();
    applied.push(step.to);
  }
  return { fromVersion: current, toVersion: target, applied };
}

void CURRENT_VERSIONS.sqlite;
