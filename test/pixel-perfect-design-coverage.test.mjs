import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

test("AC-2: the §5 anti-loop Limits table keeps the `fix_try` cap row", () => {
  const limits = fs.readFileSync(path.join(PROJECT_ROOT, "content", "const-01-core-head.md"), "utf-8");
  assert.match(limits, /\|\s*`fix_try` cap\s*\|/, "the §5 Limits table keeps the fix_try cap row");
});
