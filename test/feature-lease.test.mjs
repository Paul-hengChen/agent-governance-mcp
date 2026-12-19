// Coded by @qa-engineer
// Tests for the feature lease: while one feature is fresh and unfinished, a write that starts a
// DIFFERENT feature is rejected with FEATURE_LEASE_HELD instead of overwriting its state. The lease
// is a pure predicate over active_feature/status/last_updated, so file and SQLite mode behave alike.
// LEASE_TTL_MIN = 30, and a Blocked incumbent still holds the lease.
// Spec: specs/e1-feature-scoped-state-design.md; code: gates/feature-lease.ts.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

import { isFeatureLeaseHeld } from "../dist/gates/feature-lease.js";
import { writeHandoffState, parseHandoff, readHandoffState } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { forceSeedStamp, nonSuspectStampAt } from "./e148-seed-stamp.mjs";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

let SqliteHandoffStorage;
try {
  const mod = await import("../dist/tools/storage-sqlite.js");
  SqliteHandoffStorage = mod.SqliteHandoffStorage;
} catch {
  // eslint-disable-next-line no-console
  console.log("[skip] better-sqlite3 not installed — SQLite-mode feature-lease tests skipped");
}

const LEASE_TTL_MIN = 30;

// ============================================================================
// isFeatureLeaseHeld — pure predicate unit tests
// ============================================================================

test("P1: same-feature write never gates, regardless of status/age (feature_changed=false short-circuit)", () => {
  // WHY: the lease exists to stop a DIFFERENT feature from clobbering the
  // slot. A feature continuing to write to itself — the overwhelmingly common
  // case, every ordinary In_Progress hop — must never be blocked, even when
  // ancient (last_updated far outside the TTL) or non-terminal.
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated: new Date(0).toISOString() };
  assert.equal(isFeatureLeaseHeld(prev, "feat-x", Date.now(), LEASE_TTL_MIN), false);
});

test("P2: incumbent at status=PASS releases the lease (terminal), even seconds old", () => {
  // WHY: PASS is the ONLY status the predicate treats as terminal (spec
  // Decision: status ∉ { "PASS" }). A brand-new PASS must not block the next
  // feature — that would defeat the entire point of a release-time handoff.
  const prev = { active_feature: "feat-x", status: "PASS", last_updated: new Date().toISOString() };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

test("P3: incumbent at status=Blocked counts as lease-held (PM-ratified, not a fallthrough)", () => {
  // WHY: the ratified Open Question explicitly calls out Blocked as still
  // "the workspace's owner awaiting human recovery, not free to be
  // clobbered" — this is the one status a naive implementer might mistake
  // for "not actively building, so probably safe to preempt."
  const prev = { active_feature: "feat-x", status: "Blocked", last_updated: new Date().toISOString() };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("P3b: incumbent at status=FAIL also counts as held (non-terminal, same as Blocked/In_Progress)", () => {
  const prev = { active_feature: "feat-x", status: "FAIL", last_updated: new Date().toISOString() };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("P4a: just UNDER the TTL boundary (29m59s old) — lease still held", () => {
  const now = Date.now();
  const last_updated = new Date(now - (LEASE_TTL_MIN * 60_000 - 1_000)).toISOString();
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", now, LEASE_TTL_MIN), true);
});

test("P4b: EXACTLY at the TTL boundary (age === ttlMin*60000ms) — lease released (strict <)", () => {
  // WHY: the spec's clause is `(now - last_updated) < ttlMin*60000` — strict
  // less-than. At exactly the boundary, age === threshold, and `age < threshold`
  // is false, so the lease must be released, not held. This is the load-bearing
  // off-by-one the ratified formula pins.
  const now = Date.now();
  const last_updated = new Date(now - LEASE_TTL_MIN * 60_000).toISOString();
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", now, LEASE_TTL_MIN), false);
});

test("P4c: just OVER the TTL boundary (30m01s old) — lease released", () => {
  const now = Date.now();
  const last_updated = new Date(now - (LEASE_TTL_MIN * 60_000 + 1_000)).toISOString();
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", now, LEASE_TTL_MIN), false);
});

test("P5a: unparseable last_updated (Date.parse -> NaN) fails open — lease NOT held", () => {
  // WHY: a corrupt/hand-edited last_updated cannot prove freshness. The
  // predicate's only defensible posture is fail-open (never falsely block the
  // workspace on unreadable data) — mirrors the file-lock's own stale
  // self-heal posture.
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated: "not-a-real-date" };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

test("P5b: empty-string last_updated also fails open (NaN via Date.parse)", () => {
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated: "" };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

test("P6: null/undefined prevState never gates (fresh workspace — no incumbent, no lease)", () => {
  assert.equal(isFeatureLeaseHeld(null, "feat-y", Date.now(), LEASE_TTL_MIN), false);
  assert.equal(isFeatureLeaseHeld(undefined, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

// ============================================================================
// Orchestrator FEATURE_LEASE_HELD gate — FILE storage mode
// ============================================================================

function mkWs(prefix = "flease-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function backdateLastUpdated(ws, minutesAgo) {
  const p = resolveCurrentLanePaths(ws).handoffPath;
  const raw = fs.readFileSync(p, "utf-8");
  // nonSuspectStampAt gives the same real seconds as a plain now()-based
  // backdate with a non-zero ms part, so the stamp has the shape the server writes.
  const stamp = nonSuspectStampAt(-minutesAgo * 60_000);
  fs.writeFileSync(p, raw.replace(/^last_updated:\s*"[^"]*"$/m, `last_updated: "${stamp}"`), "utf-8");
}

async function seedFileState(ws, feature, agent, status) {
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status,
    completedTasks: [],
    pendingNotes: ["seed"],
    lastAgent: agent,
  });
  // Replace the seed's wall-clock last_updated with a server-shaped stamp
  // (non-zero ms), but keep it FRESH (unlike test/e148-seed-stamp.mjs's
  // default SAFE_SEED_STAMP, a fixed 2026-01-01 date). Many tests here (FM1/FM2,
  // the lease-override AC1/AC2/AC5 series) need the seeded incumbent to be
  // fresh relative to Date.now() so FEATURE_LEASE_HELD actually holds; a fixed
  // past stamp would let the lease expire and silently break them. (E148)
  // One minute in the past: well inside the TTL, and never after the gate's own clock read
  // (a stamp ahead of it has a negative age, which the lease predicate treats as not held).
  forceSeedStamp(ws, nonSuspectStampAt(-60_000));
}

test("FM1: a write for a NEW active_feature is REJECTED with FEATURE_LEASE_HELD while the incumbent is fresh + non-terminal (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-fm1-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting a new feature"],
    cut_approved: true,
  });
  assert.ok(result.isError, "cross-feature write must be rejected while the incumbent lease is live");
  assert.match(result.content[0].text, /FEATURE_LEASE_HELD/);
  // The incumbent must be untouched — no clobber.
  const state = parseHandoff(ws);
  assert.equal(state.active_feature, "flease-a", "the incumbent feature must remain active_feature after the rejected write");
});

test("FM2: Blocked incumbent also rejects a cross-feature write (Blocked counts as held, file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-fm2-");
  await seedFileState(ws, "flease-a", "sr-engineer", "Blocked");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting a new feature"],
    cut_approved: true,
  });
  assert.ok(result.isError, "Blocked incumbent must still hold the lease");
  assert.match(result.content[0].text, /FEATURE_LEASE_HELD/);
});

test("FM3: a PASS incumbent (terminal) does NOT block the next feature (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-fm3-");
  await seedFileState(ws, "flease-a", "qa-engineer", "PASS");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting a new feature after prior PASS"],
    cut_approved: true,
  });
  assert.ok(!result.isError, `terminal PASS incumbent must release the lease: ${result.content?.[0]?.text}`);
  assert.equal(parseHandoff(ws).active_feature, "flease-b");
});

test("FM4: a stale incumbent (last_updated older than LEASE_TTL_MIN) does NOT block the next feature (TTL auto-expiry, file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-fm4-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  backdateLastUpdated(ws, LEASE_TTL_MIN + 1);
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting a new feature after incumbent went stale"],
    cut_approved: true,
  });
  assert.ok(!result.isError, `a stale (TTL-expired) incumbent must release the lease: ${result.content?.[0]?.text}`);
  assert.equal(parseHandoff(ws).active_feature, "flease-b");
});

test("FM5: a same-feature write is NEVER gated by the lease, even while In_Progress and fresh (file mode)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-fm5-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-a",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["same-feature bounce"],
    cut_approved: true,
  });
  assert.ok(!result.isError, `same-feature write must never trip the lease gate: ${result.content?.[0]?.text}`);
});

// ============================================================================
// Orchestrator FEATURE_LEASE_HELD gate — SQLite storage mode
// ============================================================================

const sqliteDescribe = (name, fn) =>
  SqliteHandoffStorage ? fn() : test(name + " (skipped — no better-sqlite3)", () => {});

function mkSqliteWorkspace(prefix = "flease-sql-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const dbPath = path.join(dir, "agc.db");
  return { dir, dbPath };
}

sqliteDescribe("SQLite mode: FEATURE_LEASE_HELD gate matrix", () => {
  test("SQ1: a write for a NEW active_feature is REJECTED with FEATURE_LEASE_HELD while the incumbent is fresh + non-terminal (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("flease-sq1-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "flease-sql-a",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "sr-engineer",
      });
      resetSession(dir);
      storage.readState(dir);

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "flease-sql-b",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: [],
        pending_notes: ["PM starting a new feature"],
        cut_approved: true,
      });
      assert.ok(result.isError, "cross-feature write must be rejected while the incumbent lease is live (SQLite mode)");
      assert.match(result.content[0].text, /FEATURE_LEASE_HELD/);
      assert.equal(storage.parse(dir).active_feature, "flease-sql-a", "incumbent must remain active_feature after rejection");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("SQ2: a PASS incumbent (terminal) does NOT block the next feature (SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("flease-sq2-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "flease-sql-a",
        status: "PASS",
        completedTasks: ["T-1"],
        pendingNotes: ["shipped"],
        lastAgent: "qa-engineer",
      });
      resetSession(dir);
      storage.readState(dir);

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "flease-sql-b",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: [],
        pending_notes: ["PM starting a new feature after prior PASS"],
        cut_approved: true,
      });
      assert.ok(!result.isError, `terminal PASS incumbent must release the lease (SQLite mode): ${result.content?.[0]?.text}`);
      assert.equal(storage.parse(dir).active_feature, "flease-sql-b");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("SQ3: Blocked incumbent also rejects a cross-feature write (Blocked counts as held, SQLite mode)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("flease-sq3-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "flease-sql-a",
        status: "Blocked",
        completedTasks: [],
        pendingNotes: ["blocked, awaiting human"],
        lastAgent: "sr-engineer",
      });
      resetSession(dir);
      storage.readState(dir);

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "flease-sql-b",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: [],
        pending_notes: ["PM starting a new feature"],
        cut_approved: true,
      });
      assert.ok(result.isError, "Blocked incumbent must still hold the lease (SQLite mode)");
      assert.match(result.content[0].text, /FEATURE_LEASE_HELD/);
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});

// ============================================================================
// Skill-text pinning: the coordinator's escalation row (E615: the release SOP
// and its pins are deleted) must keep describing the lease, so an edit to the prose cannot silently
// drop it. Same grep-based style as the other skill-text pins. (T-E1-02, T-E1-03)
// ============================================================================

function readContentFile(f) {
  return fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
}

test("S5: content/coord-03-core-fallback.md carries the Feature-Scope Gate note (T-E1-03)", () => {
  const coord = readContentFile("coord-03-core-fallback.md");
  // E618 re-baseline (docs/tickets/E618.md change 3, S9): the lease note is labelled `**Feature lease**`. Title kept.
  assert.match(coord, /\*\*Feature lease\*\*<!-- origin:start --> \(E1\)<!-- origin:end -->:/, "must carry the Feature lease note heading (E1 label origin-fenced since E438)");
  assert.ok(coord.includes("`FEATURE_LEASE_HELD`"), "must backtick-quote the error code");
  assert.ok(coord.includes("30-min TTL"), "must document the 30-min TTL");
  assert.ok(
    coord.includes("separate git worktree"),
    "must offer the separate-git-worktree escape hatch",
  );
});

test("S6: content/coord-03-core-fallback.md carries the FEATURE_LEASE_HELD Escalation Routes row (T-E1-03)", () => {
  const coord = readContentFile("coord-03-core-fallback.md");
  assert.match(coord, /\*\*Feature-lease gate\*\*/, "must carry the Escalation Routes row label");
  assert.ok(
    /\| \*\*Feature-lease gate\*\*.*FEATURE_LEASE_HELD.*\| human \|/.test(coord),
    "the Escalation Routes row must route to human",
  );
});

// E1A: a future-dated last_updated never holds the lease (a negative age must not count as fresh).
// E615 re-pin (R11): the release closing write no longer releases the lease — agc no longer governs
// releases, so that state is an ordinary fresh non-terminal incumbent and HOLDS like any other. Spec: specs/e1-feature-scoped-state-design.md,
// "Amendment (2026-07-12)" (AC-E1A-1..7).

test("E1A-1 [E615 re-pin]: the former release CLOSING-write signal (last_agent=release-engineer, status=In_Progress, next_role=pm) HOLDS the lease for a DIFFERENT feature", () => {
  // WHY (E615, R11): the release-closing exception is deleted with the role. Only PASS, a batch stop
  // or the TTL release the lease; a fresh handoff left in this shape holds it like any other.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    next_role: "pm",
  };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("E1A-2: release-engineer's OPENING write (no next_role set) still HOLDS the lease (AC-E1A-2)", () => {
  // WHY: the opening write (SOP step 2) never sets next_role. If the terminal
  // clause fired here too, the lease would release WHILE release mechanics
  // (git commit/tag/push) are still in flight, letting a second feature take
  // over the workspace mid-release, which is what the lease exists to prevent.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    // next_role intentionally absent (key not present at all).
  };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("E1A-3a: a pm-authored write with next_role=pm but last_agent!=release-engineer still HOLDS (AC-E1A-3 / last_agent conjunct)", () => {
  // WHY: other roles legitimately hand back to pm with next_role="pm" (e.g.
  // code-reviewer's CHANGES_REQUESTED routing, or an ordinary pm self-loop).
  // Only release-engineer's OWN closing write may be mistaken for "shipped" —
  // the last_agent conjunct is what excludes every other role's pm-handback.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "pm",
    next_role: "pm",
  };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("E1A-3b: release-engineer at status=Blocked (even with next_role=pm) still HOLDS — Blocked-counts-as-held is not overridden by the terminal marker (AC-E1A-3)", () => {
  // WHY: the terminal clause requires status==="In_Progress" explicitly, so a
  // Blocked release-engineer state (interrupted/failed release awaiting human
  // recovery) can never satisfy it, regardless of next_role. This keeps the
  // already-ratified "Blocked counts as held" decision intact.
  const prev = {
    active_feature: "feat-x",
    status: "Blocked",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    next_role: "pm",
  };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("E1A-3c: release-engineer escalation with next_role=qa-engineer still HOLDS (AC-E1A-3)", () => {
  // WHY: release-engineer's escalation writes (Escalation Routes table, e.g.
  // npm test regression) route next_role="qa-engineer", never "pm" — an
  // interrupted release must not release the lease early.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    next_role: "qa-engineer",
  };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("E1A-3d: release-engineer with next_role explicitly undefined still HOLDS (AC-E1A-3 / no-next_role variant)", () => {
  // WHY: distinct from the E1A-2 test's "key never set" shape — this pins that an
  // explicit `next_role: undefined` (as opposed to the key being entirely
  // absent from the object) is likewise never `=== "pm"` and therefore never
  // satisfies the terminal clause. Both shapes must behave identically.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    next_role: undefined,
  };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), true);
});

test("E1A-4a: future-dated last_updated (negative age) is NOT lease-held, regardless of ttlMin (AC-E1A-4)", () => {
  // WHY: the incident this item fixes — a last_updated ~6.2h in the future
  // (clock skew / hand-edited state) made `ageMs < ttlMin*60000` trivially
  // true forever (any negative number is less than any positive threshold),
  // turning the ratified 30-min TTL into a de-facto multi-hour cooldown. A
  // future-dated stamp cannot prove a trustworthy elapsed time, so it must
  // fail open (not held) — mirrors the NaN posture, no skew-grace window.
  const now = Date.now();
  const last_updated = new Date(now + 6.2 * 60 * 60 * 1000).toISOString(); // ~6.2h in the future
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", now, LEASE_TTL_MIN), false);
  // Regardless of ttlMin (even an enormous TTL cannot rescue a negative age).
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", now, 10_000), false);
});

test("E1A-4b: ageMs === 0 boundary (last_updated exactly \"now\") still HOLDS — zero is non-negative and fresh (AC-E1A-4 boundary)", () => {
  // WHY: pins that the negative-age fix is a STRICT `ageMs >= 0` guard, not an
  // accidental `> 0` that would also reject a legitimately-fresh same-instant
  // write. Zero age is the freshest possible state and must remain held.
  const now = Date.now();
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated: new Date(now).toISOString() };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", now, LEASE_TTL_MIN), true);
});

test("E1A-5a: unparseable last_updated (NaN) posture is UNCHANGED by the negative-age fix — still not held (AC-E1A-5 regression guard)", () => {
  // WHY: the negative-age fix (`ageMs >= 0 && ageMs < ttl`) must not
  // accidentally flip the pre-existing NaN behavior. `NaN >= 0` is `false`,
  // identical in effect to the pre-amendment `NaN < ttl` also being `false` —
  // same outcome, different (now more explicit) code path.
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated: "not-a-real-date" };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

test("E1A-5b: empty-string last_updated posture is UNCHANGED by the negative-age fix — still not held (AC-E1A-5 regression guard)", () => {
  const prev = { active_feature: "feat-x", status: "In_Progress", last_updated: "" };
  assert.equal(isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

test("E1A-6: a SQLite-shaped prevState (no next_role field at all) can NEVER satisfy the terminal clause, even with last_agent=release-engineer + status=In_Progress (AC-E1A-6)", () => {
  // WHY: SqliteHandoffStorage never persists next_role, so any prevState read
  // back from the SQLite row structurally lacks the field — `undefined`,
  // never `"pm"`. This proves the SQLite no-op is a structural guarantee (the
  // field literally cannot be present with the right value), not merely an
  // untested coincidence. SQLite-mode behavior for this state is therefore
  // byte-for-byte unchanged from pre-amendment: still TTL-bounded post-release.
  const prevSqliteShaped = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    // no `next_role` key present -- mirrors the actual SQLite row shape.
  };
  assert.ok(!("next_role" in prevSqliteShaped), "sanity: fixture must not carry a next_role key");
  assert.equal(isFeatureLeaseHeld(prevSqliteShaped, "feat-y", Date.now(), LEASE_TTL_MIN), true);

  // And it remains TTL-bounded exactly like pre-amendment behavior: stale ->
  // released; fresh -> held.
  const staleSqliteShaped = {
    ...prevSqliteShaped,
    last_updated: new Date(Date.now() - (LEASE_TTL_MIN + 1) * 60_000).toISOString(),
  };
  assert.equal(isFeatureLeaseHeld(staleSqliteShaped, "feat-y", Date.now(), LEASE_TTL_MIN), false);
});

// ============================================================================
// S8: the release SOP's informational success-metrics note (step 11b) must
// sit alongside the unchanged step-12 lease-release contract; adding one
// must not overwrite the other. Same pinning style as S7 above.
// (e8-success-telemetry, T-E8-05/T-E8-07)
// ============================================================================

// E13: the release-closing marker must survive a later heal-write that drops next_role, so a
// durable closing signature in pending_notes still releases the lease. E13-R1 reproduces the
// original bug and failed against the old predicate. Spec: specs/e13-terminal-marker-advisory.md.

test("E13-R1 [E615 re-pin]: heal-drop class — the former closing write carried the full triple, then a heal-style re-persist preserved pending_notes verbatim but dropped the transient next_role; the lease stays HELD before and after the heal", async () => {
  // WHY (E615, R11): neither the next_role triple nor the "Released v" first note frees the lease any
  // more; the state before and after the heal is an ordinary fresh non-terminal incumbent.
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-e13r1-");
  resetSession(ws);
  markStateRead(ws);

  // Step 1 — release-engineer's closing write, full terminal triple +
  // closing-signature pending_notes (skill-release-engineer SOP step 12).
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feat-x",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["Released v3.77.0", "tag: 2f759c3"],
    lastAgent: "release-engineer",
    nextRole: "pm",
  });
  const atWrite = parseHandoff(ws);
  assert.equal(atWrite.next_role, "pm", "sanity: the closing write carried the full terminal triple");
  assert.equal(
    isFeatureLeaseHeld(atWrite, "feat-y", Date.now(), LEASE_TTL_MIN),
    true,
    "the pre-heal former closing state holds the lease (E615: no release-closing exception)",
  );

  // Step 2 — heal-style re-persist, mirroring readHandoffState's migration
  // heal-write field-for-field (tools/handoff.ts ~518-544): pendingNotes
  // re-passed verbatim, nextRole OMITTED — dropped by design (transient, AC-3;
  // positional-overload comment ~757-759: "an omitting write — including the
  // migration-heal write in readHandoffState — simply drops them").
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: atWrite.active_feature,
    status: atWrite.status,
    completedTasks: atWrite.completed_tasks,
    pendingNotes: atWrite.pending_notes,
    lastAgent: atWrite.last_agent,
    // nextRole intentionally omitted — the heal write never carries it forward.
  });
  const postHeal = parseHandoff(ws);
  assert.equal(postHeal.next_role, undefined, "sanity: the heal-style re-persist dropped the transient next_role");
  assert.equal(postHeal.last_agent, "release-engineer", "sanity: last_agent preserved by the heal-style re-persist");
  assert.equal(postHeal.pending_notes[0], "Released v3.77.0", "sanity: pending_notes preserved verbatim by the heal-style re-persist");

  assert.equal(
    isFeatureLeaseHeld(postHeal, "feat-y", Date.now(), LEASE_TTL_MIN),
    true,
    "the post-heal former closing state holds the lease — the \"Released v\" note is no terminal marker (E615)",
  );
});

test("E13-AC1 [E615 re-pin]: first-occurrence class — next_role never set, \"Released v\" first note present — the lease stays HELD", () => {
  // WHY (E615, R11): the pending_notes closing signature no longer frees the lease.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    pending_notes: ["Released v3.75.0", "tag: abc1234"],
    // next_role intentionally never set — key absent, mirroring the actual
    // v3.75.0 closing write shape (not a derived/healed state).
  };
  assert.ok(!("next_role" in prev), "sanity: fixture must not carry a next_role key at all");
  assert.equal(
    isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN),
    true,
    "a \"Released v\" first note no longer releases the lease (E615)",
  );
});

test("E13-AC3: opening write regression assertion — pending_notes carries the OPENING signature (not /^Released v/), so the new disjunct never fires and the lease stays held (spec AC3)", () => {
  // WHY: E1A-2 already pins "opening write holds" via next_role. This test
  // pins that the pending_notes signature check does NOT widen to match the
  // opening write's own notes ("release-engineer: starting release for
  // <feature>"), which never begin with "Released v". Without it, loosening
  // the regex anchor could release the lease mid-release and no test would
  // catch it at the pending_notes level.
  const prev = {
    active_feature: "feat-x",
    status: "In_Progress",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    pending_notes: ["release-engineer: starting release for feat-x"],
    // next_role intentionally absent, exactly as the opening write leaves it.
  };
  assert.equal(
    isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN),
    true,
    "the opening write's pending_notes must never satisfy the closing-signature disjunct — in-flight release stays lease-held (AC3)",
  );
});

test("E13-AC5: Blocked status WITH closing-signature pending_notes still HOLDS — the pending_notes disjunct cannot bypass the status==='In_Progress' conjunct (spec AC5)", () => {
  // WHY: E1A-3b already pins Blocked+next_role="pm" still holds. This test
  // covers the pending_notes signature too: even in the (contrived, but
  // worth pinning) case where pending_notes ALSO carries the closing
  // signature, an interrupted/failed release sitting Blocked must not be
  // mistaken for "shipped" — the status check is combined with AND and is
  // never overridden by either signature branch.
  const prev = {
    active_feature: "feat-x",
    status: "Blocked",
    last_updated: new Date().toISOString(),
    last_agent: "release-engineer",
    pending_notes: ["Released v3.77.0", "tag: 2f759c3"],
  };
  assert.equal(
    isFeatureLeaseHeld(prev, "feat-y", Date.now(), LEASE_TTL_MIN),
    true,
    "Blocked status must still gate the lease held regardless of pending_notes content — the disjunct is inside the status==='In_Progress' AND, not a bypass (AC5)",
  );
});

// ============================================================================
// E13-AC4: SQLite-mode orchestrator path — the call site passes
// `pending_notes: undefined` for non-FileHandoffStorage, so the closing-
// signature branch can never fire in SQLite mode even when the persisted
// row's pending_notes would otherwise match it. In SQLite mode the lease
// is still released only by the TTL (spec AC4).
// ============================================================================

sqliteDescribe("SQLite mode: E13 closing-signature pending_notes are inert (AC4)", () => {
  test("E13-AC4a: SQLite mode — a FRESH release-engineer closing-signature state (no next_role, pending_notes matching /^Released v/) still HOLDS the lease for a different feature (AC4)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("flease-e13ac4a-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "flease-sql-a",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["Released v3.77.0", "tag: 2f759c3"],
        lastAgent: "release-engineer",
        // nextRole intentionally omitted — SqliteHandoffStorage never
        // persists next_role regardless, but omitting it here matches the
        // AC1/AC2 incident shape faithfully.
      });
      resetSession(dir);
      storage.readState(dir);

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "flease-sql-b",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: [],
        pending_notes: ["PM starting a new feature"],
        cut_approved: true,
      });
      assert.ok(
        result.isError,
        "a fresh SQLite-mode closing-signature state must still hold the lease — the orchestrator call site passes pending_notes: undefined for non-file storage, so the disjunct can never fire (AC4)",
      );
      assert.match(result.content[0].text, /FEATURE_LEASE_HELD/);
      assert.equal(storage.parse(dir).active_feature, "flease-sql-a", "incumbent must remain active_feature after rejection");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });

  test("E13-AC4b: SQLite mode — the SAME closing-signature state, once STALE (past LEASE_TTL_MIN), releases the lease via ordinary TTL auto-expiry (not the E13 disjunct) — unchanged from pre-E13 behavior (AC4)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("flease-e13ac4b-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "flease-sql-a",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["Released v3.77.0", "tag: 2f759c3"],
        lastAgent: "release-engineer",
      });
      // Backdate the SQLite-persisted last_updated column directly (test
      // setup only — bypasses writeState, which always stamps `now`). Mirrors
      // the file-mode backdateLastUpdated() helper's intent for the SQLite
      // row shape; `storage.db` is a plain runtime property (TS `private` is
      // compile-time only), so this is a same-process direct-row poke, not a
      // new public API.
      const backdated = new Date(Date.now() - (LEASE_TTL_MIN + 1) * 60_000).toISOString();
      storage.db
        .prepare("UPDATE handoff_state SET last_updated = ? WHERE workspace_path = ?")
        .run(backdated, dir);
      resetSession(dir);
      storage.readState(dir);

      const preState = storage.parse(dir);
      assert.equal(preState.last_updated, backdated, "sanity: direct row poke backdated last_updated as intended");

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "flease-sql-b",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: [],
        pending_notes: ["PM starting a new feature after incumbent went stale"],
        cut_approved: true,
      });
      assert.ok(
        !result.isError,
        `a stale SQLite-mode incumbent must release the lease via ordinary TTL expiry, unchanged from pre-E13: ${result.content?.[0]?.text}`,
      );
      assert.equal(storage.parse(dir).active_feature, "flease-sql-b");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});

// E10: `lease_override` is a human-attested bypass of FEATURE_LEASE_HELD on any edge. It is file-mode
// only, applies to one write and is never persisted, so no schema bump. The migration heal-write keeps
// the pre-heal last_updated (AC4). Spec: specs/e10-lease-override.md (AC1-AC9). The test named
// "AC4 (e10): ..." must keep its name: the fix's reproduction list uses it.

test("E10-AC1: an audited lease_override (pending_notes[0] matching /^lease-override:/) bypasses FEATURE_LEASE_HELD for THIS write only (file mode, spec AC1)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-e10ac1-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["lease-override: incumbent shipped in a prior session, human confirmed dead"],
    cut_approved: true,
    lease_override: true,
  });
  assert.ok(!result.isError, `an audited lease_override must bypass FEATURE_LEASE_HELD: ${result.content?.[0]?.text}`);
  assert.equal(parseHandoff(ws).active_feature, "flease-b", "the bypassed write must actually claim the new feature's slot");
});

// E592 re-pin (docs/tickets/E592.md S1, rulings R6/R18): LEASE_OVERRIDE_AUDIT_MISSING is folded into
// FEATURE_LEASE_HELD. An unaudited override is still never accepted; it now gets the ordinary lease rejection,
// whose hint names the missing lease-override: first note.
test("E10-AC2a: lease_override:true with EMPTY pending_notes is rejected FEATURE_LEASE_HELD (E592: the audit code is folded) — never silently accepted, and the hint names the missing lease-override: note (spec AC2)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-e10ac2a-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: [],
    cut_approved: true,
    lease_override: true,
  });
  assert.ok(result.isError, "an unaudited lease_override must be rejected");
  assert.match(result.content[0].text, /^⛔ FEATURE_LEASE_HELD\n/, "rejected with the ordinary lease code (E592)");
  assert.doesNotMatch(result.content[0].text, /LEASE_OVERRIDE_AUDIT_MISSING/, "the folded code is never emitted (E592)");
  assert.equal(parseHandoff(ws).active_feature, "flease-a", "the incumbent must remain untouched after the rejected write");
  // E418 hint sufficiency: const-08 states the rule in one line; the rejection hint alone must tell the
  // writer how to repair (which field slot, which prefix).
  const hint = JSON.parse(result.content[0].text.slice(result.content[0].text.indexOf("{"))).hint;
  assert.match(hint, /pending_notes\[0\]/, "hint names the audit-note slot");
  assert.match(hint, /lease-override:/, "hint names the required note prefix");
});

test("E10-AC2b: lease_override:true with a MISMATCHED pending_notes[0] (does not match /^lease-override:/) is likewise rejected FEATURE_LEASE_HELD (E592) with the note hint (spec AC2)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-e10ac2b-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);
  assert.equal(
    isFeatureLeaseHeld(parseHandoff(ws), "flease-b", Date.now(), LEASE_TTL_MIN),
    true,
    `precondition: the seeded incumbent's lease must hold (last_updated=${parseHandoff(ws).last_updated}), else the override classifier never runs`,
  );

  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting a new feature, no audit line"],
    cut_approved: true,
    lease_override: true,
  });
  assert.ok(result.isError, "a mismatched-note lease_override must be rejected");
  assert.match(result.content[0].text, /^⛔ FEATURE_LEASE_HELD\n/);
  assert.doesNotMatch(result.content[0].text, /LEASE_OVERRIDE_AUDIT_MISSING/);
  assert.match(result.content[0].text, /lease-override:/, "the hint names the missing lease-override: note");
  assert.equal(parseHandoff(ws).active_feature, "flease-a");
});

test("E10-AC3: lease_override is transient — write N's bypass does NOT leak forward to write N+1, which is evaluated by the normal FEATURE_LEASE_HELD predicate against the freshly-stamped new incumbent (spec AC3)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-e10ac3-");
  await seedFileState(ws, "flease-a", "sr-engineer", "In_Progress");
  resetSession(ws);
  markStateRead(ws);

  // Write N: audited override claims flease-b, bypassing the flease-a lease.
  const writeN = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-b",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["lease-override: flease-a abandoned, human confirmed"],
    cut_approved: true,
    lease_override: true,
  });
  assert.ok(!writeN.isError, `write N (audited override) must succeed: ${writeN.content?.[0]?.text}`);
  assert.equal(parseHandoff(ws).active_feature, "flease-b");

  // Write N+1: a DIFFERENT feature, omitting lease_override. flease-b is now the fresh incumbent,
  // so the normal FEATURE_LEASE_HELD predicate must hold; no bypass carries forward from write N.
  // Reseed a fresh stamp before N+1 so the lease predicate sees a live incumbent.
  forceSeedStamp(ws, nonSuspectStampAt(-60_000));
  resetSession(ws);
  markStateRead(ws);
  const writeNPlus1 = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-c",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting yet another feature, no override"],
    cut_approved: true,
  });
  assert.ok(writeNPlus1.isError, "write N+1 must be evaluated normally — no residual lease_override bypass");
  assert.match(writeNPlus1.content[0].text, /FEATURE_LEASE_HELD/);
  assert.equal(parseHandoff(ws).active_feature, "flease-b", "flease-b must remain the incumbent after the correctly-rejected write");
});

// --- AC4: the migration heal-write keeps the original last_updated ---
//
// The test name must stay exactly as written: the fix's reproduction list
// names it. The assertion fails if `preserveLastUpdated: true` is removed from
// the heal call site in readHandoffState, because last_updated is then stamped
// to now(); it passes with the fix in place (T-E10-01).
test("AC4 (e10): migration heal-write preserves pre-heal last_updated verbatim", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("flease-e10ac4-");
  const ORIGINAL_LAST_UPDATED = "2026-05-01T00:00:00.000Z";
  // v0-shaped handoff.md — no schema_version key at all (peekVersion collapses
  // absence to VERSION_WHEN_ABSENT=0), so the read below trips the full
  // v0->CURRENT migration chain and fires readHandoffState's fire-and-forget
  // heal-write.
  const v0Content = `---
active_feature: "flease-e10ac4-legacy"
status: "In_Progress"
last_updated: "${ORIGINAL_LAST_UPDATED}"
last_agent: "pm"
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)

---
> System Note: Auto-generated by agent-governance-mcp. Do NOT edit manually.
`;
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), v0Content, "utf-8");
  assert.ok(!/schema_version/.test(v0Content), "sanity: fixture must be v0-shaped (no schema_version key)");
  resetSession(ws);

  // The read triggers runMigrations (v0 -> CURRENT), which fires the
  // fire-and-forget heal-write in readHandoffState. Await one macrotask so
  // the (internally-async, fire-and-forget) heal write settles on disk
  // before we assert.
  readHandoffState(ws);
  await new Promise((resolve) => setImmediate(resolve));

  const healed = parseHandoff(ws);
  assert.equal(
    healed.last_updated,
    ORIGINAL_LAST_UPDATED,
    "the migration heal-write must preserve the pre-heal last_updated verbatim, not stamp now() (AC4)",
  );

  // Practical consequence (the AC4 pin): the SUBSEQUENT different-feature write is
  // evaluated against the ORIGINAL (~2 months stale) age, not a heal-refreshed fresh
  // one, so TTL auto-expiry releases the lease immediately.
  const result = await handleUpdateState({
    workspace_path: ws,
    active_feature: "flease-e10ac4-next",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["PM starting a new feature after the legacy incumbent's lease healed stale"],
    cut_approved: true,
  });
  assert.ok(
    !result.isError,
    `a different-feature write must be accepted against the ORIGINAL stale age, not a heal-refreshed fresh one: ${result.content?.[0]?.text}`,
  );
  assert.equal(parseHandoff(ws).active_feature, "flease-e10ac4-next");
});

// --- AC9 (SQLite mode: lease_override inert) ---

sqliteDescribe("SQLite mode: E10 lease_override is inert (AC9)", () => {
  test("E10-AC9a: SQLite mode — lease_override:true (even correctly audited) has NO effect; the plain FEATURE_LEASE_HELD rejection stands unchanged (spec AC9)", async () => {
    const { dir, dbPath } = mkSqliteWorkspace("flease-e10ac9a-");
    try {
      const storage = new SqliteHandoffStorage(dbPath);
      setActiveStorage(storage);
      await storage.writeState({
        workspacePath: dir,
        activeFeature: "flease-sql-a",
        status: "In_Progress",
        completedTasks: [],
        pendingNotes: ["seed"],
        lastAgent: "sr-engineer",
      });
      resetSession(dir);
      storage.readState(dir);

      const result = await handleUpdateState({
        workspace_path: dir,
        active_feature: "flease-sql-b",
        status: "In_Progress",
        agent_id: "pm",
        completed_tasks: [],
        pending_notes: ["lease-override: SQLite mode, should still be rejected"],
        cut_approved: true,
        lease_override: true,
      });
      assert.ok(
        result.isError,
        "SQLite mode must ignore lease_override entirely — the plain FEATURE_LEASE_HELD rejection stands unchanged (AC9)",
      );
      assert.match(result.content[0].text, /FEATURE_LEASE_HELD/);
      assert.doesNotMatch(result.content[0].text, /LEASE_OVERRIDE_AUDIT_MISSING/);
      assert.equal(storage.parse(dir).active_feature, "flease-sql-a");
    } finally {
      setActiveStorage(new FileHandoffStorage());
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    }
  });
});

// --- AC8 (const-08 §3.1 Lease-Override bullet pinning) ---
//
// Convention: mirrors the skill-text pinning tests above (E13-AC6 and the
// S1-S8 series) — grep-based, targets the
// exact heading/bold-label + load-bearing substrings rather than the full
// prose (prose wording is free-text, not pinned verbatim beyond the load-
// bearing clauses spec AC8 calls out).

test("E10-AC8a: content/const-08-chain-31-mid.md carries the Lease-Override bullet — sanctioned-writer rule, any-edge scope, stricter audit requirement, transient/write-scoped, file-mode only (spec AC8a)", () => {
  const const08 = readContentFile("const-08-chain-31-mid.md");
  assert.ok(const08.includes("**Lease-Override"), "must carry the Lease-Override bullet heading");
  assert.ok(const08.includes("`FEATURE_LEASE_HELD`"), "must backtick-quote the gate it bypasses");
  assert.ok(const08.includes("`lease_override: true`"), "must backtick-quote the field");
  assert.ok(
    const08.includes("Sanctioned writer") && const08.includes("coordinator-attested"),
    "must document the sanctioned-writer / coordinator-attested trust rule (Cut-Approval Gate structural template, spec AC8a)",
  );
  assert.ok(const08.includes("any edge"), "must state the any-edge scope (differs from cut-approval's build-entry pin)");
  assert.ok(
    const08.includes("`pending_notes[0]`") && const08.includes("/^lease-override:/"),
    "must document the stricter audit-note-format requirement",
  );
  // E592 re-pin (const08.lease-else): the ELSE clause names no separate code; the folded code is gone.
  assert.ok(!const08.includes("LEASE_OVERRIDE_AUDIT_MISSING"), "must not name the folded audit-gate code (E592)");
  assert.ok(const08.includes("transient"), "must state the transient/write-scoped lifetime");
  // E418 re-pin: the predicate is stated in words (content/** ships to adopters, so it must not cite
  // the repo-only source path gates/feature-lease.ts); pin the stated predicate and the path's absence.
  assert.ok(const08.includes("incumbent feature non-terminal and fresh"), "must state the lease predicate in words");
  assert.ok(!const08.includes("gates/feature-lease.ts"), "must not cite a repo-only source path from adopter-served content");
});

