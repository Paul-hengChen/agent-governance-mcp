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

test("AC15: the doc-number checker reports mutated numbers and passes correct, § and dotted numbers", () => {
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
