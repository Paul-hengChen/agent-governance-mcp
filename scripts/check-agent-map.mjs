#!/usr/bin/env node
// Coded by @sr-engineer
// Checker for the agent architecture map (ticket E558, rulings R4, R6, R8, R11, R12).
// Usage: node scripts/check-agent-map.mjs [--map <file>] [--root <dir>]   (npm run check:agent-map)
//
// Exit 1, one stderr line per problem, when:
//   - a generated block is missing, unclosed, repeated, unknown, or differs from the generator's output;
//   - outside the generated blocks, a backticked `path:N` / `path:N-M` / `path:N,M` citation names a
//     file under --root that does not exist or a line past its end;
//   - a line under the rulings index heading does not end with `— docs/discussions/<file>.md <id>`,
//     its id is the dash, the record does not exist, or the record's rulings table has no row with that id;
//   - the map exceeds 102,400 bytes.
// Exit 0 when none applies; exit 2 on bad arguments or an unloadable dist/. Registries come from the
// dist/ next to this script (via scripts/agent-map.mjs), whatever --root is.

import * as fs from "node:fs";
import * as path from "node:path";
import { BLOCK_NAMES, findBlocks, generatedLines, parseArgs } from "./agent-map.mjs";

const SIZE_CAP = 102400;
const TAG = "check:agent-map —";

/** The non-blank lines of a block's inner text, trailing whitespace trimmed. */
const blockLines = (inner) =>
  inner
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l !== "");

const sameLines = (a, b) => a.length === b.length && a.every((l, i) => l === b[i]);

function checkBlocks(text, expected, problems) {
  const blocks = findBlocks(text);
  const seen = new Set();
  for (const b of blocks) {
    if (!BLOCK_NAMES.includes(b.name)) {
      problems.push(`unknown generated block "${b.name}"; remove its markers (known blocks: ${BLOCK_NAMES.join(", ")})`);
      continue;
    }
    if (b.unclosed) {
      problems.push(`generated block "${b.name}" has no closing marker; add <!-- /agent-map:generated -->, then run npm run agent-map`);
      continue;
    }
    if (seen.has(b.name)) {
      problems.push(`generated block "${b.name}" appears more than once; keep one marker pair, then run npm run agent-map`);
      continue;
    }
    seen.add(b.name);
    if (!sameLines(blockLines(text.slice(b.innerStart, b.innerEnd)), expected[b.name])) {
      problems.push(`generated block "${b.name}" is stale (differs from the registries); run npm run agent-map`);
    }
  }
  for (const name of BLOCK_NAMES) {
    if (!seen.has(name) && !blocks.some((b) => b.name === name)) {
      problems.push(
        `generated block "${name}" is missing; add <!-- agent-map:generated:${name} --> and <!-- /agent-map:generated -->, then run npm run agent-map`,
      );
    }
  }
}

/** The text with every closed block's inner text removed: citations and the index are read only outside blocks. */
function outsideBlocks(text) {
  let out = "";
  let at = 0;
  for (const b of findBlocks(text)) {
    if (b.unclosed) continue;
    out += text.slice(at, b.innerStart);
    at = b.innerEnd;
  }
  return out + text.slice(at);
}

const lineCount = (content) => {
  if (content === "") return 0;
  const n = content.split("\n").length;
  return content.endsWith("\n") ? n - 1 : n;
};

const CITATION_RE = /`([A-Za-z0-9_./-]+):(\d+(?:-\d+|(?:,\d+)+)?)`/g;

function checkCitations(text, root, problems) {
  const counts = new Map();
  CITATION_RE.lastIndex = 0;
  let m;
  while ((m = CITATION_RE.exec(text)) !== null) {
    const [, rel, spec] = m;
    const citation = `${rel}:${spec}`;
    const abs = path.resolve(root, rel);
    const fromRoot = path.relative(root, abs);
    if (fromRoot.startsWith("..") || path.isAbsolute(fromRoot)) {
      problems.push(`citation \`${citation}\` points outside the root; cite a path inside the repository`);
      continue;
    }
    let stat = null;
    try {
      stat = fs.statSync(abs);
    } catch {
      stat = null;
    }
    if (stat === null || !stat.isFile()) {
      problems.push(`citation \`${citation}\` names a file that does not exist; fix or remove the citation`);
      continue;
    }
    if (!counts.has(abs)) counts.set(abs, lineCount(fs.readFileSync(abs, "utf8")));
    const lines = counts.get(abs);
    const nums = spec.split(/[-,]/).map(Number);
    if (spec.includes("-") && nums[1] < nums[0]) {
      problems.push(`citation \`${citation}\` has a range that ends before it starts; fix the citation`);
      continue;
    }
    const bad = nums.find((n) => n < 1 || n > lines);
    if (bad !== undefined) {
      problems.push(
        `citation \`${citation}\` cites line ${bad}, past the end of ${rel} (${lines} lines); fix or remove the citation`,
      );
    }
  }
}

/** Splits a markdown table row into trimmed cells, keeping escaped `\|` inside a cell. */
function rowCells(row) {
  const body = row.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  return body.split(/(?<!\\)\|/).map((c) => c.trim());
}

/** The first cells of the data rows of the record's rulings table, or null when it has none. */
function rulingIds(recordText) {
  const lines = recordText.split("\n");
  const start = lines.findIndex((l) => /^##\s+Rulings\s*$/i.test(l.trim()));
  if (start < 0) return null;
  const ids = new Set();
  let row = 0;
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,6}\s/.test(line)) break;
    if (!line.trim().startsWith("|")) continue;
    row++;
    const first = rowCells(line)[0];
    if (row === 1 || /^:?-{3,}:?$/.test(first)) continue;
    ids.add(first);
  }
  return ids;
}

const INDEX_LINE_RE = /— (docs\/discussions\/([^\s/]+\.md)) (\S+)\s*$/;

function checkRulingsIndex(text, root, problems) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => /^##\s+rulings index\s*$/i.test(l.trim()));
  if (start < 0) return;
  const records = new Map();
  for (const raw of lines.slice(start + 1)) {
    if (/^#{1,6}\s/.test(raw)) break;
    const line = raw.trim();
    if (line === "") continue;
    const m = line.match(INDEX_LINE_RE);
    if (!m) {
      problems.push(`rulings index line "${line}" does not end with — docs/discussions/<file>.md <id>; fix the line`);
      continue;
    }
    const [, rel, file, id] = m;
    const cite = `${rel} ${id}`;
    if (id === "—") {
      problems.push(`rulings index line cites ${cite}: the id — is ambiguous; cite a ruling id`);
      continue;
    }
    const abs = path.join(root, "docs", "discussions", file);
    if (!records.has(abs)) {
      records.set(abs, fs.existsSync(abs) && fs.statSync(abs).isFile() ? rulingIds(fs.readFileSync(abs, "utf8")) : undefined);
    }
    const ids = records.get(abs);
    if (ids === undefined) {
      problems.push(`rulings index line cites ${cite}: the record does not exist; fix the line`);
    } else if (ids === null || !ids.has(id)) {
      problems.push(`rulings index line cites ${cite}: the record's ## Rulings table has no row ${id}; fix the line`);
    }
  }
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2), "check-agent-map.mjs");
  } catch (err) {
    console.error(`${TAG} ${err.message}`);
    process.exit(2);
  }
  let expected;
  try {
    expected = await generatedLines();
  } catch (err) {
    console.error(`${TAG} ${err.message}`);
    process.exit(2);
  }
  if (!fs.existsSync(args.map)) {
    console.error(`${TAG} ${args.map} does not exist; run npm run agent-map`);
    process.exit(1);
  }
  const buf = fs.readFileSync(args.map);
  const text = buf.toString("utf8");
  const problems = [];
  checkBlocks(text, expected, problems);
  const outside = outsideBlocks(text);
  checkCitations(outside, args.root, problems);
  checkRulingsIndex(outside, args.root, problems);
  if (buf.length > SIZE_CAP) {
    problems.push(`the map is ${buf.length} bytes, over the 102,400-byte cap (${SIZE_CAP}); shorten the hand-written parts`);
  }
  for (const p of problems) console.error(`${TAG} ${p}`);
  process.exit(problems.length > 0 ? 1 : 0);
}

await main();
