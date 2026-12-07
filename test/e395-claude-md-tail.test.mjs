// Coded by @qa-engineer
// E395 (specs/e395-claude-md-template-tail): keeps only the tools/ directory listing check (no CLAUDE.md read).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("AC-E395-5: tools/ holds at least one .ts module", () => {
  const files = fs.readdirSync(path.join(ROOT, "tools")).filter((f) => f.endsWith(".ts"));
  assert.ok(files.length > 0);
});
