#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const distPath = path.join(root, "dist", "tools", "transitions.js");
const specPath = path.join(root, "docs", "architecture.md");

let failed = false;
function fail(message) {
  failed = true;
  console.error(`check:transitions-sync — ${message}`);
}

if (!existsSync(distPath)) {
  fail(
    `${path.relative(root, distPath)} not found. Run \`npm run build\` first — ` +
      "this check has no unbuilt-checkout skip: a sync check that can't find " +
      "what it's checking must fail, not pass silently.",
  );
  process.exit(1);
}

let ALLOWED_TRANSITIONS;
try {
  ({ ALLOWED_TRANSITIONS } = await import(pathToFileURL(distPath).href));
} catch (err) {
  fail(`failed to import ${path.relative(root, distPath)}: ${err.message}`);
  process.exit(1);
}

if (!(ALLOWED_TRANSITIONS instanceof Map) || ALLOWED_TRANSITIONS.size === 0) {
  fail(
    `${path.relative(root, distPath)} loaded but ALLOWED_TRANSITIONS is missing, ` +
      "not a Map, or empty. Treating this as a failure, not a vacuous pass.",
  );
  process.exit(1);
}

const sourceTable = new Map();
for (const [key, entries] of ALLOWED_TRANSITIONS.entries()) {
  sourceTable.set(key, entries.map((e) => `(${e.agent}, ${e.status})`).sort());
}

if (!existsSync(specPath)) {
  fail(`mirror spec not found at ${path.relative(root, specPath)}.`);
  process.exit(1);
}

const specSrc = readFileSync(specPath, "utf-8");
const headerMarker = "## ALLOWED_TRANSITIONS Matrix";
const headerRe = /^## ALLOWED_TRANSITIONS Matrix\s*$/m;
const headerMatch = headerRe.exec(specSrc);

if (!headerMatch) {
  fail(
    `could not find a line-exact "${headerMarker}" heading in ${path.relative(root, specPath)}. ` +
      "A table this check cannot locate is a FAILURE, not a pass.",
  );
  process.exit(1);
}

const headerIdx = headerMatch.index;
const nextHeadingIdx = specSrc.indexOf("\n## ", headerIdx + headerMatch[0].length);
const section = nextHeadingIdx === -1 ? specSrc.slice(headerIdx) : specSrc.slice(headerIdx, nextHeadingIdx);

const rowPattern = /^\|\s*([\w-]+)\s*\|\s*([\w-]+)\s*\|\s*(.+?)\s*\|\s*$/gm;
const mirrorTable = new Map();
let dataRowCount = 0;
let m;
while ((m = rowPattern.exec(section)) !== null) {
  const [, prevAgentRaw, prevStatusRaw, cellsRaw] = m;
  if (prevAgentRaw === "prev_agent" || /^-+$/.test(prevAgentRaw)) continue;
  dataRowCount++;
  const key = `${prevAgentRaw}:${prevStatusRaw}`;
  const tuples = [...cellsRaw.matchAll(/\(([\w-]+),\s*(\w+)\)/g)]
    .map(([, agent, status]) => `(${agent}, ${status})`)
    .sort();
  if (mirrorTable.has(key)) {
    fail(`duplicate mirror row for ${key} — the later row silently wins`);
  }
  mirrorTable.set(key, tuples);
}

if (dataRowCount === 0 || mirrorTable.size === 0) {
  fail(
    `found the "${headerMarker}" section but parsed ZERO data rows from it. ` +
      "An empty parse must be a failure, not a vacuous pass (the E50 " +
      "`grep -vxFf` empty-baseline defect class).",
  );
  process.exit(1);
}

const sourceKeys = new Set(sourceTable.keys());
const mirrorKeys = new Set(mirrorTable.keys());

const missingFromMirror = [...sourceKeys].filter((k) => !mirrorKeys.has(k)).sort();
const extraInMirror = [...mirrorKeys].filter((k) => !sourceKeys.has(k)).sort();

const wrongRows = [];
for (const key of sourceKeys) {
  if (!mirrorKeys.has(key)) continue;
  const sourceEntries = sourceTable.get(key).join(" | ");
  const mirrorEntries = mirrorTable.get(key).join(" | ");
  if (sourceEntries !== mirrorEntries) {
    wrongRows.push({ key, sourceEntries, mirrorEntries });
  }
}

if (missingFromMirror.length) {
  fail(
    `${missingFromMirror.length} key(s) in ALLOWED_TRANSITIONS have NO row in the mirror table:\n` +
      missingFromMirror.map((k) => `    - ${k}`).join("\n"),
  );
}
if (extraInMirror.length) {
  fail(
    `${extraInMirror.length} key(s) in the mirror table do not exist in ALLOWED_TRANSITIONS:\n` +
      extraInMirror.map((k) => `    - ${k}`).join("\n"),
  );
}
if (wrongRows.length) {
  fail(
    `${wrongRows.length} key(s) exist on both sides but with a DIFFERENT allowed-entry set:\n` +
      wrongRows
        .map((r) => `    - ${r.key}\n        source: ${r.sourceEntries}\n        mirror: ${r.mirrorEntries}`)
        .join("\n"),
  );
}

if (failed) {
  console.error(
    `\ncheck:transitions-sync — FAILED (${sourceKeys.size} source keys, ${mirrorKeys.size} mirror keys). ` +
      "Re-derive the \"## ALLOWED_TRANSITIONS Matrix\" table in " +
      "docs/architecture.md from tools/transitions.ts before this can pass.",
  );
  process.exit(1);
}

console.log(
  `check:transitions-sync — OK (${sourceKeys.size} keys, exact match between ` +
    "dist/tools/transitions.js and docs/architecture.md)",
);
