// Coded by @qa-engineer
// Tests for specs/pixel-perfect-design-coverage.md (AC-1..AC-5 map to t1..t5).
// prompts/build.ts loads content/skill-*.md verbatim, so the markdown contract
// is the runtime behaviour; there is no pure logic to unit-test.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

const AUDITOR_PATH = path.join(PROJECT_ROOT, "content", "skill-design-auditor.md");

// E612 re-pin (docs/tickets/E612.md changes 1 and 5): the design-auditor SOP whose Source manifest, multi-pass rule,
// no-design exemption and backwards-compat clause AC-1, AC-2, AC-3 and AC-5 pinned is deleted, and so is the
// `pass_budget` Limits row AC-2 read; spec-workshop writes the design file (docs/design-format.md). The tests below
// pin that the deleted pieces stay gone.
test("AC-1: design-auditor Source manifest schema is exhaustive + source-agnostic + status-tagged", () => {
  assert.ok(!fs.existsSync(AUDITOR_PATH), "content/skill-design-auditor.md is deleted (E612)");
});

test("AC-2: multi-pass Hard rule has line cap, pass ceiling, and forced manifest progress", () => {
  const limits = fs.readFileSync(path.join(PROJECT_ROOT, "content", "const-01-core-head.md"), "utf-8");
  assert.doesNotMatch(limits, /pass_budget/, "the pass_budget Limits row is deleted with its only reader (E612)");
  assert.match(limits, /\|\s*`fix_try` cap\s*\|/, "the other §5 anti-loop limits stay");
});
