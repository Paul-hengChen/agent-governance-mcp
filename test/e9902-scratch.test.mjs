// Coded by @qa-engineer
// Scratch-branch trial only (E9902, specs/e9902-scratch-wave2.md); never lands on main.
// Contract: the wave-2 scratch file holds exactly one line, so the conductor
// hand-over trial has a trivially checkable wave-2 artifact.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("S1 — The wave-2 scratch file holds its one line", () => {
  const content = fs.readFileSync(path.join(ROOT, "scratch-s9", "e9902.md"), "utf-8");
  assert.equal(content, "E9902 wave 2\n");
});
