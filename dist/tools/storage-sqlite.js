import * as fs from "node:fs";
import Database from "better-sqlite3";
import { markStateRead, snapshotExtra, verifyExtra, } from "../guards/session.js";
import { cosineSim, embedText, DEFAULT_EMBEDDING_MODEL, } from "./rag.js";
import { runSqliteMigrations } from "../schema/migrations-sqlite.js";
import { voidRefusalMessage } from "./tasks-file.js";
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
const SCHEMA = `
CREATE TABLE IF NOT EXISTS handoff_state (
  workspace_path  TEXT PRIMARY KEY,
  active_feature  TEXT NOT NULL,
  status          TEXT NOT NULL,
  last_updated    TEXT NOT NULL,
  blocking_reason TEXT,
  last_agent      TEXT,
  completed       TEXT NOT NULL DEFAULT '[]',
  pending         TEXT NOT NULL DEFAULT '[]',
  qa_round        INTEGER NOT NULL DEFAULT 0,
  prd_path        TEXT,
  review_round    INTEGER NOT NULL DEFAULT 0,
  visual_round    INTEGER NOT NULL DEFAULT 0,
  hop_count       INTEGER NOT NULL DEFAULT 0,
  scope_decision      TEXT,
  scope_decision_why  TEXT
);

CREATE TABLE IF NOT EXISTS tasks (
  workspace_path  TEXT NOT NULL,
  task_id         TEXT NOT NULL,
  section         TEXT NOT NULL DEFAULT 'Active',
  description     TEXT NOT NULL,
  completed       INTEGER NOT NULL DEFAULT 0,
  note            TEXT,
  reverted_reason TEXT,
  sort_order      INTEGER NOT NULL,
  PRIMARY KEY (workspace_path, task_id)
);

CREATE INDEX IF NOT EXISTS idx_tasks_workspace_order
  ON tasks (workspace_path, sort_order);

CREATE TABLE IF NOT EXISTS reports (
  workspace_path TEXT NOT NULL,
  task_id        TEXT NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('PASS', 'FAIL')),
  reviewer       TEXT NOT NULL,
  notes          TEXT NOT NULL,
  created_at     TEXT NOT NULL,
  PRIMARY KEY (workspace_path, task_id, created_at)
);

CREATE INDEX IF NOT EXISTS idx_reports_ws_task
  ON reports (workspace_path, task_id, status);

CREATE TABLE IF NOT EXISTS code_review_reports (
  workspace_path TEXT NOT NULL,
  task_id        TEXT NOT NULL,
  verdict        TEXT NOT NULL CHECK (verdict IN ('APPROVED', 'CHANGES_REQUESTED')),
  reviewer       TEXT NOT NULL,
  notes          TEXT NOT NULL,
  created_at     TEXT NOT NULL,
  PRIMARY KEY (workspace_path, task_id, created_at)
);

CREATE INDEX IF NOT EXISTS idx_code_review_reports_ws_task
  ON code_review_reports (workspace_path, task_id, verdict);

-- E120 SQLite parity: voidTask below DELETEs the tasks row (see the comment
-- on voidTaskStmt for why that's still the right semantics for
-- listTasks/getNextTask/tw_detect_drift/tw_sync visibility), which means no
-- tombstone survives the DELETE for addTask's duplicate-id check to refuse
-- against — unlike file mode, where the voided "- [-] <id>" marker line
-- stays on disk. This table is that tombstone: purely additive (no
-- historical rows to migrate, same posture as reports/code_review_reports
-- above), row per (workspace_path, task_id) that outlives the tasks-table
-- DELETE and lets addTask refuse a re-cut of a voided id, closing the same
-- defect file mode closes via voidedPattern in addTaskInFile.
CREATE TABLE IF NOT EXISTS voided_tasks (
  workspace_path TEXT NOT NULL,
  task_id        TEXT NOT NULL,
  reason         TEXT NOT NULL,
  voided_at      TEXT NOT NULL,
  PRIMARY KEY (workspace_path, task_id)
);

CREATE TABLE IF NOT EXISTS prd_chunks (
  workspace_path   TEXT NOT NULL,
  chunk_id         TEXT NOT NULL,
  section          TEXT NOT NULL,
  text             TEXT NOT NULL,
  embedding        TEXT NOT NULL,
  prd_path         TEXT NOT NULL,
  prd_mtime        INTEGER NOT NULL,
  chunker_version  TEXT NOT NULL,
  embedding_model  TEXT NOT NULL,
  PRIMARY KEY (workspace_path, chunk_id)
);
`;
const SNAPSHOT_KEY = "sqlite:handoff.last_updated";
export class SqliteHandoffStorage {
    db;
    selectStmt;
    selectLastUpdatedStmt;
    upsertStmt;
    txUpsert;
    listTasksStmt;
    maxSortStmt;
    insertTaskStmt;
    selectTaskStmt;
    completeTaskStmt;
    rollbackTaskStmt;
    voidTaskStmt;
    insertVoidedTombstoneStmt;
    selectVoidedTombstoneStmt;
    txVoidTask;
    insertReportStmt;
    deleteReportStmt;
    selectReportsByTaskStmt;
    insertCodeReviewStmt;
    selectCodeReviewByTaskStmt;
    deleteChunksStmt;
    insertChunkStmt;
    listChunksStmt;
    getChunkMetaStmt;
    listChunkWorkspacesStmt;
    _tombstoneSwept = false;
    constructor(dbPath) {
        this.db = new Database(dbPath);
        this.db.pragma("journal_mode = WAL");
        this.db.pragma("synchronous = NORMAL");
        this.db.pragma("foreign_keys = ON");
        this.db.exec(SCHEMA);
        const addColumnIfMissing = (sql) => {
            try {
                this.db.exec(sql);
            }
            catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                if (!/duplicate column name/i.test(msg))
                    throw err;
            }
        };
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN qa_round INTEGER NOT NULL DEFAULT 0");
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN prd_path TEXT");
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN review_round INTEGER NOT NULL DEFAULT 0");
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN visual_round INTEGER NOT NULL DEFAULT 0");
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN hop_count INTEGER NOT NULL DEFAULT 0");
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN scope_decision TEXT");
        addColumnIfMissing("ALTER TABLE handoff_state ADD COLUMN scope_decision_why TEXT");
        runSqliteMigrations(this.db);
        this.selectStmt = this.db.prepare("SELECT * FROM handoff_state WHERE workspace_path = ?");
        this.selectLastUpdatedStmt = this.db.prepare("SELECT last_updated FROM handoff_state WHERE workspace_path = ?");
        this.upsertStmt = this.db.prepare(`INSERT OR REPLACE INTO handoff_state
        (workspace_path, active_feature, status, last_updated, blocking_reason, last_agent, completed, pending, prd_path, review_round, hop_count, scope_decision, scope_decision_why)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        this.txUpsert = this.db.transaction((workspacePath, activeFeature, status, now, blockingReason, lastAgent, completed, pending, prdPath, reviewRound, hopCount, scopeDecision, scopeDecisionWhy, expectedLastUpdated) => {
            const row = this.selectLastUpdatedStmt.get(workspacePath);
            const actual = row?.last_updated ?? null;
            if (actual !== expectedLastUpdated) {
                throw new Error(`⛔ STATE DRIFT: handoff row changed between freshness check and write ` +
                    `(expected last_updated=${expectedLastUpdated}, actual=${actual}). Retry after tw_get_state.`);
            }
            this.upsertStmt.run(workspacePath, activeFeature, status, now, blockingReason, lastAgent, completed, pending, prdPath, reviewRound, hopCount, scopeDecision, scopeDecisionWhy);
        });
        this.listTasksStmt = this.db.prepare(`SELECT task_id, description, section, completed, note, reverted_reason, sort_order
       FROM tasks WHERE workspace_path = ? ORDER BY sort_order ASC`);
        this.maxSortStmt = this.db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM tasks WHERE workspace_path = ?");
        this.insertTaskStmt = this.db.prepare(`INSERT INTO tasks (workspace_path, task_id, section, description, sort_order)
       VALUES (?, ?, ?, ?, ?)`);
        this.selectTaskStmt = this.db.prepare("SELECT * FROM tasks WHERE workspace_path = ? AND task_id = ?");
        this.completeTaskStmt = this.db.prepare(`UPDATE tasks SET completed = 1, note = ?, reverted_reason = NULL
       WHERE workspace_path = ? AND task_id = ? AND completed = 0`);
        this.rollbackTaskStmt = this.db.prepare(`UPDATE tasks SET completed = 0, reverted_reason = ?, note = NULL
       WHERE workspace_path = ? AND task_id = ? AND completed = 1`);
        this.voidTaskStmt = this.db.prepare(`DELETE FROM tasks WHERE workspace_path = ? AND task_id = ? AND completed = 0`);
        this.insertVoidedTombstoneStmt = this.db.prepare(`INSERT OR REPLACE INTO voided_tasks (workspace_path, task_id, reason, voided_at)
       VALUES (?, ?, ?, ?)`);
        this.selectVoidedTombstoneStmt = this.db.prepare("SELECT task_id FROM voided_tasks WHERE workspace_path = ? AND task_id = ?");
        this.txVoidTask = this.db.transaction((workspacePath, taskId, reason, voidedAt) => {
            const info = this.voidTaskStmt.run(workspacePath, taskId);
            if (info.changes === 0)
                return info;
            this.insertVoidedTombstoneStmt.run(workspacePath, taskId, reason, voidedAt);
            return info;
        });
        this.insertReportStmt = this.db.prepare(`INSERT INTO reports (workspace_path, task_id, status, reviewer, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`);
        this.deleteReportStmt = this.db.prepare(`DELETE FROM reports
       WHERE workspace_path = ? AND task_id = ? AND created_at = ?
         AND status = ? AND reviewer = ? AND notes = ?`);
        this.selectReportsByTaskStmt = this.db.prepare(`SELECT DISTINCT task_id FROM reports
       WHERE workspace_path = ? AND status = 'PASS' AND task_id IN (SELECT value FROM json_each(?))`);
        this.insertCodeReviewStmt = this.db.prepare(`INSERT INTO code_review_reports (workspace_path, task_id, verdict, reviewer, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`);
        this.selectCodeReviewByTaskStmt = this.db.prepare(`SELECT DISTINCT task_id FROM code_review_reports
       WHERE workspace_path = ? AND verdict = 'APPROVED' AND task_id IN (SELECT value FROM json_each(?))`);
        this.deleteChunksStmt = this.db.prepare("DELETE FROM prd_chunks WHERE workspace_path = ?");
        this.insertChunkStmt = this.db.prepare(`INSERT OR REPLACE INTO prd_chunks
         (workspace_path, chunk_id, section, text, embedding, prd_path, prd_mtime, chunker_version, embedding_model)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        this.listChunksStmt = this.db.prepare("SELECT chunk_id, section, text, embedding, prd_path, prd_mtime, chunker_version, embedding_model FROM prd_chunks WHERE workspace_path = ?");
        this.getChunkMetaStmt = this.db.prepare("SELECT prd_mtime, chunker_version, embedding_model FROM prd_chunks WHERE workspace_path = ? LIMIT 1");
        this.listChunkWorkspacesStmt = this.db.prepare("SELECT DISTINCT workspace_path FROM prd_chunks");
    }
    ensureTombstoneSwept() {
        if (this._tombstoneSwept)
            return;
        this._tombstoneSwept = true;
        try {
            const rows = this.listChunkWorkspacesStmt.all();
            for (const r of rows) {
                if (!fs.existsSync(r.workspace_path)) {
                    this.deleteChunksStmt.run(r.workspace_path);
                }
            }
        }
        catch {
        }
    }
    fetchRow(workspacePath) {
        return this.selectStmt.get(workspacePath);
    }
    fetchLastUpdated(workspacePath) {
        const row = this.selectLastUpdatedStmt.get(workspacePath);
        return row?.last_updated ?? null;
    }
    parse(workspacePath) {
        const row = this.fetchRow(workspacePath);
        if (!row)
            return null;
        const reviewRoundRaw = row.review_round;
        const review_round = typeof reviewRoundRaw === "number" && Number.isFinite(reviewRoundRaw) && reviewRoundRaw >= 0
            ? Math.floor(reviewRoundRaw)
            : 0;
        const hopCountRaw = row.hop_count;
        const hop_count = typeof hopCountRaw === "number" && Number.isFinite(hopCountRaw) && hopCountRaw >= 0
            ? Math.floor(hopCountRaw)
            : 0;
        return {
            active_feature: row.active_feature,
            status: row.status,
            last_updated: row.last_updated,
            ...(row.blocking_reason ? { blocking_reason: row.blocking_reason } : {}),
            ...(row.last_agent ? { last_agent: row.last_agent } : {}),
            ...(row.prd_path ? { prd_path: row.prd_path } : {}),
            ...(row.scope_decision ? { scope_decision: row.scope_decision } : {}),
            ...(row.scope_decision_why ? { scope_decision_why: row.scope_decision_why } : {}),
            completed_tasks: JSON.parse(row.completed),
            pending_notes: JSON.parse(row.pending),
            review_round,
            hop_count,
        };
    }
    readState(workspacePath) {
        markStateRead(workspacePath);
        const state = this.parse(workspacePath);
        snapshotExtra(workspacePath, SNAPSHOT_KEY, state?.last_updated ?? null);
        if (!state) {
            return JSON.stringify({
                exists: false,
                message: "No handoff state found. Initialize by calling tw_update_state.",
            });
        }
        const LIMIT = 50;
        const truncated = state.completed_tasks.length > LIMIT;
        const view = {
            ...state,
            completed_tasks: truncated ? state.completed_tasks.slice(-LIMIT) : state.completed_tasks,
            ...(truncated && {
                completed_tasks_truncated: { showing: LIMIT, total: state.completed_tasks.length },
            }),
        };
        return JSON.stringify({ exists: true, ...view });
    }
    writeState(workspacePathOrOpts, activeFeature, status, completedTasks, pendingNotes, blockingReason, lastAgent, _qaRound, prdPath, reviewRound, _visualRound) {
        if (typeof workspacePathOrOpts === "object" && !Array.isArray(workspacePathOrOpts)) {
            return this.writeStateCore(workspacePathOrOpts);
        }
        return this.writeStateCore({
            workspacePath: workspacePathOrOpts,
            activeFeature: activeFeature,
            status: status,
            completedTasks: completedTasks ?? [],
            pendingNotes: pendingNotes ?? [],
            blockingReason,
            lastAgent,
            prdPath,
            reviewRound,
        });
    }
    writeStateCore(opts) {
        const workspacePath = opts.workspacePath;
        const scopeDecision = opts.scopeDecision;
        const scopeDecisionWhy = opts.scopeDecisionWhy;
        const hopCount = opts.hopCount;
        const blockingReason = opts.blockingReason;
        const lastAgent = opts.lastAgent;
        const prdPath = opts.prdPath;
        const reviewRound = opts.reviewRound;
        const _activeFeature = opts.activeFeature;
        const _status = opts.status;
        const _completedTasks = opts.completedTasks ?? [];
        const _pendingNotes = opts.pendingNotes ?? [];
        const currentLastUpdated = this.fetchLastUpdated(workspacePath);
        verifyExtra(workspacePath, SNAPSHOT_KEY, currentLastUpdated);
        const normalisedReviewRound = Number.isFinite(reviewRound) && reviewRound >= 0
            ? Math.floor(reviewRound)
            : 0;
        const normalisedHopCount = Number.isFinite(hopCount) && hopCount >= 0
            ? Math.floor(hopCount)
            : 0;
        let effectivePrdPath = prdPath ?? null;
        let effectiveScopeDecision = scopeDecision ?? null;
        let effectiveScopeDecisionWhy = scopeDecisionWhy ?? null;
        if (effectivePrdPath === null ||
            effectiveScopeDecision === null ||
            effectiveScopeDecisionWhy === null) {
            const existing = this.fetchRow(workspacePath);
            if (effectivePrdPath === null)
                effectivePrdPath = existing?.prd_path ?? null;
            if (effectiveScopeDecision === null)
                effectiveScopeDecision = existing?.scope_decision ?? null;
            if (effectiveScopeDecisionWhy === null)
                effectiveScopeDecisionWhy = existing?.scope_decision_why ?? null;
        }
        const now = new Date().toISOString();
        this.txUpsert(workspacePath, _activeFeature, _status, now, blockingReason ?? null, lastAgent ?? null, JSON.stringify(_completedTasks), JSON.stringify(_pendingNotes), effectivePrdPath, normalisedReviewRound, normalisedHopCount, effectiveScopeDecision, effectiveScopeDecisionWhy, currentLastUpdated);
        snapshotExtra(workspacePath, SNAPSHOT_KEY, now);
        return Promise.resolve(JSON.stringify({ success: true, storage: "sqlite", updated_at: now }));
    }
    listTasks(workspacePath) {
        const rows = this.listTasksStmt.all(workspacePath);
        if (rows.length === 0)
            return null;
        return rows.map((r) => ({
            id: r.task_id,
            description: r.reverted_reason
                ? `${r.description} (reverted: ${r.reverted_reason})`
                : r.note
                    ? `${r.description} (note: ${r.note})`
                    : r.description,
            section: r.section,
            completed: r.completed === 1,
        }));
    }
    getNextTask(workspacePath) {
        const tasks = this.listTasks(workspacePath);
        if (!tasks) {
            return JSON.stringify({ error: "No task list found for workspace." });
        }
        const next = tasks.find((t) => !t.completed);
        if (!next) {
            return JSON.stringify({ allComplete: true, totalTasks: tasks.length });
        }
        const idx = tasks.indexOf(next);
        const prev = idx > 0 ? tasks[idx - 1] : null;
        const isCheckpoint = prev && prev.section !== next.section;
        return JSON.stringify({
            next,
            isCheckpoint,
            progress: {
                completed: tasks.filter((t) => t.completed).length,
                total: tasks.length,
            },
        });
    }
    completeTask(workspacePath, taskId, note) {
        const existing = this.selectTaskStmt.get(workspacePath, taskId);
        if (!existing) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} not found.` }));
        }
        if (existing.completed === 1) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} is already completed.` }));
        }
        const info = this.completeTaskStmt.run(note ?? null, workspacePath, taskId);
        if (info.changes === 0) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} could not be marked complete (race).` }));
        }
        return Promise.resolve(JSON.stringify({
            success: true,
            taskId,
            marked: "completed",
            storage: "sqlite",
            note: note ?? null,
        }));
    }
    rollbackTask(workspacePath, taskId, reason) {
        const existing = this.selectTaskStmt.get(workspacePath, taskId);
        if (!existing) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} not found.` }));
        }
        if (existing.completed === 0) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} is not completed, cannot rollback.` }));
        }
        const info = this.rollbackTaskStmt.run(reason, workspacePath, taskId);
        if (info.changes === 0) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} could not be rolled back (race).` }));
        }
        return Promise.resolve(JSON.stringify({ success: true, taskId, marked: "reverted", storage: "sqlite", reason }));
    }
    voidTask(workspacePath, taskId, reason) {
        const existing = this.selectTaskStmt.get(workspacePath, taskId);
        if (!existing) {
            const tombstone = this.selectVoidedTombstoneStmt.get(workspacePath, taskId);
            if (tombstone) {
                return Promise.resolve(JSON.stringify({
                    error: `Task ${taskId} was already voided and cannot be voided again.`,
                    alreadyVoided: true,
                }));
            }
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} not found.` }));
        }
        const handoff = this.parse(workspacePath);
        const ledgerRe = new RegExp(`\\b${escapeRegExp(taskId)}\\b`);
        const ledgerCompleted = !!handoff && handoff.completed_tasks.some((c) => ledgerRe.test(c));
        if (existing.completed === 1 || ledgerCompleted) {
            return Promise.resolve(JSON.stringify({
                error: voidRefusalMessage(taskId, existing.completed === 1, ledgerCompleted),
            }));
        }
        const info = this.txVoidTask(workspacePath, taskId, reason, new Date().toISOString());
        if (info.changes === 0) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} could not be voided (race).` }));
        }
        return Promise.resolve(JSON.stringify({ success: true, taskId, marked: "voided", storage: "sqlite", reason }));
    }
    addTask(workspacePath, taskId, description, section) {
        const existing = this.selectTaskStmt.get(workspacePath, taskId);
        if (existing) {
            return Promise.resolve(JSON.stringify({ error: `Task ${taskId} already exists.` }));
        }
        const tombstone = this.selectVoidedTombstoneStmt.get(workspacePath, taskId);
        if (tombstone) {
            return Promise.resolve(JSON.stringify({
                error: `Refusing to add ${taskId}: this task id was previously voided and cannot be reused — ` +
                    `a re-cut would inherit the voided incarnation's review/QA evidence, which describes ` +
                    `different work. Choose a new task id.`,
                voided: true,
            }));
        }
        const maxSortRow = this.maxSortStmt.get(workspacePath);
        const nextSort = (maxSortRow?.max_sort ?? 0) + 1;
        this.insertTaskStmt.run(workspacePath, taskId, section?.trim() || "Active", description, nextSort);
        return Promise.resolve(JSON.stringify({
            success: true,
            taskId,
            section: section?.trim() || "Active",
            storage: "sqlite",
        }));
    }
    recordReview(workspacePath, taskIds, status, reviewer, notes) {
        this.insertReportRows(workspacePath, taskIds, status, reviewer, notes);
        return Promise.resolve();
    }
    recordReviewUndoable(workspacePath, taskIds, status, reviewer, notes) {
        const createdAt = this.insertReportRows(workspacePath, taskIds, status, reviewer, notes);
        const ids = [...taskIds];
        let done = false;
        const undo = () => {
            if (done)
                return;
            done = true;
            try {
                this.db.transaction((rows) => {
                    for (const id of rows) {
                        this.deleteReportStmt.run(workspacePath, id, createdAt, status, reviewer, notes);
                    }
                })(ids);
            }
            catch {
                return;
            }
        };
        return Promise.resolve(undo);
    }
    insertReportRows(workspacePath, taskIds, status, reviewer, notes) {
        const now = new Date().toISOString();
        const insertMany = this.db.transaction((ids) => {
            for (const id of ids) {
                this.insertReportStmt.run(workspacePath, id, status, reviewer, notes, now);
            }
        });
        insertMany(taskIds);
        return now;
    }
    hasEvidence(workspacePath, taskIds) {
        if (taskIds.length === 0)
            return Promise.resolve({ present: [], missing: [] });
        const rows = this.selectReportsByTaskStmt.all(workspacePath, JSON.stringify(taskIds));
        const presentSet = new Set(rows.map((r) => r.task_id));
        const present = [];
        const missing = [];
        for (const id of taskIds) {
            if (presentSet.has(id))
                present.push(id);
            else
                missing.push(id);
        }
        return Promise.resolve({ present, missing });
    }
    recordCodeReview(workspacePath, taskIds, verdict, reviewer, notes) {
        const now = new Date().toISOString();
        const insertMany = this.db.transaction((ids) => {
            for (const id of ids) {
                this.insertCodeReviewStmt.run(workspacePath, id, verdict, reviewer, notes, now);
            }
        });
        insertMany(taskIds);
        return Promise.resolve();
    }
    hasCodeReviewEvidence(workspacePath, taskIds) {
        if (taskIds.length === 0)
            return Promise.resolve({ present: [], missing: [] });
        const rows = this.selectCodeReviewByTaskStmt.all(workspacePath, JSON.stringify(taskIds));
        const presentSet = new Set(rows.map((r) => r.task_id));
        const present = [];
        const missing = [];
        for (const id of taskIds) {
            if (presentSet.has(id))
                present.push(id);
            else
                missing.push(id);
        }
        return Promise.resolve({ present, missing });
    }
    upsertPrdChunks(workspacePath, chunks) {
        this.ensureTombstoneSwept();
        const run = this.db.transaction((rows) => {
            this.deleteChunksStmt.run(workspacePath);
            for (const c of rows) {
                this.insertChunkStmt.run(workspacePath, c.chunk_id, c.section, c.text, JSON.stringify(c.embedding), c.prd_path, c.prd_mtime, c.chunker_version, c.embedding_model);
            }
        });
        run(chunks);
    }
    deletePrdChunks(workspacePath) {
        const info = this.deleteChunksStmt.run(workspacePath);
        return info.changes;
    }
    listPrdChunks(workspacePath) {
        this.ensureTombstoneSwept();
        const rows = this.listChunksStmt.all(workspacePath);
        return rows.map(r => ({
            chunk_id: r.chunk_id,
            section: r.section,
            text: r.text,
            embedding: JSON.parse(r.embedding),
            prd_path: r.prd_path,
            prd_mtime: r.prd_mtime,
            chunker_version: r.chunker_version,
            embedding_model: r.embedding_model,
        }));
    }
    getPrdIndexMeta(workspacePath) {
        this.ensureTombstoneSwept();
        const row = this.getChunkMetaStmt.get(workspacePath);
        if (!row)
            return null;
        return { prd_mtime: row.prd_mtime, chunker_version: row.chunker_version, embedding_model: row.embedding_model };
    }
    async queryPrdSpec(workspacePath, query, topK = 5) {
        this.ensureTombstoneSwept();
        const chunks = this.listPrdChunks(workspacePath);
        if (chunks.length === 0)
            return "";
        const model = chunks[0].embedding_model ?? DEFAULT_EMBEDDING_MODEL;
        const qVec = await embedText(query, model);
        if (!qVec)
            return "";
        return chunks
            .map(c => ({ c, score: cosineSim(qVec, c.embedding) }))
            .sort((a, b) => b.score - a.score)
            .slice(0, topK)
            .map(({ c }) => `### ${c.section}\n${c.text}`)
            .join("\n\n---\n\n");
    }
    close() {
        this.db.close();
    }
}
//# sourceMappingURL=storage-sqlite.js.map