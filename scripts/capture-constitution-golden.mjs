#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "test", "fixtures", "compose-golden");

const { buildPromptForRole } = await import(
  path.join(ROOT, "dist", "prompts", "build.js")
);
const { setActiveStorage, FileHandoffStorage } = await import(
  path.join(ROOT, "dist", "tools", "storage.js")
);
const { CONSTITUTION_SEGMENTS } = await import(
  path.join(ROOT, "dist", "prompts", "constitution-manifest.js")
);
const { composeSkill, hostCapabilitiesFor } = await import(
  path.join(ROOT, "dist", "prompts", "skill-manifest.js")
);

const CONTENT_DIR = path.join(ROOT, "content");
const readContent = (file) => fs.readFileSync(path.join(CONTENT_DIR, file), "utf-8");

const AGC_INSTALL_STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
function standInInstallRoot(text) {
  for (const r of INSTALL_ROOTS) text = text.split(r).join(AGC_INSTALL_STAND_IN);
  return text;
}

function writeFixture(file, rawText, what) {
  if (typeof rawText !== "string" || rawText.length === 0) {
    throw new Error(`refusing to write empty fixture ${file} (${what}) — derivation produced no bytes`);
  }
  const text = standInInstallRoot(rawText);
  fs.writeFileSync(path.join(OUT_DIR, file), text);
  written.push([file, Buffer.byteLength(text, "utf-8")]);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const written = [];

const FEATURE = "cnso-golden-feat";

async function makeWorkspace({ design }) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "cnso-golden-"));
  setActiveStorage(new FileHandoffStorage());
  const s = new FileHandoffStorage();
  await s.writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, "design", `${FEATURE}.md`),
      `# Design\n\n## Mode\n\nfigma\n`,
    );
  }
  return ws;
}

const BUILD_SEP = "\n\n---\n\n";
function constitutionOf(promptText) {
  const i = promptText.indexOf(BUILD_SEP);
  if (i === -1) throw new Error("no skill separator found in prompt output");
  return promptText.slice(0, i);
}

const LITE_SKILL = "skill-coordinator-lite.md";
const CHAIN_SKILL = "skill-sr-engineer.md";

const BUILD_MODES = [
  ["build-lite-nondesign.txt",    LITE_SKILL,  false, false],
  ["build-lite-design.txt",       LITE_SKILL,  true,  false],
  ["build-lite-nondesign-fd.txt", LITE_SKILL,  false, true],
  ["build-lite-design-fd.txt",    LITE_SKILL,  true,  true],
  ["build-full-nondesign.txt",    CHAIN_SKILL, false, false],
  ["build-full-design.txt",       CHAIN_SKILL, true,  false],
  ["build-full-nondesign-fd.txt", CHAIN_SKILL, false, true],
  ["build-full-design-fd.txt",    CHAIN_SKILL, true,  true],
];

for (const [file, skillFile, design, fullDetail] of BUILD_MODES) {
  const ws = await makeWorkspace({ design });
  try {
    const text = buildPromptForRole(skillFile, "golden-capture", ws, fullDetail)
      .messages[0].content.text;
    const constitution = constitutionOf(text);
    writeFixture(file, constitution, `build.ts ${skillFile} design=${design} fullDetail=${fullDetail}`);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

async function captureHook(file, env) {
  const ws = await makeWorkspace({ design: false });
  try {
    const out = execFileSync(
      "node",
      [path.join(ROOT, "bin", "agent-governance-context.mjs")],
      {
        env: {
          ...process.env,
          CLAUDE_PROJECT_DIR: ws,
          AGC_SERVER_ROOT: ROOT,
          ...env,
        },
        encoding: "utf-8",
      },
    );
    const ctx = JSON.parse(out).hookSpecificOutput.additionalContext;
    const parts = ctx.split("\n---\n");
    if (parts.length < 4) throw new Error(`unexpected hook body shape for ${file}`);
    const constitution = parts[1];
    writeFixture(file, constitution, "SessionStart hook");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

await captureHook("hook-lite.txt", {});
await captureHook("hook-full.txt", { AGC_DEFAULT_SKILL: "full" });

writeFixture(
  "constitution-monolith.txt",
  CONSTITUTION_SEGMENTS.map((s) => readContent(s.file)).join(""),
  `cat(${CONSTITUTION_SEGMENTS.length} constitution fragments in manifest order)`,
);

writeFixture(
  "skill-coordinator-monolith.txt",
  composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent),
  'composeSkill("skill-coordinator.md", claude-code caps)',
);

const onDisk = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".txt")).sort();
const captured = new Set(written.map(([file]) => file));
const uncovered = onDisk.filter((f) => !captured.has(f));

console.log(`Captured ${written.length} golden fixtures into ${path.relative(ROOT, OUT_DIR)}/`);
for (const [file, bytes] of written) {
  console.log(`  ${file.padEnd(32)} ${String(bytes).padStart(7)} bytes`);
}

if (uncovered.length > 0) {
  console.error(
    `\nERROR: ${uncovered.length} fixture(s) in ${path.relative(ROOT, OUT_DIR)}/ have no capture in this script ` +
      `and were NOT regenerated: ${uncovered.join(", ")}. Add a capture (E90) or delete the stale fixture.`,
  );
  process.exit(1);
}
