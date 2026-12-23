import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

function mkWs(prefix = "e128orc-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedCutApprovedPm(ws, feature) {
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["pm: cutting the ticket"],
    lastAgent: "pm",
    cutApproved: true,
  });
  forceSeedStamp(ws);
}

test("E128-ORC: sr-engineer self-repairs a malformed Blocked record through the real 19-step pipeline WITHOUT releasing the feature lease", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs("e128orc-repair-");
  const feature = "e128orc-incident";
  await seedCutApprovedPm(ws, feature);

  resetSession(ws);
  markStateRead(ws);
  const entry = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "qa-engineer",
    completed_tasks: [],
    pending_notes: ["qa-engineer: no new test needed"],
  });
  assert.ok(!entry.isError, `pm -> qa-engineer build-entry hop must succeed: ${entry.content?.[0]?.text}`);
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(ws, "qa_reports", `no-new-test_${feature}.txt`), "S1 | covered by the replay itself\n");
  const build = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "In_Progress",
    agent_id: "sr-engineer",
    completed_tasks: [],
    pending_notes: ["sr-engineer: starting the fix"],
  });
  assert.ok(!build.isError, `qa-engineer -> sr-engineer hop must succeed: ${build.content?.[0]?.text}`);
  assert.equal(parseHandoff(ws).hop_count, 2, "the two build hops must tick hop_count to 2");

  const halt = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "Blocked",
    agent_id: "sr-engineer",
    completed_tasks: [],
    blocking_reason: 'MALFORMED <parameter name="pending_notes">leaked',
    pending_notes: [],
  });
  assert.ok(!halt.isError, `the initial (malformed) Blocked write must itself succeed — it is a real halt: ${halt.content?.[0]?.text}`);
  const afterHalt = parseHandoff(ws);
  assert.equal(afterHalt.status, "Blocked");
  assert.equal(afterHalt.hop_count, 2, "a same-agent status change (In_Progress -> Blocked) is not a role transition and must not tick hop_count");

  const repair = await handleUpdateState({
    workspace_path: ws,
    active_feature: feature,
    status: "Blocked",
    agent_id: "sr-engineer",
    completed_tasks: [],
    blocking_reason: "REPAIRED: awaiting human on tagged unpushed release",
    pending_notes: ["sr-engineer: corrected the malformed payload, still blocked on the human release decision"],
  });
  assert.ok(
    !repair.isError,
    `the same-agent Blocked->Blocked repair write must be ACCEPTED by the real pipeline: ${repair.content?.[0]?.text}`,
  );

  const afterRepair = parseHandoff(ws);
  assert.equal(afterRepair.status, "Blocked", "status must stay Blocked — the repair must never misstate progress as In_Progress");
  assert.equal(
    afterRepair.blocking_reason,
    "REPAIRED: awaiting human on tagged unpushed release",
    "the corrected blocking_reason must persist to disk",
  );
  assert.deepEqual(
    afterRepair.pending_notes,
    ["sr-engineer: corrected the malformed payload, still blocked on the human release decision"],
    "the corrected notes must persist to disk, replacing the malformed content",
  );
  assert.equal(afterRepair.last_agent, "sr-engineer", "last_agent must still be sr-engineer after its own self-loop");
  assert.equal(afterRepair.hop_count, 2, "hop_count must NOT move across the Blocked->Blocked repair (self-loops are not counted role transitions, DR-9)");
  assert.equal(afterRepair.next_role, undefined, "the repair write must record no next_role terminal marker");

  const intruder = await handleUpdateState({
    workspace_path: ws,
    active_feature: "e128orc-a-different-feature",
    status: "In_Progress",
    agent_id: "pm",
    completed_tasks: [],
    pending_notes: ["pm: attempting to start an unrelated feature while the incident feature is still Blocked"],
    cut_approved: true,
  });
  assert.ok(
    intruder.isError,
    "a different feature's pm entry must be REJECTED — the repair must not have released the lease",
  );
  assert.match(intruder.content[0].text, /FEATURE_LEASE_HELD/, "the rejection must be the feature-lease gate specifically, not some other gate");

  const final = parseHandoff(ws);
  assert.equal(final.active_feature, feature, "the incident feature must remain active_feature — no clobber from the rejected intruder");
  assert.equal(final.status, "Blocked", "the incident feature must remain Blocked, still awaiting the human release decision");
});

test("E128-ORC-2 (negative control): before the repair, the SAME malformed record has no self-correcting edge other than the one E128 adds — a status-misstating edge is what the incident actually hit", () => {
  return import("../dist/tools/transitions.js").then(({ ALLOWED_TRANSITIONS }) => {
    const row = ALLOWED_TRANSITIONS.get("sr-engineer:Blocked") ?? [];
    const hasStaticSelfLoop = row.some((c) => c.agent === "sr-engineer" && c.status === "Blocked");
    assert.equal(
      hasStaticSelfLoop,
      false,
      "the static ALLOWED table must NOT carry a sr-engineer:Blocked -> sr-engineer:Blocked row — the repair edge is deliberately the step-3 fast path only, per the E128 cut's shape (a), not a table edit",
    );
  });
});
