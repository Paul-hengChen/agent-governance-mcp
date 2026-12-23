import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { writeHandoffState } from "../dist/tools/handoff.js";
import { markStateRead, resetSession } from "../dist/guards/session.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";
import { handleUpdateState } from "../dist/tools/handoff-orchestrator.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { recordReviewInFile, recordReviewInFileUndoable } from "../dist/gates/qa-review.js";
import { expectedRedManifestPath } from "../dist/gates/expected-red.js";
import { forceSeedStamp } from "./e148-seed-stamp.mjs";

function mkWorkspace(prefix = "e236-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function seedQa(ws, feature, completedTasks = []) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws,
    activeFeature: feature,
    status: "In_Progress",
    completedTasks,
    pendingNotes: ["QA: claiming review"],
    lastAgent: "code-reviewer",
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}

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

const text = (r) => r.content?.[0]?.text ?? "";
const PASS_ARGS = (feature, ids, extra = {}) => ({
  active_feature: feature,
  status: "PASS",
  agent_id: "code-reviewer",
  completed_tasks: ids,
  review_task_ids: ids,
  pending_notes: ["QA: PASS"],
  qa_review: "Looks good, no extra sections.",
  ...extra,
});

function writeCodeReview(ws, ...ids) {
  fs.mkdirSync(path.join(ws, "review_reports"), { recursive: true });
  for (const id of ids) fs.writeFileSync(path.join(ws, "review_reports", `review_${id}.md`), "# Code review\n\nVerdict: APPROVED\n");
}

function writeManifest(ws, feature) {
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  fs.writeFileSync(expectedRedManifestPath(ws, feature), "test/x.test.mjs | a test\n");
}

test("AC-E236-1 (E435): on a code-reviewer PASS, EXPECTED_RED_DIFF_MISSING rejection leaves a pre-existing evidence file byte-identical (the E236 instance)", async () => {
  const ws = mkWorkspace();
  const feature = "e236-1";
  writeManifest(ws, feature);
  const file = path.join(ws, "qa_reports", "review_T-E236-X.md");
  fs.writeFileSync(file, "# QA review — T-E236-X\n\nearlier round notes\n");
  await seedQa(ws, feature);
  const before = fs.readFileSync(file);
  const r = await handleUpdateState({ workspace_path: ws, ...PASS_ARGS(feature, ["T-E236-X"]) });
  assert.ok(r.isError);
  assert.match(text(r), /EXPECTED_RED_DIFF_MISSING/);
  assert.ok(before.equals(fs.readFileSync(file)), "file bytes are still exactly B");
});

test("AC-E236-2 (E435): the same rejection with no evidence file leaves no file and nothing else in qa_reports/", async () => {
  const ws = mkWorkspace();
  const feature = "e236-2";
  writeManifest(ws, feature);
  await seedQa(ws, feature);
  const before = snapshot(path.join(ws, "qa_reports"));
  const r = await handleUpdateState({ workspace_path: ws, ...PASS_ARGS(feature, ["T-E236-X"]) });
  assert.ok(r.isError);
  assert.match(text(r), /EXPECTED_RED_DIFF_MISSING/);
  assert.equal(fs.existsSync(path.join(ws, "qa_reports", "review_T-E236-X.md")), false);
  assert.deepEqual(snapshot(path.join(ws, "qa_reports")), before, "only the manifest remains");
});

test("AC-E236-3 (E435): a code-reviewer write that creates qa_reports/ and is rejected by a later step leaves no qa_reports/", async () => {
  const ws = mkWorkspace();
  const feature = "e236-3";
  await seedQa(ws, feature);
  assert.equal(fs.existsSync(path.join(ws, "qa_reports")), false);
  const r = await handleUpdateState({
    workspace_path: ws,
    ...PASS_ARGS(feature, ["T-E236-Y"], { review_task_ids: ["T-E236-X"] }),
  });
  assert.ok(r.isError);
  assert.match(text(r), /QA_COMPLETION_EVIDENCE_MISSING/);
  assert.equal(fs.existsSync(path.join(ws, "qa_reports")), false, "the directory this write created is removed");
});

const AC4_CASES = [
  {
    code: "QA_COMPLETION_EVIDENCE_MISSING",
    prepare: () => ({ args: { completed_tasks: ["T-E236-Y"], review_task_ids: ["T-E236-X"] } }),
  },
  {
    code: "MISSING_EVIDENCE",
    prepare: () => ({ seedCompleted: ["T-E236-Y"], args: { completed_tasks: ["T-E236-Y"], review_task_ids: ["T-E236-X"] } }),
  },
  {
    code: "VISUAL_BASELINES_REQUIRED",
    prepare: (ws, feature) => {
      fs.mkdirSync(path.join(ws, "design"), { recursive: true });
      fs.writeFileSync(path.join(ws, "design", `${feature}.md`), `# design\n\nmode: figma\n\n## Source manifest\n- figma | 1:1 | yes | audited\n`);
      return { args: {} };
    },
  },
  {
    code: "EXPECTED_RED_DIFF_MISSING",
    prepare: (ws, feature) => {
      writeManifest(ws, feature);
      return { args: {} };
    },
  },
  {
    code: "AC_EXECUTION_LOG_MISSING",
    prepare: (ws, feature) => {
      fs.mkdirSync(path.join(ws, "specs"), { recursive: true });
      fs.writeFileSync(path.join(ws, "specs", `${feature}.md`), "# f\n\n## Acceptance Criteria\n- **AC1** — x.\n  proof: `true` exits 0.\n");
      return { args: {} };
    },
  },
  {
    code: "MISSING_REVIEW_EVIDENCE",
    prepare: () => ({ args: {} }),
  },
];

test("AC-E236-4 (E435): every rejecting step after QA_REVIEW_RECORD leaves evidence files byte-identical", async () => {
  for (const c of AC4_CASES) {
    const ws = mkWorkspace("e236-4-");
    const feature = `e236-4-${c.code.toLowerCase().replace(/_/g, "-")}`;
    fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
    fs.writeFileSync(path.join(ws, "qa_reports", "review_T-E236-OTHER.md"), "# other task's evidence\n");
    const { seedCompleted, args } = c.prepare(ws, feature);
    await seedQa(ws, feature, seedCompleted ?? []);
    const before = snapshot(path.join(ws, "qa_reports"));
    const r = await handleUpdateState({ workspace_path: ws, ...PASS_ARGS(feature, ["T-E236-X"], args) });
    assert.ok(r.isError, `${c.code}: write must be rejected; got: ${text(r)}`);
    assert.match(text(r), new RegExp(c.code), `${c.code}: expected that code; got: ${text(r)}`);
    assert.deepEqual(snapshot(path.join(ws, "qa_reports")), before, `${c.code}: qa_reports/ must be untouched`);
    assert.equal(fs.existsSync(path.join(ws, "qa_reports", "review_T-E236-X.md")), false, `${c.code}: no file for the reviewed id`);
  }
});

test("AC-E236-5 (E435): a code-reviewer write that passes every gate but whose state write throws (STATE DRIFT) leaves evidence untouched", async () => {
  const ws = mkWorkspace();
  const feature = "e236-5";
  fs.mkdirSync(path.join(ws, "qa_reports"), { recursive: true });
  const existing = path.join(ws, "qa_reports", "review_T-E236-X.md");
  fs.writeFileSync(existing, "# earlier\n");
  await seedQa(ws, feature);
  writeCodeReview(ws, "T-E236-X", "T-E236-NEW");
  const before = snapshot(path.join(ws, "qa_reports"));
  const hp = resolveCurrentLanePaths(ws).handoffPath;
  const future = new Date(Date.now() + 60_000);
  fs.utimesSync(hp, future, future);
  let threw = null;
  let result = null;
  try {
    result = await handleUpdateState({ workspace_path: ws, ...PASS_ARGS(feature, ["T-E236-X", "T-E236-NEW"]) });
  } catch (e) {
    threw = e;
  }
  const message = threw ? String(threw.message ?? threw) : text(result);
  assert.match(message, /STATE DRIFT/, "the same error surfaces as before this change");
  assert.deepEqual(snapshot(path.join(ws, "qa_reports")), before, "evidence for both ids (one existing, one new) is restored");
});

test("AC-E236-6 (E435): a code-reviewer PASS whose only evidence is its own qa_review is accepted and records the same header and section as before", async () => {
  const ws = mkWorkspace();
  const feature = "e236-6";
  await seedQa(ws, feature);
  writeCodeReview(ws, "T-E236-X");
  const notes = "Everything verified.";
  const r = await handleUpdateState({ workspace_path: ws, ...PASS_ARGS(feature, ["T-E236-X"], { qa_review: notes }) });
  assert.ok(!r.isError, `same-write evidence must still satisfy PASS_MISSING_EVIDENCE; got: ${text(r)}`);
  const got = fs.readFileSync(path.join(ws, "qa_reports", "review_T-E236-X.md"), "utf-8");

  const ref = mkWorkspace("e236-6ref-");
  await recordReviewInFile(ref, ["T-E236-X"], "PASS", "code-reviewer", notes);
  const want = fs.readFileSync(path.join(ref, "qa_reports", "review_T-E236-X.md"), "utf-8");
  const norm = (s) => s.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, "<ISO>");
  assert.equal(norm(got), norm(want));
  assert.match(got, /^# Review — T-E236-X\n\n<!-- Auto-appended by tw_update_state\(qa_review=\.\.\.\)\. -->\n\n## \d{4}-\d\d-\d\dT[\d:.]+Z — PASS — by code-reviewer\n\nEverything verified\.\n\n$/m);
});

test("AC-E236-7: the undo leaves a file alone when it changed after the append, and never throws", async () => {
  let ws = mkWorkspace("e236-7a-");
  let file = path.join(ws, "qa_reports", "review_T-E236-U.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "# base\n");
  let undo = await recordReviewInFileUndoable(ws, ["T-E236-U"], "PASS", "qa-engineer", "mine");
  fs.appendFileSync(file, "## someone else's section\n");
  const afterOther = fs.readFileSync(file);
  assert.doesNotThrow(() => undo());
  assert.ok(afterOther.equals(fs.readFileSync(file)), "a concurrent append is never destroyed");

  ws = mkWorkspace("e236-7b-");
  file = path.join(ws, "qa_reports", "review_T-E236-U.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "# base\n");
  undo = await recordReviewInFileUndoable(ws, ["T-E236-U"], "PASS", "qa-engineer", "mine");
  const posted = Buffer.from(fs.readFileSync(file));
  const tampered = Buffer.from(posted);
  tampered[tampered.length - 2] = tampered[tampered.length - 2] === 0x58 ? 0x59 : 0x58;
  fs.writeFileSync(file, tampered);
  assert.doesNotThrow(() => undo());
  assert.ok(tampered.equals(fs.readFileSync(file)), "a same-size tail mismatch is left untouched");

  ws = mkWorkspace("e236-7c-");
  file = path.join(ws, "qa_reports", "review_T-E236-U.md");
  undo = await recordReviewInFileUndoable(ws, ["T-E236-U"], "PASS", "qa-engineer", "mine");
  fs.writeFileSync(file, "someone replaced it\n");
  assert.doesNotThrow(() => undo());
  assert.equal(fs.readFileSync(file, "utf-8"), "someone replaced it\n");
  assert.ok(fs.existsSync(path.join(ws, "qa_reports")), "directory kept while a file is still in it");

  ws = mkWorkspace("e236-7d-");
  file = path.join(ws, "qa_reports", "review_T-E236-U.md");
  undo = await recordReviewInFileUndoable(ws, ["T-E236-U"], "PASS", "qa-engineer", "mine");
  fs.rmSync(file);
  assert.doesNotThrow(() => undo());

  ws = mkWorkspace("e236-7e-");
  undo = await recordReviewInFileUndoable(ws, ["T-E236-U", "T-E236-V"], "FAIL", "qa-engineer", "mine");
  assert.equal(fs.readdirSync(path.join(ws, "qa_reports")).length, 2);
  undo();
  assert.equal(fs.existsSync(path.join(ws, "qa_reports")), false);
  assert.doesNotThrow(() => undo());
});
