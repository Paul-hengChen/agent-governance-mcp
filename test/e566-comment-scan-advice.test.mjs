// Coded by @qa-engineer
// Tests for docs/tickets/E566.md S4: the comment-length scan's advice must agree with the
// constitution's comment rule, which names a tracked file under docs/ (specs are deleted at finish).

import { test } from "node:test";
import assert from "node:assert/strict";

import { analyzeText, commentLimits, findingsForFile, formatFindings } from "../dist/tools/comment-scan.js";

const PREFIX = "agc check — comments";

// A JS source whose single comment block is one line over the scan's block limit.
function overLongSource() {
  const n = commentLimits.maxBlockLines + 1;
  const body = Array.from({ length: n }, (_, i) => `// line ${i + 1} of a long rationale`).join("\n");
  return `${body}\nexport const x = 1;\n`;
}

test("S4: the scan's advice for an over-long comment names a tracked file under docs/ or the commit message, not a tracked spec", () => {
  const findings = findingsForFile("src/a.js", analyzeText(overLongSource()), "all");
  assert.ok(findings.some((f) => f.kind === "long-block"), "an over-long comment must be reported");
  const lines = formatFindings(findings);
  const summary = lines.find((l) => l.startsWith(PREFIX) && l.includes("advisory"));
  assert.ok(summary, `a summary line with advice must be printed; got ${JSON.stringify(lines)}`);
  assert.ok(
    summary.includes("a tracked file under docs/ or the commit message"),
    `advice must name a tracked file under docs/ or the commit message; got ${JSON.stringify(summary)}`,
  );
  assert.ok(!summary.includes("tracked spec"), `advice must not say "tracked spec"; got ${JSON.stringify(summary)}`);
});
