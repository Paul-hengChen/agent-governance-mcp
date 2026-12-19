// Coded by @qa-engineer
// E619 (docs/tickets/E619.md, spec specs/e619-lite-post-split.md): coordinator-lite after the role splits.
// WHY: lite must escalate no later than /teamwork's Complexity Scope Gate (two source files), its scope example ships
// to every adopter so it must not cite this repo's own paths, a ticket cut is chain work the server cannot gate in
// lite (lite is server-read-only), lite dispatches no subagent so a watermark-validation section is dead text, and the
// `lite` subagent's watermark under a pinned model must match what coord-04 checks (`— @lite (<tier>)`).
// Each scenario is checked on the raw SOP AND on the served `teamwork-lite` prompt (the text an agent actually reads).
// Resident hygiene: reads content/** and the built dist/ prompt builder only; no fixed-sha diff.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildCoordinatorLitePrompt } = await import(path.join(ROOT, "dist", "prompts", "coordinator-lite.js"));

const RAW = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");

function servedLitePrompt() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e619-"));
  try {
    return buildCoordinatorLitePrompt(ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}
const SERVED = servedLitePrompt();
const SOURCES = [["raw content/skill-coordinator-lite.md", RAW], ["served teamwork-lite prompt", SERVED]];

const STEP3 = "3. Scope creep (≥ 2 source files / new public API / needs tests / design decision) → STOP, recommend `/teamwork`. Don't simulate the chain.";
const CONFIG_EXAMPLE = "- **\"Add a single config option\"** — touches both the config loader and the persisted state schema → 2 files + schema change → **full**.";
const CUT_BULLET = "- **Ticket cuts go to `/teamwork`.** Lite is server-read-only, so the server's `CUT_APPROVAL_REQUIRED` transition gate never fires here. When a lite task needs a ticket cut (splitting work into tickets before build work), STOP and recommend `/teamwork`; never present a cut or wait for its approval in lite.";
const WATERMARK_LINE = "Own replies end `— @lite` (no tier) per Constitution §1; when you run as the `lite` subagent under a pinned model, they end `— @lite (<tier>)`, `<tier>` being the model tier you were invoked with.";

const linesOf = (t) => t.split("\n");

test("S1 — Lite escalates at two source files with a neutral example", () => {
  for (const [label, text] of SOURCES) {
    const lines = linesOf(text);
    assert.equal(lines.filter((l) => l === STEP3).length, 1, `${label}: SOP step 3 reads "≥ 2 source files" verbatim (change 1)`);
    assert.ok(!text.includes("≥ 3 files"), `${label}: no "≥ 3 files" threshold remains`);
    const examples = lines.filter((l) => l.startsWith("- **\"Add a single config option\"**"));
    assert.equal(examples.length, 1, `${label}: exactly one config-option example`);
    assert.equal(examples[0], CONFIG_EXAMPLE, `${label}: config-option example is the repo-neutral text (change 2)`);
    assert.ok(!examples[0].includes("tools/"), `${label}: the config-option example names no tools/ path`);
  }
});

test("S2 — A needed ticket cut stops for /teamwork", () => {
  for (const [label, text] of SOURCES) {
    const lines = linesOf(text);
    assert.equal(lines.filter((l) => l === CUT_BULLET).length, 1, `${label}: one Hard-rules bullet "Ticket cuts go to /teamwork." verbatim (change 3)`);
    // the bullet sits in ## Hard rules (before ## SOP)
    const hard = text.indexOf("## Hard rules");
    const sop = text.indexOf("## SOP", hard);
    const at = text.indexOf(CUT_BULLET);
    assert.ok(hard > -1 && sop > hard && at > hard && at < sop, `${label}: the cut bullet is under ## Hard rules`);
    assert.ok(text.includes("`CUT_APPROVAL_REQUIRED`"), `${label}: the gate code stays quoted`);
    for (const banned of [
      "Cut-approval halt",
      "present the ticket cut inline",
      "HALT for human approval",
      "Cut-Approval Gate",
      "present inline and wait",
    ]) {
      assert.ok(!text.includes(banned), `${label}: no line tells lite to present a cut inline or halt for approval ("${banned}")`);
    }
  }
});

test("S3 — No watermark-validation section, and the lite subagent's tier is stated", () => {
  for (const [label, text] of SOURCES) {
    for (const banned of ["## Subagent Reply Watermark Validation", "validateWatermark", "watermark-check.js"]) {
      assert.ok(!text.includes(banned), `${label}: must not hold ${banned}`);
    }
    assert.ok(!text.includes("Coordinator-lite is non-subagent:"), `${label}: the old own-watermark line is replaced (change 5)`);
    assert.equal(linesOf(text).filter((l) => l === WATERMARK_LINE).length, 1, `${label}: change 5's watermark line, verbatim`);
  }
  // Raw SOP: ## Watermark is the last section and holds the change-5 line.
  const headings = linesOf(RAW).filter((l) => /^## /.test(l));
  assert.equal(headings[headings.length - 1], "## Watermark", "the last section of the lite SOP is ## Watermark");
  const tail = RAW.slice(RAW.lastIndexOf("\n## Watermark\n"));
  assert.ok(tail.includes(WATERMARK_LINE), "the ## Watermark section carries change 5's line");
  // Served prompt: the lite SOP's last section is ## Watermark too (no lite heading after it before the state block).
  const sStart = SERVED.indexOf("# Skill: coordinator-lite");
  const sWm = SERVED.indexOf("\n## Watermark\n", sStart);
  assert.ok(sStart > -1 && sWm > sStart, "served prompt carries the lite SOP's ## Watermark section");
  const afterWm = SERVED.slice(sWm + 1);
  assert.ok(afterWm.indexOf(WATERMARK_LINE) > -1, "served ## Watermark section carries change 5's line");
  for (const h of ["## Hard rules", "## SOP", "## Scope-creep examples", "## When to use", "## Persona"]) {
    assert.ok(!afterWm.includes(`\n${h}\n`), `served prompt: lite section ${h} does not follow ## Watermark`);
  }
});
