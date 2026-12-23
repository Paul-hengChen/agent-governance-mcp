import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const QA_VISUAL_PATH = path.join(PROJECT_ROOT, "content", "skill-reviewer-visual.md");

test("AC-1: the Constitution names spec-workshop as the writer of a missing Visual Baselines section", () => {
  const c7 = fs.readFileSync(path.join(PROJECT_ROOT, "content", "const-07-design-chain-gates.md"), "utf-8");
  assert.ok(c7.includes("`VISUAL_BASELINES_REQUIRED` (spec-workshop must add the section to the design file — it is NOT a silent pass-through)"),
    "Constitution names spec-workshop as the writer of the missing section");
});

test("AC-5: gating logic is source-agnostic (no Figma-only assumptions) — preserved in v3.14.0", () => {
  const qaVisual = fs.readFileSync(QA_VISUAL_PATH, "utf-8");
  assert.match(qaVisual, /multimodal vision against the baseline exported when the ticket was cut/i, "reviewer-visual must declare multimodal vision contract");
});

test("AC-6: the visual sub-skill ships as skill-reviewer-visual.md (E434 rename)", () => {
  assert.ok(fs.existsSync(QA_VISUAL_PATH), "the visual sub-skill ships as skill-reviewer-visual.md");
});
