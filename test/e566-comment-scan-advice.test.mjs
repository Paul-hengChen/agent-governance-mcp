import { test } from "node:test";
import assert from "node:assert/strict";

import { analyzeText, findingsForFile, formatFindings } from "../dist/tools/comment-scan.js";

const PREFIX = "agc check — comments";

test("S4: the scan's advice repeats the constitution's comment rule: no comments outside the three exceptions, a WHY in a test or else the commit message", () => {
  const findings = findingsForFile("src/a.js", analyzeText("// why\nexport const x = 1;\n"), "all");
  assert.deepEqual(findings, [{ path: "src/a.js", line: 1 }]);
  const lines = formatFindings(findings);
  const summary = lines.find((l) => l.startsWith(PREFIX) && l.includes("advisory"));
  assert.ok(summary, `a summary line with advice must be printed; got ${JSON.stringify(lines)}`);
  for (const part of [
    "code carries no comments except directives a tool reads, required license headers and doc comments of an API published to outside consumers",
    "a WHY the code cannot show goes in a test, else in the commit message",
    "constitution section 6",
  ]) {
    assert.ok(summary.includes(part), `advice must say ${JSON.stringify(part)}; got ${JSON.stringify(summary)}`);
  }
  for (const old of ["WHAT and WHY", "docs/", "tracked spec"]) {
    assert.ok(!summary.includes(old), `advice must not repeat the replaced rule ${JSON.stringify(old)}; got ${JSON.stringify(summary)}`);
  }
});
