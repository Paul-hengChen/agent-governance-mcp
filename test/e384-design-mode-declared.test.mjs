// Coded by @qa-engineer
// Tests (T-E384-02) for specs/e384-design-mode-and-handoff-target.md AC-E384-1..3, 5, 6: the Mode a design file
// DECLARES decides the mode; explanatory prose on the same line (`code (not from Figma)`) must not be read as a
// Figma mode. Every case asserts through the exported entry point over the unexported parseDesignMode:
// hasDesignModeRequiringVisual (mode + required). E612 deleted the Figma-only source-credibility check
// (checkSourceCredibility), the second entry point these cases also asserted through; the design file still
// carries an audited `figma` Source row so a Source table never changes the mode. Fixtures: temp workspaces under
// os.tmpdir().

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { hasDesignModeRequiringVisual } from "../dist/gates/visual.js";

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const BAD_ROW = [
  "| medium | pointer | fetched | status | credibility | reason |",
  "|--------|---------|---------|--------|-------------|--------|",
  "| figma | 12:345 | yes | audited | component-variant | — |",
].join("\n");

/** Design file = `modeBlock` + a Source table whose audited figma row is NOT full-page-composite. */
function ws(modeBlock) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e384-mode-"));
  made.push(dir);
  fs.mkdirSync(path.join(dir, "design"), { recursive: true });
  fs.writeFileSync(path.join(dir, "design", "feat.md"), `# design/feat\n\n${modeBlock}\n\n## Source\n\n${BAD_ROW}\n`, "utf-8");
  return dir;
}

/** The mode the entry point reads, plus whether the visual checks arm (E612: the credibility entry point is gone). */
function both(modeBlock) {
  const dir = ws(modeBlock);
  const a = hasDesignModeRequiringVisual(dir, "feat");
  return { mode: a.mode, required: a.required };
}

const expectNull = (block) => {
  // WHY: an undeclared mode leaves the visual gates dormant (the fail-closed misfire is gone).
  const r = both(block);
  assert.equal(r.mode, null, block);
  assert.equal(r.required, false, `${block}: visual gates must not arm`);
};
const expectUnknown = (block, token) => {
  // WHY (E423 D3): a declared-but-unrecognised mode arms the visual checks and names the value as written.
  const r = both(block);
  assert.equal(r.mode, token, block);
  assert.equal(r.required, true, `${block}: visual gates must arm`);
};
const expectMode = (block, mode) => {
  const r = both(block);
  assert.equal(r.mode, mode, block);
  assert.equal(r.required, mode !== "no-design", block);
};

test("AC-E384-1 declared `code` with a Figma explanation is returned as `code` and arms the visual checks (bullet form)", () => {
  expectUnknown("- **Mode** — code (not from Figma)", "code");
});

test("AC-E384-1 declared `code` with a Figma explanation is returned as `code` and arms the visual checks (inline form)", () => {
  expectUnknown("mode: code — screenshots, not Figma", "code");
});

test("AC-E384-2 H2 form `## Mode` + value line `code (no Figma export)` is returned as `code` and arms the visual checks", () => {
  expectUnknown("## Mode\n\ncode (no Figma export)", "code");
});

test("AC-E384-3 wrappers and case: known value resolves whole", () => {
  expectMode("mode: `figma`", "figma");
  expectMode("- **Mode** — **sketch**", "sketch");
  expectMode("MODE: SKETCH", "sketch");
  expectMode("mode: (xd)", "xd");
  expectMode('mode: "pdf"', "pdf");
  expectMode("mode: 'penpot'", "penpot");
  expectMode("mode: [image]", "image");
  expectMode("mode: _paper_", "paper");
  expectMode("mode: no-design", "no-design");
});

test("AC-E384-3 hyphen prefix of a whole known mode resolves to that mode (no-design first)", () => {
  expectMode("mode: figma-export", "figma");
  expectMode("mode: no-design-v2", "no-design");
});

test("AC-E384-3 tokens not starting with a whole known mode are returned as declared unrecognised modes", () => {
  for (const v of ["code", "code-figma", "freehand", "figmaexport"]) expectUnknown(`mode: ${v}`, v);
});

test("AC-E384-3 an unknown declared value is never scanned past, whatever the prose names (returned, arms)", () => {
  expectUnknown("mode: freehand (figma, sketch and xd all rejected)", "freehand");
});

test("AC-E384-5 no declared token (line starts with a non-letter) -> pre-E384 earliest-known-mode scan", () => {
  expectMode("mode: <figma> (see board)", "figma");
});

test("AC-E384-6 unknown inline value yields nothing and the H2 candidate is still consulted", () => {
  expectMode("## Mode\n\nfigma\n\n- mode: dark", "figma");
});

test("security smoke: empty declared value stays undeclared; an oversized one is cut to 40 chars + ellipsis, never throws", () => {
  expectNull("mode: —");
  expectUnknown(`mode: ${"x".repeat(100_000)}`, `${"x".repeat(40)}\u2026`);
});
