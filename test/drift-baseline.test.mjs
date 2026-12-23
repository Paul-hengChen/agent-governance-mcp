import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { detectDrift } from "../dist/tools/drift.js";
import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { loadConfig } from "../dist/tools/config.js";
import { resetSession } from "../dist/guards/session.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twdrift-base-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedHandoff(ws, completedTasks = [], status = "In_Progress") {
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "feat", status, completedTasks, [], undefined, "pm", 0);
}

function writeTasks(ws, body) {
  fs.writeFileSync(
    path.join(ws, "tasks.md"),
    `<!-- schema_version: 1 -->\n${body}`,
    "utf-8",
  );
}

function writeConfig(ws, driftBaselineIds) {
  const cfg = { schema_version: 1 };
  if (driftBaselineIds !== undefined) cfg.driftBaselineIds = driftBaselineIds;
  fs.writeFileSync(
    path.join(ws, ".current", ".config.json"),
    JSON.stringify(cfg, null, 2),
    "utf-8",
  );
}

const vibeLine = (id) => `Task list shows ${id} completed, but handoff state doesn't mention it. Possible vibe-coding drift.`;
const handoffAheadLine = (id) => `Handoff says ${id} completed, but task list shows it as incomplete.`;

function detailsMention(report, id) {
  return report.details.some((d) => new RegExp(`\\b${id}\\b`).test(d));
}

test("AC-1: baselined [x] id not in handoff emits no vibe drift and is absent from tasksCompleted", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T470"]);
  writeTasks(ws, "- [x] T470 shipped long ago\n");
  await seedHandoff(ws, []);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, false, "baseline-only completion must not count as drift");
  assert.ok(!detailsMention(report, "T470"), "no drift line may name the baselined id");
  assert.ok(!report.tasksCompleted.includes("T470"), "baselined id must be suppressed from tasksCompleted (AC-1)");
});

test("AC-2: non-baselined [x] id still fires vibe drift alongside a baselined one", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T470"]);
  writeTasks(ws, "- [x] T470 shipped long ago\n- [x] T999 fresh unreconciled work\n");
  await seedHandoff(ws, []);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, true, "the non-baselined completion is genuine drift and must surface");
  assert.ok(detailsMention(report, "T999"), "T999 must be reported");
  assert.ok(!detailsMention(report, "T470"), "T470 stays exempt in the same run");
  assert.ok(report.tasksCompleted.includes("T999"), "non-baselined id stays in tasksCompleted");
});

test("AC-3: config file present without driftBaselineIds — vibe drift fires as before", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, undefined);
  writeTasks(ws, "- [x] T470 shipped long ago\n");
  await seedHandoff(ws, []);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, true);
  assert.deepEqual(report.details, [vibeLine("T470")], "absent key must be byte-identical to pre-feature output");
  assert.ok(report.tasksCompleted.includes("T470"));
});

test("AC-3: driftBaselineIds: [] — empty array behaves exactly like absent key", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, []);
  writeTasks(ws, "- [x] T470 shipped long ago\n");
  await seedHandoff(ws, []);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, true);
  assert.deepEqual(report.details, [vibeLine("T470")]);
});

test("AC-3/AC-7: no .config.json at all (SQLite/HTTP-mode analog) — no crash, pre-feature behavior", async () => {
  const ws = mkWorkspace();
  writeTasks(ws, "- [x] T470 shipped long ago\n");
  await seedHandoff(ws, []);

  assert.deepEqual(loadConfig(ws), {}, "missing config must load as {} (graceful no-op)");

  const report = JSON.parse(detectDrift(ws));
  assert.equal(report.driftDetected, true);
  assert.deepEqual(report.details, [vibeLine("T470")]);
});

test("AC-4: archived-section filter and baseline filter apply independently", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T-BASE"]);
  writeTasks(
    ws,
    [
      "## Active",
      "- [x] T-BASE baselined active-scope completion",
      "- [x] T-LIVE genuine unreconciled completion",
      "",
      "## Completed",
      "- [x] T-ARCHIVED ancient archived completion",
      "",
    ].join("\n"),
  );
  await seedHandoff(ws, []);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, true, "T-LIVE must still be drift");
  assert.ok(detailsMention(report, "T-LIVE"), "non-baselined active task fires");
  assert.ok(!detailsMention(report, "T-BASE"), "baselined active task exempt (baseline filter)");
  assert.ok(!detailsMention(report, "T-ARCHIVED"), "archived task exempt (archived-section filter, unchanged)");
  assert.deepEqual(report.tasksCompleted, ["T-LIVE"], "report shows only the genuinely drifting id");
});

test("AC-5: baselined id recorded in handoff but [ ] in tasks.md still fires handoff-ahead drift", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T470"]);
  writeTasks(ws, "- [ ] T470 reopened after handoff recorded it\n");
  await seedHandoff(ws, ["T470"]);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, true, "handoff-ahead drift must survive baselining");
  assert.ok(
    report.details.includes(handoffAheadLine("T470")),
    "the handoff-ahead line for the baselined id must be emitted verbatim",
  );
});

test("AC-5: FAIL status with incomplete tasks still reports, baseline notwithstanding", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T470"]);
  writeTasks(ws, "- [x] T470 baselined done\n- [ ] T471 still open\n");
  await seedHandoff(ws, [], "FAIL");

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, true);
  assert.ok(
    report.details.some((d) => d.includes("Handoff status is FAIL")),
    "FAIL/Blocked incomplete-tasks drift direction is untouched by the baseline",
  );
});

test("AC-6: a config fixture already at CURRENT loads unmigrated", async () => {
  const ws = mkWorkspace();
  fs.writeFileSync(
    path.join(ws, ".current", ".config.json"),
    JSON.stringify({ schema_version: 2, taskPattern: "^- \\[([ x])\\] (\\S+)\\s+(.+)$" }),
    "utf-8",
  );

  const cfg = loadConfig(ws);
  assert.equal(cfg.driftBaselineIds, undefined, "absent field stays absent — no migration writes");

  const raw = JSON.parse(fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8"));
  assert.equal(raw.schema_version, 2, "on-disk file untouched by loadConfig — already at CURRENT");
});

test("AC-6: non-string entries in driftBaselineIds are filtered out, not fatal", async () => {
  const ws = mkWorkspace();
  fs.writeFileSync(
    path.join(ws, ".current", ".config.json"),
    JSON.stringify({ schema_version: 1, driftBaselineIds: ["T470", 42, null, "T471"] }),
    "utf-8",
  );
  writeTasks(ws, "- [x] T470 baselined\n- [x] T471 baselined\n");
  await seedHandoff(ws, []);

  const cfg = loadConfig(ws);
  assert.deepEqual(cfg.driftBaselineIds, ["T470", "T471"], "string filter mirrors the taskPaths precedent");

  const report = JSON.parse(detectDrift(ws));
  assert.equal(report.driftDetected, false, "both surviving string ids are exempt");
});

test("E112: driftBaselineIds excludes an id BEFORE the evidence lookup runs, whether or not a qualifying QA file also exists", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T470"]);
  writeTasks(ws, "- [x] T470 shipped long ago\n");
  await seedHandoff(ws, []);

  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "qa_reports", "review_T470.md"),
    `## ${new Date().toISOString()} — PASS — by qa-engineer\n\nfine\n\n`,
    "utf-8",
  );

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, false, "baseline exemption alone is sufficient");
  assert.deepEqual(
    report.evidenceBackedIds,
    [],
    "T470 must be excluded via the baseline path (tools/drift.ts's candidate filter), never surfaced via evidenceBackedIds",
  );
  assert.ok(!report.tasksCompleted.includes("T470"));
});

test("E112: fields present — a fully-synced baseline fixture still carries fanoutAdvisory/evidenceBackedIds on the main return path", async () => {
  const ws = mkWorkspace();
  writeConfig(ws, ["T470"]);
  writeTasks(ws, "- [x] T470 shipped long ago\n");
  await seedHandoff(ws, []);

  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.fanoutAdvisory, null, "zero active-scope incomplete tasks in this fixture");
  assert.deepEqual(report.evidenceBackedIds, []);
});
