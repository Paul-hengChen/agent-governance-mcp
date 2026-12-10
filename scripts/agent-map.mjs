#!/usr/bin/env node
// Coded by @sr-engineer
// Generator for the agent architecture map (ticket E558, rulings R11, R13).
// Usage: node scripts/agent-map.mjs [--map <file>] [--root <dir>]   (npm run agent-map)
//
// Rewrites only the text between `<!-- agent-map:generated:<name> -->` and the next
// `<!-- /agent-map:generated -->` for the five blocks tools, prompts, gates, pipeline and
// composition, from the compiled registries in the dist/ next to this script (whatever --root
// is). Blocks hold names and order, never line numbers. A missing map is created with a title,
// the five blocks and one empty heading per hand-written part. Exit 0 after writing, 2 on bad
// arguments or an unloadable dist/. scripts/check-agent-map.mjs imports the block builder from
// here, so the generator and the checker can never disagree on a block's text.

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_REPO = path.resolve(SCRIPT_DIR, "..");
const DIST = path.join(SCRIPT_REPO, "dist");

export const BLOCK_NAMES = ["tools", "prompts", "gates", "pipeline", "composition"];
export const openMarker = (name) => `<!-- agent-map:generated:${name} -->`;
export const CLOSE_MARKER = "<!-- /agent-map:generated -->";
const OPEN_RE = /<!-- agent-map:generated:([A-Za-z0-9_-]+) -->/g;

/** Parses `--map <file>` and `--root <dir>`; throws on anything else. */
export function parseArgs(argv, tool) {
  let map = null;
  let root = SCRIPT_REPO;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag !== "--map" && flag !== "--root") {
      throw new Error(`unknown argument ${JSON.stringify(flag)}; usage: node scripts/${tool} [--map <file>] [--root <dir>]`);
    }
    const value = argv[i + 1];
    if (value === undefined || value === "" || value.startsWith("--")) {
      throw new Error(`${flag} needs a value; usage: node scripts/${tool} [--map <file>] [--root <dir>]`);
    }
    i++;
    if (flag === "--map") map = path.resolve(value);
    else root = path.resolve(value);
  }
  return { root, map: map ?? path.join(root, "docs", "agent-map.md") };
}

const distModule = (rel) => {
  const file = path.join(DIST, rel);
  if (!fs.existsSync(file)) {
    throw new Error(`${path.relative(SCRIPT_REPO, file)} not found; run npm run build first`);
  }
  return import(pathToFileURL(file).href);
};

/** The lines of each generated block, in registry order, from the dist/ registries. */
export async function generatedLines() {
  const { TOOL_REGISTRY, PROMPT_REGISTRY } = await distModule("tools/registry.js");
  const { ROLE_SKILL_MAP } = await distModule("tools/role.js");
  const { GATE_REGISTRY } = await distModule("gates/registry.js");
  const { UPDATE_STATE_GATE_PIPELINE } = await distModule("tools/handoff-orchestrator.js");
  const { CONSTITUTION_SEGMENTS, includeSegment } = await distModule("prompts/constitution-manifest.js");
  const { SKILL_SEGMENTS, includeSkillSegment, hostCapabilitiesFor } = await distModule("prompts/skill-manifest.js");

  if (ROLE_SKILL_MAP === null || typeof ROLE_SKILL_MAP !== "object") {
    throw new Error("dist/tools/role.js does not export ROLE_SKILL_MAP; run npm run build");
  }
  const loadable = new Set(Object.values(ROLE_SKILL_MAP));

  const composition = [];
  for (const chain of [false, true]) {
    for (const design of [false, true]) {
      const files = CONSTITUTION_SEGMENTS.filter((s) => includeSegment(s.tag, { chain, design })).map((s) => s.file);
      composition.push(`- constitution chain=${chain} design=${design}: ${files.join(", ")}`);
    }
  }
  for (const [skill, segments] of Object.entries(SKILL_SEGMENTS)) {
    // "other" is every host but claude-code: hostCapabilitiesFor gives them all the lean profile.
    for (const [label, host] of [["claude-code", "claude-code"], ["other", undefined]]) {
      const caps = hostCapabilitiesFor(host);
      const files = segments.filter((s) => includeSkillSegment(s.tag, caps)).map((s) => s.file);
      composition.push(`- ${skill} host=${label}: ${files.join(", ")}`);
    }
  }

  const oneLine = (s) => String(s).replace(/\s+/g, " ").trim();
  return {
    tools: TOOL_REGISTRY.map((t) => `- ${oneLine(t.name)}`),
    prompts: PROMPT_REGISTRY.map(
      (p) => `- ${oneLine(p.name)} — ${oneLine(p.skillFile)} — tw_switch_role: ${loadable.has(p.skillFile) ? "yes" : "no"}`,
    ),
    gates: GATE_REGISTRY.map((g) => `- ${oneLine(g.errorCode)} — ${oneLine(g.producer)} — ${oneLine(g.armCondition)}`),
    pipeline: UPDATE_STATE_GATE_PIPELINE.map((s) => `- ${oneLine(s.name)} — ${s.codes.map(oneLine).join(", ")}`),
    composition,
  };
}

/** The inner text of a block: a newline, one line per entry, a newline before the close marker. */
export const renderInner = (lines) => `\n${lines.join("\n")}\n`;

/**
 * Every marker pair in the text, in file order: { name, innerStart, innerEnd } for a closed pair,
 * { name, unclosed: true } for an open marker with no close marker after it.
 */
export function findBlocks(text) {
  const out = [];
  OPEN_RE.lastIndex = 0;
  let m;
  while ((m = OPEN_RE.exec(text)) !== null) {
    const innerStart = m.index + m[0].length;
    const close = text.indexOf(CLOSE_MARKER, innerStart);
    const nextOpen = text.slice(innerStart).search(/<!-- agent-map:generated:[A-Za-z0-9_-]+ -->/);
    if (close < 0 || (nextOpen >= 0 && innerStart + nextOpen < close)) {
      out.push({ name: m[1], unclosed: true });
      continue;
    }
    out.push({ name: m[1], innerStart, innerEnd: close });
    OPEN_RE.lastIndex = close + CLOSE_MARKER.length;
  }
  return out;
}

const HEADINGS = {
  tools: "## Tools",
  prompts: "## Prompts",
  gates: "## Gates",
  pipeline: "## Update-state pipeline",
  composition: "## Prompt composition",
};

const LEADS = {
  tools: "Every `TOOL_REGISTRY` entry, in registry order.",
  prompts: "Every `PROMPT_REGISTRY` entry: prompt id, skill file, and whether `tw_switch_role` can load that skill file.",
  gates: "Every `GATE_REGISTRY` entry: error code, producer, arm condition.",
  pipeline: "The steps of `UPDATE_STATE_GATE_PIPELINE`, in order, each with its error codes.",
  composition:
    "Constitution fragments per flag combination, then coordinator fragments per host profile (`other` is every host but claude-code).",
};

/** The text of a new map: a title, the five generated blocks, and the empty hand-written headings. */
export function newMap(lines) {
  const parts = [
    "# Agent map\n",
    "\nA map of the agc server for agents that discuss a change. The generated blocks come from the compiled " +
      "registries: never edit them by hand, run `npm run agent-map` after a registry change. " +
      "`npm run check:agent-map` checks the blocks, the citations and the rulings index.\n",
  ];
  for (const name of BLOCK_NAMES) {
    parts.push(`\n${HEADINGS[name]}\n\n${LEADS[name]}\n\n${openMarker(name)}${renderInner(lines[name])}${CLOSE_MARKER}\n`);
  }
  for (const heading of [
    "## Artifact genealogy",
    "## Role responsibilities",
    "## Rule enforcement",
    "## Process state machines and invariants",
    "## Rulings index",
  ]) {
    parts.push(`\n${heading}\n`);
  }
  return parts.join("");
}

/** Rewrites the inner text of every known block; returns the new text and the names of absent blocks. */
export function regenerate(text, lines) {
  let out = "";
  let at = 0;
  const seen = new Set();
  for (const b of findBlocks(text)) {
    if (b.unclosed || !Object.hasOwn(lines, b.name)) continue;
    seen.add(b.name);
    out += text.slice(at, b.innerStart) + renderInner(lines[b.name]);
    at = b.innerEnd;
  }
  out += text.slice(at);
  return { text: out, absent: BLOCK_NAMES.filter((n) => !seen.has(n)) };
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2), "agent-map.mjs");
  } catch (err) {
    console.error(`agent-map — ${err.message}`);
    process.exit(2);
  }
  let lines;
  try {
    lines = await generatedLines();
  } catch (err) {
    console.error(`agent-map — ${err.message}`);
    process.exit(2);
  }
  if (!fs.existsSync(args.map)) {
    fs.mkdirSync(path.dirname(args.map), { recursive: true });
    fs.writeFileSync(args.map, newMap(lines));
    console.log(`agent-map — created ${args.map}`);
    return;
  }
  const before = fs.readFileSync(args.map, "utf8");
  const { text, absent } = regenerate(before, lines);
  for (const name of absent) {
    console.error(
      `agent-map — warning: no ${openMarker(name)} … ${CLOSE_MARKER} pair in the map; add the marker pair, then run npm run agent-map`,
    );
  }
  if (text !== before) fs.writeFileSync(args.map, text);
  console.log(`agent-map — ${text === before ? "unchanged" : "updated"} ${args.map}`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
