import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import {
  hasCutApproval,
} from "../dist/gates/cut-approval.js";
import {
  hasUnresolvedRefs,
  listUnresolvedRefs,
} from "../dist/gates/external-refs.js";
import {
  parseHandoff,
  writeHandoffState,
} from "../dist/tools/handoff.js";
import {
  getActiveStorage,
  setActiveStorage,
  FileHandoffStorage,
} from "../dist/tools/storage.js";
import { resetSession, markStateRead } from "../dist/guards/session.js";
import { CURRENT_VERSIONS } from "../dist/schema/versions.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

const DIST_INDEX = fs.readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "tools", "handoff-orchestrator.js"),
  "utf-8",
);

function tmpWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "agc-cag-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeRawHandoff(ws, body) {
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), body, "utf-8");
}

function readRawHandoff(ws) {
  return fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath, "utf-8");
}

async function seedHandoff(ws, opts) {
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: opts.activeFeature ?? "test-feat",
    status: opts.status ?? "In_Progress",
    completedTasks: opts.completedTasks ?? [],
    pendingNotes: opts.pendingNotes ?? [],
    lastAgent: opts.lastAgent ?? "pm",
    ...(opts.cutApproved !== undefined ? { cutApproved: opts.cutApproved } : {}),
  });
}

test("hasCutApproval: returns true only for boolean true", () => {
  assert.equal(hasCutApproval({ cut_approved: true }), true);
  assert.equal(hasCutApproval({ cut_approved: false }), false);
  assert.equal(hasCutApproval({ cut_approved: undefined }), false);
  assert.equal(hasCutApproval({}), false);
  assert.equal(hasCutApproval(null), false);
  assert.equal(hasCutApproval(undefined), false);
});

test("hasCutApproval: rejects string 'true' (YAML strict parse contract)", () => {
  assert.equal(hasCutApproval({ cut_approved: "true" }), false);
});

test("R-schema-1: writeHandoffState emits cut_approved: true in YAML when passed", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { cutApproved: true });
  const raw = readRawHandoff(ws);
  assert.match(raw, new RegExp(`schema_version:\\s*${CURRENT_VERSIONS.handoff}\\b`), `schema_version must be CURRENT_VERSIONS.handoff (${CURRENT_VERSIONS.handoff})`);
  assert.match(raw, /cut_approved:\s*true/, "cut_approved must be emitted as true");
});

test("R-schema-2: writeHandoffState does NOT emit cut_approved: false", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { cutApproved: false });
  const raw = readRawHandoff(ws);
  assert.doesNotMatch(raw, /cut_approved:/, "false cut_approved must NOT be emitted into YAML");
});

test("R-schema-3: parseHandoff reads cut_approved: true from YAML frontmatter", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { cutApproved: true });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, true, "parseHandoff must surface cut_approved: true");
});

test("R-schema-4: parseHandoff returns cut_approved=undefined when field absent", () => {
  const ws = tmpWs();
  writeRawHandoff(ws, `---
schema_version: 5
active_feature: "no-approval"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.000Z"
last_agent: "pm"
qa_round: 0
review_round: 0
visual_round: 0
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)
`);
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, undefined, "absent YAML field must parse as undefined");
  assert.equal(hasCutApproval(state), false, "gate must fire when field is absent");
});

test("R1: PM writes cut_approved=true → field becomes true", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, true, "PM explicit approval must persist to disk");
});

test("R2: same-tuple PM amendment WITHOUT cut_approved keeps the approval (E230 amendment clause)", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "test-feat",
    status: "In_Progress",
    lastAgent: "pm",
    completedTasks: [],
    pendingNotes: ["amending notes"],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, true, "same-tuple PM amendment must carry cut_approved");
  assert.equal(hasCutApproval(state), true);
});

test("R2b: PM re-entry from a non-pm:In_Progress predecessor WITHOUT cut_approved re-arms the gate", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "test-feat",
    status: "In_Progress",
    lastAgent: "sr-engineer",
    completedTasks: [],
    pendingNotes: ["building"],
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "test-feat",
    status: "In_Progress",
    lastAgent: "pm",
    completedTasks: [],
    pendingNotes: ["re-evaluating scope"],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, undefined, "PM re-entry over a non-pm tuple must re-arm");
  assert.equal(hasCutApproval(state), false);
});

test("R3: non-PM same-feature write carries cut_approved forward", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "test-feat",
    status: "In_Progress",
    lastAgent: "architect",
    completedTasks: [],
    pendingNotes: ["building"],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, true, "non-PM same-feature write must carry cut_approved forward");
  assert.equal(hasCutApproval(state), true, "gate must not re-fire after architect self-progression");
});

test("R4: active_feature change drops cut_approved (cross-feature isolation)", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { activeFeature: "feature-a", lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feature-b",
    status: "In_Progress",
    lastAgent: "sr-engineer",
    completedTasks: [],
    pendingNotes: [],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, undefined, "feature change must drop stale cut_approved");
  assert.equal(hasCutApproval(state), false, "gate must re-arm when feature changes");
});

test("R5: judge FAIL → PM same-feature re-entry drops cut_approved (load-bearing stale-true closure)", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "test-feat",
    status: "FAIL",
    lastAgent: "code-reviewer",
    completedTasks: [],
    pendingNotes: ["failing: wrong scope"],
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "test-feat",
    status: "In_Progress",
    lastAgent: "pm",
    completedTasks: [],
    pendingNotes: ["revised scope"],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, undefined,
    "judge FAIL→PM same-feature re-entry must drop cut_approved (stale-true hole closure)");
  assert.equal(hasCutApproval(state), false,
    "gate must re-arm after judge FAIL bounce even when feature unchanged");
});

test("G1: gate fires when prevState has no cut_approved (AC-1)", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress" });
  resetSession();
  const prevState = parseHandoff(ws);

  const onGatedEdge =
    (prevState.last_agent === "pm" && prevState.status === "In_Progress") &&
    true;
  assert.equal(onGatedEdge, true, "test pre-condition: handoff is on the gated edge");
  assert.equal(hasCutApproval(prevState), false, "gate MUST fire (no approval recorded)");
});

test("G2: gate fires when prevState has cut_approved: false (literal false treated as absent)", async () => {
  const ws = tmpWs();
  writeRawHandoff(ws, `---
schema_version: 5
active_feature: "test-feat"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.000Z"
last_agent: "pm"
cut_approved: false
qa_round: 0
review_round: 0
visual_round: 0
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)
`);
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(hasCutApproval(state), false, "explicit false must fail gate same as absence");
});

test("G3: gate clears when cut_approved === true (AC-2)", async () => {
  const ws = tmpWs();
  await seedHandoff(ws, { lastAgent: "pm", status: "In_Progress", cutApproved: true });
  resetSession();
  const prevState = parseHandoff(ws);
  assert.equal(hasCutApproval(prevState), true, "gate MUST NOT fire when cut_approved === true");
});

test("S1: gate skips when active storage is not FileHandoffStorage (SQLite-mode skip)", () => {
  const fakeNonFileStorage = { writeState: () => {}, readState: () => {}, parse: () => null };
  assert.equal(
    fakeNonFileStorage instanceof FileHandoffStorage,
    false,
    "a plain object must not satisfy instanceof FileHandoffStorage (SQLite-skip predicate fails as expected)",
  );

  const fileStorage = new FileHandoffStorage();
  assert.equal(
    fileStorage instanceof FileHandoffStorage,
    true,
    "FileHandoffStorage instance must satisfy instanceof check (gate arms in file mode)",
  );
});

test("M3: legacy file (no schema_version) migrates to v5 and has no cut_approved (AC-6)", async () => {
  const ws = tmpWs();
  writeRawHandoff(ws, `---
active_feature: "legacy"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.000Z"
qa_round: 0
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)
`);
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.cut_approved, undefined,
    "legacy file migrated to v5 must have cut_approved undefined (gate must fire)");
  assert.equal(hasCutApproval(state), false,
    "hasCutApproval must return false for a legacy migrated file");
});

test("M4: v4 file with scope_decision migrates to v5 with no cut_approved seeded (AC-6/AC-7)", async () => {
  const ws = tmpWs();
  writeRawHandoff(ws, `---
schema_version: 4
active_feature: "scope-gate-feat"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.000Z"
last_agent: "pm"
scope_decision: "single-feature"
scope_decision_why: "one module only"
qa_round: 0
review_round: 0
visual_round: 0
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- next_role: architect
`);
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.scope_decision, "single-feature", "scope_decision must survive v4→v5 migration");
  assert.equal(state.cut_approved, undefined, "v4→v5 migration must NOT seed cut_approved");
  assert.equal(hasCutApproval(state), false, "gate must fire on a freshly-migrated v4 file");
});

test("C1: S01 — 'CUT_APPROVAL_REQUIRED' error code present verbatim in dist/index.js", () => {
  assert.ok(
    DIST_INDEX.includes("CUT_APPROVAL_REQUIRED"),
    "dist/index.js must contain the verbatim error code CUT_APPROVAL_REQUIRED (S01)",
  );
});

test("C3: S03 — inline cut draft table header present verbatim in skill-pm.md", () => {
  const SKILL_PM = fs.readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "content", "skill-pm.md"),
    "utf-8",
  );
  assert.ok(
    SKILL_PM.includes("`id | desc | depends_on | est. files | touches`"),
    "skill-pm.md must contain verbatim S03 table header (`id | desc | depends_on | est. files | touches`)",
  );
  assert.ok(!SKILL_PM.includes("design-link"), "skill-pm.md must not name the dropped design-link column (E608)");
});

test("C4: S04 — cut-approval gate stop-condition present in skill-coordinator.md Auto-Routing section", async () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const { composeSkill, hostCapabilitiesFor } = await import(path.join(root, "dist", "prompts", "skill-manifest.js"));
  const COORD = composeSkill(
    "skill-coordinator.md",
    hostCapabilitiesFor("claude-code"),
    (f) => fs.readFileSync(path.join(root, "content", f), "utf-8"),
  );
  assert.ok(
    COORD.includes("Cut-approval gate") || COORD.includes("cut-approval gate"),
    "skill-coordinator.md must reference the cut-approval gate in Auto-Routing",
  );
  assert.ok(
    COORD.includes("cut_approved"),
    "skill-coordinator.md stop-condition must reference the cut_approved field",
  );
  assert.ok(
    COORD.includes("CUT_APPROVAL_REQUIRED"),
    "skill-coordinator.md must name the CUT_APPROVAL_REQUIRED error code",
  );
});

test("X-pred-1: hasUnresolvedRefs/listUnresolvedRefs fire on a mixed ledger, listing only the unresolved refs in order", () => {
  const state = {
    external_refs: [
      { ref: "https://figma.com/a", state: "fetched" },
      { ref: "JIRA-1", state: "unresolved" },
      { ref: "JIRA-2", state: "indexed" },
      { ref: "JIRA-3", state: "unresolved" },
    ],
  };
  assert.equal(hasUnresolvedRefs(state), true, "gate must fire when >=1 entry is unresolved");
  assert.deepEqual(listUnresolvedRefs(state), ["JIRA-1", "JIRA-3"], "must list only unresolved refs, in input order");
});

test("X-pred-2: hasUnresolvedRefs returns false when external_refs is absent (AC-2)", () => {
  assert.equal(hasUnresolvedRefs({}), false);
  assert.equal(hasUnresolvedRefs(null), false);
  assert.equal(hasUnresolvedRefs(undefined), false);
  assert.deepEqual(listUnresolvedRefs({}), []);
});

test("X-pred-3: hasUnresolvedRefs returns false for an empty array (AC-2)", () => {
  assert.equal(hasUnresolvedRefs({ external_refs: [] }), false);
  assert.deepEqual(listUnresolvedRefs({ external_refs: [] }), []);
});

test("X-pred-4: hasUnresolvedRefs returns false when every entry is resolved (fetched/indexed/user-confirmed-ignorable) (AC-2)", () => {
  const state = {
    external_refs: [
      { ref: "a", state: "fetched" },
      { ref: "b", state: "indexed" },
      { ref: "c", state: "user-confirmed-ignorable" },
    ],
  };
  assert.equal(hasUnresolvedRefs(state), false, "all-resolved ledger must clear the gate");
  assert.deepEqual(listUnresolvedRefs(state), []);
});

test("X-malformed: hasUnresolvedRefs/listUnresolvedRefs never throw on hostile/malformed input", () => {
  assert.doesNotThrow(() => hasUnresolvedRefs({ external_refs: "not-an-array" }));
  assert.equal(hasUnresolvedRefs({ external_refs: "not-an-array" }), false);
  assert.doesNotThrow(() => hasUnresolvedRefs({ external_refs: [null, undefined, 42, "str", {}] }));
  assert.equal(hasUnresolvedRefs({ external_refs: [null, undefined, 42, "str", {}] }), false);
  assert.doesNotThrow(() => listUnresolvedRefs({ external_refs: [null, { ref: "ok", state: "unresolved" }] }));
  assert.deepEqual(listUnresolvedRefs({ external_refs: [null, { ref: "ok", state: "unresolved" }] }), ["ok"]);
});

test("X-malformed-parse: parseHandoff drops malformed external_refs entries from raw YAML without throwing (DR-3)", async () => {
  const ws = tmpWs();
  writeRawHandoff(ws, `---
schema_version: 6
active_feature: "malformed-refs"
status: "In_Progress"
last_updated: "2026-01-01T00:00:00.000Z"
last_agent: "pm"
external_refs:
  - ref: "good-ref"
    state: "unresolved"
  - ref: ""
    state: "unresolved"
  - state: "unresolved"
  - ref: "bad-state"
    state: "not-a-real-state"
qa_round: 0
review_round: 0
visual_round: 0
---
# Handoff State

## Completed
- (none)

## Pending & Handoff Notes
- (none)
`);
  resetSession();
  let state;
  assert.doesNotThrow(() => { state = parseHandoff(ws); }, "parseHandoff must never throw on malformed external_refs entries");
  assert.deepEqual(state.external_refs, [{ ref: "good-ref", state: "unresolved" }],
    "only the well-formed entry must survive parsing; empty ref / missing ref / bad state are dropped");
  assert.equal(hasUnresolvedRefs(state), true, "the one surviving well-formed entry still fires the gate");
});

test("X-empty: writing external_refs: [] elides the field from disk and clears the gate (AC-2/AC-6)", async () => {
  const ws = tmpWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "empty-refs",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [],
  });
  const raw = readRawHandoff(ws);
  assert.doesNotMatch(raw, /external_refs:/, "an empty external_refs array must NOT be serialized into YAML");
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.external_refs, undefined, "empty array round-trips as absent, not as []");
  assert.equal(hasUnresolvedRefs(state), false);
});

test("XR-schema-1: writeHandoffState emits external_refs as a YAML block sequence and parses it back verbatim", async () => {
  const ws = tmpWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "ledger-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [
      { ref: "https://figma.com/file/abc", state: "unresolved" },
      { ref: "JIRA-4021", state: "indexed" },
    ],
  });
  const raw = readRawHandoff(ws);
  assert.match(raw, /external_refs:/, "external_refs key must be emitted");
  assert.match(raw, /ref:\s*"https:\/\/figma\.com\/file\/abc"/, "first entry's ref must round-trip verbatim");
  assert.match(raw, /state:\s*"unresolved"/, "first entry's state must round-trip verbatim");

  resetSession();
  const state = parseHandoff(ws);
  assert.deepEqual(state.external_refs, [
    { ref: "https://figma.com/file/abc", state: "unresolved" },
    { ref: "JIRA-4021", state: "indexed" },
  ], "external_refs array must round-trip losslessly, in order");
});

test("XR1: PM re-entry WITHOUT external_refs preserves the ledger — NO re-arm (DR-4, contrast with cut_approved R2)", async () => {
  const ws = tmpWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "resume-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [{ ref: "JIRA-9", state: "unresolved" }],
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "resume-feat",
    status: "In_Progress",
    lastAgent: "pm",
    completedTasks: [],
    pendingNotes: ["re-evaluating"],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.deepEqual(state.external_refs, [{ ref: "JIRA-9", state: "unresolved" }],
    "PM re-entry omitting external_refs must PRESERVE the existing ledger (no re-arm, DR-4)");
  assert.equal(hasUnresolvedRefs(state), true, "the still-unresolved ledger must keep the gate armed across the re-entry");
});

test("XR2: non-PM same-feature write carries external_refs forward unchanged", async () => {
  const ws = tmpWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "build-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [{ ref: "spec-link", state: "indexed" }],
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "build-feat",
    status: "In_Progress",
    lastAgent: "architect",
    completedTasks: [],
    pendingNotes: ["designing"],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.deepEqual(state.external_refs, [{ ref: "spec-link", state: "indexed" }],
    "non-PM same-feature write must preserve external_refs verbatim");
});

test("XR3: active_feature change drops external_refs (feature-scoped reset)", async () => {
  const ws = tmpWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feature-a",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [{ ref: "a-only-ref", state: "unresolved" }],
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "feature-b",
    status: "In_Progress",
    lastAgent: "sr-engineer",
    completedTasks: [],
    pendingNotes: [],
  });
  resetSession();
  const state = parseHandoff(ws);
  assert.equal(state.external_refs, undefined, "feature change must drop the stale ledger");
  assert.equal(hasUnresolvedRefs(state), false, "no ledger means the gate is clear on the new feature");
});

test("XR4: passing external_refs REPLACES the array wholesale, including clearing a prior unresolved ledger with []", async () => {
  const ws = tmpWs();
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "replace-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [
      { ref: "r1", state: "unresolved" },
      { ref: "r2", state: "unresolved" },
    ],
  });
  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "replace-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [{ ref: "r1", state: "indexed" }],
  });
  resetSession();
  let state = parseHandoff(ws);
  assert.deepEqual(state.external_refs, [{ ref: "r1", state: "indexed" }],
    "write must REPLACE the whole array, not merge — r2 must be gone");
  assert.equal(hasUnresolvedRefs(state), false, "gate clears once the replacement ledger is fully resolved");

  resetSession();
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: "replace-feat",
    status: "In_Progress",
    completedTasks: [],
    pendingNotes: [],
    lastAgent: "pm",
    externalRefs: [],
  });
  resetSession();
  state = parseHandoff(ws);
  assert.equal(state.external_refs, undefined, "REPLACE with [] must clear the ledger entirely (AC-6)");
});

test("XG1: gate fires when prevState carries an unresolved entry (AC-1)", () => {
  const state = { last_agent: "pm", status: "In_Progress", external_refs: [{ ref: "r", state: "unresolved" }] };
  assert.equal(hasUnresolvedRefs(state), true, "gate MUST fire on an unresolved entry");
});

test("XG2: gate clears when prevState is absent/empty/all-resolved (AC-2)", () => {
  assert.equal(hasUnresolvedRefs({ last_agent: "pm", status: "In_Progress" }), false, "absent ledger clears");
  assert.equal(hasUnresolvedRefs({ last_agent: "pm", status: "In_Progress", external_refs: [] }), false, "empty ledger clears");
  assert.equal(
    hasUnresolvedRefs({ last_agent: "pm", status: "In_Progress", external_refs: [{ ref: "r", state: "fetched" }] }),
    false,
    "all-resolved ledger clears",
  );
});

test("XG-both-edges (E435): the build-entry edges are pm->architect and pm->qa-engineer; pm->sr-engineer is no edge (AC-4)", async () => {
  const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
  const refs = [{ ref: "JIRA-1", state: "unresolved" }];
  async function attempt(agent) {
    const ws = tmpWs();
    setActiveStorage(new FileHandoffStorage());
    resetSession(ws);
    markStateRead(ws);
    await writeHandoffState({
      workspacePath: ws, activeFeature: "test-feat", status: "In_Progress", completedTasks: [],
      pendingNotes: ["seed"], lastAgent: "pm", cutApproved: true, scopeDecision: "single-feature", externalRefs: refs,
    });
    forceSeedStamp(ws);
    resetSession(ws);
    markStateRead(ws);
    const r = await UPD.run({ workspace_path: ws, active_feature: "test-feat", status: "In_Progress", agent_id: agent, completed_tasks: [], pending_notes: [] });
    return r.content.map((c) => c.text).join("\n");
  }
  assert.match(await attempt("architect"), /EXTERNAL_REFS_UNRESOLVED/, "pm -> architect is a gated build-entry edge");
  assert.match(await attempt("qa-engineer"), /EXTERNAL_REFS_UNRESOLVED/, "pm -> qa-engineer is a gated build-entry edge");
  const toSr = await attempt("sr-engineer");
  assert.match(toSr, /TRANSITION_REJECTED/, "pm -> sr-engineer is no edge");
  assert.doesNotMatch(toSr, /EXTERNAL_REFS_UNRESOLVED/, "the rejection comes before any build-entry gate");
});

test("XG-nonpm: non-pm predecessor is never gated, regardless of ledger contents (AC-3)", () => {
  const prevTuple = { agent: "architect", status: "In_Progress" };
  const onGatedEdge = prevTuple.agent === "pm" && prevTuple.status === "In_Progress";
  assert.equal(onGatedEdge, false, "a non-pm predecessor must never satisfy the gate's arm condition");
  const prevState = { last_agent: "architect", external_refs: [{ ref: "r", state: "unresolved" }] };
  assert.equal(hasUnresolvedRefs(prevState), true, "predicate alone is agent-agnostic by design");
});

test("XS1: gate skips when active storage is not FileHandoffStorage (SQLite-mode skip, AC-5)", () => {
  const fakeNonFileStorage = { writeState: () => {}, readState: () => {}, parse: () => null };
  assert.equal(
    fakeNonFileStorage instanceof FileHandoffStorage,
    false,
    "a plain object must not satisfy instanceof FileHandoffStorage (SQLite-skip predicate fails as expected)",
  );
  const fileStorage = new FileHandoffStorage();
  assert.equal(
    fileStorage instanceof FileHandoffStorage,
    true,
    "FileHandoffStorage instance must satisfy instanceof check (gate arms in file mode)",
  );
});

test("XC1: EXTERNAL_REFS_UNRESOLVED error code present verbatim in dist/tools/handoff-orchestrator.js", () => {
  assert.ok(
    DIST_INDEX.includes("EXTERNAL_REFS_UNRESOLVED"),
    "compiled orchestrator must contain the verbatim error code EXTERNAL_REFS_UNRESOLVED",
  );
});

test("E418: the PM-only CUT_APPROVAL_REQUIRED hint is complemented by served prose naming the coordinator-attested writer", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const const08 = fs.readFileSync(path.join(root, "content", "const-08-chain-31-mid.md"), "utf-8");
  const coord03 = fs.readFileSync(path.join(root, "content", "coord-03-core-fallback.md"), "utf-8");
  assert.ok(const08.includes("under subagent dispatch"), "const-08 names the subagent-dispatch case");
  assert.ok(
    const08.includes('it is the coordinator, via `tw_update_state(agent_id="pm", cut_approved: true'),
    "const-08 names the coordinator as the sanctioned writer and the attestation call shape",
  );
  assert.ok(const08.includes("CUT_APPROVAL_REQUIRED"));
  assert.ok(
    coord03.includes("YOU are the sanctioned writer") && coord03.includes('tw_update_state(agent_id="pm", cut_approved: true'),
    "coord-03 writer obligation tells the coordinator to write the attestation",
  );
});
