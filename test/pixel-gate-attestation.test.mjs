import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import {
  isPlaceholderDiffMetric,
  parsePixelGateAttestation,
  parseVisualProvenanceRows,
  checkPixelGateAttestation,
  checkVisualProvenance,
  hasDesignModeRequiringVisual,
  hasVisualBaselinesInDesign,
} from "../dist/gates/visual.js";

function tmpWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "agc-pga-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

function writeVisualReport(ws, taskId, body) {
  const dir = path.join(ws, "qa_reports");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `visual_${taskId}.md`), body, "utf-8");
}

function writeDesign(ws, feature, body) {
  const dir = path.join(ws, "design");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${feature}.md`), body, "utf-8");
}

const ARMED_DESIGN = `# design/test-feature

mode: figma

## Visual Baselines

| surface | baseline | impl | notes |
| --- | --- | --- | --- |
| surface1 | design/surface1.png | screenshots/s1.png | main |
`;

function happyPathReport(surfaceId = "surface1") {
  return `# Visual report

## Widget Shape Verification
- [x] widget.placeholder — verified

## Canonical State Verification
- [x] ${surfaceId} — state verified

## Structural Assertions
| assertion id | surface | required element/state | source node/token | result |
|---|---|---|---|---|
| SA-01 | ${surfaceId} | element present | node:1:1 | pass |

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
- baseline: sha256:abc123
- diff-metric: 0.002
- pixel_gate_complete: true

## Allowed Differences

## Verdict — PASS
`;
}

function reportMissingAttestation(surfaceId = "surface1") {
  return `# Visual report

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
- baseline: sha256:abc123
- diff-metric: 0.002

## Verdict — PASS
`;
}

function carryForwardReport(surfaceId = "surface1") {
  return `# Visual report

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
pass (carried forward — git diff confirms source untouched)

## Verdict — PASS
`;
}

function b1FallbackReportWithAttestation(surfaceId = "surface1") {
  return `# Visual report

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
- baseline: sha256:abc123
B1 tool unavailable — LLM fallback
- pixel_gate_complete: true

## Verdict — PASS
`;
}

function b1FallbackReportWithoutAttestation(surfaceId = "surface1") {
  return `# Visual report

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
- baseline: sha256:abc123
B1 tool unavailable — LLM fallback

## Verdict — PASS
`;
}

function reportWithPlaceholderMetric(metric, surfaceId = "surface1") {
  return `# Visual report

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
- baseline: sha256:abc123
- diff-metric: ${metric}
- pixel_gate_complete: true

## Verdict — PASS
`;
}

function legacyReport(surfaceId = "surface1") {
  return `# Visual report

## Region Diff
| surface | result |
|---|---|
| ${surfaceId} | pass |

### ${surfaceId}
(no baseline fingerprint — pre-v3.38 report)

## Verdict — PASS
`;
}

test("PD1: AC-1/AC-10 purity — null → true (absent counts as placeholder)", () => {
  assert.equal(isPlaceholderDiffMetric(null), true);
});

test("PD2: AC-1 — empty string → true (bare 'diff-metric:' with no value)", () => {
  assert.equal(isPlaceholderDiffMetric(""), true);
});

test("PD3: AC-1 — 'n/a' (exact, lowercase) → true", () => {
  assert.equal(isPlaceholderDiffMetric("n/a"), true);
});

test("PD4: AC-1 — 'N/A' (uppercase) → true (case-insensitive)", () => {
  assert.equal(isPlaceholderDiffMetric("N/A"), true);
});

test("PD5: AC-1 — '  N/A  ' (padded whitespace) → true (trimmed)", () => {
  assert.equal(isPlaceholderDiffMetric("  N/A  "), true);
});

test("PD6: AC-1 — 'skipped' → true", () => {
  assert.equal(isPlaceholderDiffMetric("skipped"), true);
});

test("PD7: AC-1 — 'skip' → true", () => {
  assert.equal(isPlaceholderDiffMetric("skip"), true);
});

test("PD8: AC-1 — 'dimensionsMatch=false' (comparator form) → true (normalized to dimensionsmatch=false)", () => {
  assert.equal(isPlaceholderDiffMetric("dimensionsMatch=false"), true);
});

test("PD9: AC-1 — 'dimensions mismatch' (human-prose variant) → true", () => {
  assert.equal(isPlaceholderDiffMetric("dimensions mismatch"), true);
});

test("PD10: AC-1 — each remaining placeholder member → true", () => {
  const members = ["todo", "tbd", "none", "-"];
  for (const m of members) {
    assert.equal(isPlaceholderDiffMetric(m), true, `"${m}" must be a placeholder`);
    assert.equal(isPlaceholderDiffMetric(m.toUpperCase()), true, `"${m.toUpperCase()}" must be a placeholder (case-insensitive)`);
  }
});

test("PD11: AC-1 — real numeric / non-placeholder values → false", () => {
  const real = [
    "0",
    "0.0",
    "0.002",
    "1234",
    "ImageMagick AE: 0",
    "0 px",
    "B1 tool unavailable — LLM fallback",
    "0.5%",
    "pass: 99.8% similar",
    "42 diff pixels",
  ];
  for (const v of real) {
    assert.equal(isPlaceholderDiffMetric(v), false, `"${v}" must NOT be a placeholder`);
  }
});

test("PA1: AC-3/AC-10 — empty string → false (no I/O, no throw)", () => {
  assert.equal(parsePixelGateAttestation(""), false);
  assert.doesNotThrow(() => parsePixelGateAttestation(""));
});

test("PA2: AC-3 — canonical form '- pixel_gate_complete: true' → true", () => {
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: true"), true);
});

test("PA3: AC-3 — 'pixel_gate_complete: true' (no bullet) → true", () => {
  assert.equal(parsePixelGateAttestation("pixel_gate_complete: true"), true);
});

test("PA4: AC-3 — case-insensitive value: 'TRUE', 'True', 'TRUE  ' → true", () => {
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: TRUE"), true);
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: True"), true);
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: TRUE  "), true);
});

test("PA5: AC-3 — bold decoration '**pixel_gate_complete:** true' → true", () => {
  assert.equal(parsePixelGateAttestation("- **pixel_gate_complete:** true"), true);
});

test("PA6: AC-3 — '* pixel_gate_complete: true' (asterisk bullet) → true", () => {
  assert.equal(parsePixelGateAttestation("* pixel_gate_complete: true"), true);
});

test("PA7: AC-3 — value 'false' → false (only exact 'true' satisfies)", () => {
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: false"), false);
});

test("PA8: AC-3 — absent line → false; non-'true' values → false", () => {
  assert.equal(parsePixelGateAttestation("- baseline: sha256:abc\n- diff-metric: 0"), false);
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: yes"), false);
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: 1"), false);
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: done"), false);
  assert.equal(parsePixelGateAttestation("- pixel_gate_complete: "), false);
});

test("PR1: AC-10 — pixelGateComplete:true when line present in surface body", () => {
  const content = `## Region Diff
| surface | result |
|---|---|
| surface1 | pass |

### surface1
- baseline: sha256:abc
- diff-metric: 0.002
- pixel_gate_complete: true
`;
  const rows = parseVisualProvenanceRows(content);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].surfaceId, "surface1");
  assert.equal(rows[0].pixelGateComplete, true);
});

test("PR2: AC-10 — pixelGateComplete:false when line absent", () => {
  const content = `## Region Diff
| surface | result |
|---|---|
| surface1 | pass |

### surface1
- baseline: sha256:abc
- diff-metric: 0.002
`;
  const rows = parseVisualProvenanceRows(content);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].pixelGateComplete, false);
});

test("PR3: AC-4 — carry-forward row has isCarryForward:true AND pixelGateComplete respected", () => {
  const content = `## Region Diff
| surface | result |
|---|---|
| surface1 | pass |

### surface1
pass (carried forward — git diff confirms source untouched)
`;
  const rows = parseVisualProvenanceRows(content);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].isCarryForward, true);
  assert.equal(rows[0].pixelGateComplete, false);
});

test("PR4: AC-5 — B1-fallback row has isFallback:true AND pixelGateComplete detected", () => {
  const content = `## Region Diff
| surface | result |
|---|---|
| surface1 | pass |

### surface1
- baseline: sha256:abc
B1 tool unavailable — LLM fallback
- pixel_gate_complete: true
`;
  const rows = parseVisualProvenanceRows(content);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].isFallback, true);
  assert.equal(rows[0].pixelGateComplete, true);
});

test("CK1: AC-8 — legacy pre-provenance report (no baseline:) → gate dormant (ok:true)", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", legacyReport("surface1"));
  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, true, "legacy report (no baseline:) must not trigger the attestation gate");
  assert.deepEqual(result.offendingByTaskId, {});
});

test("CK2: AC-2 — report with baseline: but missing pixel_gate_complete: → ok:false, offense emitted", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", reportMissingAttestation("checkout-panel"));
  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, false, "missing attestation must cause gate failure");
  const offenses = result.offendingByTaskId["T01"];
  assert.ok(Array.isArray(offenses) && offenses.length > 0, "offenses must be non-empty");
  assert.ok(
    offenses.some((o) => o.includes("checkout-panel")),
    `offense must name the offending surface: ${JSON.stringify(offenses)}`,
  );
});

test("CK3: AC-2 happy path — report with baseline: AND pixel_gate_complete: true → ok:true", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", happyPathReport("surface1"));
  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, true, "complete report must pass the attestation gate");
  assert.deepEqual(result.offendingByTaskId, {});
});

test("CK4: AC-4 — carry-forward surface without attestation → exempt (gate passes)", () => {
  const ws = tmpWs();
  const report = `# Visual report

## Region Diff
| surface | result |
|---|---|
| main-panel | pass |
| legacy-widget | pass |

### main-panel
- baseline: sha256:abc123
- diff-metric: 0.001
- pixel_gate_complete: true

### legacy-widget
pass (carried forward — git diff confirms source untouched)
`;
  writeVisualReport(ws, "T01", report);
  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, true, "carry-forward surface without attestation must be exempt (AC-4)");
  assert.deepEqual(result.offendingByTaskId, {});
});

test("CK5: AC-5 — B1-LLM-fallback surface WITHOUT pixel_gate_complete: true → gate FAILS (NOT exempt)", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", b1FallbackReportWithoutAttestation("hero-banner"));
  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, false, "B1-fallback surface without attestation must FAIL (NOT exempt — AC-5)");
  const offenses = result.offendingByTaskId["T01"];
  assert.ok(
    offenses.some((o) => o.includes("hero-banner")),
    `B1-fallback offense must name the surface: ${JSON.stringify(offenses)}`,
  );
});

test("CK6: AC-5 — B1-LLM-fallback surface WITH pixel_gate_complete: true → gate PASSES", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", b1FallbackReportWithAttestation("hero-banner"));
  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, true, "B1-fallback surface with attestation must pass (AC-5)");
  assert.deepEqual(result.offendingByTaskId, {});
});

test("CK7: AC-7 — no design file / no-design workspace: gate unreachable by placement", () => {
  const ws = tmpWs();
  const armCheck = hasDesignModeRequiringVisual(ws, "some-feature");
  assert.equal(armCheck.required, false, "missing design file must not arm the gate (AC-7)");

  writeDesign(ws, "infra-feature", "# design\n\nmode: no-design\n");
  const armCheck2 = hasDesignModeRequiringVisual(ws, "infra-feature");
  assert.equal(armCheck2.required, false, "mode:no-design must not arm the gate (AC-7)");

  const result = checkPixelGateAttestation(ws, ["T01"]);
  assert.equal(result.ok, true, "helper is dormant when no visual report exists");
});

test("CK8: AC-2 — multiple task ids, partial failure → offendingByTaskId contains only failing ids", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", happyPathReport("surface1"));
  writeVisualReport(ws, "T02", reportMissingAttestation("surface2"));
  const result = checkPixelGateAttestation(ws, ["T01", "T02"]);
  assert.equal(result.ok, false);
  assert.ok(!("T01" in result.offendingByTaskId), "T01 must not appear in offenses");
  assert.ok("T02" in result.offendingByTaskId, "T02 must appear in offenses");
});

test("CK9: AC-2 — missing visual report file → skipped (dormant, not blocked)", () => {
  const ws = tmpWs();
  const result = checkPixelGateAttestation(ws, ["T99"]);
  assert.equal(result.ok, true, "absent visual report must be skipped (not an offense)");
});

test("CK10: robustness — unreadable path → never throws, returns ok:true", () => {
  assert.doesNotThrow(() => checkPixelGateAttestation("/nonexistent/path/xyz", ["T01"]));
  const result = checkPixelGateAttestation("/nonexistent/path/xyz", ["T01"]);
  assert.equal(result.ok, true, "unreadable path must return dormant");
});

test("AC-1: placeholder diff-metric 'N/A' on armed surface → checkVisualProvenance rejects", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", reportWithPlaceholderMetric("N/A", "hero"));
  const result = checkVisualProvenance(ws, ["T01"]);
  assert.equal(result.ok, false, "N/A diff-metric must be rejected by provenance gate (AC-1)");
  const offenses = result.offendingByTaskId["T01"];
  assert.ok(
    offenses.some((o) => o.includes("hero") && o.includes("invalid diff-metric value")),
    `expected offense naming 'hero' + 'invalid diff-metric value': ${JSON.stringify(offenses)}`,
  );
});

test("AC-1: placeholder diff-metric 'dimensionsMatch=false' → checkVisualProvenance rejects", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", reportWithPlaceholderMetric("dimensionsMatch=false", "surface1"));
  const result = checkVisualProvenance(ws, ["T01"]);
  assert.equal(result.ok, false, "dimensionsMatch=false diff-metric must be rejected (AC-1/AC-6)");
  const offenses = result.offendingByTaskId["T01"];
  assert.ok(
    offenses.some((o) => o.includes("invalid diff-metric value")),
    `expected 'invalid diff-metric value' offense: ${JSON.stringify(offenses)}`,
  );
});

test("AC-1: non-placeholder diff-metric '0 px' on armed surface → checkVisualProvenance passes", () => {
  const ws = tmpWs();
  writeVisualReport(ws, "T01", reportWithPlaceholderMetric("0 px", "surface1"));
  const result = checkVisualProvenance(ws, ["T01"]);
  assert.equal(result.ok, true, "real diff-metric '0 px' must pass provenance gate");
});

test("AC-5: B1-fallback token as diff-metric → provenance gate passes (NOT a placeholder)", () => {
  const ws = tmpWs();
  const report = `# Visual report

## Region Diff
| surface | result |
|---|---|
| surface1 | pass |

### surface1
- baseline: sha256:abc123
B1 tool unavailable — LLM fallback
- diff-metric: B1 tool unavailable — LLM fallback
- pixel_gate_complete: true
`;
  writeVisualReport(ws, "T01", report);
  const result = checkVisualProvenance(ws, ["T01"]);
  assert.equal(result.ok, true, "B1-fallback token as diff-metric must NOT be rejected (AC-5)");
});

const DIST_INDEX = fs.readFileSync(
  path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "tools", "handoff-orchestrator.js"),
  "utf-8",
);
const DIST_REGISTRY = fs.readFileSync(
  path.join(path.dirname(new URL(import.meta.url).pathname), "..", "dist", "gates", "registry.js"),
  "utf-8",
);

test("E1: AC-9 — verbatim PIXEL_GATE_ATTESTATION_MISSING error prefix in dist/index.js", () => {
  assert.ok(
    DIST_INDEX.includes("⛔ PIXEL_GATE_ATTESTATION_MISSING:"),
    "PIXEL_GATE_ATTESTATION_MISSING error prefix must appear verbatim in dist/index.js",
  );
});

test("E2: AC-9 — PIXEL_GATE_ATTESTATION_MISSING message names the required fix line", () => {
  assert.ok(
    DIST_REGISTRY.includes("'- pixel_gate_complete: true'"),
    "error message must include the exact fix line '- pixel_gate_complete: true' (AC-9)",
  );
});

test("E3: AC-9 — PIXEL_GATE_ATTESTATION_MISSING message mentions carry-forward exemption", () => {
  assert.ok(
    DIST_REGISTRY.includes("Carry-forward"),
    "error message must mention carry-forward exemption (AC-9)",
  );
  assert.ok(
    DIST_REGISTRY.includes("surfaces are exempt"),
    "error message must include 'surfaces are exempt' (AC-9)",
  );
});

test("AC-9: package.json version field is valid semver >= historical floor 3.42.0", () => {
  const pkgPath = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/, `package.json version must be valid semver, got "${pkg.version}"`);

  const FLOOR = [3, 42, 0];
  const tuple = pkg.version.split(".").map(Number);
  const meetsFloor =
    tuple[0] > FLOOR[0] ||
    (tuple[0] === FLOOR[0] && tuple[1] > FLOOR[1]) ||
    (tuple[0] === FLOOR[0] && tuple[1] === FLOOR[1] && tuple[2] >= FLOOR[2]);
  assert.ok(
    meetsFloor,
    `package.json version ${pkg.version} must be numerically >= historical floor 3.42.0`,
  );
});

test("AC-9: index.ts Server() literal matches package.json version (dynamic cross-file coherence)", () => {
  const pkgPath = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  const srcIndex = fs.readFileSync(
    path.join(path.dirname(new URL(import.meta.url).pathname), "..", "index.ts"),
    "utf-8",
  );
  const match = srcIndex.match(/Server\(\s*\{[^}]*version:\s*["']([^"']+)["']/s);
  assert.ok(match, "index.ts must contain a Server({ ..., version: \"...\" }) literal");
  assert.equal(
    match[1],
    pkg.version,
    `Server() version literal ("${match[1]}") must equal package.json version ("${pkg.version}")`,
  );
});

test("security: isPlaceholderDiffMetric — oversized string does not throw", () => {
  const oversized = "x".repeat(100000);
  assert.doesNotThrow(() => isPlaceholderDiffMetric(oversized));
  assert.equal(isPlaceholderDiffMetric(oversized), false, "oversized real-looking value must not be a placeholder");
});

test("security: parsePixelGateAttestation — malformed/oversized content does not throw", () => {
  const oversized = "- pixel_gate_complete: true\n".repeat(10000);
  assert.doesNotThrow(() => parsePixelGateAttestation(oversized));
  assert.doesNotThrow(() => parsePixelGateAttestation("####### ## #### malformed"));
  assert.doesNotThrow(() => parsePixelGateAttestation("\x00\x01\x02"));
});

test("security: checkPixelGateAttestation — path traversal attempt returns dormant", () => {
  const ws = tmpWs();
  const result = checkPixelGateAttestation(ws, ["../../../etc/passwd"]);
  assert.equal(result.ok, true, "path traversal attempt must return dormant");
  assert.doesNotThrow(() => checkPixelGateAttestation(ws, ["feat; rm -rf /"]));
});

test("security: isPlaceholderDiffMetric — whitespace-only string → true (normalizes to empty)", () => {
  assert.equal(isPlaceholderDiffMetric("   "), true, "whitespace-only must normalize to '' and be a placeholder");
  assert.equal(isPlaceholderDiffMetric("\t\n"), true, "tab+newline must normalize to '' and be a placeholder");
});
