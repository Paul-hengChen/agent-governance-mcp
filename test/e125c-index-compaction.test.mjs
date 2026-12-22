// Coded by @qa-engineer
// Tests for specs/e125c-index-compaction.md AC6, AC11: the forward migration's receipt
// and the consumers of the compacted ledger. AC11 reads frozen copies of two tasks files
// from test/fixtures/e125c-frozen/, never the live repo tree (a live read drifted red when
// the primary ledger gained a row).
// Rationale: specs/e260f-comment-rationale.md (test/e125c-index-compaction.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { fileURLToPath } from "node:url";

import { primaryIndexReceiptSha } from "../dist/tools/tasks-lane-migrate.js";
import { parseTasksFromFile, getNextTaskFromFile } from "../dist/tools/tasks-file.js";
import { emitFeatureMetrics } from "../dist/tools/metrics.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";

setActiveStorage(new FileHandoffStorage());

// Hermetic fixture rule: no test file may read repository history (git show, git log, a
// pinned sha ref). AC11 reads frozen, checked-in copies under
// test/fixtures/e125c-frozen/ via plain fs, never the live tree. Refreshing them is a
// deliberate, reviewed fixture update.
const __filename = fileURLToPath(import.meta.url);
const FIXTURES = path.resolve(path.dirname(__filename), "fixtures", "e125c-frozen");

// ---------------------------------------------------------------------------
// Fixture helpers (mirrors test/e125a-lane-local-ledgers.test.mjs's shapes;
// re-declared locally — test files do not import each other).
// ---------------------------------------------------------------------------

function mkWorkspace(prefix = "e125c-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// A pure-fs fake .git is enough for every test below: `git check-ignore`
// spawned against it fails (not a real repo) and that failure is treated as
// "not ignored", the same fallback as "no .git at all" — none of these
// fixtures exercise the option-A ignored-lane path.
function mkPrimaryWorkspace(prefix = "e125c-") {
  const ws = mkWorkspace(prefix);
  fs.mkdirSync(path.join(ws, ".git"));
  fs.writeFileSync(path.join(ws, ".git", "HEAD"), "ref: refs/heads/main\n");
  return ws;
}

function laneTasksPath(ws, lane = "_primary") {
  return path.join(ws, ".current", lane, "tasks.md");
}
function writeRoot(ws, body) {
  fs.writeFileSync(path.join(ws, "tasks.md"), body);
}
function readRoot(ws) {
  return fs.readFileSync(path.join(ws, "tasks.md"), "utf-8");
}
function readLane(ws, lane = "_primary") {
  return fs.readFileSync(laneTasksPath(ws, lane), "utf-8");
}
function receiptPath(ws) {
  return path.join(ws, ".current", "tasks-index-receipt.json");
}
function sha256(text) {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex");
}
// Frozen-fixture file names, keyed by the live repo path they pin (E204).
const FROZEN = {
  "tasks.md": "root-tasks.md",
  ".current/_primary/tasks.md": "primary-tasks.md",
};
function readCommitted(relPath) {
  const frozenName = FROZEN[relPath];
  if (!frozenName) throw new Error(`readCommitted: no frozen fixture registered for ${relPath}`);
  return fs.readFileSync(path.join(FIXTURES, frozenName), "utf-8");
}

const V1 = "<!-- schema_version: 1 -->\n";
const V2 = "<!-- schema_version: 2 -->\n";
const NOTICE =
  "<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->\n";

function marker(lane, run, of, sections) {
  return `<!-- tasks_moved: lane=${lane} run=${run} of=${of} sections=${sections} -> .current/${lane}/tasks.md (E125a) -->`;
}

// ===========================================================================
// AC6 — the no-CL "forward unchanged" condition (amended by the integrator,
// to-lane#2: the receipt MAY differ for a marker-bearing no-CL body — see F1 in
// review_reports/review_T-E125C-04.md).
// ===========================================================================

test("AC6 forward unchanged without CL: a marker-free canonical body forwards to ledger/root/receipt byte-identical to the pre-change forward (receipt === sha256(body) too)", () => {
  const ws = mkPrimaryWorkspace("e125c-ac6-nocl-plain-");
  const B = "# Tasks\n\n## Active\n- [ ] T01 first\n";
  writeRoot(ws, V1 + B);

  getNextTaskFromFile(ws);

  assert.equal(readLane(ws), V2 + B);
  assert.equal(readRoot(ws), V2 + NOTICE + B);
  const receipt = JSON.parse(fs.readFileSync(receiptPath(ws), "utf-8"));
  assert.equal(receipt.bodySha256, sha256(B), "marker-free canonical body: receipt is byte-identical to the pre-change forward's plain sha256(body)");
});

test("AC6 forward unchanged without CL: a marker-bearing no-CL body still forwards ledger/root byte-identical to the pre-change forward; ONLY the receipt legitimately differs from sha256(raw body) (disclosed F1)", () => {
  const ws = mkPrimaryWorkspace("e125c-ac6-nocl-marker-");
  const m1 = marker("e001", 1, 1, 1);
  const B = `# Tasks\n\n${m1}\n## Active\n- [ ] T01 first\n`;
  writeRoot(ws, V1 + B);

  getNextTaskFromFile(ws);

  // Ledger and root index: byte-identical to what the pre-change forward
  // would have written (verbatim copy — untouched by markers, since there is
  // no CL to peel).
  assert.equal(readLane(ws), V2 + B, "ledger must still be the raw body verbatim (markers included) — integrator condition (ii), ledger half");
  assert.equal(readRoot(ws), V2 + NOTICE + B, "root index must still be the raw body verbatim — integrator condition (ii), root half");

  // Receipt: the disclosed deviation. It is NOT sha256(raw body) any more, but
  // it IS primaryIndexReceiptSha(body).
  const receipt = JSON.parse(fs.readFileSync(receiptPath(ws), "utf-8"));
  assert.notEqual(
    receipt.bodySha256,
    sha256(B),
    "disclosed F1: a marker-bearing no-CL body's receipt is NOT byte-identical to the pre-change plain sha256(body)",
  );
  assert.equal(receipt.bodySha256, primaryIndexReceiptSha(B), "the receipt IS primaryIndexReceiptSha(body) — required so AC3 can hold");
});

// ===========================================================================
// AC11 — no tw_* consumer regresses on the compacted ledger.
// ===========================================================================

test("AC11 consumer parity: parseTasksFromFile returns only the kept sections' rows; getNextTaskFromFile reports allComplete; emitFeatureMetrics' E125A ticket count is unchanged (7)", () => {
  const rootReal = readCommitted("tasks.md");
  const ledgerReal = readCommitted(".current/_primary/tasks.md");

  const ws = mkPrimaryWorkspace("e125c-ac11-");
  writeRoot(ws, rootReal);
  fs.mkdirSync(path.join(ws, ".current", "_primary"), { recursive: true });
  fs.writeFileSync(laneTasksPath(ws), ledgerReal);

  const tasks = parseTasksFromFile(ws);
  assert.ok(Array.isArray(tasks) && tasks.length > 0, "parseTasksFromFile must return the kept sections' rows, not null/empty");
  const sections = new Set(tasks.map((t) => t.section));
  assert.deepEqual(
    [...sections].sort(),
    ["e125a-lane-local-ledgers", "e137-render-sanitise", "e145-md-tables-cited-donemark"].sort(),
    "the parsed rows must come from exactly the 3 kept sections",
  );

  const next = JSON.parse(getNextTaskFromFile(ws));
  assert.equal(next.allComplete, true, "getNextTaskFromFile must report allComplete: true — 0 open rows before and after compaction");

  const e125aIds = tasks.filter((t) => /^T-E125A-/.test(t.id));
  assert.equal(e125aIds.length, 7, "E125A ticket count must be unchanged at 7 because its rows are kept, not compacted");

  emitFeatureMetrics({
    workspacePath: ws,
    feature: "e125a-lane-local-ledgers",
    qaRoundsTotal: 0,
    reviewRoundsTotal: 0,
    visualRoundsTotal: 0,
    hops: 1,
  });
  const metricsFile = path.join(ws, ".current", "_primary", "metrics.jsonl");
  const lines = fs
    .readFileSync(metricsFile, "utf-8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l));
  assert.equal(lines.length, 1);
  assert.equal(lines[0].tickets, 7, "emitFeatureMetrics must count exactly 7 T-E125A-* ids, deduplicated across root + _primary ledger");
});
