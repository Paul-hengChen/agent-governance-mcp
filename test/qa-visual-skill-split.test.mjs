// Coded by @qa-engineer

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const QA_PATH = path.join(PROJECT_ROOT, "content", "skill-qa-engineer.md");
// E434: the visual sub-skill is now code-reviewer's (skill-reviewer-visual.md), loaded by code-reviewer step 6a.
const QA_VISUAL_PATH = path.join(PROJECT_ROOT, "content", "skill-reviewer-visual.md");

test("AC-1: skill-reviewer-visual.md exists and carries the visual contract (widget shape + pixel diff), loaded by code-reviewer (E434 re-pin)", () => {
  // v3.14.0: contract upgraded — Step A widget shape checklist precedes
  // Step B pixel diff; output filename is `qa_reports/visual_<task-id>.md`
  // (server PASS gate). E434: the sub-skill is code-reviewer's, loaded only when the design declares
  // `## Visual Baselines`, and its rejections are code-reviewer rejections (no `visual_fail:` token).
  assert.ok(fs.existsSync(QA_VISUAL_PATH), "skill-reviewer-visual.md must exist");
  const body = fs.readFileSync(QA_VISUAL_PATH, "utf-8");

  // Self-documenting header explaining the lazy-load relationship
  const header = body.slice(0, body.indexOf("\n## "));
  assert.match(header, /code-reviewer/, "header must declare the code-reviewer relationship");
  assert.match(header, /Visual Baselines/, "header must reference the trigger condition");

  // v3.14.0: Step A widget shape checklist
  assert.match(body, /Step A.*Widget Shape Checklist/is, "Step A widget shape checklist must exist");
  assert.match(body, /Widget Shape Verification/, "checklist H2 name must be exact");

  // v3.14.0: Step B pixel diff with the 6 categories
  assert.match(body, /Step B.*Pixel Diff/is, "Step B pixel diff must exist");
  for (const category of [/\(i\).*layout/i, /\(ii\).*spacing/i, /\(iii\).*element/i, /\(iv\).*color/i, /\(v\).*text/i, /\(vi\).*image/i]) {
    assert.match(body, category, `sub-skill must enumerate diff category ${category}`);
  }
  // Per-row compare: a surface over its threshold reads the baseline and the actual image the diff check's record
  // names, and the diff goes under `## Region Diff`, one sub-section per surface id.
  assert.match(body, /Read both.*baseline path.*actual image.*via the Read tool/is, "both PNGs must be Read via the Read tool");
  assert.match(body, /##\s*Region Diff/, "the diff goes under `## Region Diff`");
  assert.match(body, /sub-section per\s*`?surface id`?/i, "one sub-section per surface id");

  // E434: failure routes are code-reviewer CHANGES_REQUESTED rejections counted in `review_round` — no
  // `visual_fail:` token, no visual counter.
  assert.ok(!body.includes("visual_fail:"), "no visual_fail: token");
  assert.match(body, /CHANGES_REQUESTED/, "rejections are code-reviewer CHANGES_REQUESTED");
  assert.match(body, /`review_round`/, "counted in review_round");
  // Routes: implementation (widget shape) → sr-engineer, check defect → qa-engineer, design defect → Blocked pm.
  assert.match(body, /widget shape[\s\S]*sr-engineer|sr-engineer[\s\S]*widget shape/i, "widget shape miss routes to sr-engineer");
  assert.match(body, /check defect/i, "check defects named (route to qa-engineer)");
  assert.match(body, /design defect/i, "design defects named (Blocked, pm)");

  // PASS sub-verdict — now writes the visual_<task-id>.md PASS marker
  assert.match(body, /PASS sub-verdict/is, "PASS sub-verdict heading must exist");
  assert.match(body, /qa_reports\/visual_<task-id>\.md/, "output filename must be visual_<task-id>.md (Constitution §3.1 gate)");
});

test("AC-3: the sub-skill keeps the PASS-gate contract (names the server error code)", () => {
  const visual = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  assert.match(visual, /VISUAL_EVIDENCE_MISSING/, "sub-skill names the server error code");
});

test("AC-4: SOP step numbering 1..8 sequential with no duplicates", () => {
  // Why: humans rely on the step sequence for reading order, and a manual renumbering once left a stale
  // step number behind. This is the one test that pins the qa SOP step numbering.
  const body = fs.readFileSync(QA_PATH, "utf-8");
  const sopStart = body.indexOf("## SOP");
  assert.ok(sopStart > 0, "## SOP section must exist");
  const sopBody = body.slice(sopStart);
  const sopMatches = [...sopBody.matchAll(/^(\d+)\.\s+[`*]/gm)].map((m) => Number(m[1]));
  assert.deepEqual(sopMatches, [1, 2, 3, 4, 5, 6, 7, 8], `SOP steps must be 1..8 (got ${sopMatches.join(",")})`);
});

test("AC-5: byte counts stay within v3.14.0-relaxed budgets (savings invariant vs v3.8.2 baseline)", () => {
  // Size caps keep the split's savings: qa-engineer.md stays well under its
  // pre-split size even after later SOP additions.
  const qaSize = fs.statSync(QA_PATH).size;
  const qaVisualSize = fs.statSync(QA_VISUAL_PATH).size;

  // qa-engineer.md cap: 18500 bytes. This SOP loads on every QA hop, so the
  // cap moves only on purpose: after a reviewed addition it is raised to the
  // measured size (`wc -c`) plus about 350-550 bytes, kept tight because
  // headroom is growth nobody decided to allow. Raise history:
  // specs/e260h-comment-rationale.md; raised to 18500 by specs/e288-integrator-stage0-and-test-hygiene.md (D1).
  assert.ok(qaSize <= 18500, `qa-engineer.md must be <= 18500 bytes (got ${qaSize})`);
  // reviewer-visual.md (qa-visual.md before E434) cap: 20700 bytes, under the same headroom convention. It is
  // lazy-loaded only when the visual gate arms, so non-visual tasks pay nothing.
  // Raise history: specs/e260h-comment-rationale.md (test/qa-visual-skill-split.test.mjs).
  assert.ok(qaVisualSize <= 20700, `reviewer-visual.md must be <= 20700 bytes (got ${qaVisualSize})`);
});

// figma-baseline-mechanical-selection AC-2: Step A.0 must copy the frozen baseline list (the design file's
// `## Visual Baselines` table) verbatim and must not re-derive it from the design source. WHY: re-deriving at
// verification time reintroduces the non-determinism the cut-time freeze exists to eliminate.
test("Step A.0: skill-reviewer-visual.md requires copying the frozen baseline list verbatim, no re-derivation from the design source", () => {
  const body = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  const block = body.slice(body.indexOf("Baseline Source-of-Truth"));
  assert.match(body, /### Step A\.0 — Baseline Source-of-Truth(?:<!-- origin:start --> \(v3\.39\.0\)<!-- origin:end -->)?\n/, "Step A.0 must be present (version label origin-fenced since E438)");
  // E611 change 7: the frozen list is the design file's `## Visual Baselines` table, ruled by the human at the cut;
  // the Step A.0 paragraph no longer names the Source manifest or a design tool (the error table below it keeps
  // its Source manifest rows until design-auditor is deleted), so these checks read the Step A.0 section only.
  const next = block.indexOf("\n### ", 1);
  const stepA0 = next < 0 ? block : block.slice(0, next);
  assert.match(stepA0, /The authoritative source is the `## Visual Baselines` table of `design\/<feature>\.md`/, "must cite Visual Baselines as authoritative");
  assert.doesNotMatch(stepA0, /Source manifest/, "Step A.0 no longer names the Source manifest");
  assert.match(stepA0, /\*\*verbatim\*\*/, "must require verbatim copy");
  assert.match(stepA0, /MUST NOT re-derive the baseline set from the design source/, "must forbid re-derivation from the design source");
});

// Two annotation tokens in the visual sub-skill must stay byte-exact, em-dash
// (U+2014) included: a hyphen looks the same in most fonts. The parser
// constants in tools/evidence-file.ts are tested elsewhere; this pins the doc
// text, so a silent em-dash swap fails CI (specs/qa-visual-consolidation.md S15/S16).
test("AC-3 (qa-visual-consolidation S15/S16): carry-forward and B1-fallback annotation tokens are byte-exact (em-dash, not hyphen)", () => {
  const body = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  // E606 re-pin (docs/tickets/E606.md change 11, R34): Step B0 is removed from the SOP, so the carry-forward
  // annotation is no longer SOP text; it stays pinned where the server parses it (test/evidence-provenance.test.mjs,
  // test/pixel-gate-attestation.test.mjs). S15 here now checks the SOP no longer tells the judge to write it.
  assert.ok(
    !body.includes("carried forward"),
    "S15 (E606): the SOP carries no carry-forward annotation",
  );
  assert.ok(
    body.includes("B1 tool unavailable — LLM fallback"),
    "S16: B1-unavailable annotation must be byte-exact, including U+2014 em-dash",
  );
});
