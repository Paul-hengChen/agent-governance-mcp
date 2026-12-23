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

export const blockLines = (inner) =>
  inner
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l !== "");

export function outsideBlocks(text) {
  let out = "";
  let at = 0;
  for (const b of blocksOf(text)) {
    out += text.slice(at, b.start);
    at = b.end;
  }
  return out + text.slice(at);
}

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

export function tempRoot(prefix) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  fs.mkdirSync(path.join(root, "docs", "discussions"), { recursive: true });
  return { root, map: path.join(root, "docs", "agent-map.md") };
}

export function installRecords(root) {
  fs.cpSync(FIXTURE_DISCUSSIONS, path.join(root, "docs", "discussions"), { recursive: true });
}

function run(script, map, root) {
  return spawnSync(process.execPath, [script, "--map", map, "--root", root], { cwd: root, encoding: "utf8" });
}
export const runGenerator = (map, root) => run(GENERATOR, map, root);
export const runChecker = (map, root) => run(CHECKER, map, root);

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
