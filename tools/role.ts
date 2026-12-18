// Coded by @sr-engineer
// Tools: tw_switch_role — load a role's skill SOP into the coordinator's context

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import type { ModelTier } from "./skill-frontmatter.js";
import { SKILL_SEGMENTS } from "../prompts/skill-manifest.js";
import { composeRoleSop } from "../prompts/role-guide.js";
import { ARCHITECTURE_MAP_SKILL_FILES, renderArchitectureMapBlock } from "../prompts/build.js";
import type { ToolResult, SwitchRoleInput } from "./registry.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = fs.existsSync(path.join(PROJECT_ROOT, "content"))
  ? path.join(PROJECT_ROOT, "content")
  : path.join(PROJECT_ROOT, "..", "content");

// `as const` preserves the literal keys so `keyof typeof` yields the proper
// "pm" | "researcher" | "sr-engineer" | "qa-engineer" | "architect" union instead of `string`.
export const ROLE_SKILL_MAP = {
  "pm": "skill-pm.md",
  "researcher": "skill-researcher.md",
  "design-auditor": "skill-design-auditor.md",
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "architect": "skill-architect.md",
  // Post-chain roles. doc-writer is intentionally absent from tools/transitions.ts
  // AgentName + ALLOWED_TRANSITIONS: it runs after code-reviewer:PASS, never calls
  // tw_update_state, and records its doc updates in its commit and final reply
  // (skill-doc-writer.md "Side-channel constraint" clause). release-engineer is in
  // AgentName and opens on the code-reviewer:PASS -> release-engineer:In_Progress
  // edge there (the chain's judge).
  "doc-writer": "skill-doc-writer.md",
  "release-engineer": "skill-release-engineer.md",
  // Coordinator SOP, composed from the coord-*.md fragments under this logical key; loadable here, not a chain role.
  "coordinator": "skill-coordinator.md",
  // Ticket reviewer: loadable here for its subagent template; not a chain role (no agent_id, no transition).
  "ticket-reviewer": "skill-ticket-reviewer.md",
} as const satisfies Record<string, string>;

export type RoleName = keyof typeof ROLE_SKILL_MAP;

type SwitchRoleResponse = {
  role: RoleName;
  instruction: string;
  sop: string;
  recommended_model?: ModelTier;
  // Same block the role's prompt carries; present only when the workspace
  // config sets architectureMap and the role's skill file takes the index.
  architecture_map_index?: string;
};

export function switchRole(role: RoleName, workspacePath: string): string {
  const skillFile = ROLE_SKILL_MAP[role];

  // Workspace-override-aware loader (workspace .current/ override > server
  // content/ default) — shared by skill/fragment composition below AND the
  // partial expansion further down.
  // Workspace-wide by design: role SOP overrides are NOT lane files, so they
  // are read from `.current/<file>` directly, never through the lane-path
  // resolver. (E123)
  const hasOverride = (f: string): boolean =>
    fs.existsSync(path.join(workspacePath, ".current", f));
  const loadFile = (f: string): string => {
    const overridePath = path.join(workspacePath, ".current", f);
    return fs.readFileSync(
      fs.existsSync(overridePath) ? overridePath : path.join(CONTENT_DIR, f),
      "utf-8",
    );
  };

  // Existence pre-check preserved for UNSPLIT skills (split skills load their
  // fragments through composeSkill; a missing fragment throws below).
  const isSplit = Object.prototype.hasOwnProperty.call(SKILL_SEGMENTS, skillFile);
  if (!isSplit && !hasOverride(skillFile) && !fs.existsSync(path.join(CONTENT_DIR, skillFile))) {
    return JSON.stringify({ error: `Skill file not found for role "${role}": ${path.join(CONTENT_DIR, skillFile)}` });
  }

  // Role SOP part from the composer prompts/build.ts also calls (E602): host
  // filtering, partial expansion, the strip passes (E51), the install-root fill
  // (E478), and for a registered role the core block plus its role guide.
  // fullDetail: false because tw_switch_role IS a dispatch. With no config
  // `host` the lean profile { taskTool: false } applies (this path is the
  // non-Task fallback); a whole-file .current/ override of an unregistered
  // role is returned verbatim.
  const { sop: body, recommendedModel } = composeRoleSop({
    skillFile,
    workspacePath,
    fullDetail: false,
    load: loadFile,
    loadServed: (f) => fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8"),
    hasOverride,
  });

  let instruction =
    `Context-loading only: the server is returning the "${role}" SOP for you to follow. ` +
    `No server-side role enforcement exists — other tw_* tools remain callable regardless. ` +
    `Follow the SOP below exclusively until the task is complete or you switch roles again.`;
  if (recommendedModel) {
    instruction +=
      ` Recommended model for this role: ${recommendedModel}. ` +
      `Honor via client subagent config or /model switch.`;
  }

  const response: SwitchRoleResponse = {
    role,
    instruction,
    sop: body,
  };
  if (recommendedModel) {
    response.recommended_model = recommendedModel;
  }
  if (ARCHITECTURE_MAP_SKILL_FILES.has(skillFile)) {
    const mapBlock = renderArchitectureMapBlock(workspacePath);
    if (mapBlock !== null) response.architecture_map_index = mapBlock;
  }
  return JSON.stringify(response);
}

// ==========================================
// MCP tool handler (registry-pattern) — verbatim relocation of the
// index.ts `tw_switch_role` dispatcher case.
// ==========================================

// --- No guard: role switching is read-only ---
export async function handleSwitchRole(args: SwitchRoleInput): Promise<ToolResult> {
  const { workspace_path, role } = args;
  const result = switchRole(role as RoleName, workspace_path);
  return { content: [{ type: "text" as const, text: result }] };
}
