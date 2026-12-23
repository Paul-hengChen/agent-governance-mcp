import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { GATE_REGISTRY } from "../dist/gates/registry.js";
import { forceSeedStamp, nonSuspectStampAt } from "./e148-seed-stamp.mjs";

let SqliteHandoffStorage;
try {
  ({ SqliteHandoffStorage } = await import("../dist/tools/storage-sqlite.js"));
} catch {
  console.log("[skip] better-sqlite3 not installed — E509 SQLite-mode tests skipped");
}

const STOP_PREFIX = "stopped — ";

const SCENARIOS = {
  S1: { agent: "sr-engineer", status: "Blocked", reason: `${STOP_PREFIX}the scenario needs a schema change`, held: false },
  S2: { agent: "sr-engineer", status: "Blocked", reason: "awaiting an independent judge", held: true },
  S3: { agent: "sr-engineer", status: "Blocked", reason: undefined, held: true },
  S4: { agent: "sr-engineer", status: "Blocked", reason: `see the note: ${STOP_PREFIX}later`, held: true },
  S5: { agent: "code-reviewer", status: "FAIL", reason: `${STOP_PREFIX}tests red`, held: true },
};

const TITLES = {
  S1: "S1 — a batch stop releases the lease",
  S2: "S2 — an ordinary Blocked still holds the lease",
  S3: "S3 — Blocked with no blocking reason still holds the lease",
  S4: "S4 — the prefix must open the reason",
  S5: "S5 — FAIL with a stopped reason still holds the lease",
};

const INCOMING = (ws) => ({
  workspace_path: ws,
  active_feature: "e900-b",
  status: "In_Progress",
  agent_id: "pm",
  completed_tasks: [],
  pending_notes: ["pm: starting the lane's next ticket"],
  cut_approved: true,
  scope_decision: "single-feature",
});

function assertOutcome(id, result, readFeature) {
  const sc = SCENARIOS[id];
  const text = result.content?.[0]?.text ?? "";
  if (sc.held) {
    assert.ok(result.isError, `${id}: the incumbent must still hold the lease; got success`);
    assert.match(text, /FEATURE_LEASE_HELD/, `${id}: the rejection must be the feature lease`);
    assert.equal(readFeature(), "e900-a", `${id}: the incumbent must stay active_feature after the rejection`);
  } else {
    assert.ok(!/FEATURE_LEASE_HELD/.test(text), `${id}: a batch stop must not hold the lease; got: ${text}`);
    assert.ok(!result.isError, `${id}: the next ticket's write must be accepted; got: ${text}`);
    assert.equal(readFeature(), "e900-b", `${id}: the next ticket must take the lane handoff`);
  }
}

function mkWs(id) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), `e509-${id.toLowerCase()}-`));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

describe("E509 file mode", () => {
  for (const id of Object.keys(SCENARIOS)) {
    test(`${TITLES[id]} (file mode)`, async () => {
      const sc = SCENARIOS[id];
      setActiveStorage(new FileHandoffStorage());
      const ws = mkWs(id);
      try {
        resetSession(ws);
        markStateRead(ws);
        await writeHandoffState({
          workspacePath: ws,
          activeFeature: "e900-a",
          status: sc.status,
          completedTasks: [],
          pendingNotes: ["seed"],
          lastAgent: sc.agent,
          ...(sc.reason !== undefined ? { blockingReason: sc.reason } : {}),
        });
        forceSeedStamp(ws, nonSuspectStampAt(-60_000));
        const seeded = parseHandoff(ws);
        assert.equal(seeded.blocking_reason, sc.reason, `${id}: sanity — the seed persisted the blocking_reason`);
        resetSession(ws);
        markStateRead(ws);

        const result = await handleUpdateState(INCOMING(ws));
        assertOutcome(id, result, () => parseHandoff(ws).active_feature);
      } finally {
        try { fs.rmSync(ws, { recursive: true, force: true }); } catch {}
      }
    });
  }
});

describe("E509 SQLite mode", () => {
  for (const id of Object.keys(SCENARIOS)) {
    const title = `${TITLES[id]} (SQLite mode)`;
    if (!SqliteHandoffStorage) {
      test(`${title} (skipped — no better-sqlite3)`, () => {});
      continue;
    }
    test(title, async () => {
      const sc = SCENARIOS[id];
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), `e509-sql-${id.toLowerCase()}-`));
      try {
        const storage = new SqliteHandoffStorage(path.join(dir, "agc.db"));
        setActiveStorage(storage);
        await storage.writeState({
          workspacePath: dir,
          activeFeature: "e900-a",
          status: sc.status,
          completedTasks: [],
          pendingNotes: ["seed"],
          lastAgent: sc.agent,
          ...(sc.reason !== undefined ? { blockingReason: sc.reason } : {}),
        });
        assert.equal(storage.parse(dir).blocking_reason, sc.reason, `${id}: sanity — SQLite persisted the blocking_reason`);
        resetSession(dir);
        storage.readState(dir);

        const result = await handleUpdateState(INCOMING(dir));
        assertOutcome(id, result, () => storage.parse(dir).active_feature);
      } finally {
        setActiveStorage(new FileHandoffStorage());
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
      }
    });
  }
});

describe("E509 registry: FEATURE_LEASE_HELD entry", () => {
  const entry = () => {
    const e = GATE_REGISTRY.find((g) => g.errorCode === "FEATURE_LEASE_HELD");
    assert.ok(e, "FEATURE_LEASE_HELD must stay registered");
    return e;
  };

  test("R1 — the hint text is byte-unchanged", () => {
    assert.equal(
      entry().hintStatic,
      "A second feature cannot take the workspace slot while the incumbent feature's lease is live " +
        "(per-workspace mutual exclusion: at most one non-terminal feature per workspace_path). " +
        "Wait for the incumbent to reach PASS or for its lease to expire, or run the new feature " +
        "in a separate git worktree (distinct workspace_path).",
    );
  });

  test("R2 — armCondition still names isFeatureLeaseHeld, unchanged", () => {
    assert.equal(entry().armCondition, "isFeatureLeaseHeld(prevState, incoming active_feature, now, LEASE_TTL_MIN)");
  });

  test("R4 — triggerEdge names the batch stop as the exception, with no role:Status pair", () => {
    const t = entry().triggerEdge;
    assert.ok(t.includes(STOP_PREFIX), `triggerEdge must name the "${STOP_PREFIX}" prefix: ${t}`);
    assert.match(t, /Blocked/, "triggerEdge must say the exception is a Blocked handoff");
    assert.match(t, /blocking_reason/, "triggerEdge must say the prefix is on blocking_reason");
    assert.doesNotMatch(t, /\b[a-z][a-z-]*:(In_Progress|PASS|FAIL|Blocked)\b/, "no role:Status pair in triggerEdge");
    assert.doesNotMatch(t, /(^|\s)\/[A-Za-z]|https?:\/\//, "no absolute path or host URL");
  });

  test("R5 — clearingArtifact lists the batch stop", () => {
    const c = entry().clearingArtifact;
    assert.ok(c.includes(STOP_PREFIX), `clearingArtifact must name the "${STOP_PREFIX}" prefix: ${c}`);
    assert.match(c, /Blocked/, "clearingArtifact must say the batch stop is a Blocked handoff");
    assert.match(c, /PASS/);
    assert.match(c, /LEASE_TTL_MIN/);
    assert.match(c, /worktree/);
    assert.doesNotMatch(c, /(^|\s)\/[A-Za-z]|https?:\/\//, "no absolute path or host URL");
  });
});
