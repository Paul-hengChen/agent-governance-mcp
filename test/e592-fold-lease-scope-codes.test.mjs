// Coded by @qa-engineer
// Scenario tests for E592 (docs/tickets/E592.md, S0-S5; S7 is the `npm run check:agent-map` command scenario,
// S8-S10 are re-baselines of existing tests).
// Contract: two gate codes that never fire on their own fold into their neighbours (rulings R6/R18, R7, R20).
// An unaudited lease_override is an ordinary FEATURE_LEASE_HELD rejection whose hint names the missing
// `lease-override:` first note; an audited one still passes. On the design-armed build entry the cut-approval
// step also requires a scope decision (.current/feature-split.md or scope_decision: single-feature), and a
// missing one is a CUT_APPROVAL_REQUIRED rejection naming it: one rejection naming both when both are missing.
// Tests drive public surfaces only: the tw_update_state tool entry a client calls (zod + orchestrator) against
// temp file-mode workspaces.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { writeHandoffState } from "../dist/tools/handoff.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { forceSeedStamp, nonSuspectStampAt } from "./e148-seed-stamp.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const GONE = ["LEASE_OVERRIDE_AUDIT_MISSING", "SCOPE_DECISION_REQUIRED"];
const ARMED_DESIGN = "# design\n\nmode: figma\n\n## Layout / Canvas\n\nx\n";

const text = (r) => r?.content?.[0]?.text ?? "";
const rejected = (r) => Boolean(r?.isError) || text(r).startsWith("⛔");

function envelope(r) {
  const t = text(r);
  const i = t.indexOf("{");
  assert.ok(i >= 0, `expected a JSON envelope in: ${t}`);
  return JSON.parse(t.slice(i));
}

function scratch(t, prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(ws, { recursive: true, force: true }));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

const handoffPath = (ws) => resolveCurrentLanePaths(ws).handoffPath;
const handoffBytes = (ws) => fs.readFileSync(handoffPath(ws), "utf-8");

function armDesign(ws, feature) {
  fs.mkdirSync(path.join(ws, "design"), { recursive: true });
  fs.writeFileSync(path.join(ws, "design", `${feature}.md`), ARMED_DESIGN, "utf-8");
}

// Seed a handoff through the real writer. `stamp` replaces the wall-clock last_updated with a server-shaped
// one: a fixed past date for build-entry tests (no lease in play, same feature), or one minute ago for the
// lease tests, so the incumbent's lease is fresh and FEATURE_LEASE_HELD really holds.
async function seed(ws, { feature, agent = "pm", cutApproved = false, scopeDecision, stamp } = {}) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: ["seed"],
    lastAgent: agent,
    cutApproved,
    ...(scopeDecision ? { scopeDecision } : {}),
  });
  forceSeedStamp(ws, stamp);
  resetSession(ws);
  markStateRead(ws);
}

// One client write through the tool entry (zod + orchestrator); a zod failure surfaces as a rejection.
async function upd(ws, args) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  try {
    return await UPD.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
  } catch (err) {
    return { isError: true, content: [{ type: "text", text: `⛔ ${err.message}` }] };
  }
}

const buildEntry = (feature, extra = {}) => ({
  active_feature: feature,
  status: "In_Progress",
  agent_id: "qa-engineer",
  pending_notes: ["qa-engineer: writing tests"],
  ...extra,
});

// ---------------------------------------------------------------- S0

test("S0 — Both records missing give one rejection naming both", async (t) => {
  // Why (R20): a PM entering build on a design-armed feature clears the edge in one retry only when the one
  // rejection names everything missing; two codes on the same edge from the same predecessor was one too many.
  const ws = scratch(t, "e592-s0-");
  const F = "e592-s0";
  armDesign(ws, F);
  await seed(ws, { feature: F, cutApproved: false });
  const before = handoffBytes(ws);

  const r = await upd(ws, buildEntry(F));
  assert.ok(rejected(r), `the build entry is rejected: ${text(r)}`);
  assert.ok(text(r).startsWith("⛔ CUT_APPROVAL_REQUIRED\n"), `rejected CUT_APPROVAL_REQUIRED: ${text(r)}`);
  assert.equal(text(r).split("⛔").length - 1, 1, "exactly one rejection");
  for (const c of GONE) assert.ok(!text(r).includes(c), `the folded code ${c} is never emitted`);
  const env = envelope(r);
  assert.equal(env.error, "CUT_APPROVAL_REQUIRED");
  assert.ok(env.hint.includes("cut_approved"), `the hint names the cut approval: ${env.hint}`);
  assert.ok(env.hint.includes("scope_decision"), `the hint names the scope decision: ${env.hint}`);
  assert.ok(env.hint.includes(".current/feature-split.md"), `the hint names the split-file route: ${env.hint}`);
  assert.equal(handoffBytes(ws), before, "a rejected write leaves the handoff untouched");
});

// ---------------------------------------------------------------- S1

test("S1 — An override without the note gets the lease rejection", async (t) => {
  // Why (R6/R18): there is one lease code to learn. An override without its audit note gets the ordinary
  // FEATURE_LEASE_HELD rejection, and the hint alone tells the writer how to repair it.
  for (const [label, notes] of [["no note", []], ["a first note without the prefix", ["pm: starting a new feature"]]]) {
    const ws = scratch(t, "e592-s1-");
    await seed(ws, { feature: "e592-incumbent", agent: "sr-engineer", stamp: nonSuspectStampAt(-60_000) });
    const before = handoffBytes(ws);

    const r = await upd(ws, {
      active_feature: "e592-new", status: "In_Progress", agent_id: "pm", pending_notes: notes,
      cut_approved: true, lease_override: true,
    });
    assert.ok(rejected(r), `${label}: the unaudited override is rejected: ${text(r)}`);
    assert.ok(text(r).startsWith("⛔ FEATURE_LEASE_HELD\n"), `${label}: rejected FEATURE_LEASE_HELD: ${text(r)}`);
    assert.ok(!text(r).includes("LEASE_OVERRIDE_AUDIT_MISSING"), `${label}: the folded code is never emitted`);
    const env = envelope(r);
    assert.equal(env.error, "FEATURE_LEASE_HELD");
    assert.ok(env.hint.includes("lease-override:"), `${label}: the hint names the missing lease-override: note: ${env.hint}`);
    assert.ok(env.hint.includes("pending_notes[0]"), `${label}: the hint names the first-note slot: ${env.hint}`);
    assert.equal(handoffBytes(ws), before, `${label}: the incumbent's handoff is untouched`);
  }
});

// ---------------------------------------------------------------- S2

test("S2 — An audited override still passes", async (t) => {
  // Why: folding the code must not take away the human-attested bypass; classifyLeaseOverride still decides
  // that an audited override goes through.
  const ws = scratch(t, "e592-s2-");
  await seed(ws, { feature: "e592-incumbent", agent: "sr-engineer", stamp: nonSuspectStampAt(-60_000) });

  const r = await upd(ws, {
    active_feature: "e592-new", status: "In_Progress", agent_id: "pm",
    pending_notes: ["lease-override: incumbent shipped in a prior session, human confirmed dead"],
    cut_approved: true, lease_override: true,
  });
  assert.ok(!rejected(r), `the audited override passes the lease check: ${text(r)}`);
  assert.equal(new FileHandoffStorage().parse(ws).active_feature, "e592-new", "the new feature took the slot");
});

// ---------------------------------------------------------------- S3

test("S3 — A design-armed cut without a scope decision is a cut-approval rejection", async (t) => {
  // Why (R7): the scope check lives in the cut-approval step now; its rejection carries that step's code and
  // tells the PM which record is missing.
  const ws = scratch(t, "e592-s3-");
  const F = "e592-s3";
  armDesign(ws, F);
  await seed(ws, { feature: F, cutApproved: true });
  const before = handoffBytes(ws);

  const r = await upd(ws, buildEntry(F));
  assert.ok(rejected(r), `the build entry is rejected: ${text(r)}`);
  assert.ok(text(r).startsWith("⛔ CUT_APPROVAL_REQUIRED\n"), `rejected CUT_APPROVAL_REQUIRED: ${text(r)}`);
  assert.ok(!text(r).includes("SCOPE_DECISION_REQUIRED"), "the folded code is never emitted");
  const env = envelope(r);
  assert.equal(env.error, "CUT_APPROVAL_REQUIRED");
  assert.ok(env.hint.includes("scope_decision"), `the hint names the scope decision: ${env.hint}`);
  assert.ok(env.hint.includes(".current/feature-split.md"), `the hint names the split-file route: ${env.hint}`);
  assert.equal(handoffBytes(ws), before, "a rejected write leaves the handoff untouched");
});

// ---------------------------------------------------------------- S4

test("S4 — Either scope record clears it", async (t) => {
  // Why: both clearing artifacts of the old gate (gates/scope-decision.ts, reused) still clear the folded check.
  const wsAttest = scratch(t, "e592-s4a-");
  const F = "e592-s4";
  armDesign(wsAttest, F);
  await seed(wsAttest, { feature: F, cutApproved: true, scopeDecision: "single-feature" });
  const a = await upd(wsAttest, buildEntry(F));
  assert.ok(!rejected(a), `scope_decision: single-feature clears the build entry: ${text(a)}`);
  assert.equal(new FileHandoffStorage().parse(wsAttest).last_agent, "qa-engineer");

  const wsSplit = scratch(t, "e592-s4b-");
  armDesign(wsSplit, F);
  fs.writeFileSync(path.join(wsSplit, ".current", "feature-split.md"), "# split decision\n\n- feat A\n- feat B\n");
  await seed(wsSplit, { feature: F, cutApproved: true });
  const b = await upd(wsSplit, buildEntry(F));
  assert.ok(!rejected(b), `.current/feature-split.md clears the build entry: ${text(b)}`);
  assert.equal(new FileHandoffStorage().parse(wsSplit).last_agent, "qa-engineer");
});

// ---------------------------------------------------------------- S5

test("S5 — Non-design work is untouched", async (t) => {
  // Why: the scope decision is required only when the design file is armed; non-design work needs the cut
  // approval alone, as before.
  const ws = scratch(t, "e592-s5-");
  const F = "e592-s5";
  await seed(ws, { feature: F, cutApproved: true });
  const r = await upd(ws, buildEntry(F));
  assert.ok(!rejected(r), `a cut-approved non-design build entry is accepted: ${text(r)}`);
  assert.equal(new FileHandoffStorage().parse(ws).last_agent, "qa-engineer");
});
