// Coded by @qa-engineer
// T32: drift.ts extension — version-skew drift reason (AC-6).
// detectDrift runs the skew check BEFORE the storage parsers so a future
// on-disk version is reported as a first-class drift reason, not masked
// behind the parser's refuse-loud throw.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { detectDrift } from "../dist/tools/drift.js";
import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { resetSession } from "../dist/guards/session.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twdriftver-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedHandoffAndTasks(ws) {
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "feat", "In_Progress", [], [], undefined, "pm", 0);
  fs.writeFileSync(path.join(ws, "tasks.md"), "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n");
}

function writeRawHandoff(ws, body) {
  fs.writeFileSync(path.join(ws, ".current", "handoff.md"), body);
}

// tools/drift.ts's skew precheck (readArtifactVersion) reads the raw file at
// resolveCurrentLanePaths(...).handoffPath — the LANE path — and falls back to the
// flat path only when the lane file is absent. Writes an ALREADY-MIGRATED fixture
// directly at the lane path, so the precheck sees an already-migrated workspace.
function writeRawHandoffAtLanePath(ws, body) {
  const p = resolveCurrentLanePaths(ws).handoffPath;
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
}

// ---------- No skew when all artifacts are at CURRENT ----------

test("T32: no version-skew drift when handoff/tasks/config are at CURRENT", async () => {
  const ws = mkWorkspace();
  await seedHandoffAndTasks(ws);
  fs.writeFileSync(
    path.join(ws, ".current", ".config.json"),
    JSON.stringify({ schema_version: 1, taskPaths: ["tasks.md"] }),
  );

  const report = JSON.parse(detectDrift(ws));
  const skewReasons = report.details.filter((d) => /Schema version skew/.test(d));
  assert.deepEqual(skewReasons, [], "no skew at CURRENT");
});

// ---------- Skew reported when handoff on-disk version > CURRENT ----------

test("T32 AC-6: future handoff schema_version surfaces as a drift reason (not a thrown error)", async () => {
  const ws = mkWorkspace();
  // Write directly at the LANE path: an already-migrated workspace whose handoff was written by a newer
  // server (e123b9 J2, AC1/AC14). Write tasks.md directly. This test covers the lane-path case only; the
  // flat-path case (precheck falls back lane-then-flat) is covered separately below (AC8).
  // More: specs/e260e-comment-rationale.md (drift-skew.test.mjs).
  fs.writeFileSync(path.join(ws, "tasks.md"), "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n");
  writeRawHandoffAtLanePath(
    ws,
    `---
schema_version: 99
active_feature: "from-future"
status: "In_Progress"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
# Handoff
## ✅ 已完成 (Completed)
- 無
## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );

  const report = JSON.parse(detectDrift(ws));
  assert.equal(report.driftDetected, true);
  assert.ok(
    report.details.some((d) => /Schema version skew: handoff on-disk v99 > server max v18/.test(d)),
    `expected handoff skew reason in ${JSON.stringify(report.details)}`,
  );
});

// ---------- Skew reported when tasks on-disk version > CURRENT ----------

test("T32 AC-6: future tasks sentinel surfaces as drift reason", async () => {
  const ws = mkWorkspace();
  await seedHandoffAndTasks(ws);
  fs.writeFileSync(
    path.join(ws, "tasks.md"),
    "<!-- schema_version: 77 -->\n# Tasks\n\n## Active\n- [ ] T01 future task\n",
  );

  const report = JSON.parse(detectDrift(ws));
  assert.equal(report.driftDetected, true);
  assert.ok(
    report.details.some((d) => /Schema version skew: tasks on-disk v77 > server max v2/.test(d)),
    `expected tasks skew reason in ${JSON.stringify(report.details)}`,
  );
});

// ---------- Future config surfaces ----------

test("T32 AC-6: future config schema_version surfaces as drift reason", async () => {
  const ws = mkWorkspace();
  await seedHandoffAndTasks(ws);
  fs.writeFileSync(
    path.join(ws, ".current", ".config.json"),
    JSON.stringify({ schema_version: 88, taskPaths: ["tasks.md"] }),
  );

  const report = JSON.parse(detectDrift(ws));
  assert.equal(report.driftDetected, true);
  assert.ok(
    // Adding the artifacts config field (e106) bumped CURRENT_VERSIONS.config 1->2.
    report.details.some((d) => /Schema version skew: config on-disk v88 > server max v2/.test(d)),
    `expected config skew reason in ${JSON.stringify(report.details)}`,
  );
});

// ---------- Stale artifacts heal silently — no drift reason ----------

test("T32: stale handoff is healed by lazy-migrate; no version-skew drift reported", async () => {
  const ws = mkWorkspace();
  writeRawHandoff(
    ws,
    `---
active_feature: "legacy"
status: "In_Progress"
last_updated: "2026-05-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- 無
## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );
  fs.writeFileSync(path.join(ws, "tasks.md"), "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n");

  const report = JSON.parse(detectDrift(ws));
  const skewReasons = report.details.filter((d) => /Schema version skew/.test(d));
  assert.deepEqual(skewReasons, [], "stale v0 must not be reported as skew");
});

// ---------- E591 boundary: 18 is current (no skew), 19 is the first future version; 17 is an older version ----------

test("T32 AC-6 (E591): a schema 18 handoff is current (no skew), schema 17 is older (no skew); schema 19 is reported against server max v18", () => {
  const v = (n) => `---\nschema_version: ${n}\nactive_feature: "f"\nstatus: "In_Progress"\nlast_updated: "2026-01-01T00:00:00.000Z"\nreview_round: 0\n---\n## ✅ 已完成 (Completed)\n- 無\n## ⚠️ 待辦與交接 (Pending & Handoff Notes)\n- 無\n`;
  for (const [n, want] of [[17, null], [18, null], [19, /Schema version skew: handoff on-disk v19 > server max v18/]]) {
    const ws = mkWorkspace();
    fs.writeFileSync(path.join(ws, "tasks.md"), "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n");
    writeRawHandoffAtLanePath(ws, v(n));
    const skew = JSON.parse(detectDrift(ws)).details.filter((d) => /Schema version skew/.test(d));
    if (want) assert.ok(skew.some((d) => want.test(d)), `v${n}: ${JSON.stringify(skew)}`);
    else assert.deepEqual(skew, [], `v${n} is the server's own or an older version, never skew`);
  }
});

// ---------- Empty workspace: no skew claims fabricated ----------

test("T32: empty workspace yields no version-skew rows", () => {
  const ws = mkWorkspace();
  const report = JSON.parse(detectDrift(ws));
  const skewReasons = report.details.filter((d) => /Schema version skew/.test(d));
  assert.deepEqual(skewReasons, []);
});

// ---------- Early-return: skew shortcuts the rest of drift detection ----------

test("T32: skew detection short-circuits parser-based drift reasons", async () => {
  const ws = mkWorkspace();
  // Seed at the LANE path (see the AC-6 test above for why — the skew precheck
  // reads the lane path first, so a fixture there is always seen). Seed a
  // future handoff + a tasks.md with a completed task. Without the
  // early-return, parseHandoff would throw before completed-task drift
  // analysis. With early-return, we get only the skew reason — no
  // half-populated drift report.
  writeRawHandoffAtLanePath(
    ws,
    `---
schema_version: 50
active_feature: "from-future"
status: "PASS"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
## ✅ 已完成 (Completed)
- [x] T99
## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );
  fs.writeFileSync(
    path.join(ws, "tasks.md"),
    "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n- [ ] T01 incomplete\n",
  );

  const report = JSON.parse(detectDrift(ws));
  assert.equal(report.details.length, 1, `expected only the skew reason, got ${JSON.stringify(report.details)}`);
  assert.match(report.details[0], /Schema version skew: handoff on-disk v50/);
});

// ============================================================================
// The skew precheck falls back from the lane path to the flat path (e123c, AC8), so an unmigrated flat
// workspace's from-the-future schema_version is caught too; this closes the former J2-NEW-9 gap.
// More: specs/e260e-comment-rationale.md (drift-skew.test.mjs).
// ============================================================================

test("AC8: an UNMIGRATED flat workspace with a from-the-future handoff schema_version IS caught by the skew precheck — a graceful 'Schema version skew' drift reason, not a thrown error", async () => {
  const ws = mkWorkspace();
  fs.writeFileSync(path.join(ws, "tasks.md"), "<!-- schema_version: 1 -->\n# Tasks\n\n## Active\n");
  writeRawHandoff( // deliberately FLAT — no lane dir exists at all
    ws,
    `---
schema_version: 99
active_feature: "from-future"
status: "In_Progress"
last_updated: "2099-01-01T00:00:00.000Z"
qa_round: 0
---
# Handoff
## ✅ 已完成 (Completed)
- 無
## ⚠️ 待辦與交接 (Pending & Handoff Notes)
- 無
`,
  );

  let report;
  assert.doesNotThrow(() => {
    report = JSON.parse(detectDrift(ws));
  }, "the unmigrated-flat-workspace skew precheck must no longer throw the raw parser refusal");
  assert.equal(report.driftDetected, true);
  assert.ok(
    report.details.some((d) => /Schema version skew: handoff on-disk v99 > server max v18/.test(d)),
    `expected a graceful handoff skew reason in ${JSON.stringify(report.details)}`,
  );
});
