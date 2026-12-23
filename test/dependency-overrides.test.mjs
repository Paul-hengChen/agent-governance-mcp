import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PKG_PATH = path.join(ROOT, "package.json");
const PKG_RAW = fs.readFileSync(PKG_PATH, "utf-8");
const pkg = JSON.parse(PKG_RAW);

function minVersion(range) {
  const m = String(range).match(/(\d+)\.(\d+)\.(\d+)/);
  assert.ok(m, `override range "${range}" must contain a concrete version`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function gte(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true;
    if (a[i] < b[i]) return false;
  }
  return true;
}

test("AC4: package.json declares an overrides block", () => {
  assert.ok(pkg.overrides && typeof pkg.overrides === "object", "overrides block must exist");
});

test("AC1: protobufjs override floor is >= 7.5.8 (clears GHSA-xq3m-2v4x-88gg et al.)", () => {
  assert.ok(pkg.overrides?.protobufjs, "overrides.protobufjs pin must be present");
  assert.ok(
    gte(minVersion(pkg.overrides.protobufjs), [7, 5, 8]),
    `protobufjs override (${pkg.overrides.protobufjs}) must floor at >= 7.5.8`,
  );
});

test("AC1: qs override floor is >= 6.15.2 (clears GHSA-q8mj-m7cp-5q26)", () => {
  assert.ok(pkg.overrides?.qs, "overrides.qs pin must be present");
  assert.ok(
    gte(minVersion(pkg.overrides.qs), [6, 15, 2]),
    `qs override (${pkg.overrides.qs}) must floor at >= 6.15.2`,
  );
});

test("E57 AC1: sharp override floor is >= 0.35.3 (clears GHSA-f88m-g3jw-g9cj libvips CVEs)", () => {
  assert.ok(pkg.overrides?.sharp, "overrides.sharp pin must be present");
  assert.ok(
    gte(minVersion(pkg.overrides.sharp), [0, 35, 3]),
    `sharp override (${pkg.overrides.sharp}) must floor at >= 0.35.3`,
  );
});

test("E57: package.json declares exactly ONE top-level `overrides` key with all three pins effective", () => {
  const rawOverridesKeyCount = (PKG_RAW.match(/"overrides"\s*:/g) ?? []).length;
  assert.equal(
    rawOverridesKeyCount,
    1,
    `package.json must declare exactly one "overrides" key (found ${rawOverridesKeyCount}) -- a duplicate key is silently collapsed by JSON.parse and would make an earlier override block inert`,
  );
  assert.deepEqual(
    Object.keys(pkg.overrides).sort(),
    ["protobufjs", "qs", "sharp"],
    "the single effective overrides block must carry exactly protobufjs, qs, and sharp -- no pin silently dropped or orphaned",
  );
});
