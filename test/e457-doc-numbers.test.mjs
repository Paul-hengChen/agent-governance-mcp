// Coded by @qa-engineer
// Tests for specs/e453-served-text-v5.md AC15 (ticket E457: doc numbers).
// WHY: AC15 runs the doc-number checker on mutated text against the live `UPDATE_STATE_GATE_PIPELINE.length` /
// `GATE_REGISTRY.length` (read from dist/), so a checker that silently matches nothing cannot pass. Text checks
// normalise runs of whitespace to one space.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (...p) => import(pathToFileURL(path.join(ROOT, ...p)).href);
const norm = (s) => s.replace(/\s+/g, " ");

const { GATE_REGISTRY } = await imp("dist", "gates", "registry.js");
const { UPDATE_STATE_GATE_PIPELINE } = await imp("dist", "tools", "handoff-orchestrator.js");
const LIVE = { steps: UPDATE_STATE_GATE_PIPELINE.length, gates: GATE_REGISTRY.length };

// ------------------------------------------------------------------ the doc-number checker (AC15)

// A statement is `<n>-step` / `<n> steps` (pipeline length) or `<n> entries` / `<n> gate definitions` /
// `<n> gates` (gate count). A number preceded by `§`, `.` or a digit is not a statement (`§3.1 gates`).
// Returns one finding per statement whose number differs from the live count.
function checkDocNumbers(text, live) {
  const findings = [];
  const re = /(?<![§.\d])(\d+)(-step\b| steps\b| entries\b| gate definitions\b| gates\b)/g;
  for (const m of norm(text).matchAll(re)) {
    const kind = m[2].includes("step") ? "steps" : "gates";
    const n = Number(m[1]);
    if (n !== live[kind]) findings.push({ statement: m[0], kind, found: n, expected: live[kind] });
  }
  return findings;
}

// ================================================================== AC15

test("AC15: the doc-number checker reports mutated numbers and passes correct, § and dotted numbers", () => {
  // Checker sanity on mutated text first: each wrong statement is reported, correct and § numbers are not.
  const wrongSteps = LIVE.steps + 1;
  const wrongGates = LIVE.gates + 2;
  for (const s of [`the ${wrongSteps}-step pipeline`, `${wrongGates} entries`, `${wrongGates} gate definitions`, `${wrongSteps} gates`]) {
    assert.equal(checkDocNumbers(s, LIVE).length, 1, `mutation reported: ${s}`);
  }
  assert.deepEqual(checkDocNumbers("18-step, 35 entries, 35 gate definitions and 18 gates", { steps: 17, gates: 33 }).map((f) => f.statement),
    ["18-step", "35 entries", "35 gate definitions", "18 gates"], "the spec's four mutation strings are each reported");
  assert.deepEqual(checkDocNumbers(`the ${LIVE.steps}-step pipeline, ${LIVE.steps} steps, ${LIVE.gates} entries, ${LIVE.gates} gate definitions, ${LIVE.gates} gates`, LIVE), [], "correct statements are not reported");
  assert.deepEqual(checkDocNumbers("the §3.1 gates and v4.18 gates", LIVE), [], "a number after § or . is not a statement");
  assert.equal(checkDocNumbers(`${wrongGates}\n  entries`, LIVE).length, 1, "a wrapped statement is still a statement");
});
