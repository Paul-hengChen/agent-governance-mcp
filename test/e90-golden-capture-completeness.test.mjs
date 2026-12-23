import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const GOLDEN_DIR = path.join(ROOT, "test", "fixtures", "compose-golden");
const SCRIPT_PATH = path.join(ROOT, "scripts", "capture-constitution-golden.mjs");
const COMPOSE_EQUIV_PATH = path.join(ROOT, "test", "compose-equivalence.test.mjs");
const SKILL_MANIFEST_TEST_PATH = path.join(ROOT, "test", "skill-manifest.test.mjs");

function extractBuildModesFilenames(source, label) {
  const m = source.match(/const BUILD_MODES = \[([\s\S]*?)\n\];/);
  assert.ok(m, `could not locate a "const BUILD_MODES = [...]" array literal in ${label}`);
  const filenames = [...m[1].matchAll(/"([^"]+\.txt)"/g)].map((mm) => mm[1]);
  assert.equal(
    filenames.length,
    8,
    `expected exactly 8 BUILD_MODES filenames in ${label}, found ${filenames.length}`,
  );
  return filenames;
}

function extractCallLiteralFilenames(source, fnName) {
  const re = new RegExp(`${fnName}\\(\\s*\\n?\\s*"([^"]+\\.txt)"`, "g");
  return [...source.matchAll(re)].map((mm) => mm[1]);
}

const scriptSrc = fs.readFileSync(SCRIPT_PATH, "utf-8");
const compareEquivSrc = fs.readFileSync(COMPOSE_EQUIV_PATH, "utf-8");
const skillManifestTestSrc = fs.readFileSync(SKILL_MANIFEST_TEST_PATH, "utf-8");

const capturedSet = new Set([
  ...extractBuildModesFilenames(scriptSrc, "scripts/capture-constitution-golden.mjs"),
  ...extractCallLiteralFilenames(scriptSrc, "captureHook"),
  ...extractCallLiteralFilenames(scriptSrc, "writeFixture"),
]);

const goldenConstMatch = skillManifestTestSrc.match(/"compose-golden",\s*\n?\s*"([^"]+\.txt)"/);
assert.ok(
  goldenConstMatch,
  'could not locate the GOLDEN = path.join(..., "compose-golden", "....txt") constant in test/skill-manifest.test.mjs',
);
const assertedSet = new Set([
  ...extractBuildModesFilenames(compareEquivSrc, "test/compose-equivalence.test.mjs"),
  ...extractCallLiteralFilenames(compareEquivSrc, "readGolden"),
  goldenConstMatch[1],
]);

const onDiskSet = new Set(
  fs.readdirSync(GOLDEN_DIR).filter((f) => f.endsWith(".txt")),
);

test("E90 class guard: capturedSet has no accidental duplicates and is exactly 11", () => {
  assert.equal(capturedSet.size, 11, `expected 11 distinct captured filenames, got: ${[...capturedSet].sort().join(", ")}`);
});

test("E90 class guard: the set of fixtures scripts/capture-constitution-golden.mjs captures equals the set present in test/fixtures/compose-golden/", () => {
  assert.deepEqual(
    [...capturedSet].sort(),
    [...onDiskSet].sort(),
    "capture script must produce EXACTLY the fixtures present in test/fixtures/compose-golden/ — " +
      "no fixture may sit uncaptured (E90's original defect) and no capture may target a fixture that doesn't exist",
  );
});

test("E90 class guard: every fixture the consuming suites assert against (readGolden / GOLDEN) has a capture in the script", () => {
  assert.deepEqual(
    [...assertedSet].sort(),
    [...capturedSet].sort(),
    "every fixture read via readGolden(...)/the GOLDEN constant must have a matching capture in " +
      "scripts/capture-constitution-golden.mjs — an assertion with no capture is exactly the T-E90 " +
      "recurrence this guard exists to prevent",
  );
  assert.deepEqual(
    [...assertedSet].sort(),
    [...onDiskSet].sort(),
    "every fixture read via readGolden(...)/the GOLDEN constant must actually exist in " +
      "test/fixtures/compose-golden/",
  );
});
