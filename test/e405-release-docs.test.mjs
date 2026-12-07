// Coded by @qa-engineer
// T-E405-11: the runner-only exit classes of scripts/release.mjs (specs/e405-release-cd.md AC-D2).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = await import(pathToFileURL(path.join(REPO, "scripts", "release.mjs")).href);

test("AC-D2 the runner-only classes are the 11 codes 60–64 and 70–75", () => {
  const want = rel.EXIT_CLASSES.filter((c) => c.phases.every((p) => rel.RUNNER_PHASES.includes(p)));
  assert.equal(want.length, 11);
  assert.deepEqual(want.map((c) => c.code), [60, 61, 62, 63, 64, 70, 71, 72, 73, 74, 75]);
});
