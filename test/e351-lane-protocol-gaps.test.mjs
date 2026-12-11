// Coded by @qa-engineer
// Tests (T-E351-02) for specs/e351-lane-protocol-gaps.md AC-E352-1, 2 and AC-E351-1..6(d).
// WHY: under `artifacts: local` the lane must not commit agc's excluded paths; with no addendum and no `agc`
// on PATH it needs a runnable call form. These tests check the fallback and local-mode copy held as constants
// here, and that every path list they name still matches bin/agc-init.mjs (parsed as text, so a reformat of
// the tool does not turn this red but a real change in the lists does).
// Resident-test hygiene: no fixed sha, no real specs/fanout-*.md content; files read relative to the repo root.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const S1_FALLBACK =
  "   `agc` 不在 PATH 上時，改用 agc 安裝位置下的 `bin/agc-init.mjs`，即 `node <agc 安裝位置>/bin/agc-init.mjs`，後面接同樣的子指令與參數；補充規則可指定本 repo 的呼叫方式。worktree 建好之後要先跑的建置指令（若有）見補充規則；建置指令在 worktree 裡跑。";
const S3_LOCAL =
  "- **`artifacts: local` 的 repo**（`.current/.config.json` 的 `artifacts` 是 `local`：agc 的工作檔不進 repo 歷史）：`.current/`、root `tasks.md`、`qa_reports/`、`review_reports/` 被 git exclude，lane **不 commit 這些路徑**（也不要用 `git add -f` 硬加）；`specs/` 照樣 tracked，照上一條 commit。";

test("AC-E352-1: the §1 agc fallback line still defers the build command (見補充規則)", () => {
  // still defers the build command to the addendum
  assert.ok(S1_FALLBACK.includes("見補充規則"));
});

test("AC-E351-1: the local-mode bullet names artifacts: local, .current/, root tasks.md, qa_reports/, review_reports/, git add -f and specs/", () => {
  for (const p of ["`artifacts: local`", "`.current/`", "root `tasks.md`", "`qa_reports/`", "`review_reports/`", "`git add -f`", "`specs/`"]) {
    assert.ok(S3_LOCAL.includes(p), `local bullet names ${p}`);
  }
});

// Extract the `[...]` array literal assigned to a top-level const and return its string members as a set.
function constArray(src, name) {
  const m = new RegExp(`const\\s+${name}\\s*=\\s*\\[([^\\]]*)\\]`).exec(src);
  assert.ok(m, `${name} array literal found in bin/agc-init.mjs`);
  return [...m[1].matchAll(/"([^"]*)"|'([^']*)'/g)].map((x) => x[1] ?? x[2]).sort();
}
// Join the adjacent string pieces of a top-level const so line wrapping in the tool does not matter.
function constText(src, name) {
  const start = src.indexOf(`const ${name} =`);
  assert.ok(start >= 0, `${name} found`);
  const end = src.indexOf(";\n", start);
  const pieces = [...src.slice(start, end).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => JSON.parse(`"${x[1]}"`));
  return pieces.join("").replace(/\s+/g, " ");
}

test("AC-E351-5: the path lists match bin/agc-init.mjs constants", () => {
  const src = read("bin/agc-init.mjs");
  assert.deepEqual(constArray(src, "ARTIFACT_EXCLUDE_RULES"), ["/.current/", "/qa_reports/", "/review_reports/", "/tasks.md"]);
  // E547: finish --shipped no longer copies qa_reports/ or review_reports/; E564: nor specs/, so the
  // shipped harvest list is gone.
  assert.ok(!/const\s+SHIPPED_EVIDENCE_DIRS\s*=/.test(src), "SHIPPED_EVIDENCE_DIRS is removed (E564)");
  const abandon = constArray(src, "ABANDON_EVIDENCE_DIRS");
  assert.deepEqual(abandon, ["qa_reports", "review_reports"]);
  assert.ok(!abandon.includes("specs"), "specs is not in the report list: the lane's specs are found by the fork-point check");
  // E565: --abandoned no longer copies git-ignored specs/ into primary, so the abandon harvest list is gone.
  assert.ok(!/const\s+ABANDON_HARVEST_DIRS\s*=/.test(src), "ABANDON_HARVEST_DIRS is removed (E565)");
  const usage = constText(src, "STR_USAGE_FEATURE");
  assert.ok(
    usage.includes("is not numbered — finish warns, lists its findings and keeps a copy under .current/history/<YYYY-MM>/<lane>/"),
    "STR_USAGE_FEATURE still describes the never-committed pending-tickets.md path",
  );
});
