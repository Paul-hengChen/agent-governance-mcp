import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  parseCoversIds,
  buildCoverageIndex,
} from "../dist/tools/evidence-file.js";
import { hasEvidenceInFile } from "../dist/gates/qa-review.js";
import { hasCodeReviewEvidenceInFile } from "../dist/gates/code-review.js";

function tmpWs() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "agc-covers-"));
}

function writeQaReport(ws, filename, body) {
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), body, "utf-8");
}

function writeReviewReport(ws, filename, body) {
  const dir = path.join(ws, "review_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, filename), body, "utf-8");
}

function sliceFrom(source, startMarker) {
  const startIdx = source.indexOf(startMarker);
  assert.ok(startIdx !== -1, `marker not found: ${JSON.stringify(startMarker)}`);
  return source.slice(startIdx);
}

function readSourceFile(relPath) {
  const root = path.resolve(import.meta.dirname, "..");
  return fs.readFileSync(path.join(root, relPath), "utf-8");
}

test("parseCoversIds: happy path — comma-separated list", () => {
  assert.deepEqual(parseCoversIds("covers: T-REG-01, T-REG-02, T-REG-03"), [
    "T-REG-01",
    "T-REG-02",
    "T-REG-03",
  ]);
});

test("parseCoversIds: whitespace-separated list (no commas)", () => {
  assert.deepEqual(parseCoversIds("covers: A B C"), ["A", "B", "C"]);
});

test("parseCoversIds: bullet label variants — leading '-' and '*'", () => {
  assert.deepEqual(parseCoversIds("- covers: A, B"), ["A", "B"]);
  assert.deepEqual(parseCoversIds("* covers: A, B"), ["A", "B"]);
});

test("parseCoversIds: bold label variants — **covers:** and - **covers**:", () => {
  assert.deepEqual(parseCoversIds("**covers:** A, B"), ["A", "B"]);
  assert.deepEqual(parseCoversIds("- **covers**: A, B"), ["A", "B"]);
});

test("parseCoversIds: separator variants — ':', '—' (em-dash), '-'", () => {
  assert.deepEqual(parseCoversIds("covers: A, B"), ["A", "B"]);
  assert.deepEqual(parseCoversIds("covers — A, B"), ["A", "B"]);
  assert.deepEqual(parseCoversIds("covers - A, B"), ["A", "B"]);
});

test("parseCoversIds: case-insensitivity — Covers / COVERS", () => {
  assert.deepEqual(parseCoversIds("Covers: A, B"), ["A", "B"]);
  assert.deepEqual(parseCoversIds("COVERS: A, B"), ["A", "B"]);
});

test("parseCoversIds: strips surrounding backticks/brackets/parens per token", () => {
  assert.deepEqual(parseCoversIds("covers: `A`, [B], (C)"), ["A", "B", "C"]);
});

test("parseCoversIds: malformed — bare label with no value → []", () => {
  assert.deepEqual(parseCoversIds("covers:"), []);
});

test("parseCoversIds: empty — no covers: line anywhere → []", () => {
  assert.deepEqual(parseCoversIds("# Review\n\nNothing to see here.\n"), []);
});

test("parseCoversIds: empty string content → []", () => {
  assert.deepEqual(parseCoversIds(""), []);
});

test("parseCoversIds: whitespace-only value → []", () => {
  assert.deepEqual(parseCoversIds("covers:   "), []);
});

test("parseCoversIds: commas-only value → []", () => {
  assert.deepEqual(parseCoversIds("covers: ,,,"), []);
});

test("parseCoversIds: prose false-positive guard — 'discovers:' does not match", () => {
  assert.deepEqual(parseCoversIds("discovers: A, B"), []);
});

test("parseCoversIds: prose false-positive guard — mid-sentence 'covers:' does not match", () => {
  assert.deepEqual(parseCoversIds("This section covers: A, B"), []);
});

test("parseCoversIds: prose false-positive guard — mid-sentence 'discovers:' does not match", () => {
  assert.deepEqual(parseCoversIds("id discovers: A"), []);
});

test("buildCoverageIndex: multi-file — merges covers: ids across files", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-A.md", "# review\ncovers: T-A, T-B\n");
  writeQaReport(ws, "review_T-C.md", "# review\ncovers: T-C\n");
  const index = buildCoverageIndex(path.join(ws, "qa_reports"));
  assert.equal(index.get("T-A"), "review_T-A.md");
  assert.equal(index.get("T-B"), "review_T-A.md");
  assert.equal(index.get("T-C"), "review_T-C.md");
});

test("buildCoverageIndex: first-seen-wins determinism (sorted filename order)", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_b.md", "covers: T-DUP\n");
  writeQaReport(ws, "review_a.md", "covers: T-DUP\n");
  const index = buildCoverageIndex(path.join(ws, "qa_reports"));
  assert.equal(index.get("T-DUP"), "review_a.md");
});

test("buildCoverageIndex: non-.md files are ignored", () => {
  const ws = tmpWs();
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "notes.txt"), "covers: T-X\n");
  const index = buildCoverageIndex(dir);
  assert.equal(index.has("T-X"), false);
});

test("buildCoverageIndex: unreadable/nonexistent dir → empty map, never throws", () => {
  const ws = tmpWs();
  let threw = false;
  let index;
  try {
    index = buildCoverageIndex(path.join(ws, "does-not-exist"));
  } catch {
    threw = true;
  }
  assert.equal(threw, false, "must never throw on a missing directory");
  assert.equal(index.size, 0);
});

test("buildCoverageIndex: files with no covers: line contribute nothing", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-A.md", "# plain review, no covers line\n");
  const index = buildCoverageIndex(path.join(ws, "qa_reports"));
  assert.equal(index.size, 0);
});

test("buildCoverageIndex: tolerates an archive/ subdirectory alongside real .md files (AC8-b)", () => {
  const ws = tmpWs();
  const dir = path.join(ws, "qa_reports");
  writeQaReport(ws, "review_T-LIVE.md", "covers: T-LIVE\n");
  const archiveDir = path.join(dir, "archive", "d3-gate-fire-telemetry");
  fs.mkdirSync(archiveDir, { recursive: true });
  fs.writeFileSync(
    path.join(archiveDir, "review_T-D3-01.md"),
    "covers: T-D3-01\n",
    "utf-8",
  );
  let threw = false;
  let index;
  try {
    index = buildCoverageIndex(dir);
  } catch {
    threw = true;
  }
  assert.equal(threw, false, "must never throw when an archive/ subdirectory is present");
  assert.equal(index.get("T-LIVE"), "review_T-LIVE.md");
  assert.equal(index.has("T-D3-01"), false);
  assert.equal(index.size, 1);
});

test("AC-2: covering report satisfies N ids (QA path)", () => {
  const ws = tmpWs();
  writeQaReport(
    ws,
    "review_T-REG-01.md",
    "# QA review\ncovers: T-REG-01, T-REG-02, T-REG-03, T-REG-04, T-REG-05, T-REG-06, T-REG-07\n",
  );
  const ids = [
    "T-REG-01",
    "T-REG-02",
    "T-REG-03",
    "T-REG-04",
    "T-REG-05",
    "T-REG-06",
    "T-REG-07",
  ];
  const result = hasEvidenceInFile(ws, ids);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.present.sort(), [...ids].sort());
});

test("AC-3: partial coverage (QA path) reports exactly the correct missing subset", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-01.md", "covers: T-01, T-02, T-03\n");
  const result = hasEvidenceInFile(ws, ["T-01", "T-02", "T-03", "T-04", "T-05"]);
  assert.deepEqual(result.present.sort(), ["T-01", "T-02", "T-03"]);
  assert.deepEqual(result.missing.sort(), ["T-04", "T-05"]);
});

test("AC-4: backward compatible (QA path) — classic per-id files, no covers: line", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-01.md", "# plain per-id review\n");
  writeQaReport(ws, "review_T-02.md", "# plain per-id review\n");
  const result = hasEvidenceInFile(ws, ["T-01", "T-02", "T-03"]);
  assert.deepEqual(result.present.sort(), ["T-01", "T-02"]);
  assert.deepEqual(result.missing, ["T-03"]);
});

test("AC-5: non-matching covers: line does not falsely satisfy (QA path)", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-01.md", "covers: T-01, T-02\n");
  const result = hasEvidenceInFile(ws, ["T-99"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T-99"]);
});

test("AC-5: empty covers: label does not falsely satisfy (QA path)", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-01.md", "covers:\n");
  const result = hasEvidenceInFile(ws, ["T-01", "T-02"]);
  assert.deepEqual(result.present, ["T-01"]);
  assert.deepEqual(result.missing, ["T-02"]);
});

test("AC-6: functional — every id resolves via direct file (no covering file needed, none present)", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-01.md", "# per-id\n");
  writeQaReport(ws, "review_T-02.md", "# per-id\n");
  const result = hasEvidenceInFile(ws, ["T-01", "T-02"]);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.present.sort(), ["T-01", "T-02"]);
});

test("AC-6 code-path (QA path): direct-file hit `continue`s before the coverage-index build line", () => {
  const src = readSourceFile("gates/qa-review.ts");
  const body = sliceFrom(src, "export function hasEvidenceInFile");
  const existsIdx = body.indexOf("fs.existsSync(evidencePath(workspacePath, id))");
  const continueIdx = body.indexOf("continue;");
  const guardIdx = body.indexOf("if (coverage === null)");
  const buildIdx = body.indexOf("buildCoverageIndex(evidenceDir(workspacePath))");
  assert.ok(
    existsIdx !== -1 && continueIdx !== -1 && guardIdx !== -1 && buildIdx !== -1,
    "expected direct-file check, continue, coverage-null guard, and buildCoverageIndex call all present in hasEvidenceInFile",
  );
  assert.ok(existsIdx < continueIdx, "the direct per-id existence check must precede its `continue`");
  assert.ok(
    continueIdx < guardIdx,
    "the `continue` (skip-scan path for a direct hit) must precede the coverage-index guard in source order — " +
      "this is what makes a direct hit never reach the buildCoverageIndex call",
  );
  assert.ok(guardIdx < buildIdx, "the buildCoverageIndex call must sit inside the `coverage === null` guard (build at most once per call)");
});

test("AC-1: covering report satisfies N ids (code-reviewer path)", () => {
  const ws = tmpWs();
  writeReviewReport(
    ws,
    "review_T-REG-01.md",
    "# Code review\ncovers: T-REG-01, T-REG-02, T-REG-03, T-REG-04, T-REG-05, T-REG-06, T-REG-07\n",
  );
  const ids = [
    "T-REG-01",
    "T-REG-02",
    "T-REG-03",
    "T-REG-04",
    "T-REG-05",
    "T-REG-06",
    "T-REG-07",
  ];
  const result = hasCodeReviewEvidenceInFile(ws, ids);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.present.sort(), [...ids].sort());
});

test("AC-3: partial coverage (code-reviewer path) reports exactly the correct missing subset", () => {
  const ws = tmpWs();
  writeReviewReport(ws, "review_T-01.md", "covers: T-01, T-02\n");
  const result = hasCodeReviewEvidenceInFile(ws, ["T-01", "T-02", "T-03"]);
  assert.deepEqual(result.present.sort(), ["T-01", "T-02"]);
  assert.deepEqual(result.missing, ["T-03"]);
});

test("AC-4: backward compatible (code-reviewer path) — classic per-id files unaffected", () => {
  const ws = tmpWs();
  writeReviewReport(ws, "review_T-01.md", "# plain per-id review\n");
  const result = hasCodeReviewEvidenceInFile(ws, ["T-01", "T-02"]);
  assert.deepEqual(result.present, ["T-01"]);
  assert.deepEqual(result.missing, ["T-02"]);
});

test("AC-5: non-matching covers: line does not falsely satisfy (code-reviewer path)", () => {
  const ws = tmpWs();
  writeReviewReport(ws, "review_T-01.md", "covers: T-01\n");
  const result = hasCodeReviewEvidenceInFile(ws, ["T-99"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T-99"]);
});

test("AC-6: functional (code-reviewer path) — every id resolves via direct file", () => {
  const ws = tmpWs();
  writeReviewReport(ws, "review_T-01.md", "# per-id\n");
  const result = hasCodeReviewEvidenceInFile(ws, ["T-01"]);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.present, ["T-01"]);
});

test("AC-6 code-path (code-reviewer path): direct-file hit `continue`s before the coverage-index build line", () => {
  const src = readSourceFile("gates/code-review.ts");
  const body = sliceFrom(src, "export function hasCodeReviewEvidenceInFile");
  const existsIdx = body.indexOf("fs.existsSync(codeReviewPath(workspacePath, id))");
  const continueIdx = body.indexOf("continue;");
  const guardIdx = body.indexOf("if (coverage === null)");
  const buildIdx = body.indexOf("buildCoverageIndex(codeReviewDir(workspacePath))");
  assert.ok(
    existsIdx !== -1 && continueIdx !== -1 && guardIdx !== -1 && buildIdx !== -1,
    "expected direct-file check, continue, coverage-null guard, and buildCoverageIndex call all present in hasCodeReviewEvidenceInFile",
  );
  assert.ok(existsIdx < continueIdx, "the direct per-id existence check must precede its `continue`");
  assert.ok(
    continueIdx < guardIdx,
    "the `continue` (skip-scan path for a direct hit) must precede the coverage-index guard in source order",
  );
  assert.ok(guardIdx < buildIdx, "the buildCoverageIndex call must sit inside the `coverage === null` guard (build at most once per call)");
});

test("qa_reports/ covers: line does not satisfy review_reports/ gate (independent directories)", () => {
  const ws = tmpWs();
  writeQaReport(ws, "review_T-01.md", "covers: T-01, T-02\n");
  const result = hasCodeReviewEvidenceInFile(ws, ["T-02"]);
  assert.deepEqual(result.present, []);
  assert.deepEqual(result.missing, ["T-02"]);
});
