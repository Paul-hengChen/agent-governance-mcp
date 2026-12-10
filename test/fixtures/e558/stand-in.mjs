// Coded by @qa-engineer
// Shared helpers for the E558 scenario tests: build a stand-in map in a temp directory and run the two scripts
// on it with --map and --root (tests never read docs/agent-map.md). Expected block contents come from the dist/
// registries, so an ordinary code edit moves the expectation; the line formats are pinned in
// qa_reports/tests_e558-agent-map-skeleton.md (Open Interface Details).

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const GENERATOR = path.join(REPO_ROOT, "scripts", "agent-map.mjs");
export const CHECKER = path.join(REPO_ROOT, "scripts", "check-agent-map.mjs");
export const FIXTURE_DISCUSSIONS = path.join(REPO_ROOT, "test", "fixtures", "e558", "discussions");

export const BLOCK_NAMES = ["tools", "prompts", "gates", "pipeline", "composition"];
export const open = (name) => `<!-- agent-map:generated:${name} -->`;
export const CLOSE = "<!-- /agent-map:generated -->";

const dist = (rel) => import(pathToFileURL(path.join(REPO_ROOT, "dist", rel)).href);

/**
 * The lines each generated block must hold, in order, from the dist/ registries. Formats:
 * tools `- <name>`; prompts `- <id> — <skill file> — tw_switch_role: yes|no`; gates `- <code> — <producer> — <arm>`;
 * pipeline `- <step> — <code>, …`; composition `- constitution chain=<b> design=<b>: <fragment>, …` (ff, ft, tf, tt),
 * then per SKILL_SEGMENTS skill `- <skill> host=claude-code: …` and `- <skill> host=other: …`.
 */
export async function expectedBlocks() {
  const { TOOL_REGISTRY, PROMPT_REGISTRY } = await dist("tools/registry.js");
  const { ROLE_SKILL_MAP } = await dist("tools/role.js");
  const { GATE_REGISTRY } = await dist("gates/registry.js");
  const { UPDATE_STATE_GATE_PIPELINE } = await dist("tools/handoff-orchestrator.js");
  const { CONSTITUTION_SEGMENTS, includeSegment } = await dist("prompts/constitution-manifest.js");
  const { SKILL_SEGMENTS, includeSkillSegment, hostCapabilitiesFor } = await dist("prompts/skill-manifest.js");

  if (ROLE_SKILL_MAP === null || typeof ROLE_SKILL_MAP !== "object") {
    throw new Error("dist/tools/role.js does not export ROLE_SKILL_MAP (E558 adds `export` before it)");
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
    for (const [label, host] of [["claude-code", "claude-code"], ["other", undefined]]) {
      const caps = hostCapabilitiesFor(host);
      const files = segments.filter((s) => includeSkillSegment(s.tag, caps)).map((s) => s.file);
      composition.push(`- ${skill} host=${label}: ${files.join(", ")}`);
    }
  }

  return {
    tools: TOOL_REGISTRY.map((t) => `- ${t.name}`),
    prompts: PROMPT_REGISTRY.map(
      (p) => `- ${p.name} — ${p.skillFile} — tw_switch_role: ${loadable.has(p.skillFile) ? "yes" : "no"}`,
    ),
    gates: GATE_REGISTRY.map((g) => `- ${g.errorCode} — ${g.producer} — ${g.armCondition}`),
    pipeline: UPDATE_STATE_GATE_PIPELINE.map((s) => `- ${s.name} — ${s.codes.join(", ")}`),
    composition,
  };
}

/** Extracts every generated block: [{ name, inner, start, end }] where inner is the text between the markers. */
export function blocksOf(text) {
  const re = /<!-- agent-map:generated:([a-z]+) -->([\s\S]*?)<!-- \/agent-map:generated -->/g;
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    const innerStart = m.index + open(m[1]).length;
    out.push({ name: m[1], inner: m[2], start: innerStart, end: innerStart + m[2].length });
  }
  return out;
}

/** The non-blank lines of a block's inner text, trailing whitespace trimmed. */
export const blockLines = (inner) =>
  inner
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l !== "");

/** The text with every generated block's inner text removed: what the generator must leave byte-identical. */
export function outsideBlocks(text) {
  let out = "";
  let at = 0;
  for (const b of blocksOf(text)) {
    out += text.slice(at, b.start);
    at = b.end;
  }
  return out + text.slice(at);
}

/**
 * A stand-in map: hand-written text around five marker pairs holding `stale` text, then a `## Notes` section
 * (where `notes` goes) and a `## Rulings index` heading last, followed by `rulings` lines.
 */
export function standInMap({ notes = "", rulings = [] } = {}) {
  const parts = [
    "# Agent map (stand-in)\n",
    "\nHand-written intro: this text belongs to the author, not the generator.\n",
  ];
  for (const name of BLOCK_NAMES) {
    parts.push(`\n## Generated ${name}\n\nHand-written lead-in for ${name}.\n\n${open(name)}\nstale ${name} entry\n${CLOSE}\n`);
  }
  parts.push(`\n## Notes\n\nHand-written notes.\n${notes}`);
  parts.push(`\n## Rulings index\n\n${rulings.map((l) => `${l}\n`).join("")}`);
  return parts.join("");
}

/** A fresh temp directory used as --root; the map is written at <root>/docs/agent-map.md. */
export function tempRoot(prefix) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(root, "docs", "discussions"), { recursive: true });
  return { root, map: path.join(root, "docs", "agent-map.md") };
}

/** Copies the stand-in discussion records into <root>/docs/discussions/. */
export function installRecords(root) {
  fs.cpSync(FIXTURE_DISCUSSIONS, path.join(root, "docs", "discussions"), { recursive: true });
}

/** Runs a script with --map and --root, from cwd = root (never the repository), so neither default is used. */
function run(script, map, root) {
  return spawnSync(process.execPath, [script, "--map", map, "--root", root], { cwd: root, encoding: "utf8" });
}
export const runGenerator = (map, root) => run(GENERATOR, map, root);
export const runChecker = (map, root) => run(CHECKER, map, root);

/** Byte-exact: pads `text` with hand-written filler inside its `## Notes` section to exactly `size` bytes. */
export function padToBytes(text, size) {
  const anchor = "Hand-written notes.\n";
  const i = text.indexOf(anchor);
  if (i < 0) throw new Error("stand-in map has no Notes anchor");
  const missing = size - Buffer.byteLength(text, "utf8");
  if (missing < 1) throw new Error(`map is already ${Buffer.byteLength(text, "utf8")} bytes, cannot pad to ${size}`);
  let filler = "";
  while (filler.length < missing) {
    const room = missing - filler.length;
    filler += room > 80 ? "x".repeat(79) + "\n" : "x".repeat(room - 1) + "\n";
  }
  const at = i + anchor.length;
  return text.slice(0, at) + filler + text.slice(at);
}
