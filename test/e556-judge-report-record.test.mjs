// Coded by @qa-engineer
// Scenario tests for docs/tickets/E556.md S2, S3, S6, S12, S12a, S13, S14, S15, S16 (spec
// specs/e556-judge-report-fields.md, decisions D1, D5-D8, Copy e556.suite-line / e556.er-* / e556.ac-*).
// Invariant: the server, not the judge, writes the judge report qa_reports/review_<id>.md from the fields of a
// code-reviewer PASS / FAIL write: suite line, qa_review text, ## Expected-Red Diff, ## AC Execution Log, in that
// order, so a section typed inside qa_review can never override a field (readers take the last heading). The file
// name, headings and line format are today's, so every reader keeps working; a feature pinned below 4 keeps the
// hand-written route byte for byte; a refused write leaves the report as it was. Writes go through the real tool
// entry (TOOL_REGISTRY.run -> zod -> orchestrator) against temp workspaces under os.tmpdir().

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { recordReviewInFile } from "../dist/gates/qa-review.js";
import { judgeReportStanding } from "../dist/tools/evidence-file.js";
import { hasEvidenceAnywhere } from "../dist/tools/evidence-lookup.js";
import { checkLaneEvidence } from "../dist/tools/lane-status.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

const UPDATE = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const ISO = /\d{4}-\d\d-\d\dT[\d:.]+Z/g;
const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanup.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}
const put = (ws, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(ws, rel)), { recursive: true });
  fs.writeFileSync(path.join(ws, rel), body);
};
const report = (ws, id) => fs.readFileSync(path.join(ws, "qa_reports", `review_${id}.md`), "utf-8");
const reportPath = (ws, id) => path.join(ws, "qa_reports", `review_${id}.md`);

// A feature at code-reviewer:In_Progress; `pin` undefined seeds no evidence_schema at all.
async function judgeWs(prefix, feature, { pin, ids = ["T-1"], opts = {} } = {}) {
  const ws = mkWs(prefix);
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status: "In_Progress", completedTasks: [],
    pendingNotes: ["seed"], lastAgent: "code-reviewer", cutApproved: true,
    ...(pin === undefined ? {} : { evidenceSchema: pin }), ...opts,
  });
  forceSeedStamp(ws);
  for (const id of ids) put(ws, `review_reports/review_${id}.md`, "# Code review\n\nVerdict: APPROVED\n");
  return ws;
}

async function run(ws, args) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  try {
    const r = await UPDATE.run({ workspace_path: ws, pending_notes: ["e556"], ...args });
    return { threw: false, isError: Boolean(r.isError), text: r?.content?.[0]?.text ?? "" };
  } catch (err) {
    return { threw: true, isError: true, text: String(err?.message ?? err) };
  }
}
function assertAccepted(r, why) {
  assert.equal(r.threw, false, `${why}: passes the schema; got: ${r.text}`);
  assert.equal(r.isError, false, `${why}: accepted; got: ${r.text}`);
}

const PASS = (feature, ids, extra = {}) => ({
  active_feature: feature, status: "PASS", agent_id: "code-reviewer", review_verdict: "APPROVED",
  completed_tasks: ids, review_task_ids: ids, ...extra,
});
const CLEAN = { passed: 4, total: 4, failed: 0, exit_code: 0 };

// Ticket fixture in docs/ticket-format.md shape; `scenarios`: [{ id, verification }].
function ticketText(scenarios) {
  const person = scenarios.some((s) => s.verification.startsWith("device-or-person")) ? "yes" : "no";
  const out = ["---", "id: E900", "title: Fixture ticket", "priority: P2", "depends on: []", "allowed paths: [src/x.ts]",
    `needs device or person: ${person}`, "status: not started", "---", "", "## Scenarios", ""];
  for (const s of scenarios) {
    out.push(`### ${s.id} — scenario ${s.id}`, "", "- Given a state", "- When an action", "- Then a result",
      `- Verification: ${s.verification}`, "");
  }
  return out.join("\n");
}
const TICKET_REL = "docs/tickets/e900.md";
function armTicket(ws, feature, scenarios) {
  put(ws, TICKET_REL, ticketText(scenarios));
  put(ws, `specs/${feature}.md`, `# ${feature}\n\nTicket: \`${TICKET_REL}\`\n\n## Acceptance Criteria\n\n- **AC1** — Given X, when Y, then Z.\n`);
}
function armProof(ws, feature) {
  put(ws, `specs/${feature}.md`, `# ${feature}\n\n## Acceptance Criteria\n\n- **AC1** — Given X, when Y, then Z.\n  proof: \`node --test x\` exits 0.\n`);
}
const TWO_TESTS = [
  { id: "S1", verification: "test test/x.test.mjs — first behaviour" },
  { id: "S2", verification: "test test/x.test.mjs — second behaviour" },
];
const ENTRY = (id, result, ran = "node --test test/x.test.mjs", outcome = result === "fail" ? "exit 1" : "exit 0") =>
  ({ scenario_id: id, ran, outcome, result });

function snapshot(dir) {
  if (!fs.existsSync(dir)) return null;
  const out = {};
  const walk = (d) => {
    for (const name of fs.readdirSync(d)) {
      const p = path.join(d, name);
      if (fs.statSync(p).isDirectory()) walk(p);
      else out[path.relative(dir, p)] = fs.readFileSync(p).toString("hex");
    }
  };
  walk(dir);
  return out;
}

// The last H2 section of `text` whose heading line is exactly `heading` (readers take the last one).
function lastSection(text, heading) {
  const at = text.lastIndexOf(`\n${heading}\n`);
  if (at < 0) return null;
  return text.slice(at + heading.length + 2).split(/\n(?=## )/)[0];
}

// ---------------------------------------------------------------- S2

test("S2: a pin-3 and an unpinned feature keep the hand-written judge report; the appended text is byte-identical to today's", async () => {
  // Why: a feature judged under an older pin is never re-judged (R97); its record must be exactly what the
  // server wrote before this ticket, with no server-written section.
  const HAND = "# QA review — T-1\n\n## Expected-Red Diff\n\nclean (1/1 manifest entries confirmed red, now green — built)\n\n" +
    "## AC Execution Log\n\n- AC1 — node --test x — exit 0 — pass\n";
  for (const [pin, suite] of [[3, { passed: 3, total: 3, command: "npm test" }], [undefined, undefined]]) {
    const F = `e556-s2-${pin ?? "none"}`;
    const ws = await judgeWs("e556-s2-", F, { pin });
    put(ws, `qa_reports/expected-red_${F}.txt`, "test/x.test.mjs | AC1: red\n");
    armProof(ws, F);
    put(ws, "qa_reports/review_T-1.md", HAND);
    const review = "  Verified by hand.\n\n";
    const r = await run(ws, PASS(F, ["T-1"], { qa_review: review, ...(suite ? { qa_suite_result: suite } : {}) }));
    assertAccepted(r, `pin ${pin}`);
    // Today's record of the same notes, through the unchanged record primitive.
    const ref = mkWs("e556-s2ref-");
    put(ref, "qa_reports/review_T-1.md", HAND);
    const notes = suite
      ? `suite-result: 3/3 passed (server-recorded from qa_suite_result; command: npm test)\n\n${review.trim()}`
      : review;
    await recordReviewInFile(ref, ["T-1"], "PASS", "code-reviewer", notes);
    assert.equal(report(ws, "T-1").replace(ISO, "<ISO>"), report(ref, "T-1").replace(ISO, "<ISO>"), `pin ${pin}: byte-identical to today's record`);
    const appended = report(ws, "T-1").slice(HAND.length);
    assert.doesNotMatch(appended, /^## Expected-Red Diff$|^## AC Execution Log$/m, `pin ${pin}: the server writes no section`);
  }
});

// ---------------------------------------------------------------- S3

test("S3: a pin-3 feature may pass the fields instead; both sections are written and no pin-4 rule refuses an unclean run", async () => {
  // Why: the fields are accepted under every pin (R97); only pin 4 adds rules, so a pin-3 PASS with failed: 2 and
  // no listed row is recorded, not refused.
  const F = "e556-s3";
  for (const [label, suite] of [["clean", { passed: 6, total: 6, failed: 0, exit_code: 0 }], ["failed 2, no row", { passed: 4, total: 6, failed: 2, exit_code: 1 }]]) {
    const ws = await judgeWs("e556-s3-", F, { pin: 3 });
    put(ws, `qa_reports/expected-red_${F}.txt`, "test/x.test.mjs | S1: a\ntest/x.test.mjs | S2: b\n");
    armTicket(ws, F, TWO_TESTS);
    const r = await run(ws, PASS(F, ["T-1"], {
      qa_suite_result: suite,
      expected_red_diff: { manifest_entries: 2, still_red: [], red_off_manifest: [] },
      ac_execution_log: [ENTRY("S1", "pass"), ENTRY("S2", "pass")],
    }));
    assertAccepted(r, `pin 3, ${label}`);
    const text = report(ws, "T-1");
    assert.ok(lastSection(text, "## Expected-Red Diff"), `${label}: Expected-Red Diff section written: ${text}`);
    const ac = lastSection(text, "## AC Execution Log");
    assert.ok(ac, `${label}: AC Execution Log section written`);
    assert.match(ac, /^- S1 — node --test test\/x\.test\.mjs — exit 0 — pass$/m);
    assert.match(ac, /^- S2 — node --test test\/x\.test\.mjs — exit 0 — pass$/m);
  }
});

// ---------------------------------------------------------------- S6

test("S6: a pin-4 FAIL needs no field, and the fields a FAIL carries are written", async () => {
  // Why: a rejection's figures are the record the builder fixes against; the rules gate PASS only.
  const F = "e556-s6";
  const FAIL = (extra) => ({
    active_feature: F, status: "FAIL", agent_id: "code-reviewer", review_verdict: "CHANGES_REQUESTED",
    review_task_ids: ["T-1"], completed_tasks: [], blocking_reason: "two scenarios still red", qa_review: "S1 and S2 red.", ...extra,
  });
  const ws = await judgeWs("e556-s6a-", F, { pin: 4 });
  assertAccepted(await run(ws, FAIL({})), "FAIL with qa_review only");

  const ws2 = await judgeWs("e556-s6b-", F, { pin: 4 });
  put(ws2, `qa_reports/expected-red_${F}.txt`, "test/x.test.mjs | S1: a\ntest/x.test.mjs | S2: b\n");
  const r = await run(ws2, FAIL({
    qa_suite_result: { passed: 8, total: 10, failed: 2, exit_code: 1 },
    expected_red_diff: {
      manifest_entries: 2,
      still_red: [
        { test: "test/x.test.mjs | S1: a", disposition: "scenario not built" },
        { test: "test/x.test.mjs | S2: b", disposition: "wrong exit code" },
      ],
      red_off_manifest: [],
    },
  }));
  assertAccepted(r, "FAIL with suite result and two still_red rows");
  const text = report(ws2, "T-1");
  assert.match(text, /— FAIL — by code-reviewer/);
  assert.ok(text.includes("suite-result: 8/10 passed, 2 failed, exit code 1 (server-recorded from qa_suite_result)"), `e556.suite-line: ${text}`);
  const er = lastSection(text, "## Expected-Red Diff");
  assert.ok(er, `Expected-Red Diff section written: ${text}`);
  assert.match(er, /^- manifest entries: 2$/m);
  assert.match(er, /^- still red: 2$/m);
  assert.match(er, /^ {2}- test\/x\.test\.mjs \| S1: a — scenario not built$/m);
  assert.match(er, /^ {2}- test\/x\.test\.mjs \| S2: b — wrong exit code$/m);
  assert.match(er, /^- red off manifest: 0$/m);
});

// ---------------------------------------------------------------- S12

test("S12: when a ticket arms the check, a pin-4 PASS needs ac_execution_log, and the per-scenario check reads the written section", async () => {
  // Why: the log is the judge's proof that each scenario ran; without the field there is nothing to check, and
  // the existing per-scenario rule (a pass line per test/command scenario) applies to what the server wrote.
  const F = "e556-s12";
  const SCEN = [
    { id: "S1", verification: "test test/x.test.mjs — behaviour" },
    { id: "S2", verification: "command npm test -- x" },
    { id: "S3", verification: "device-or-person: open the file and compare" },
  ];
  const mk = async (p) => { const ws = await judgeWs(p, F, { pin: 4 }); armTicket(ws, F, SCEN); return ws; };

  const ws1 = await mk("e556-s12a-");
  const r1 = await run(ws1, PASS(F, ["T-1"], { qa_suite_result: CLEAN }));
  assert.equal(r1.isError, true, r1.text);
  assert.ok(
    r1.text.startsWith(`⛔ AC_EXECUTION_LOG_MISSING: ac_execution_log is missing on a PASS while spec ${path.join(ws1, "specs", `${F}.md`)} arms the AC Execution Log check (evidence schema v4). `) ||
    r1.text.startsWith(`⛔ AC_EXECUTION_LOG_MISSING: ac_execution_log is missing on a PASS while spec specs/${F}.md arms the AC Execution Log check (evidence schema v4). `),
    `e556.err.ac-missing names the field; got: ${r1.text}`,
  );

  const ws2 = await mk("e556-s12b-");
  const r2 = await run(ws2, PASS(F, ["T-1"], { qa_suite_result: CLEAN, ac_execution_log: [ENTRY("S1", "pass")] }));
  assert.equal(r2.isError, true, r2.text);
  assert.ok(r2.text.startsWith("⛔ AC_EXECUTION_LOG_MISSING: T-1. "), `per-scenario check, as today: ${r2.text}`);
  assert.ok(r2.text.includes("No entry for scenario(s): S2. "), r2.text);

  const ws3 = await mk("e556-s12c-");
  const r3 = await run(ws3, PASS(F, ["T-1"], { qa_suite_result: CLEAN, ac_execution_log: [ENTRY("S1", "pass"), ENTRY("S2", "fail", "npm test -- x")] }));
  assert.equal(r3.isError, true, r3.text);
  assert.ok(r3.text.startsWith("⛔ AC_EXECUTION_LOG_MISSING: T-1. "), r3.text);
  assert.ok(r3.text.includes("Entry not marked pass for scenario(s): S2. "), r3.text);

  const ws4 = await mk("e556-s12d-");
  const r4 = await run(ws4, PASS(F, ["T-1"], {
    qa_suite_result: CLEAN,
    ac_execution_log: [ENTRY("S1", "pass"), ENTRY("S2", "pass", "npm test -- x"), ENTRY("S3", "manual", "open the file", "not run by the judge")],
  }));
  assertAccepted(r4, "S1 pass, S2 pass, S3 manual");
  assert.match(lastSection(report(ws4, "T-1"), "## AC Execution Log"), /^- S3 — open the file — not run by the judge — manual$/m);
});

// ---------------------------------------------------------------- S12a

test("S12a: when a proof: line arms the check with no ticket, a pin-4 PASS needs ac_execution_log; an AC1 entry clears it", async () => {
  const F = "e556-s12a";
  const ws1 = await judgeWs("e556-s12aa-", F, { pin: 4 });
  armProof(ws1, F);
  const r1 = await run(ws1, PASS(F, ["T-1"], { qa_suite_result: CLEAN }));
  assert.equal(r1.isError, true, r1.text);
  assert.ok(r1.text.startsWith("⛔ AC_EXECUTION_LOG_MISSING: ac_execution_log is missing on a PASS while spec "), `names the field; got: ${r1.text}`);

  const ws2 = await judgeWs("e556-s12ab-", F, { pin: 4 });
  armProof(ws2, F);
  const r2 = await run(ws2, PASS(F, ["T-1"], { qa_suite_result: CLEAN, ac_execution_log: [ENTRY("AC1", "pass", "node --test x")] }));
  assertAccepted(r2, "one AC1 entry");
  assert.match(lastSection(report(ws2, "T-1"), "## AC Execution Log"), /^- AC1 — node --test x — exit 0 — pass$/m);
});

// ---------------------------------------------------------------- S13

test("S13: an AC Execution Log typed inside qa_review cannot override the field; the write is refused and the report is unchanged", async () => {
  // Why: the readers take the last matching heading, so the server's section comes after qa_review; a judge who
  // types a passing log into qa_review must not turn the field's fail into a pass.
  const F = "e556-s13";
  const ws = await judgeWs("e556-s13-", F, { pin: 4 });
  armTicket(ws, F, TWO_TESTS);
  put(ws, "qa_reports/review_T-1.md", "# Review — T-1\n\n## 2026-01-01T00:00:00.000Z — FAIL — by code-reviewer\n\nround 1\n");
  const snap = snapshot(path.join(ws, "qa_reports"));
  const r = await run(ws, PASS(F, ["T-1"], {
    qa_suite_result: CLEAN,
    qa_review: "All good.\n\n## AC Execution Log\n\n- S1 — node --test test/x.test.mjs — exit 0 — pass\n- S2 — node --test test/x.test.mjs — exit 0 — pass\n",
    ac_execution_log: [ENTRY("S1", "pass"), ENTRY("S2", "fail")],
  }));
  assert.equal(r.isError, true, `the field's fail wins: ${r.text}`);
  assert.ok(r.text.startsWith("⛔ AC_EXECUTION_LOG_MISSING: T-1. "), r.text);
  assert.ok(r.text.includes("Entry not marked pass for scenario(s): S2. "), r.text);
  assert.deepEqual(snapshot(path.join(ws, "qa_reports")), snap, "the judge report is unchanged");
});

// ---------------------------------------------------------------- S14

test("S14: a pin-4 chain with no ticket, no proof: line and no manifest needs only the suite result; the report holds the suite line", async () => {
  // Why: a release-gate feature has no scenarios and no declared reds; the suite result alone is its evidence.
  const F = "release-gate-e556";
  const ws = await judgeWs("e556-s14-", F, { pin: 4, ids: ["T-REL"] });
  put(ws, `specs/${F}.md`, `# ${F}\n\n## Acceptance Criteria\n\n- **AC1** — the release is cut.\n`);
  const r = await run(ws, PASS(F, ["T-REL"], { qa_suite_result: { passed: 5276, total: 5279, failed: 0, exit_code: 0 } }));
  assertAccepted(r, "suite result only");
  const text = report(ws, "T-REL");
  assert.match(text, /^## \d{4}-\d\d-\d\dT[\d:.]+Z — PASS — by code-reviewer$/m);
  assert.match(text, /^suite-result: 5276\/5279 passed, 0 failed, exit code 0 \(server-recorded from qa_suite_result\)$/m);
  assert.doesNotMatch(text, /^## Expected-Red Diff$|^## AC Execution Log$/m, "no field, no section");
});

// ---------------------------------------------------------------- S15

test("S15: the server writes each id's judge report in order — verdict heading, suite line, qa_review, Expected-Red Diff, AC Execution Log — and the readers see the PASS", async () => {
  // Why: one write over several ids puts the same sections into each id's file (R94), in the order that lets a
  // field override anything typed in qa_review, and the lane status and evidence lookup keep reading the verdict.
  const F = "e556-s15";
  const IDS = ["T-E556-A", "T-E556-B"];
  const ws = await judgeWs("e556-s15-", F, { pin: 4, ids: IDS });
  put(ws, `qa_reports/expected-red_${F}.txt`, "# reds\ntest/x.test.mjs | S1: a\n\ntest/x.test.mjs | S2: b\n");
  armTicket(ws, F, TWO_TESTS);
  const REVIEW = "Both scenarios verified; one flaky test off the manifest.";
  const r = await run(ws, PASS(F, IDS, {
    qa_review: REVIEW,
    qa_suite_result: { passed: 9, total: 10, failed: 1, exit_code: 1, command: "npm test" },
    expected_red_diff: {
      manifest_entries: 2,
      still_red: [],
      red_off_manifest: [{ test: "test/net.test.mjs | fetch retries", disposition: "network flake, unrelated to E556" }],
    },
    ac_execution_log: [ENTRY("S1", "pass"), ENTRY("S2", "pass")],
  }));
  assertAccepted(r, "PASS over two ids with all three fields");
  for (const id of IDS) {
    const text = report(ws, id);
    const head = text.search(/^## \d{4}-\d\d-\d\dT[\d:.]+Z — PASS — by code-reviewer$/m);
    const suite = text.indexOf("\nsuite-result: 9/10 passed, 1 failed, exit code 1 (server-recorded from qa_suite_result; command: npm test)\n");
    const review = text.indexOf(`\n${REVIEW}\n`);
    const er = text.indexOf("\n## Expected-Red Diff\n");
    const ac = text.indexOf("\n## AC Execution Log\n");
    assert.ok(head >= 0 && suite > head && review > suite && er > review && ac > er,
      `${id}: verdict heading < suite line < qa_review < ## Expected-Red Diff < ## AC Execution Log; got:\n${text}`);
    const erBody = lastSection(text, "## Expected-Red Diff");
    assert.match(erBody, /^- manifest entries: 2$/m);
    assert.match(erBody, /^- still red: 0$/m);
    assert.match(erBody, /^- red off manifest: 1$/m);
    assert.match(erBody, /^ {2}- test\/net\.test\.mjs \| fetch retries — network flake, unrelated to E556$/m);
    const acBody = lastSection(text, "## AC Execution Log");
    assert.deepEqual(
      acBody.split("\n").filter((l) => l.startsWith("- ")),
      ["- S1 — node --test test/x.test.mjs — exit 0 — pass", "- S2 — node --test test/x.test.mjs — exit 0 — pass"],
      `${id}: one line per entry in the form - <scenario id> — <ran> — <outcome> — <result>`,
    );
    assert.equal(judgeReportStanding(text).verdict, "PASS", `${id}: the server verdict heading is still the last one`);
    assert.equal(judgeReportStanding(text).signer, "code-reviewer");
  }
  assert.deepEqual([...hasEvidenceAnywhere(ws, IDS)].sort(), IDS, "evidence lookup reads both ids as PASS evidence");
  const lane = checkLaneEvidence(ws, F, IDS);
  assert.deepEqual(lane.evidenceIds, IDS, "lane status counts both ids as backed by PASS evidence");
  assert.equal(lane.mismatch, false);
});

// ---------------------------------------------------------------- S16

test("S16: a pin-4 PASS refused by the per-scenario check after the record step leaves the earlier judge report byte-identical", async () => {
  // Why: the sections are part of the text the record step appends, so its undo must remove them too; a refused
  // write is no evidence.
  const F = "e556-s16";
  const ws = await judgeWs("e556-s16-", F, { pin: 4 });
  put(ws, `qa_reports/expected-red_${F}.txt`, "test/x.test.mjs | S1: a\n");
  armTicket(ws, F, TWO_TESTS);
  put(ws, "qa_reports/review_T-1.md",
    "# Review — T-1\n\n<!-- Auto-appended by tw_update_state(qa_review=...). -->\n\n## 2026-01-01T00:00:00.000Z — FAIL — by code-reviewer\n\nsuite-result: 1/2 passed, 1 failed, exit code 1 (server-recorded from qa_suite_result)\n\nround 1\n");
  const before = fs.readFileSync(reportPath(ws, "T-1"));
  const snap = snapshot(path.join(ws, "qa_reports"));
  const r = await run(ws, PASS(F, ["T-1"], {
    qa_review: "round 2",
    qa_suite_result: CLEAN,
    expected_red_diff: { manifest_entries: 1, still_red: [], red_off_manifest: [] },
    ac_execution_log: [ENTRY("S1", "pass"), ENTRY("S2", "fail")],
  }));
  assert.equal(r.isError, true, r.text);
  assert.ok(r.text.startsWith("⛔ AC_EXECUTION_LOG_MISSING: T-1. "), `refused by the per-scenario check: ${r.text}`);
  assert.ok(before.equals(fs.readFileSync(reportPath(ws, "T-1"))), "the judge report is byte-identical");
  assert.deepEqual(snapshot(path.join(ws, "qa_reports")), snap, "nothing else under qa_reports/ changed");
});
