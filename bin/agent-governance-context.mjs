#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const SERVER_ROOT =
  process.env.AGC_SERVER_ROOT ||
  process.env.TEAMWORK_SERVER_ROOT ||
  process.env.SDD_SERVER_ROOT ||
  path.resolve(__dirname, "..");
const workspace = process.env.CLAUDE_PROJECT_DIR || process.cwd();

const markers = [
  path.join(workspace, ".current"),
  path.join(workspace, "tasks.md"),
  path.join(workspace, "TODO.md"),
];
const isManagedWorkspace = markers.some((p) => fs.existsSync(p));
if (!isManagedWorkspace) {
  process.exit(0);
}

function readSafe(p) {
  try {
    return fs.readFileSync(p, "utf-8");
  } catch {
    return "";
  }
}

function loadContent(filename) {
  const override = path.join(workspace, ".current", filename);
  if (fs.existsSync(override)) return readSafe(override);
  return readSafe(path.join(SERVER_ROOT, "content", filename));
}

async function loadFillInstallRoot() {
  const mod = await import(
    pathToFileURL(path.join(SERVER_ROOT, "dist", "prompts", "install-root.js")).href
  );
  return mod.fillInstallRoot;
}

async function composeConstitution(wantChain) {
  try {
    const mod = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "prompts", "constitution-manifest.js")).href
    );
    const fillInstallRoot = await loadFillInstallRoot();
    const text = mod.CONSTITUTION_SEGMENTS
      .filter((s) => mod.includeSegment(s.tag, { chain: wantChain, design: true }))
      .map((s) => loadContent(s.file))
      .join("");
    return fillInstallRoot(wantChain ? text : text.replace(/\n{3,}/g, "\n\n"));
  } catch {
    return "";
  }
}

async function composeSkillText(skillFile) {
  try {
    const mod = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "prompts", "skill-manifest.js")).href
    );
    let host;
    try {
      const cfg = JSON.parse(
        readSafe(path.join(workspace, ".current", ".config.json")) || "{}"
      );
      if (cfg && typeof cfg.host === "string" && cfg.host) host = cfg.host;
    } catch {
    }
    const caps = host ? mod.hostCapabilitiesFor(host) : { taskTool: true };
    const fillInstallRoot = await loadFillInstallRoot();
    return fillInstallRoot(
      mod.composeSkill(skillFile, caps, loadContent, (f) =>
        fs.existsSync(path.join(workspace, ".current", f))
      )
    );
  } catch {
    return "";
  }
}

const MODEL_TIER_LABEL = { opus: "high", sonnet: "medium", haiku: "low" };

async function parseSkill(rawText) {
  try {
    const mod = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "tools", "skill-frontmatter.js")).href
    );
    return mod.parseSkillFile(rawText);
  } catch {
    const m = rawText.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!m) return { frontmatter: {}, body: rawText };
    const fm = {};
    const modelMatch = m[1].match(/^\s*recommended_model\s*:\s*(opus|sonnet|haiku)\s*$/m);
    if (modelMatch) fm.recommended_model = modelMatch[1];
    return { frontmatter: fm, body: rawText.slice(m[0].length) };
  }
}

const skillVariant = process.env.AGC_DEFAULT_SKILL === "full"
  ? "skill-coordinator.md"
  : "skill-coordinator-lite.md";
const constitution = await composeConstitution(skillVariant === "skill-coordinator.md");
const rawSkill = await composeSkillText(skillVariant);

async function resolveHandoffPath() {
  try {
    const mod = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "tools", "lane-paths.js")).href
    );
    return mod.resolveCurrentLanePaths(path.resolve(workspace)).handoffPath;
  } catch {
    return null;
  }
}
const handoffPath = await resolveHandoffPath();

async function loadStateRenderer() {
  try {
    const parseMod = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "tools", "handoff-parse.js")).href
    );
    const buildMod = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "prompts", "build.js")).href
    );
    return {
      parseHandoff: parseMod.parseHandoff,
      renderHandoffStateBlock: buildMod.renderHandoffStateBlock,
      renderStateLookupFailedBlock: buildMod.renderStateLookupFailedBlock,
      describeMissingHandoff: buildMod.describeMissingHandoff,
    };
  } catch {
    return null;
  }
}
const stateRenderer = await loadStateRenderer();

if (!constitution || !rawSkill || !handoffPath || !stateRenderer) {
  const hint = `## ⚠️ agent-governance-context hook misconfigured
Could not load constitution/skill from ${SERVER_ROOT}.
Set AGC_SERVER_ROOT in your Claude Code settings env, or update the
path in ~/.claude/settings.json's SessionStart hook.`;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "SessionStart",
        additionalContext: hint,
      },
    })
  );
  process.exit(0);
}

const { frontmatter, body: skill } = await parseSkill(rawSkill);

function renderStateBlock() {
  let state;
  try {
    state = stateRenderer.parseHandoff(workspace);
  } catch (e) {
    return stateRenderer.renderStateLookupFailedBlock(
      handoffPath,
      e instanceof Error ? e : new Error(String(e))
    );
  }
  if (state) return stateRenderer.renderHandoffStateBlock(state);
  return `## 📍 Current Project State\n\n${stateRenderer.describeMissingHandoff(workspace)}. Call \`tw_get_state\` to initialize.`;
}
const stateBlock = renderStateBlock();

const modelHintLine = frontmatter.recommended_model
  ? `Recommended model: ${frontmatter.recommended_model} (tier ${MODEL_TIER_LABEL[frontmatter.recommended_model]})`
  : null;

const headerLines = [
  "# 🛡️ Agent Governance Auto-Context (SessionStart hook)",
  "",
  "The following constitution and SOP are now in effect for this session.",
  skillVariant === "skill-coordinator-lite.md"
    ? "You are in Coordinator-Lite mode (solo-dev direct-execute). For cross-module work or multi-role chain, the user should invoke `/teamwork` (full mode). Set AGC_DEFAULT_SKILL=full to make full mode the default."
    : "You are currently in Coordinator mode. You can execute simple tasks, or advise the user to switch roles via `/pm`, `/architect`, `/sr-engineer`, or `/qa-engineer`.",
  "Call `tw_get_state` before any state-modifying tool.",
];
if (modelHintLine) headerLines.push(modelHintLine);

const body = [
  ...headerLines,
  "",
  "---",
  constitution,
  "---",
  skill,
  "---",
  stateBlock,
].join("\n");

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: body,
    },
  })
);

try {
  fs.writeFileSync(
    path.join(workspace, ".current", ".agc-hook-marker.json"),
    JSON.stringify({ ts: Date.now(), pid: process.pid })
  );
} catch {
}
