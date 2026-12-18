// Coded by @qa-engineer
// Tests for specs/e118-reviewer-ac-completeness.md: code-reviewer gains a per-AC
// completeness report section and codified finding tiers. Each test pins a contract, not
// today's shape: the eight-name order, the tier line surviving dispatch stripping, the
// byte-exact SKIP em-dash, the older bullets' sha256.
// Rationale: specs/e260f-comment-rationale.md
// (test/e118-reviewer-ac-completeness.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const SKILL_PATH = path.join(ROOT, "content", "skill-code-reviewer.md");

const { stripRationale, stripOriginTags } = await import(
  path.join(ROOT, "dist", "prompts", "text-transforms.js")
);

function readSkillFile() {
  return fs.readFileSync(SKILL_PATH, "utf8");
}

// The schema section: from the "## Review Report Schema" heading (inclusive)
// up to the "### Example" heading (exclusive). This is where the eight
// bullets and the tier line live.
function getSchemaSection(text) {
  const start = text.indexOf("## Review Report Schema");
  assert.ok(start !== -1, "## Review Report Schema heading not found");
  const end = text.indexOf("### Example", start);
  assert.ok(end !== -1, "### Example heading not found after schema section");
  return text.slice(start, end);
}

// Ordered list of top-level `- **Name** — ...` bullets within a section.
function getBulletNames(section) {
  const names = [];
  const re = /^- \*\*(.+?)\*\* — /gm;
  let m;
  while ((m = re.exec(section)) !== null) {
    names.push(m[1]);
  }
  return names;
}

function getBulletLine(section, name) {
  const re = new RegExp("^- \\*\\*" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\*\\* — .*$", "m");
  const m = section.match(re);
  return m ? m[0] : null;
}

// The first ```markdown fenced block in the file (the example report).
function getExampleBlock(text) {
  const m = text.match(/```markdown\n([\s\S]*?)\n```/);
  assert.ok(m, "no ```markdown fenced example block found");
  return m[1];
}

const EIGHT_NAMES_IN_ORDER = [
  "Summary",
  "AC Completeness",
  "Correctness",
  "Quality",
  "Architecture",
  "Security",
  "Performance",
  "Verdict",
];

test("AC1 - AC Completeness bullet is conditional on specs/<feature>.md and carries the three-status + evidence + required-finding contract", () => {
  const text = readSkillFile();
  const section = getSchemaSection(text);
  const bullet = getBulletLine(section, "AC Completeness");
  assert.ok(bullet, "AC Completeness schema bullet not found");
  assert.match(bullet, /specs\/<feature>\.md/, "bullet must be conditional on specs/<feature>.md existing");
  assert.match(bullet, /implemented/, "bullet must name the 'implemented' status token");
  assert.match(bullet, /partial/, "bullet must name the 'partial' status token");
  assert.match(bullet, /missing/, "bullet must name the 'missing' status token");
  assert.match(bullet, /file:line/, "bullet must cite file:line-shaped evidence");
  assert.match(bullet, /required/, "a partial/missing AC must be tagged a required finding");
});

test("AC2 - schema declares eight H2 sections in order, with AC Completeness second", () => {
  const text = readSkillFile();
  assert.match(text, /these eight H2 sections in order/, "declaration line must say 'eight'");
  assert.doesNotMatch(text, /these seven H2 sections/, "the old 'seven' declaration must be gone");
  const section = getSchemaSection(text);
  const names = getBulletNames(section);
  assert.deepStrictEqual(names, EIGHT_NAMES_IN_ORDER, "schema bullet order must match Summary, AC Completeness, Correctness, Quality, Architecture, Security, Performance, Verdict exactly");
});

test("AC3 - finding tiers (required/recommended/optional) are codified in the schema itself, outside any rationale fence, and survive dispatch stripping", () => {
  const text = readSkillFile();
  const section = getSchemaSection(text);
  const lines = section.split("\n");
  const tierLine = lines.find(
    (l) => /`required`/.test(l) && /`recommended`/.test(l) && /`optional`/.test(l) && /`APPROVED`/.test(l)
  );
  assert.ok(tierLine, "no single line in the schema section carries required/recommended/optional/APPROVED together");
  assert.doesNotMatch(tierLine, /<!--\s*rationale:start\s*-->/, "tier line must sit outside any rationale fence");
  assert.match(tierLine, /required.*blocks.*APPROVED/, "tier line must state required blocks APPROVED");
  assert.match(tierLine, /recommended.*optional.*(?:do not|neither)/, "tier line must state recommended/optional do not block");

  // Must survive the canonical dispatch-text pipeline: stripOriginTags always,
  // then stripRationale for non-fullDetail contexts (prompts/build.ts order).
  const rendered = stripRationale(stripOriginTags(text));
  assert.ok(rendered.includes(tierLine), "tier line did not survive stripRationale(stripOriginTags(...))");
});

test("AC4 - SKIP branch logs the exact literal and forbids STOP/block/request-changes when no spec file exists", () => {
  const text = readSkillFile();
  const skipLiteral = "AC Completeness: SKIP — no specs/<feature>.md (backlog-row-as-spec mini-chain)";
  assert.ok(text.includes(skipLiteral), "exact SKIP literal (byte-exact em-dash) not found verbatim");
  const section = getSchemaSection(text);
  const bullet = getBulletLine(section, "AC Completeness");
  assert.ok(bullet, "AC Completeness schema bullet not found");
  assert.ok(bullet.includes(skipLiteral), "SKIP literal must live inside the AC Completeness bullet itself (D5/D2 — no new SOP step)");
  assert.match(bullet, /never STOP/, "bullet must explicitly forbid STOP on the absence branch");
});

// Pinned at BASE=11fcd6b (branch point). Recomputed via:
//   git show 11fcd6b:content/skill-code-reviewer.md | grep -E '^- \*\*(Summary|Correctness|Quality|Architecture|Security|Performance|Verdict)\*\*'
// then sha256 of each exact line (no trailing newline). Pinning the hash
// (not the literal text) keeps this test working in a shallow CI clone that
// may not have the 11fcd6b commit object available (AC5's proof).
// E557 re-pin (docs/tickets/E557.md, a re-baseline: same assertion, new expected hashes): cr.schema makes
// Summary one line, drops the per-bullet "Cite file:line" from Correctness, Quality and Performance (the five
// review sections share one `<tier> — <where> — <finding>` rule line) and gives Verdict "with one sentence";
// Architecture and Security keep their BASE hashes. New hashes: sha256 of each cr.schema bullet line.
// E603 re-pin: the Security bullet loses " (mirrors the sr-engineer security checklist; you are the second pair of
// eyes)" (the checklist moved to the repository's role guide); new hash = sha256 of the line ending "unvalidated boundaries.".
// E606 re-pin (docs/tickets/E606.md change 4, R7): the Performance bullet loses " — micro-benchmarking is qa-engineer
// scope"; new hash = sha256 of the line ending "This is review for *obvious* regressions only.".
const BASE_BULLET_SHA256 = {
  "Summary": "da911982b9258b23cfb641cf18b609b2002b51208d2aa8efc0a059ecaff7ded5",
  "Correctness": "ae150860aa0d7a1f1cb98b7aca08a7c8205166c177e6f4d0893c4d07b5a57141",
  "Quality": "580fe270e3ebce4e2cd5904ff81ed94a592f6e161ef7859c18318e971b48a3c3",
  "Architecture": "130482434a0c3533123106ea51f4ceda1d6a28616a494ad2eedc3d9e2cac16d3",
  "Security": "5a9da88da40ed6817d132cb876a345b6fd95731ba2230a91c4896922b883c93f",
  "Performance": "19d2a4237e6edeece22e0906ba7177eb85ec692a7a7f1b8c5216321fbfffc0b1",
  "Verdict": "9fdfad52ea76c3f55cff0e69006cfe008f9fe7c2e4a6b0b2bc715b2b6bf97fe3",
};

test("AC5 - the six pre-existing schema bullets plus Verdict are byte-identical to their pinned text (BASE 11fcd6b, E557 re-pin), pinned by sha256", () => {
  const text = readSkillFile();
  const section = getSchemaSection(text);
  for (const [name, expectedHash] of Object.entries(BASE_BULLET_SHA256)) {
    const line = getBulletLine(section, name);
    assert.ok(line, `bullet line for ${name} not found in current schema section`);
    const actualHash = crypto.createHash("sha256").update(line, "utf8").digest("hex");
    assert.strictEqual(
      actualHash,
      expectedHash,
      `${name} bullet line changed vs its pinned text (BASE 11fcd6b, E557 re-pin) — this edit must not touch pre-existing schema bullets (D1/D3, out of scope)`
    );
  }
});

// Pinned literal (BASE=11fcd6b) of the ```markdown fenced example block's
// content (the group ```markdown\n(...)\n``` captures), typed out verbatim
// here rather than fetched via a git-history read at test time — test/ files
// must not read repository history as a fixture (the hermetic-fixture rule,
// T-E77-02, test/render-structure.test.mjs). This is the entire example BEFORE the
// edit that added the `## AC Completeness` section (E118).
const BASE_EXAMPLE_BLOCK =
  "# Review — T42\n" +
  "\n" +
  "## Summary\n" +
  "- Adds a `--version` flag to the CLI entry point (2 files, 14 lines).\n" +
  "- Scope matches specs/cli-version-flag.md AC1 exactly — no extras.\n" +
  "- Verdict: APPROVED.\n" +
  "\n" +
  "## Correctness\n" +
  "No findings. `--version` is parsed before subcommand dispatch (src/cli.ts:18); exit code 0 verified.\n" +
  "\n" +
  "## Quality\n" +
  "No findings. Naming and structure match the surrounding code.\n" +
  "\n" +
  "## Architecture\n" +
  "No architecture spec exists for this feature; layering unchanged.\n" +
  "\n" +
  "## Security\n" +
  "No findings. No new input crosses a trust boundary; no secrets introduced.\n" +
  "\n" +
  "## Performance\n" +
  "No findings. One synchronous package.json read at startup; no hot-path change.\n" +
  "\n" +
  "## Verdict\n" +
  "APPROVED — implementation matches AC1 with zero findings in any category.";

// E557 re-pin (docs/tickets/E557.md, a re-baseline: same assertion, new expected text): the example takes the
// one-line-per-section form (cr.schema); its AC Completeness section is unchanged. The whole example must equal
// this frozen copy of the cr.schema example.
const E557_EXAMPLE_BLOCK =
  "# Review — T42\n" +
  "\n" +
  "## Summary\n" +
  "Adds a `--version` flag to the CLI entry point (2 files, 14 lines); scope is AC1 only.\n" +
  "\n" +
  "## AC Completeness\n" +
  "AC1 — implemented — src/cli.ts:18\n" +
  "\n" +
  "## Correctness\n" +
  "ok\n" +
  "\n" +
  "## Quality\n" +
  "optional — src/cli.ts:20 — the flag name could reuse the existing `FLAGS` constant.\n" +
  "\n" +
  "## Architecture\n" +
  "ok\n" +
  "\n" +
  "## Security\n" +
  "ok\n" +
  "\n" +
  "## Performance\n" +
  "ok\n" +
  "\n" +
  "## Verdict\n" +
  "APPROVED — AC1 is implemented and no finding blocks it.";

test("AC6 - example report gains exactly one AC Completeness section (second, after Summary); the other seven H2 sections stay byte-identical to their pinned (E557) text", () => {
  const text = readSkillFile();
  const example = getExampleBlock(text);
  const baseExample = BASE_EXAMPLE_BLOCK;

  const headings = [...example.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepStrictEqual(
    headings,
    EIGHT_NAMES_IN_ORDER,
    "example must carry exactly eight H2 headings in schema order, AC Completeness second"
  );

  // The AC Completeness section body: one AC1 entry with a file:line citation.
  const acStart = example.indexOf("## AC Completeness");
  const acBodyEnd = example.indexOf("\n## ", acStart + 1);
  const acSection = example.slice(acStart, acBodyEnd === -1 ? undefined : acBodyEnd);
  assert.match(acSection, /AC1 — implemented/, "example AC Completeness section must show an 'AC1 — implemented' row");
  assert.match(acSection, /src\/cli\.ts:18/, "example AC Completeness row must cite a file:line-shaped location");

  // The insertion must be EXACTLY the 3-line block (heading + one row + blank
  // line) spliced directly before "## Correctness", with nothing else in the
  // other seven H2 sections touched (D4: "updated, minimally").
  const correctnessCount = (baseExample.match(/\n## Correctness\n/g) || []).length;
  assert.strictEqual(correctnessCount, 1, "test fixture assumption broken: base example must have exactly one '## Correctness' heading");
  const expectedExample = baseExample.replace(
    "\n## Correctness\n",
    "\n## AC Completeness\nAC1 — implemented — src/cli.ts:18\n\n## Correctness\n"
  );
  assert.ok(expectedExample.includes("\n## AC Completeness\nAC1 — implemented — src/cli.ts:18\n\n## Correctness\n"), "BASE fixture sanity");
  assert.ok(E557_EXAMPLE_BLOCK.includes("\n## AC Completeness\nAC1 — implemented — src/cli.ts:18\n\n## Correctness\n"),
    "the E557 example keeps the same AC Completeness 3-line block before ## Correctness");
  assert.strictEqual(
    example,
    E557_EXAMPLE_BLOCK,
    "example report must equal the pinned (E557) example byte for byte — no other line may change"
  );
});

// E433 re-baseline: the code-reviewer SOP became the chain's judge (tests-vs-scenarios review, full suite,
// Expected-Red Diff, AC Execution, copy/visual audits, PASS and rejection rows): 10646 -> 12691 bytes
// (+2045), so the cap moves 10725 -> 12800 (the measured size plus ~100 bytes of slack).
// E434 re-baseline: code-reviewer gains step 6a (Copy cr.visual_step, 398 bytes + newline) and nothing else
// (spec AC2): 12691 -> 13090 bytes, so the cap moves 12800 -> 13190 (the expected size plus ~100 bytes of slack).
// E424 re-baseline: step 8 gains the per-scenario record line format and the ticket rule (Copy sop.step8, spec AC13):
// 13090 -> 13663 bytes (+573), cap 13190 -> 13760. E425: step 4a (Copy C-CR) 13663 -> 13991, cap = measured size.
test("AC7 - token discipline: file grows by at most 5115 bytes over BASE (9525 bytes)", () => {
  const size = fs.statSync(SKILL_PATH).size;
  const BASE_SIZE = 9525;
  const growth = size - BASE_SIZE;
  // eslint-disable-next-line no-console -- the token-discipline check requires the measured number on record (AC7).
  console.log(`AC7: measured content/skill-code-reviewer.md size=${size} bytes, growth=${growth} bytes over BASE=${BASE_SIZE}`);
  assert.ok(growth >= 0, `size ${size} is smaller than BASE ${BASE_SIZE} — unexpected shrink`);
  // E426 re-baseline: C-CR1 (Clean context) + C-CR2 (step 4), 13991 -> 14345 bytes (+354), cap = measured size.
  // E499 re-baseline: cr.rebaseline appended after one space at the end of step 4 (339 bytes + 1 space), 14345 -> 14685 bytes (+340), cap = measured size.
  // E557 re-baseline: cr.schema (schema section 2836 -> 2736 bytes) + cr.rounds (+61), 14679 -> 14640 bytes; the cap is
  // lowered to the new size (S6).
  // E606 re-baseline (docs/tickets/E606.md Test impact): the cut removes the Persona section, the Recommended bullet
  // and the coverage sentence; changes 3, 4, 5, 9 and 10 add the role guide checks sentence, the process fixes and the
  // Integrator dispatch section. The cap is the byte size of the expected file test/fixtures/e606/expected-core.md
  // (the current file with exactly those changes applied; E606 S1 asserts byte equality with it): 14562 -> 16466.
  assert.ok(size <= 16466, `size ${size} exceeds the AC7 cap of 16466 (BASE ${BASE_SIZE} + 6941)`);
});
