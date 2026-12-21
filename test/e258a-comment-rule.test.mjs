// Coded by @qa-engineer
// Tests for spec: specs/e258a-comment-rule.md (lane e258a, T-E258A-02).
// WHY: the rule is prose, so a silent regression (trimmed clause, retyped scan prefix) fails nothing.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { composeConstitution } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

const TAIL = fs.readFileSync(path.join(ROOT, "content", "const-15-core-tail.md"), "utf-8");
const REVIEWER = fs.readFileSync(path.join(ROOT, "content", "skill-code-reviewer.md"), "utf-8");

const LEAD = "- **Comment discipline**:";

// The bullet = from its lead line up to the next blank line (bullets here are one paragraph).
function bulletOf(text) {
  const i = text.indexOf(LEAD);
  assert.notEqual(i, -1, "Comment discipline bullet missing");
  const rest = text.slice(i);
  const end = rest.search(/\n\s*\n/);
  return end === -1 ? rest : rest.slice(0, end);
}
const BULLET = bulletOf(TAIL);
const FLAT = BULLET.replace(/\s+/g, " ");

test("AC1: bullet sits immediately after Generic citation and before the section 7 heading", () => {
  const lines = TAIL.split("\n");
  const bulletLines = lines
    .map((l, idx) => ({ l, n: idx }))
    .filter(({ l }) => l.startsWith("- **"));
  const gi = bulletLines.findIndex(({ l }) => l.startsWith("- **Generic citation**"));
  assert.ok(gi >= 0, "Generic citation bullet must exist");
  assert.ok(bulletLines[gi + 1].l.startsWith(LEAD), "new bullet must be the very next bullet after Generic citation");
  assert.equal(TAIL.split(LEAD).length - 1, 1, "exactly one Comment discipline bullet");
  const bulletStart = bulletLines[gi + 1].n;
  const h7 = lines.findIndex((l) => l.startsWith("## 7."));
  assert.ok(h7 > bulletStart, "section 7 heading must follow the bullet");
  assert.ok(
    bulletLines.every(({ n }) => n <= bulletStart || n > h7),
    "no other bullet may sit between the new bullet and the section 7 heading",
  );
});

test("S1 — The constitution says no comments > code carries no comments, names the three exceptions, and sends a WHY to a test or else the commit message", () => {
  assert.match(FLAT, /^- \*\*Comment discipline\*\*: Code carries no comments, except /);
  assert.match(FLAT, /except directives a tool reads \(shebang, compiler or linter directives, build tags\)/);
  assert.match(FLAT, /legally required license headers/);
  assert.match(FLAT, /doc comments of an API published to outside consumers that a doc generator reads/);
  assert.match(FLAT, /A WHY the code cannot show becomes a test that fails when the constraint breaks; failing that, it goes in the commit message\./);
  for (const old of ["WHAT and WHY, never HOW", "Avoid comments inside a function body", "Long rationale lives", "one-sentence summary", "marks a pasted spec"]) {
    assert.ok(!FLAT.includes(old), `bullet must no longer carry the old clause: ${old}`);
  }
  for (const [mode, opts] of [["full", { chain: true, design: true }], ["lite", { chain: false, design: false }]]) {
    const composed = composeConstitution(opts).replace(/\s+/g, " ");
    assert.ok(composed.includes("Code carries no comments, except directives a tool reads"), `${mode} compose must say code carries no comments`);
    assert.ok(composed.includes("failing that, it goes in the commit message."), `${mode} compose must send a WHY to a test or else the commit message`);
    assert.ok(!composed.includes("WHAT and WHY, never HOW"), `${mode} compose must not carry the old WHAT/WHY clause`);
  }
});

// Modes per constitution-manifest: lite and chain, each design-armed and not. "teamwork"
// uses the chain + design-armed constitution (buildPromptForRole with the coordinator skill).
const MODES = [
  ["lite non-design", { chain: false, design: false }],
  ["lite design-armed", { chain: false, design: true }],
  ["chain non-design", { chain: true, design: false }],
  ["chain design-armed (teamwork)", { chain: true, design: true }],
];
for (const [name, opts] of MODES) {
  test(`AC3: bullet text appears in composed constitution — ${name}`, () => {
    const composed = composeConstitution(opts).replace(/\s+/g, " ");
    assert.ok(composed.includes(FLAT), `${name}: full bullet text must be present verbatim`);
    assert.ok(composed.includes(LEAD), `${name}: lead phrase must be present`);
  });
}

test("AC3: teamwork prompt (buildPromptForRole coordinator) carries the bullet", async () => {
  const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const os = await import("node:os");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e258a-tw-"));
  try {
    const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
    setActiveStorage(new FileHandoffStorage());
    await new FileHandoffStorage().writeState(ws, "e258a-feat", "In_Progress", [], []);
    const text = buildPromptForRole("skill-coordinator.md", "e258a-check", ws, false).messages[0].content.text;
    assert.ok(text.replace(/\s+/g, " ").includes(FLAT), "teamwork prompt must include the bullet");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("AC4: bullet carries no governance jargon, ticket id or untracked path", () => {
  for (const tok of ["tw_", "gate", "PASS", "E258", "T-E", "qa_reports", ".current", "review_reports"]) {
    assert.ok(!BULLET.includes(tok), `bullet must not contain '${tok}'`);
  }
  assert.ok(!/\bAC\d/.test(BULLET), "bullet must not cite a bare AC id");
});

test("AC5: reviewer prefix string is byte-exact (em dash U+2014, single spaces)", () => {
  const exact = Buffer.from("agc check — comments", "utf-8");
  assert.deepEqual([...exact.subarray(10, 13)], [0xe2, 0x80, 0x94], "em dash bytes");
  assert.ok(Buffer.from(REVIEWER, "utf-8").includes(exact), "reviewer SOP must carry the byte-exact prefix");
  for (const bad of ["agc check - comments", "agc check – comments", "agc check  — comments", "agc check —  comments"]) {
    assert.ok(!REVIEWER.includes(bad), `reviewer SOP must not carry a near-miss variant: ${JSON.stringify(bad)}`);
  }
});

test("S2 — Code-reviewer sends added comments back > every comment a diff adds outside the exceptions is sent back, and a kept outside-facing API doc comment carries a recorded reason", () => {
  const line = REVIEWER.split("\n").find((l) => l.includes("agc check — comments"));
  assert.ok(line, "reviewer check line must exist");
  assert.equal(
    line,
    "5d. **Comment check**: Send back every comment the diff adds outside the Comment discipline exceptions, `agc check — comments` warnings included; a kept outside-facing API doc comment carries a one-line reason in the review report.",
  );
  assert.ok(!line.includes("sent back to be trimmed"), "the old keep-or-trim wording must be gone");
  assert.equal(REVIEWER.split("\n").filter((l) => l.startsWith("5d.")).length, 1, "exactly one step 5d");
});

test("boundary: bullet is a single bounded paragraph (<= 6 lines)", () => {
  const n = BULLET.split("\n").length;
  assert.ok(n >= 1 && n <= 6, `bullet has ${n} lines; Copy/Strings target is at most 6`);
});

test("boundary: bullet and reviewer line contain no control or non-printable characters", () => {
  const line = REVIEWER.split("\n").find((l) => l.includes("agc check — comments")) ?? "";
  assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(BULLET + line));
});
