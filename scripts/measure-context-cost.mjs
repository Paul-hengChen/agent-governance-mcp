#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONTENT = path.join(ROOT, "content");

function approxTokens(text) {
  return Math.ceil(text.length / 4);
}

const { CONSTITUTION_SEGMENTS, includeSegment } = await import(
  pathToFileURL(path.join(ROOT, "dist", "prompts", "constitution-manifest.js")).href
);
const { stripRationale } = await import(
  pathToFileURL(path.join(ROOT, "dist", "prompts", "build.js")).href
);
const { composeSkill, hostCapabilitiesFor } = await import(
  pathToFileURL(path.join(ROOT, "dist", "prompts", "skill-manifest.js")).href
);

function read(rel) {
  return fs.readFileSync(path.join(CONTENT, rel), "utf-8");
}

function readSkill(rel) {
  return composeSkill(rel, hostCapabilitiesFor("claude-code"), read);
}

function composeConstitution({ chain, design }, collapse = false) {
  const text = CONSTITUTION_SEGMENTS
    .filter((s) => includeSegment(s.tag, { chain, design }))
    .map((s) => read(s.file))
    .join("");
  return collapse ? text.replace(/\n{3,}/g, "\n\n") : text;
}

const ROLE_PROMPTS = [
  ["teamwork", "skill-coordinator.md"],
  ["teamwork-lite", "skill-coordinator-lite.md"],
  ["sr-engineer", "skill-sr-engineer.md"],
  ["pm", "skill-pm.md"],
  ["architect", "skill-architect.md"],
  ["qa-engineer", "skill-qa-engineer.md"],
];

const SEP = "\n\n---\n\n";

const constitution = composeConstitution({ chain: true, design: true });
const constitutionTok = approxTokens(constitution);

const skillFiles = fs
  .readdirSync(CONTENT)
  .filter((f) => f.startsWith("skill-") && f.endsWith(".md"))
  .sort();

function row(label, text) {
  const t = text.length;
  const tok = approxTokens(text);
  return { label, chars: t, tokens: tok };
}

function printTable(title, rows) {
  const labelW = Math.max(title.length, ...rows.map((r) => r.label.length));
  console.log(`\n${title}`);
  console.log("-".repeat(labelW + 22));
  console.log(`${"artifact".padEnd(labelW)}  ${"chars".padStart(8)}  ${"~tokens".padStart(8)}`);
  for (const r of rows) {
    console.log(`${r.label.padEnd(labelW)}  ${String(r.chars).padStart(8)}  ${String(r.tokens).padStart(8)}`);
  }
}

console.log("Always-on context budget");
console.log("(chars/4 token approximation — deterministic baseline for spec context-budget-reduction)");

printTable(
  "Raw artifacts",
  [
    row("constitution (composed, all fragments)", constitution),
    row("skill-coordinator.md (composed, full capability)", readSkill("skill-coordinator.md")),
    ...skillFiles.map((f) => row(f, read(f))),
  ],
);

const liteSkill = read("skill-coordinator-lite.md");
const fullSkill = readSkill("skill-coordinator.md");
printTable("SessionStart hook (constitution + skill)", [
  row("hook lite  (default)", constitution + SEP + liteSkill),
  row("hook full  (AGC_DEFAULT_SKILL=full)", constitution + SEP + fullSkill),
]);

printTable("Role-prompt bundles (constitution + skill, state excluded)", [
  ...ROLE_PROMPTS.map(([id, file]) => row(`${id}  [${file}]`, constitution + SEP + readSkill(file))),
]);

const constitutionStripped = stripRationale(constitution);
const constitutionSaved = constitutionTok - approxTokens(constitutionStripped);
const constitutionNonDesign = stripRationale(composeConstitution({ chain: true, design: false }));
const designOnlySaved = approxTokens(constitutionStripped) - approxTokens(constitutionNonDesign);
printTable("Role-prompt bundles (rationale-stripped: constitution + skill)", [
  ...ROLE_PROMPTS.map(([id, file]) => {
    const skill = readSkill(file);
    const stripped = stripRationale(skill);
    const bundle = constitutionStripped + SEP + stripped;
    const skillSaved = approxTokens(skill) - approxTokens(stripped);
    const parts = [];
    if (constitutionSaved > 0) parts.push(`const −${constitutionSaved}`);
    if (skillSaved > 0) parts.push(`skill −${skillSaved}`);
    const tag = parts.length ? `  (${parts.join(", ")} ~tok)` : "";
    return row(`${id}  [${file}]${tag}`, bundle);
  }),
]);

const leanConstitution = composeConstitution({ chain: false, design: true }, true);
const alwaysOnRaw = constitution + SEP + liteSkill;
const alwaysOnLean = leanConstitution + SEP + liteSkill;
const rawTok = approxTokens(alwaysOnRaw);
const leanTok = approxTokens(alwaysOnLean);
console.log("\n" + "=".repeat(50));
console.log(`TOTAL always-on (constitution + default skill)`);
console.log(`  constitution (raw, composed): ${constitutionTok.toString().padStart(6)} ~tokens`);
console.log(`  constitution (rat-strip)    : ${approxTokens(constitutionStripped).toString().padStart(6)} ~tokens  (chain-role AC8 floor; −${constitutionSaved})`);
console.log(`  constitution (non-design)   : ${approxTokens(constitutionNonDesign).toString().padStart(5)} ~tokens  (rat-strip + design-only strip; −${designOnlySaved} vs rat-strip)`);
console.log(`  constitution (lite-lean)    : ${approxTokens(leanConstitution).toString().padStart(6)} ~tokens`);
console.log(`  skill-coordinator-lite.md  : ${approxTokens(liteSkill).toString().padStart(6)} ~tokens`);
console.log(`  bundle raw  (pre-strip)    : ${rawTok.toString().padStart(6)} ~tokens`);
console.log(`  bundle lean (post-strip)   : ${leanTok.toString().padStart(6)} ~tokens`);
console.log(`  saved per session          : ${(rawTok - leanTok).toString().padStart(6)} ~tokens (${Math.round((1 - leanTok / rawTok) * 100)}%)`);
console.log("=".repeat(50));
