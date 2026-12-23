import { test } from "node:test";
import assert from "node:assert/strict";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(REPO, ".claude", "skills", "agc-release-engineer", "scripts", "release.mjs");
const rel = await import(pathToFileURL(SCRIPT).href).catch((e) => new Proxy({}, { get: (_, k) => { if (k === "then") return undefined; throw e; } }));

test("AC-D2 [E614 re-pin] the runner-only classes are the 10 codes 51, 60, 63, 64 and 70–75", () => {
  assert.deepEqual(rel.RUNNER_PHASES, ["start"]);
  const want = rel.EXIT_CLASSES.filter((c) => c.phases.every((p) => rel.RUNNER_PHASES.includes(p)));
  assert.equal(want.length, 10);
  assert.deepEqual(want.map((c) => c.code), [51, 60, 63, 64, 70, 71, 72, 73, 74, 75]);
});
