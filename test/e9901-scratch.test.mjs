// Coded by @qa-engineer
// Scratch-branch trial only (E9901, specs/e9901-scratch-wave1.md); never lands on main.
// Contract: the wave-1 scratch file holds exactly one line, so the conductor
// hand-over trial has a trivially checkable wave-1 artifact.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("S1 — The wave-1 scratch file holds its one line", () => {
  const content = fs.readFileSync(path.join(ROOT, "scratch-s9", "e9901.md"), "utf-8");
  assert.equal(content, "E9901 wave 1\n");
});
