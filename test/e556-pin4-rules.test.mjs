// Coded by @qa-engineer
// Scenario tests for docs/tickets/E556.md S5, S7, S8, S9, S10, S11 (spec specs/e556-judge-report-fields.md,
// decisions D2-D4, Copy e556.err.* / e556.hint.*).
// Invariant: on a feature stamped evidence schema 4, in file mode, a code-reviewer PASS must carry the suite
// result with exit_code and failed, must agree with a clean run (or list every failure off the manifest), and
// must carry an Expected-Red Diff whose manifest count is the manifest's real entry count. Every refusal reuses an
// existing code and step (no new code, R93) and leaves the judge report as it was. Writes go through the real tool
// entry (TOOL_REGISTRY.run -> zod -> orchestrator) against temp workspaces under os.tmpdir(); no spec file exists
// unless a case needs one, so the AC Execution Log check stays unarmed here.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { TOOL_REGISTRY } from "../dist/tools/registry.js";
import { GATE_REGISTRY } from "../dist/gates/registry.js";
import { expectedRedManifestPath } from "../dist/gates/expected-red.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

const UPDATE = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const hint = (code) => GATE_REGISTRY.find((g) => g.errorCode === code).hintStatic;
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

// A feature at code-reviewer:In_Progress pinned at evidence schema 4, with the code-review report a judge PASS
// needs for every id (MISSING_REVIEW_EVIDENCE is not under test here).
async function pin4Ws(prefix, feature, { ids = ["T-1"], opts = {} } = {}) {
  const ws = mkWs(prefix);
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status: "In_Progress", completedTasks: [],
    pendingNotes: ["seed"], lastAgent: "code-reviewer", cutApproved: true, evidenceSchema: 4, ...opts,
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

const PASS = (feature, extra = {}) => ({
  active_feature: feature, status: "PASS", agent_id: "code-reviewer", review_verdict: "APPROVED",
  completed_tasks: ["T-1"], review_task_ids: ["T-1"], ...extra,
});
const CLEAN = { passed: 12, total: 12, failed: 0, exit_code: 0, command: "npm test" };
const ROW = (n) => ({ test: `test/r${n}.test.mjs | red ${n}`, disposition: `reason ${n}` });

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
const handoffBytes = (ws) => fs.readFileSync(resolveCurrentLanePaths(ws).handoffPath).toString("utf-8");

function assertAccepted(r, why) {
  assert.equal(r.threw, false, `${why}: passes the schema; got: ${r.text}`);
  assert.equal(r.isError, false, `${why}: accepted; got: ${r.text}`);
}
function assertRefused(r, code, why) {
  assert.equal(r.threw, false, `${why}: passes the schema (the refusal is a gate's); got: ${r.text}`);
  assert.equal(r.isError, true, `${why}: refused; got: ${r.text}`);
  assert.ok(r.text.startsWith(`⛔ ${code}: `), `${why}: refused ${code}; got: ${r.text}`);
}

// ---------------------------------------------------------------- S5

test("S5: a pin-4 PASS without qa_suite_result, or without its exit_code or failed, is refused MISSING_EVIDENCE naming the missing fields; no judge report is created or changed", async () => {
  // Why: the suite figures are the only facts the server can check a PASS against; a pin-4 PASS without them is
  // unevidenced, and a refused write must leave no report behind (the record step's undo).
  const F = "e556-s5";
  const cases = [
    ["no qa_suite_result", {}, ["qa_suite_result"]],
    ["no exit_code", { qa_suite_result: { passed: 3, total: 3, failed: 0 } }, ["qa_suite_result.exit_code"]],
    ["no failed", { qa_suite_result: { passed: 3, total: 3, exit_code: 0 } }, ["qa_suite_result.failed"]],
    ["neither exit_code nor failed", { qa_suite_result: { passed: 3, total: 3, command: "npm test" } }, ["qa_suite_result.exit_code", "qa_suite_result.failed"]],
  ];
  for (const [label, extra, missing] of cases) {
    // (a) No earlier report: the write must not create one.
    const ws = await pin4Ws("e556-s5-", F);
    const before = handoffBytes(ws);
    const r = await run(ws, PASS(F, { qa_review: "Looks good.", ...extra }));
    assertRefused(r, "MISSING_EVIDENCE", label);
    assert.ok(r.text.includes(" on a code-reviewer PASS (evidence schema v4). "), `${label}: e556.err.missing-evidence lead; got: ${r.text}`);
    for (const f of missing) assert.ok(r.text.includes(f), `${label}: the message names ${f}; got: ${r.text}`);
    if (missing.length === 1 && missing[0] === "qa_suite_result") {
      assert.ok(r.text.startsWith("⛔ MISSING_EVIDENCE: missing qa_suite_result on a code-reviewer PASS (evidence schema v4). "), r.text);
    }
    assert.ok(r.text.endsWith(hint("MISSING_EVIDENCE")), `${label}: ends with the MISSING_EVIDENCE hint; got: ${r.text}`);
    assert.ok(hint("MISSING_EVIDENCE").includes("exit_code and failed"), "the hint names the fields (e556.hint.missing-evidence)");
    assert.equal(fs.existsSync(path.join(ws, "qa_reports", "review_T-1.md")), false, `${label}: no judge report created`);
    assert.equal(handoffBytes(ws), before, `${label}: no state written`);

    // (b) An earlier round's report: the write must leave it byte-identical.
    const ws2 = await pin4Ws("e556-s5b-", F);
    put(ws2, "qa_reports/review_T-1.md", "# Review — T-1\n\n## 2026-01-01T00:00:00.000Z — FAIL — by code-reviewer\n\nround 1\n");
    const snap = snapshot(path.join(ws2, "qa_reports"));
    const r2 = await run(ws2, PASS(F, { qa_review: "Looks good.", ...extra }));
    assertRefused(r2, "MISSING_EVIDENCE", `${label} (earlier report)`);
    assert.deepEqual(snapshot(path.join(ws2, "qa_reports")), snap, `${label}: the earlier report is unchanged`);
  }
});

// ---------------------------------------------------------------- S7

test("S7: a pin-4 PASS with a clean run is accepted, skipped tests included (passed < total)", async () => {
  // Why: skipped tests are not failures; exit_code 0 and failed 0 is the clean run the rule asks for.
  const F = "e556-s7";
  const ws = await pin4Ws("e556-s7-", F);
  const r = await run(ws, PASS(F, { qa_suite_result: { passed: 5276, total: 5279, failed: 0, exit_code: 0 } }));
  assertAccepted(r, "clean run with 3 skipped");
  assert.match(fs.readFileSync(path.join(ws, "qa_reports", "review_T-1.md"), "utf-8"), /— PASS — by code-reviewer/);
});

// ---------------------------------------------------------------- S8

test("S8: a pin-4 PASS on a failing run is refused REVIEW_VERDICT_STATUS_MISMATCH unless every failure is listed off the manifest", async () => {
  // Why: a red run cannot be dispositioned into a PASS; the only red a PASS may carry is one the judge names in
  // red_off_manifest, one row per failing test, and a still-red scenario test never passes.
  const F = "e556-s8";
  const LEAD = "⛔ REVIEW_VERDICT_STATUS_MISMATCH: PASS with an unclean suite run — ";
  const refused = [
    ["failed 0 but exit_code 1",
      { qa_suite_result: { passed: 4, total: 4, failed: 0, exit_code: 1 } },
      "exit_code=1, failed=0 but expected_red_diff.red_off_manifest lists 0"],
    ["failed 2, one red_off_manifest row",
      { qa_suite_result: { passed: 2, total: 4, failed: 2, exit_code: 1 }, expected_red_diff: { manifest_entries: 0, still_red: [], red_off_manifest: [ROW(1)] } },
      "exit_code=1, failed=2 but expected_red_diff.red_off_manifest lists 1"],
    ["one still_red row on a clean run",
      { qa_suite_result: { passed: 4, total: 4, failed: 0, exit_code: 0 }, expected_red_diff: { manifest_entries: 0, still_red: [ROW(1)], red_off_manifest: [] } },
      "expected_red_diff.still_red lists 1"],
    ["failed 3, no listed row, no review_verdict",
      { review_verdict: undefined, qa_suite_result: { passed: 1, total: 4, failed: 3, exit_code: 1 } },
      "exit_code=1, failed=3 but expected_red_diff.red_off_manifest lists 0"],
  ];
  for (const [label, extra, reason] of refused) {
    const ws = await pin4Ws("e556-s8-", F);
    const args = PASS(F, extra);
    if ("review_verdict" in extra && extra.review_verdict === undefined) delete args.review_verdict;
    const before = handoffBytes(ws);
    const r = await run(ws, args);
    assertRefused(r, "REVIEW_VERDICT_STATUS_MISMATCH", label);
    assert.ok(r.text.startsWith(`${LEAD}${reason}. `), `${label}: e556.err.verdict with reason "${reason}"; got: ${r.text}`);
    assert.ok(r.text.endsWith(hint("REVIEW_VERDICT_STATUS_MISMATCH")), `${label}: ends with the hint; got: ${r.text}`);
    assert.equal(fs.existsSync(path.join(ws, "qa_reports")), false, `${label}: nothing recorded (the step runs before the record)`);
    assert.equal(handoffBytes(ws), before, `${label}: no state written`);
  }
  const ws = await pin4Ws("e556-s8ok-", F);
  const r = await run(ws, PASS(F, {
    qa_suite_result: { passed: 3, total: 4, failed: 1, exit_code: 1 },
    expected_red_diff: { manifest_entries: 0, still_red: [], red_off_manifest: [ROW(1)] },
  }));
  assertAccepted(r, "failed 1 with its one red_off_manifest row and a non-zero exit_code");
});

// ---------------------------------------------------------------- S9

test("S9: with dispatch_mode bugfix a pin-4 PASS is refused while any red is off the manifest, and accepted on a clean run with empty lists", async () => {
  // Why: a bug fix's proof is that the reproduction is green and nothing else turned red (R98); an off-manifest
  // red, even a listed one, is not allowed through.
  const F = "e556-s9";
  const MANIFEST = "# repro\ntest/repro.test.mjs | S1: reproduces the bug\n";
  const ws = await pin4Ws("e556-s9-", F, { opts: { dispatchMode: "bugfix" } });
  put(ws, `qa_reports/expected-red_${F}.txt`, MANIFEST);
  const r = await run(ws, PASS(F, {
    qa_suite_result: { passed: 9, total: 10, failed: 1, exit_code: 1 },
    expected_red_diff: { manifest_entries: 1, still_red: [], red_off_manifest: [ROW(1)] },
  }));
  assertRefused(r, "REVIEW_VERDICT_STATUS_MISMATCH", "bugfix with one red off the manifest");
  assert.ok(
    r.text.startsWith("⛔ REVIEW_VERDICT_STATUS_MISMATCH: PASS with an unclean suite run — dispatch_mode bugfix and expected_red_diff.red_off_manifest lists 1. "),
    `bugfix reason; got: ${r.text}`,
  );

  const ws2 = await pin4Ws("e556-s9ok-", F, { opts: { dispatchMode: "bugfix" } });
  put(ws2, `qa_reports/expected-red_${F}.txt`, MANIFEST);
  const r2 = await run(ws2, PASS(F, {
    qa_suite_result: { passed: 10, total: 10, failed: 0, exit_code: 0 },
    expected_red_diff: { manifest_entries: 1, still_red: [], red_off_manifest: [] },
  }));
  assertAccepted(r2, "bugfix clean run with empty lists");
});

// ---------------------------------------------------------------- S10

// 21 entries: 3 groups of 7, with blank lines, # comments, an indented # comment and whitespace-only lines among
// them (spec D4: an entry is a line whose trim() is non-empty and whose trimStart() does not start with #).
const MANIFEST_21 = [
  "# expected red until sr-engineer builds",
  "",
  ...Array.from({ length: 7 }, (_, i) => `test/a.test.mjs | S${i + 1}: a${i}`),
  "   ",
  "  # indented comment",
  "# group b",
  ...Array.from({ length: 7 }, (_, i) => `test/b.test.mjs | S${i + 8}: b${i}`),
  "",
  "#",
  ...Array.from({ length: 7 }, (_, i) => `  test/c.test.mjs | S${i + 15}: c${i}`),
  "",
].join("\n");

test("S10: with a manifest, expected_red_diff must be present and count the manifest's real entries (blank and # lines ignored)", async () => {
  // Why: the manifest is qa-engineer's contract of what is red before the build; a diff that skips it or counts a
  // different manifest proves nothing about it, and a hand-written section no longer stands in on pin 4.
  const F = "e556-s10";
  const mk = async (prefix) => {
    const ws = await pin4Ws(prefix, F);
    put(ws, `qa_reports/expected-red_${F}.txt`, MANIFEST_21);
    return ws;
  };
  const manifestPath = (ws) => expectedRedManifestPath(ws, F);

  {
    const ws = await mk("e556-s10a-");
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN }));
    assertRefused(r, "EXPECTED_RED_DIFF_MISSING", "no expected_red_diff");
    assert.ok(r.text.startsWith(`⛔ EXPECTED_RED_DIFF_MISSING: expected-red manifest exists (at ${manifestPath(ws)}, 21 entries) but expected_red_diff is missing. `), r.text);
    assert.ok(r.text.endsWith(hint("EXPECTED_RED_DIFF_MISSING")), r.text);
    assert.equal(fs.existsSync(path.join(ws, "qa_reports", "review_T-1.md")), false, "the record is undone");
  }
  {
    const ws = await mk("e556-s10b-");
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, expected_red_diff: "skipped-no-manifest" }));
    assertRefused(r, "EXPECTED_RED_DIFF_MISSING", "skipped-no-manifest while a manifest exists");
    assert.ok(r.text.startsWith(`⛔ EXPECTED_RED_DIFF_MISSING: expected-red manifest exists (at ${manifestPath(ws)}, 21 entries) but expected_red_diff is "skipped-no-manifest". `), r.text);
  }
  {
    const ws = await mk("e556-s10c-");
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, expected_red_diff: { manifest_entries: 20, still_red: [], red_off_manifest: [] } }));
    assertRefused(r, "EXPECTED_RED_DIFF_MISSING", "manifest_entries 20 of 21");
    assert.ok(r.text.startsWith(`⛔ EXPECTED_RED_DIFF_MISSING: expected_red_diff.manifest_entries is 20 but the manifest at ${manifestPath(ws)} has 21 entries. `), `the hint gives both counts; got: ${r.text}`);
  }
  {
    // A hand-written section in the judge report, from an earlier step of this round, and no field.
    const ws = await mk("e556-s10d-");
    put(ws, "qa_reports/review_T-1.md",
      "# Review — T-1\n\n## Expected-Red Diff\n\nclean (21/21 manifest entries confirmed red, now green — built)\n");
    const snap = snapshot(path.join(ws, "qa_reports"));
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, qa_review: "ok" }));
    assertRefused(r, "EXPECTED_RED_DIFF_MISSING", "hand-written section, no field");
    assert.deepEqual(snapshot(path.join(ws, "qa_reports")), snap, "the judge report is unchanged");
  }
  {
    const ws = await mk("e556-s10e-");
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, expected_red_diff: { manifest_entries: 21, still_red: [], red_off_manifest: [] } }));
    assertAccepted(r, "manifest_entries 21 with empty lists");
  }
});

// ---------------------------------------------------------------- S11

test("S11: with no manifest expected_red_diff is optional; \"skipped-no-manifest\" is written as the skipped line; a positive count is refused", async () => {
  // Why: a chain with no red tests to declare (no manifest) owes no diff, but a diff that claims manifest entries
  // that do not exist is a false record.
  const F = "e556-s11";
  {
    const ws = await pin4Ws("e556-s11a-", F);
    assertAccepted(await run(ws, PASS(F, { qa_suite_result: CLEAN })), "no field, no manifest");
  }
  {
    const ws = await pin4Ws("e556-s11b-", F);
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, expected_red_diff: "skipped-no-manifest" }));
    assertAccepted(r, "skipped-no-manifest, no manifest");
    const report = fs.readFileSync(path.join(ws, "qa_reports", "review_T-1.md"), "utf-8");
    const at = report.lastIndexOf("\n## Expected-Red Diff\n");
    assert.ok(at >= 0, `the server writes an ## Expected-Red Diff section: ${report}`);
    const body = report.slice(at + "\n## Expected-Red Diff\n".length).split(/\n## /)[0];
    assert.match(body, /^Expected-Red Diff: skipped \(no manifest\)$/m, `the section says the diff was skipped (e556.er-skipped): ${report}`);
  }
  {
    const ws = await pin4Ws("e556-s11c-", F);
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, expected_red_diff: { manifest_entries: 3, still_red: [], red_off_manifest: [] } }));
    assertRefused(r, "EXPECTED_RED_DIFF_MISSING", "manifest_entries 3 with no manifest");
    assert.match(r.text, /^⛔ EXPECTED_RED_DIFF_MISSING: expected_red_diff\.manifest_entries is 3 but the manifest at \S+ has 0 entries\. /, r.text);
    assert.equal(fs.existsSync(path.join(ws, "qa_reports", "review_T-1.md")), false, "the record is undone");
  }
  {
    const ws = await pin4Ws("e556-s11d-", F);
    const r = await run(ws, PASS(F, { qa_suite_result: CLEAN, expected_red_diff: { manifest_entries: 0, still_red: [], red_off_manifest: [] } }));
    assertAccepted(r, "manifest_entries 0 with no manifest (ticket: the object with 0 is allowed)");
  }
});
