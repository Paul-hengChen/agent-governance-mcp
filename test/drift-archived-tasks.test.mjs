import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { detectDrift } from "../dist/tools/drift.js";
import { writeHandoffState, parseHandoff } from "../dist/tools/handoff.js";
import { resetSession } from "../dist/guards/session.js";

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twdrift-arch-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedHandoff(ws, completedTasks = []) {
  resetSession();
  parseHandoff(ws);
  await writeHandoffState(ws, "feat", "In_Progress", completedTasks, [], undefined, "pm", 0);
}

function writeTasks(ws, body) {
  fs.writeFileSync(
    path.join(ws, "tasks.md"),
    `<!-- schema_version: 1 -->\n${body}`,
    "utf-8",
  );
}

test("AC-1: [x] tasks under ## Completed are NOT included in drift comparison", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [ ] T200 some pending task

## Completed
- [x] T100 an archived task
`);

  const report = JSON.parse(detectDrift(ws));

  const vibeDrift = report.details.filter((d) =>
    /T100/.test(d) && /vibe-coding drift|completed in task list/.test(d),
  );
  assert.deepEqual(vibeDrift, [], `AC-1 FAIL: unexpected drift for archived T100: ${JSON.stringify(report.details)}`);

  assert.ok(
    !report.tasksCompleted.includes("T100"),
    `AC-1 FAIL: T100 should not be in tasksCompleted: ${JSON.stringify(report.tasksCompleted)}`,
  );
});

test("AC-2: [x] task under ## Active that is not in handoff is reported as drift", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [x] T300 done but not in handoff

## Completed
- [x] T100 archived task
`);

  const report = JSON.parse(detectDrift(ws));

  const hasT300Drift = report.details.some(
    (d) => /T300/.test(d) && /vibe-coding drift|completed in task list/.test(d),
  );
  assert.ok(
    hasT300Drift,
    `AC-2 FAIL: expected drift for active [x] T300 not in handoff. Got: ${JSON.stringify(report.details)}`,
  );
});

test("AC-3: legacy tasks.md with no ## Active / ## Completed → all [x] tasks included in drift", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

- [ ] T399 pending
- [x] T400 completed legacy task
- [x] T401 another completed legacy task
`);

  const report = JSON.parse(detectDrift(ws));

  const t400Drift = report.details.some((d) => /T400/.test(d));
  const t401Drift = report.details.some((d) => /T401/.test(d));
  assert.ok(t400Drift, `AC-3 FAIL: T400 drift missing. Details: ${JSON.stringify(report.details)}`);
  assert.ok(t401Drift, `AC-3 FAIL: T401 drift missing. Details: ${JSON.stringify(report.details)}`);
});

test("AC-4: tasks.md with ## Active only (no ## Completed) → all [x] tasks included in drift", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [ ] T500 pending
- [x] T501 completed but no archive section exists
`);

  const report = JSON.parse(detectDrift(ws));

  const t501Drift = report.details.some((d) => /T501/.test(d));
  assert.ok(
    t501Drift,
    `AC-4 FAIL: T501 drift missing when only ## Active exists. Details: ${JSON.stringify(report.details)}`,
  );
});

test("AC-5: tasksCompleted and tasksIncomplete in the returned JSON are active-scope only", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, ["T600"]);

  writeTasks(ws, `# Tasks

## Active
- [x] T600 completed active
- [ ] T601 incomplete active

## Completed
- [x] T700 archived
- [x] T701 also archived
`);

  const report = JSON.parse(detectDrift(ws));

  assert.ok(
    report.tasksCompleted.includes("T600"),
    `AC-5 FAIL: T600 must be in tasksCompleted. Got: ${JSON.stringify(report.tasksCompleted)}`,
  );
  assert.ok(
    !report.tasksCompleted.includes("T700"),
    `AC-5 FAIL: archived T700 must not be in tasksCompleted. Got: ${JSON.stringify(report.tasksCompleted)}`,
  );
  assert.ok(
    !report.tasksCompleted.includes("T701"),
    `AC-5 FAIL: archived T701 must not be in tasksCompleted. Got: ${JSON.stringify(report.tasksCompleted)}`,
  );
  assert.ok(
    report.tasksIncomplete.includes("T601"),
    `AC-5 FAIL: T601 must be in tasksIncomplete. Got: ${JSON.stringify(report.tasksIncomplete)}`,
  );
  assert.ok(
    !report.tasksIncomplete.includes("T700"),
    `AC-5 FAIL: archived T700 must not be in tasksIncomplete. Got: ${JSON.stringify(report.tasksIncomplete)}`,
  );
});

test("AC-6a: ## completed (lowercase) is treated as archive section", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## active
- [ ] T800 pending

## completed
- [x] T801 archived lowercase heading
`);

  const report = JSON.parse(detectDrift(ws));
  const vibeDrift = report.details.filter((d) => /T801/.test(d) && /vibe-coding|completed in task/.test(d));
  assert.deepEqual(
    vibeDrift,
    [],
    `AC-6a FAIL: lowercase '## completed' should exclude T801 from drift. Got: ${JSON.stringify(report.details)}`,
  );
  assert.ok(
    !report.tasksCompleted.includes("T801"),
    `AC-6a FAIL: T801 must not be in tasksCompleted under lowercase '## completed'`,
  );
});

test("AC-6b: ## COMPLETED (all-caps) is treated as archive section", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## ACTIVE
- [ ] T810 pending

## COMPLETED
- [x] T811 archived all-caps heading
`);

  const report = JSON.parse(detectDrift(ws));
  const vibeDrift = report.details.filter((d) => /T811/.test(d) && /vibe-coding|completed in task/.test(d));
  assert.deepEqual(
    vibeDrift,
    [],
    `AC-6b FAIL: '## COMPLETED' should exclude T811 from drift. Got: ${JSON.stringify(report.details)}`,
  );
});

test("AC-6c: ##  Completed  (extra whitespace) is treated as archive section", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [ ] T820 pending

## Completed
- [x] T821 archived trailing-space heading
`);

  const report = JSON.parse(detectDrift(ws));
  const vibeDrift = report.details.filter((d) => /T821/.test(d) && /vibe-coding|completed in task/.test(d));
  assert.deepEqual(
    vibeDrift,
    [],
    `AC-6c FAIL: trailing-space '## Completed  ' should exclude T821. Got: ${JSON.stringify(report.details)}`,
  );
});

test("E112: an incomplete archived (## Completed) task does not count toward fanoutAdvisory's active-scope tally", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [x] T951 fully recorded active task

## Completed
- [ ] T950 archived but left unchecked
`);

  await seedHandoff(ws, ["T951"]);
  const report = JSON.parse(detectDrift(ws));

  assert.equal(report.driftDetected, false);
  assert.equal(
    report.fanoutAdvisory,
    null,
    "the only incomplete task is archived, so active-scope incomplete count is zero and the advisory must not fire",
  );
  assert.deepEqual(report.details, ["No drift detected. Handoff and tasks are synchronized."]);
});

test("E112: an archived (## Completed) task with QA evidence on disk is excluded outright, never surfaced via evidenceBackedIds", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [ ] T960 pending active task

## Completed
- [x] T961 archived long ago
`);

  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, "qa_reports", "review_T961.md"),
    `## ${new Date().toISOString()} — PASS — by qa-engineer\n\narchived work, verified.\n\n`,
    "utf-8",
  );

  const report = JSON.parse(detectDrift(ws));

  assert.ok(!report.tasksCompleted.includes("T961"), "archived task stays out of tasksCompleted (pre-existing AC-1)");
  assert.deepEqual(
    report.evidenceBackedIds,
    [],
    "the archived-section filter runs before evidence lookup, so an archived id must never appear here even with a PASS file on disk",
  );
});

test("AC-7: tasks under ## Sprint-3 (unknown section) are included in drift comparison", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, []);

  writeTasks(ws, `# Tasks

## Active
- [ ] T899 pending

## Completed
- [x] T100 archived

## Sprint-3
- [x] T900 done under unknown section
`);

  const report = JSON.parse(detectDrift(ws));

  const t900Drift = report.details.some((d) => /T900/.test(d));
  assert.ok(
    t900Drift,
    `AC-7 FAIL: T900 under ## Sprint-3 must surface as drift (conservative). Details: ${JSON.stringify(report.details)}`,
  );
  assert.ok(
    report.tasksCompleted.includes("T900"),
    `AC-7 FAIL: T900 must be in tasksCompleted (unknown section = active). Got: ${JSON.stringify(report.tasksCompleted)}`,
  );
});

test("AC-7: tasks under ## Sprint-3 with matching handoff entry produce no spurious drift", async () => {
  const ws = mkWorkspace();
  await seedHandoff(ws, ["T900"]);

  writeTasks(ws, `# Tasks

## Active
- [ ] T899 pending

## Completed
- [x] T100 archived

## Sprint-3
- [x] T900 done under unknown section, acknowledged in handoff
`);

  const report = JSON.parse(detectDrift(ws));
  const t900Drift = report.details.filter(
    (d) => /T900/.test(d) && /vibe-coding|completed in task/.test(d),
  );
  assert.deepEqual(
    t900Drift,
    [],
    `AC-7 FAIL: T900 acknowledged in handoff should produce no vibe-coding drift. Got: ${JSON.stringify(report.details)}`,
  );
});
