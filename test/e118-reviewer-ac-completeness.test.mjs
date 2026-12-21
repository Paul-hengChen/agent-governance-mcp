// Coded by @qa-engineer
// Tests for specs/e118-reviewer-ac-completeness.md: code-reviewer gains a per-AC
// completeness report section and codified finding tiers. Each test pins a contract, not
// today's shape: the eight-name order, the tier line surviving dispatch stripping, the
// byte-exact SKIP em-dash.
// Rationale: specs/e260f-comment-rationale.md
// (test/e118-reviewer-ac-completeness.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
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

test("AC6 - example report carries the eight H2 sections in schema order, AC Completeness second with an AC1 row citing file:line", () => {
  const text = readSkillFile();
  const example = getExampleBlock(text);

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
});
