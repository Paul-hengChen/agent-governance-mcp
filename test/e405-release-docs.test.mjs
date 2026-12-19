// Coded by @qa-engineer
// T-E405-11: the runner-only exit classes of the release runner (specs/e405-release-cd.md AC-D2).
// E614 re-pin: the runner lives in .claude/skills/agc-release-engineer/scripts/release.mjs, `start` is the only
// runner phase (record is gone, R8), and 61 STATE_WRITE_REJECTED and 62 READBACK_MISMATCH are deleted with it.
// 51 LANE_UNRESOLVED stays (start's precondition resolves the lane) and, with close-out gone, belongs to start only,
// so the runner-only filter now selects it too.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(REPO, ".claude", "skills", "agc-release-engineer", "scripts", "release.mjs");
// A missing module fails each test with the load error instead of failing the file before any test registers.
const rel = await import(pathToFileURL(SCRIPT).href).catch((e) => new Proxy({}, { get: (_, k) => { if (k === "then") return undefined; throw e; } }));

test("AC-D2 [E614 re-pin] the runner-only classes are the 10 codes 51, 60, 63, 64 and 70–75", () => {
  assert.deepEqual(rel.RUNNER_PHASES, ["start"]);
  const want = rel.EXIT_CLASSES.filter((c) => c.phases.every((p) => rel.RUNNER_PHASES.includes(p)));
  assert.equal(want.length, 10);
  assert.deepEqual(want.map((c) => c.code), [51, 60, 63, 64, 70, 71, 72, 73, 74, 75]);
});
