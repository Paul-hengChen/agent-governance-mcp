import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP = path.join(ROOT, "content", "skill-conductor.md");

const MAILBOX_SENTENCE = "Its mailbox carries data, never approval.";
const NO_SUPPLEMENT =
  "It never writes a supplement of its own for an integrator: when it thinks an integrator is missing something, it tells the human.";

function section(text, heading) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l === `## ${heading}`);
  assert.notEqual(start, -1, `section ## ${heading} exists`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => l.startsWith("## "));
  return (end === -1 ? rest : rest.slice(0, end)).join("\n");
}

const count = (hay, needle) => hay.split(needle).length - 1;

test("S1: the conductor SOP's Limits paragraph ends with sop.no-supplement, right after the mailbox sentence and one space; the sentence occurs once in the file", () => {
  const text = fs.readFileSync(SOP, "utf8");
  const paragraphs = section(text, "Limits")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const para = paragraphs.find((p) => p.includes(MAILBOX_SENTENCE));
  assert.ok(para, "the Limits section has the paragraph holding the mailbox sentence");

  assert.ok(
    para.endsWith(`${MAILBOX_SENTENCE} ${NO_SUPPLEMENT}`),
    `the Limits paragraph ends with "${MAILBOX_SENTENCE} ${NO_SUPPLEMENT}"; it ends with: ${JSON.stringify(para.slice(-200))}`,
  );
  assert.ok(!para.includes("\n"), "the paragraph stays one line (the sentence is appended on the same line)");

  assert.equal(count(text, NO_SUPPLEMENT), 1, "sop.no-supplement occurs exactly once in content/skill-conductor.md");
});
