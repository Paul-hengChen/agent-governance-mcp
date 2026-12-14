// Coded by @qa-engineer
// Tests for specs/bug-fixes-v3.14.1.md — AC-8.
// SQLite storage round-trip for visual_round (handoff schema v3 column).
// File mode is covered by test/handoff-versioning.test.mjs + handoff-migration.test.mjs;
// this file mirrors the same invariants for the SqliteHandoffStorage path so
// the HTTP/SQLite deployment can't silently regress visual_round persistence.
// E435 (AC9, ruling (a)/(d)): code-reviewer is the only judge in SQLite mode
// too, so every FAIL / PASS row below is written by code-reviewer; the server
// no longer reads the qa_round column (it stays in the DDL, unread), and the
// positional qaRound slot is kept but ignored.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

// SQLite storage relies on `better-sqlite3` which is an optionalDependency.
// Skip the suite if it's not installed locally (the file is still committed
// so CI environments that DO install it run the tests).
let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch (err) {
  // eslint-disable-next-line no-console
  console.log("[skip] better-sqlite3 not installed — SQLite visual_round tests skipped");
}

function mkDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vrsql-"));
  return { dir, db: path.join(dir, "agc.db") };
}

const describe = (name, fn) => SqliteHandoffStorage ? fn() : test(name + " (skipped — no better-sqlite3)", () => {});

// E591 (docs/tickets/E591.md, R17): the visual round is retired. SQLite keeps its
// visual_round column (no SQLite schema bump; the qa_round precedent) but the
// server no longer reads it into the state, and the positional visualRound slot
// of writeState is kept and ignored (R16). These tests pin that: whatever the
// slot carries, the parsed state has no visual_round; the column stays.

describe("AC-8 (E591): SQLite visual_round column kept, unread", () => {
  test("AC-8 (E591): writeState(visualRound=4) → parse(...) has no visual_round; qa_round not read", async () => {
    const { dir, db } = mkDb();
    try {
      const storage = new SqliteHandoffStorage(db);
      await storage.writeState(
        dir,                       // workspacePath
        "feat-sql",                 // activeFeature
        "FAIL",                     // status
        [],                         // completedTasks
        ["visual_fail: pixel"],     // pendingNotes
        undefined,                  // blockingReason
        "code-reviewer",            // lastAgent (the judge, E435)
        0,                          // qaRound slot (ignored since E435)
        undefined,                  // prdPath
        0,                          // reviewRound
        4,                          // visualRound slot (ignored since E591)
      );
      const state = storage.parse(dir);
      assert.ok(state, "state row must exist");
      assert.equal("visual_round" in state, false, "E591: SQLite parse no longer reads visual_round");
      assert.equal(state.qa_round, undefined, "E435: SQLite parse no longer reads qa_round");
      assert.equal(state.review_round, 0, "review_round unaffected");
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("AC-8 (E591): writeState omitting visualRound still round-trips, with no visual_round", async () => {
    const { dir, db } = mkDb();
    try {
      const storage = new SqliteHandoffStorage(db);
      await storage.writeState(
        dir, "feat-noVR", "In_Progress", [], [],
        undefined, "pm", 0, undefined, 0,
        // visualRound omitted intentionally
      );
      const state = storage.parse(dir);
      assert.ok(state);
      assert.equal(state.active_feature, "feat-noVR");
      assert.equal("visual_round" in state, false, "E591: no visual_round in the state");
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("AC-8 (E591): subsequent writes update the row; the visual slot never surfaces", async () => {
    const { dir, db } = mkDb();
    try {
      const storage = new SqliteHandoffStorage(db);
      await storage.writeState(
        dir, "feat-incr", "FAIL", [], ["visual_fail: pixel"],
        undefined, "code-reviewer", 0, undefined, 1, 1,
      );
      let state = storage.parse(dir);
      assert.equal(state.review_round, 1);
      assert.equal("visual_round" in state, false);

      await storage.writeState(
        dir, "feat-incr", "FAIL", [], ["visual_fail: pixel"],
        undefined, "code-reviewer", 0, undefined, 2, 2,
      );
      state = storage.parse(dir);
      assert.equal(state.review_round, 2, "row must update, not append");
      assert.equal("visual_round" in state, false);
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("AC-8 (E591): the visual_round column stays in the table (no SQLite schema change)", async () => {
    const { dir, db } = mkDb();
    try {
      const storage = new SqliteHandoffStorage(db);
      await storage.writeState(dir, "feat-col", "In_Progress", [], [], undefined, "pm", 0, undefined, 0, 5);
      try { storage.close(); } catch {}
      const Database = (await import("better-sqlite3")).default;
      const conn = new Database(db, { readonly: true });
      try {
        const cols = conn.prepare("PRAGMA table_info(handoff_state)").all().map((c) => c.name);
        assert.ok(cols.includes("visual_round"), "the column is kept (R17)");
      } finally {
        conn.close();
      }
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});
