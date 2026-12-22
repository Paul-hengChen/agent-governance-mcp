#!/usr/bin/env node
import { computeFeatureRollup, renderRollupReport } from "../dist/tools/feature-rollup.js";
import { laneRegistryList } from "../dist/tools/lane-registry.js";

const featureId = process.argv[2];
if (!featureId) {
  console.error("Usage: node scripts/feature-rollup.mjs <feature-id> [repo-root]");
  process.exit(1);
}

const repoRoot = process.argv[3] ?? process.cwd();

const report = computeFeatureRollup(featureId, { repoRoot, laneListProvider: laneRegistryList });
console.log(renderRollupReport(report));
