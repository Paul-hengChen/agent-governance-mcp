// Coded by @qa-engineer
// Scenario tests for docs/tickets/E556.md S1, S4, S17, S18 (spec specs/e556-judge-report-fields.md).
// Invariant: code-reviewer passes the judge-report facts as tw_update_state fields
// (qa_suite_result.exit_code / .failed, expected_red_diff, ac_execution_log). The zod boundary and the
// hand-written JSON copy agree on the keys and refuse malformed values before any gate runs, so no value can add
// lines to a report section; a new feature is stamped evidence schema 4; SQLite mode records exactly what it
// recorded before; and the served code-reviewer SOP tells the judge to pass the fields instead of hand-writing
// the two report sections. Writes go through the real tool entry (TOOL_REGISTRY.run -> zod -> orchestrator)
// against temp workspaces under os.tmpdir(). Control and separator characters are \u escapes on purpose.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { EVIDENCE_SCHEMA_CURRENT } from "../dist/gates/evidence-schema.js";
import { buildCodeReviewerPrompt } from "../dist/prompts/code-reviewer.js";
import { stripOriginTags } from "../dist/prompts/build.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

let SqliteHandoffStorage;
try {
  SqliteHandoffStorage = (await import("../dist/tools/storage-sqlite.js")).SqliteHandoffStorage;
} catch {
  console.log("[skip] better-sqlite3 not installed -- SQLite e556 S17 skipped");
}

const UPDATE = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const text = (r) => r?.content?.[0]?.text ?? "";
const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanup.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seed(ws, feature, opts = {}) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status: "In_Progress", completedTasks: [],
    pendingNotes: ["seed"], lastAgent: "code-reviewer", cutApproved: true, ...opts,
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}

// Run the tool entry; a zod failure throws synchronously from run(), so fold it into one result shape.
async function run(ws, args) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  try {
    const r = await UPDATE.run({ workspace_path: ws, pending_notes: ["e556"], ...args });
    return { threw: false, isError: Boolean(r.isError), text: text(r) };
  } catch (err) {
    return { threw: true, isError: true, text: String(err?.message ?? err) };
  }
}

const handoffBytes = (ws) => fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath);

// A FAIL write carries the fields with no rule attached (ticket: "A FAIL write needs none of the fields; the
// ones it carries are written"), so a well-formed value is accepted end to end on a no-pin feature.
const FAIL_ARGS = (feature, extra) => ({
  active_feature: feature, status: "FAIL", agent_id: "code-reviewer", review_verdict: "CHANGES_REQUESTED",
  review_task_ids: ["T-1"], completed_tasks: [], blocking_reason: "e556 schema probe", qa_review: "findings", ...extra,
});

const GOOD_SUITE = { passed: 3, total: 5, failed: 2, exit_code: 1, command: "npm test" };
const GOOD_ERD_OBJECT = {
  manifest_entries: 2,
  still_red: [{ test: "test/a.test.mjs | S1: a", disposition: "scenario not built" }],
  red_off_manifest: [{ test: "test/b.test.mjs | b", disposition: "regression" }],
};
const GOOD_ACL = [
  { scenario_id: "S1", ran: "node --test test/a.test.mjs", outcome: "exit 1", result: "fail" },
  { scenario_id: "S2", ran: "npm test", outcome: "exit 0", result: "pass" },
  { scenario_id: "S3", ran: "open the file", outcome: "not run here", result: "manual" },
];

// ---------------------------------------------------------------- S1

test("S1: the new fields are accepted and shape-checked — well-formed writes pass zod, malformed ones are refused by the schema", async () => {
  // Why: the server writes these values into report sections line by line; the schema is the only thing that
  // keeps a value from adding lines or rows, so every malformed shape must stop at the boundary.
  for (const erd of [GOOD_ERD_OBJECT, "skipped-no-manifest"]) {
    const ws = mkWs("e556-s1ok-");
    await seed(ws, "e556-s1");
    const r = await run(ws, FAIL_ARGS("e556-s1", {
      qa_suite_result: GOOD_SUITE, expected_red_diff: erd, ac_execution_log: GOOD_ACL,
    }));
    assert.equal(r.threw, false, `well-formed fields must pass the schema (expected_red_diff ${typeof erd}): ${r.text}`);
    assert.equal(r.isError, false, `a FAIL carrying well-formed fields is accepted: ${r.text}`);
  }
  // Boundary positives: the limits themselves are accepted.
  {
    const ws = mkWs("e556-s1edge-");
    await seed(ws, "e556-s1e");
    const r = await run(ws, FAIL_ARGS("e556-s1e", {
      qa_suite_result: { passed: 0, total: 1, failed: 0, exit_code: 255 },
      expected_red_diff: {
        manifest_entries: 0,
        still_red: Array.from({ length: 200 }, (_, i) => ({ test: "t".repeat(500), disposition: `d${i}`.padEnd(200, "x") })),
        red_off_manifest: [],
      },
      ac_execution_log: [{ scenario_id: "S".repeat(64), ran: "r".repeat(300), outcome: "o".repeat(200), result: "pass" }],
    }));
    assert.equal(r.threw, false, `limit values pass the schema: ${r.text}`);
  }

  const row = (over = {}) => ({ test: "test/a.test.mjs | a", disposition: "why", ...over });
  const entry = (over = {}) => ({ scenario_id: "S1", ran: "npm test", outcome: "exit 0", result: "pass", ...over });
  const erd = (over = {}) => ({ manifest_entries: 0, still_red: [], red_off_manifest: [], ...over });
  const BAD = [
    ["exit_code 300", { qa_suite_result: { passed: 1, total: 1, failed: 0, exit_code: 300 } }, /qa_suite_result|exit_code/],
    ["exit_code -1", { qa_suite_result: { passed: 1, total: 1, failed: 0, exit_code: -1 } }, /qa_suite_result|exit_code/],
    ["exit_code 1.5", { qa_suite_result: { passed: 1, total: 1, failed: 0, exit_code: 1.5 } }, /qa_suite_result|exit_code/],
    ["failed -1", { qa_suite_result: { passed: 1, total: 1, failed: -1, exit_code: 0 } }, /qa_suite_result|failed/],
    ["failed as a string", { qa_suite_result: { passed: 1, total: 1, failed: "0", exit_code: 0 } }, /qa_suite_result|failed/],
    ["qa_suite_result still strict", { qa_suite_result: { passed: 1, total: 1, failed: 0, exit_code: 0, extra: 1 } }, /qa_suite_result/],
    ["result maybe", { ac_execution_log: [entry({ result: "maybe" })] }, /ac_execution_log|result/],
    ["outcome with a line break", { ac_execution_log: [entry({ outcome: "exit 0\n## AC Execution Log" })] }, /ac_execution_log|outcome/],
    ["ran with CR", { ac_execution_log: [entry({ ran: "npm test\r- S9 — x — y — pass" })] }, /ac_execution_log|ran/],
    ["scenario_id 65 chars", { ac_execution_log: [entry({ scenario_id: "S".repeat(65) })] }, /ac_execution_log|scenario_id/],
    ["ran 301 chars", { ac_execution_log: [entry({ ran: "r".repeat(301) })] }, /ac_execution_log|ran/],
    ["outcome 201 chars", { ac_execution_log: [entry({ outcome: "o".repeat(201) })] }, /ac_execution_log|outcome/],
    ["201 log entries", { ac_execution_log: Array.from({ length: 201 }, (_, i) => entry({ scenario_id: `S${i}` })) }, /ac_execution_log/],
    ["test 501 chars", { expected_red_diff: erd({ still_red: [row({ test: "t".repeat(501) })] }) }, /expected_red_diff|test/],
    ["disposition 201 chars", { expected_red_diff: erd({ red_off_manifest: [row({ disposition: "d".repeat(201) })] }) }, /expected_red_diff|disposition/],
    ["disposition with U+2028", { expected_red_diff: erd({ still_red: [row({ disposition: "a\u2028b" })] }) }, /expected_red_diff|disposition/],
    ["test with LF", { expected_red_diff: erd({ red_off_manifest: [row({ test: "x\n## Expected-Red Diff" })] }) }, /expected_red_diff|test/],
    ["201 still_red rows", { expected_red_diff: erd({ still_red: Array.from({ length: 201 }, () => row()) }) }, /expected_red_diff|still_red/],
    ["manifest_entries -1", { expected_red_diff: erd({ manifest_entries: -1 }) }, /expected_red_diff|manifest_entries/],
    ["unknown string form", { expected_red_diff: "skipped" }, /expected_red_diff/],
    ["empty string form", { expected_red_diff: "" }, /expected_red_diff/],
  ];
  for (const [label, extra, names] of BAD) {
    const ws = mkWs("e556-s1bad-");
    await seed(ws, "e556-s1b");
    const before = handoffBytes(ws);
    const r = await run(ws, FAIL_ARGS("e556-s1b", extra));
    assert.ok(r.isError, `${label}: must be refused; got: ${r.text}`);
    assert.doesNotMatch(r.text, /⛔ [A-Z_]{6,}:/, `${label}: refused by the schema, not by a gate: ${r.text}`);
    assert.match(r.text, names, `${label}: the refusal names the field: ${r.text}`);
    assert.ok(before.equals(handoffBytes(ws)), `${label}: handoff unchanged`);
    assert.equal(fs.existsSync(path.join(ws, "qa_reports")), false, `${label}: nothing recorded`);
  }
});

test("S1: the hand-written JSON copy lists the same keys the zod schema accepts", () => {
  // Why: tools/list serves the JSON copy; a client that only sees it must be able to send every accepted key.
  const props = UPDATE.inputSchema.properties;
  assert.ok(props.expected_red_diff, "expected_red_diff is in the JSON inputSchema");
  assert.ok(props.ac_execution_log, "ac_execution_log is in the JSON inputSchema");
  const qsr = props.qa_suite_result;
  assert.deepEqual(Object.keys(qsr.properties).sort(), ["command", "exit_code", "failed", "passed", "total"]);
  assert.deepEqual([...qsr.required].sort(), ["passed", "total"], "the new suite keys are optional in the schema");
  assert.equal(qsr.additionalProperties, false);
  assert.equal(qsr.properties.exit_code.type, "integer");
  assert.equal(qsr.properties.exit_code.minimum, 0);
  assert.equal(qsr.properties.exit_code.maximum, 255);
  assert.equal(qsr.properties.failed.type, "integer");
  assert.equal(qsr.properties.failed.minimum, 0);
  // Spec D9: description substrings only (the prose is sr-engineer's).
  assert.match(qsr.description, /exit_code/);
  assert.match(qsr.description, /failed/);
  assert.doesNotMatch(qsr.description, /gates nothing/i, "the field now gates a pin-4 PASS");
  assert.match(props.expected_red_diff.description, /expected_red_diff/);
  assert.match(props.ac_execution_log.description, /ac_execution_log/);
  assert.ok(!(UPDATE.inputSchema.required ?? []).includes("expected_red_diff"), "optional in the schema");
  assert.ok(!(UPDATE.inputSchema.required ?? []).includes("ac_execution_log"), "optional in the schema");
});

// ---------------------------------------------------------------- S4

test("S4: a write that changes active_feature stamps evidence_schema 4", async () => {
  // Why: the new rules apply only to features started under pin 4, so the stamp is what arms them.
  assert.equal(EVIDENCE_SCHEMA_CURRENT, 4);
  const ws = mkWs("e556-s4-");
  await seed(ws, "e556-old", { lastAgent: "pm", evidenceSchema: 3 });
  const r = await run(ws, { active_feature: "e556-s4-new", status: "In_Progress", agent_id: "pm", cut_approved: true, scope_decision: "single-feature" });
  assert.equal(r.isError, false, `feature-change write accepted: ${r.text}`);
  assert.equal(parseHandoff(ws).evidence_schema, 4, "the new feature carries pin 4, not the old feature's 3");
  assert.match(handoffBytes(ws).toString("utf-8"), /evidence_schema:\s*4/);
});

// ---------------------------------------------------------------- S17

async function mkSqlite(feature) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e556-sq-"));
  cleanup.push(dir);
  const storage = new SqliteHandoffStorage(path.join(dir, "agc.db"));
  setActiveStorage(storage);
  await storage.writeState({
    workspacePath: dir, activeFeature: feature, status: "In_Progress",
    completedTasks: [], pendingNotes: ["claim"], lastAgent: "code-reviewer",
  });
  resetSession(dir);
  storage.readState(dir);
  return { dir, storage };
}

test("S17: in SQLite mode the stored review notes are byte-identical with and without the new fields, and no new refusal fires", async (t) => {
  if (!SqliteHandoffStorage) return t.skip("no better-sqlite3");
  // Why: the new rules and sections are file-mode only (ticket); SQLite adopters see today's rows exactly.
  const cases = [
    {
      name: "clean run",
      suite: { passed: 5, total: 5, command: "npm test" },
      extra: { qa_suite_result: { passed: 5, total: 5, command: "npm test", failed: 0, exit_code: 0 } },
    },
    {
      name: "unclean run that a pin-4 file-mode PASS would refuse",
      suite: { passed: 2, total: 5 },
      extra: {
        qa_suite_result: { passed: 2, total: 5, failed: 3, exit_code: 1 },
        expected_red_diff: { manifest_entries: 7, still_red: [{ test: "t | a", disposition: "d" }], red_off_manifest: [] },
        ac_execution_log: [{ scenario_id: "S1", ran: "npm test", outcome: "exit 1", result: "fail" }],
      },
    },
  ];
  for (const c of cases) {
    const notes = [];
    for (const withFields of [false, true]) {
      const { dir, storage } = await mkSqlite("e556-s17");
      try {
        const args = {
          workspace_path: dir, active_feature: "e556-s17", status: "PASS", agent_id: "code-reviewer",
          completed_tasks: ["T1", "T2"], review_task_ids: ["T1", "T2"], pending_notes: ["PASS"],
          qa_review: "Verified.",
          ...(withFields
            ? { expected_red_diff: "skipped-no-manifest", ...c.extra }
            : { qa_suite_result: c.suite }),
        };
        let r;
        try { r = await UPDATE.run(args); } catch (err) { r = { isError: true, content: [{ text: String(err.message) }] }; }
        assert.ok(!r.isError, `${c.name} (fields=${withFields}): accepted; got: ${text(r)}`);
        notes.push(storage.db.prepare("SELECT task_id, notes FROM reports WHERE workspace_path = ? ORDER BY task_id").all(dir));
      } finally {
        setActiveStorage(new FileHandoffStorage());
        try { storage.close(); } catch {}
      }
    }
    assert.deepEqual(notes[1], notes[0], `${c.name}: notes rows byte-identical`);
    assert.equal(notes[0].length, 2);
  }
});

// ---------------------------------------------------------------- S18

const SKILL = fs.readFileSync(new URL("../content/skill-code-reviewer.md", import.meta.url), "utf-8");

// Spec Copy / Strings e556.sop.*, verbatim.
const SOP = {
  // E606 re-pin (docs/tickets/E606.md change 9, finding R3): the Judge report line says the server appends a section
  // for each PASS / FAIL write.
  artifact: "- Judge report `qa_reports/review_<task-id>.md` — the server appends a section to it for each PASS / FAIL write, from the fields of that write (steps 7, 8); never by hand.",
  step7: "7. **Expected-Red Diff**<!-- origin:start --> (v3.57.0, C15)<!-- origin:end -->: diff the suite's actual reds against `qa_reports/expected-red_<feature>.txt` (`<test file> | <test name>`; blank and `#` lines ignored) and pass `expected_red_diff`: `\"skipped-no-manifest\"` with no manifest, else `{ manifest_entries, still_red: [{ test, disposition }], red_off_manifest: [...] }`, exceptions only (a manifest test now green is not listed). A scenario test still red is an unmet scenario; an actual red not on the manifest with no innocent disposition is a regression — both are rejections, never dispositioned away.",
  step7server: "   - The server writes the `## Expected-Red Diff` section. PASS is rejected `EXPECTED_RED_DIFF_MISSING` while the manifest exists and the field is missing or its `manifest_entries` is not the manifest's entry count, and `REVIEW_VERDICT_STATUS_MISMATCH` unless `still_red` is empty and the run is clean (`exit_code` 0, `failed` 0) or `failed` equals the `red_off_manifest` rows (bugfix: no rows).",
  step8: "8. **AC Execution**<!-- origin:start --> (v3.77.0, E3)<!-- origin:end -->: pass `ac_execution_log`, one `{ scenario_id, ran, outcome, result }` per ticket scenario (per spec AC with no ticket file, `proof:` lines included): command or test, outcome / exit code, `pass` / `fail` / `manual`. A scenario you cannot run is logged with a one-line reason, never skipped. Any fail is a rejection. ONE log per round covers every id. The server writes each entry under `## AC Execution Log` as `- <scenario id> — <ran> — <outcome> — <result>`. When the spec has a `proof:` line or a line `Ticket: <path to the ticket file>`, PASS without the field is rejected `AC_EXECUTION_LOG_MISSING`, and with a ticket file also while a scenario verified by a test or a command (added-during-build ones included) has no `pass` entry; device-or-person scenarios never block. The server runs nothing.",
  passRow: "- **PASS row**: `tw_update_state(status=PASS, agent_id=\"code-reviewer\", review_verdict=\"APPROVED\", completed_tasks=[<ids>], qa_review=\"<summary>\", qa_suite_result={passed, total, failed, exit_code, command}, expected_red_diff, ac_execution_log)` from the full suite. `completed_tasks` lists every feature task, qa-engineer's and sr-engineer's (else `PASS_TASKS_INCOMPLETE`). The server writes the judge report from the fields and checks it (else `MISSING_EVIDENCE` / `QA_COMPLETION_EVIDENCE_MISSING`). Then `tw_complete_task(<task-id>, agent_id=\"code-reviewer\")` per id.",
  rejectHead: "- **Rejection rows**: `tw_update_state(status=FAIL, agent_id=\"code-reviewer\", review_verdict=\"CHANGES_REQUESTED\", review_task_ids=[<ids>], qa_review=\"<findings>\", qa_suite_result, expected_red_diff, ac_execution_log, blocking_reason=\"<one line>\")` with `next_role` by cause and no `completed_tasks`;",
};

// Today's hand-write instructions, which must be gone.
const HAND_WRITE = [
  "your PASS / FAIL `qa_review` is appended to it by the server",
  "log `Expected-Red Diff: skipped (no manifest)` under `## Expected-Red Diff` in the judge report",
  "give EVERY difference a one-line disposition under that H2",
  "under `## AC Execution Log` in the judge report, one entry per ticket scenario",
  "Write each entry as one line",
  "The server records `qa_review` into the judge report",
];

test("S18: the served code-reviewer text tells the judge to pass the fields, not to hand-write the report sections; the byte cap holds", async () => {
  // Why: the SOP is the only place the judge learns the write shape; a stale hand-write instruction would make
  // a pin-4 PASS fail with no field to fix.
  const lines = SKILL.split("\n");
  for (const [id, want] of Object.entries(SOP)) {
    if (id === "rejectHead") assert.ok(lines.some((l) => l.startsWith(want)), `skill file carries e556.sop.reject-row`);
    else assert.ok(lines.includes(want), `skill file carries e556.sop.${id} verbatim`);
  }
  const ws = mkWs("e556-s18-");
  const served = buildCodeReviewerPrompt(ws).messages[0].content.text;
  const passRow = served.split("\n").find((l) => l.startsWith("- **PASS row**"));
  assert.ok(passRow, "the composed prompt has a PASS row");
  for (const name of ["expected_red_diff", "ac_execution_log", "qa_suite_result={passed, total, failed, exit_code, command}"]) {
    assert.ok(passRow.includes(name), `the PASS row names ${name}: ${passRow}`);
  }
  for (const id of ["artifact", "step7", "step7server", "step8", "passRow"]) {
    assert.ok(served.includes(stripOriginTags(SOP[id])), `the composed prompt serves e556.sop.${id}`);
  }
  for (const old of HAND_WRITE) {
    assert.ok(!served.includes(old), `the composed prompt no longer says: ${old}`);
    assert.ok(!SKILL.includes(old), `the skill file no longer says: ${old}`);
  }
  const size = Buffer.byteLength(SKILL, "utf-8");
  // E606 re-baseline: the cap is the byte size of test/fixtures/e606/expected-core.md (E606 S1 pins the file to it).
  assert.ok(size <= 16466, `content/skill-code-reviewer.md is ${size} bytes, over the 16466 cap (test/e118-reviewer-ac-completeness.test.mjs)`);
});

test("S1/S18 (source hygiene): this file carries no raw U+0085, U+2028 or U+2029 character", () => {
  const src = fs.readFileSync(new URL(import.meta.url), "utf-8");
  assert.doesNotMatch(src, /[\u0085\u2028\u2029]/);
});
