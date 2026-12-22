// Coded by @qa-engineer
// Tests for specs/pixel-perfect-visual-compare.md (AC-1, AC-5, AC-6; AC-3 and AC-4 live on in
// test/qa-visual-skill-split.test.mjs AC-1, the step numbering in its AC-4).
// prompts/build.ts loads content/*.md verbatim, so the markdown contract
// is the runtime behaviour; there is no pure logic to unit-test.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

// E434: the visual sub-skill is code-reviewer's skill-reviewer-visual.md (the judge's visual verdict).
const QA_VISUAL_PATH = path.join(PROJECT_ROOT, "content", "skill-reviewer-visual.md");

test("AC-1: the Constitution names spec-workshop as the writer of a missing Visual Baselines section", () => {
  // E612: spec-workshop writes the section in the design file (docs/design-format.md), and the server still blocks an
  // armed PASS without it (VISUAL_BASELINES_REQUIRED), its hint naming the design file.
  const c7 = fs.readFileSync(path.join(PROJECT_ROOT, "content", "const-07-design-chain-gates.md"), "utf-8");
  assert.ok(c7.includes("`VISUAL_BASELINES_REQUIRED` (spec-workshop must add the section to the design file — it is NOT a silent pass-through)"),
    "Constitution names spec-workshop as the writer of the missing section");
});

test("AC-5: gating logic is source-agnostic (no Figma-only assumptions) — preserved in v3.14.0", () => {
  // Why: Phase 1's source-agnostic promise (Sketch / XD / Penpot / PDF /
  // mockup / photo) must extend into Phase 2 — otherwise teams that don't
  // use Figma get a half-feature. v3.14.0: source-agnostic claim moved
  // into the Rationale H3 section of skill-qa-visual.md (was a trailing
  // paragraph in v3.8.3).
  // E612 re-pin: the auditor half (its Visual Baselines source list) is deleted with content/skill-design-auditor.md.
  const qaVisual = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  // v3.14.0 visual sub-skill (skill-reviewer-visual since E434): source-agnostic claim now in Rationale's
  // pixel-diff bullet ("via multimodal vision against a user-supplied
  // baseline"). The literal phrase "Source-agnostic" was retired in favour
  // of the more specific multimodal-vision wording.
  // E606 re-pin (docs/tickets/E606.md change 11, W8f): the baseline is the one exported when the ticket was cut.
  assert.match(qaVisual, /multimodal vision against the baseline exported when the ticket was cut/i, "reviewer-visual must declare multimodal vision contract");
});

test("AC-6: the visual sub-skill ships as skill-reviewer-visual.md (E434 rename)", () => {
  // E434: the sub-skill was renamed; code-reviewer loads it (step 6a), the qa SOP never does.
  assert.ok(fs.existsSync(QA_VISUAL_PATH), "the visual sub-skill ships as skill-reviewer-visual.md");
});
