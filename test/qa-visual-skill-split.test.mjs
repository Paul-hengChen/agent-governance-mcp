import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const QA_PATH = path.join(PROJECT_ROOT, "content", "skill-qa-engineer.md");
const QA_VISUAL_PATH = path.join(PROJECT_ROOT, "content", "skill-reviewer-visual.md");

test("AC-1: skill-reviewer-visual.md exists and carries the visual contract (widget shape + pixel diff), loaded by code-reviewer (E434 re-pin)", () => {
  assert.ok(fs.existsSync(QA_VISUAL_PATH), "skill-reviewer-visual.md must exist");
  const body = fs.readFileSync(QA_VISUAL_PATH, "utf-8");

  const header = body.slice(0, body.indexOf("\n## "));
  assert.match(header, /code-reviewer/, "header must declare the code-reviewer relationship");
  assert.match(header, /Visual Baselines/, "header must reference the trigger condition");

  assert.match(body, /Step A.*Widget Shape Checklist/is, "Step A widget shape checklist must exist");
  assert.match(body, /Widget Shape Verification/, "checklist H2 name must be exact");

  assert.match(body, /Step B.*Pixel Diff/is, "Step B pixel diff must exist");
  for (const category of [/\(i\).*layout/i, /\(ii\).*spacing/i, /\(iii\).*element/i, /\(iv\).*color/i, /\(v\).*text/i, /\(vi\).*image/i]) {
    assert.match(body, category, `sub-skill must enumerate diff category ${category}`);
  }
  assert.match(body, /Read both.*baseline path.*actual image.*via the Read tool/is, "both PNGs must be Read via the Read tool");
  assert.match(body, /##\s*Region Diff/, "the diff goes under `## Region Diff`");
  assert.match(body, /sub-section per\s*`?surface id`?/i, "one sub-section per surface id");

  assert.ok(!body.includes("visual_fail:"), "no visual_fail: token");
  assert.match(body, /CHANGES_REQUESTED/, "rejections are code-reviewer CHANGES_REQUESTED");
  assert.match(body, /`review_round`/, "counted in review_round");
  assert.match(body, /widget shape[\s\S]*sr-engineer|sr-engineer[\s\S]*widget shape/i, "widget shape miss routes to sr-engineer");
  assert.match(body, /check defect/i, "check defects named (route to qa-engineer)");
  assert.match(body, /design defect/i, "design defects named (Blocked, pm)");

  assert.match(body, /PASS sub-verdict/is, "PASS sub-verdict heading must exist");
  assert.match(body, /qa_reports\/visual_<task-id>\.md/, "output filename must be visual_<task-id>.md (Constitution §3.1 gate)");
});

test("AC-3: the sub-skill keeps the PASS-gate contract (names the server error code)", () => {
  const visual = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  assert.match(visual, /VISUAL_EVIDENCE_MISSING/, "sub-skill names the server error code");
});

test("AC-4: SOP step numbering 1..8 sequential with no duplicates", () => {
  const body = fs.readFileSync(QA_PATH, "utf-8");
  const sopStart = body.indexOf("## SOP");
  assert.ok(sopStart > 0, "## SOP section must exist");
  const sopBody = body.slice(sopStart);
  const sopMatches = [...sopBody.matchAll(/^(\d+)\.\s+[`*]/gm)].map((m) => Number(m[1]));
  assert.deepEqual(sopMatches, [1, 2, 3, 4, 5, 6, 7, 8], `SOP steps must be 1..8 (got ${sopMatches.join(",")})`);
});

test("AC-5: byte counts stay within v3.14.0-relaxed budgets (savings invariant vs v3.8.2 baseline)", () => {
  const qaSize = fs.statSync(QA_PATH).size;
  const qaVisualSize = fs.statSync(QA_VISUAL_PATH).size;

  assert.ok(qaSize <= 18500, `qa-engineer.md must be <= 18500 bytes (got ${qaSize})`);
  assert.ok(qaVisualSize <= 20700, `reviewer-visual.md must be <= 20700 bytes (got ${qaVisualSize})`);
});

test("Step A.0: skill-reviewer-visual.md requires copying the frozen baseline list verbatim, no re-derivation from the design source", () => {
  const body = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  const block = body.slice(body.indexOf("Baseline Source-of-Truth"));
  assert.match(body, /### Step A\.0 — Baseline Source-of-Truth(?:<!-- origin:start --> \(v3\.39\.0\)<!-- origin:end -->)?\n/, "Step A.0 must be present (version label origin-fenced since E438)");
  const next = block.indexOf("\n### ", 1);
  const stepA0 = next < 0 ? block : block.slice(0, next);
  assert.match(stepA0, /The authoritative source is the `## Visual Baselines` table of `design\/<feature>\.md`/, "must cite Visual Baselines as authoritative");
  assert.doesNotMatch(stepA0, /Source manifest/, "Step A.0 no longer names the Source manifest");
  assert.match(stepA0, /\*\*verbatim\*\*/, "must require verbatim copy");
  assert.match(stepA0, /MUST NOT re-derive the baseline set from the design source/, "must forbid re-derivation from the design source");
});
