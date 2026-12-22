#!/usr/bin/env node
import { readFileSync } from "node:fs";
import * as path from "node:path";
import { resolveCurrentLanePaths, resolveFlatLanePaths } from "../dist/tools/lane-paths.js";

function fail(message) {
  console.error(`summarize-metrics: ${message}`);
  process.exit(1);
}

function readMetrics(file) {
  try {
    return { text: readFileSync(file, "utf-8") };
  } catch (err) {
    if (err && err.code === "ENOENT") return { missing: true };
    fail(`cannot read ${file} (${err && err.code ? err.code : String(err)}).`);
  }
}

let target;
let text;
if (process.argv[2] !== undefined) {
  target = process.argv[2];
  const read = readMetrics(target);
  if (read.missing) fail(`no metrics file at ${target}.`);
  text = read.text;
} else {
  const cwd = process.cwd();
  const shown = (p) => path.relative(cwd, p) || p;
  const lanePath = shown(resolveCurrentLanePaths(cwd).metricsPath);
  const flatPath = shown(resolveFlatLanePaths(cwd).metricsPath);
  target = lanePath;
  let read = readMetrics(lanePath);
  if (read.missing) {
    read = readMetrics(flatPath);
    if (!read.missing) {
      target = flatPath;
      console.error(`summarize-metrics: ${lanePath} not found; reading legacy flat ${flatPath}.`);
    }
  }
  if (read.missing) {
    fail(
      `no metrics file found (tried ${lanePath}, ${flatPath}). Pass a path explicitly ` +
        "(node scripts/summarize-metrics.mjs <path-to-metrics.jsonl>), or use tw_gate_stats for cross-lane totals.",
    );
  }
  text = read.text;
}

const records = [];
let malformed = 0;
for (const line of text.split("\n")) {
  if (line.trim() === "") continue;
  try {
    const parsed = JSON.parse(line);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      malformed++;
      continue;
    }
    records.push(parsed);
  } catch {
    malformed++;
  }
}

if (records.length === 0) {
  console.log(`summarize-metrics — no metrics yet (${target} has no valid records).`);
  if (malformed > 0) {
    console.log(`note: skipped ${malformed} malformed line(s).`);
  }
  process.exit(0);
}

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

console.table(
  records.map((r) => ({
    feature: String(r.feature ?? "(unknown)"),
    tickets: num(r.tickets),
    review_rounds: num(r.review_rounds),
    hops: num(r.hops),
    one_pass: r.one_pass === true,
    version: ("version" in r ? r.version : r.released_version) ?? null,
  })),
);

console.log(
  "legend — review_rounds counts REWORK only (CHANGES_REQUESTED); " +
    "a first-pass-approved round reads 0 by design. one_pass = zero rework.",
);

const total = records.length;
const onePassCount = records.filter((r) => r.one_pass === true).length;
const mean = (field) => (records.reduce((sum, r) => sum + num(r[field]), 0) / total).toFixed(2);

console.log(
  `aggregate — features: ${total}, one-pass rate: ${((onePassCount / total) * 100).toFixed(1)}% ` +
    `(${onePassCount}/${total}), mean rounds: review ${mean("review_rounds")}, ` +
    `mean hops: ${mean("hops")}`,
);

if (malformed > 0) {
  console.log(`note: skipped ${malformed} malformed line(s).`);
}
