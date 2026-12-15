// Coded by @sr-engineer
// Tools: tw_switch_role — load a role's skill SOP into the coordinator's context

import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { parseSkillFile, type ModelTier } from "./skill-frontmatter.js";
import { expandPartials } from "../prompts/partials-manifest.js";
import { expandStack, withStackWarning } from "../prompts/stack-manifest.js";
import { applyTextTransforms } from "../prompts/text-transforms.js";
import { fillInstallRoot } from "../prompts/install-root.js";
import {
  composeSkill,
  hostCapabilitiesFor,
  SKILL_SEGMENTS,
} from "../prompts/skill-manifest.js";
import { loadConfig } from "./config.js";
import {
  ARCHITECTURE_MAP_SKILL_FILES,
  loadStackPack,
  renderArchitectureMapBlock,
  resolveTicketStack,
} from "../prompts/build.js";
import { getActiveStorage } from "./storage.js";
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

function activeFeatureOf(workspacePath: string): string | undefined {
  try {
    return getActiveStorage().parse(workspacePath)?.active_feature;
  } catch {
    return undefined;
  }
}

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

  // Host-capability axis (ticket D6): compose the skill from its fragment
  // registry filtered by the workspace's declared host capabilities. The
  // tw_switch_role path IS the non-Task fallback, so its no-config default
  // profile { taskTool: false } is semantically correct — role SOPs delivered
  // here omit Task-dispatch prose unless .current/.config.json declares
  // host: "claude-code" (architecture Q2). A whole-file .current/ override
  // is returned verbatim (no host filtering); unsplit skills pass through.
  const raw = composeSkill(
    skillFile,
    hostCapabilitiesFor(loadConfig(workspacePath).host),
    loadFile,
    hasOverride,
  );
  // Partial expansion (ticket A12, DR-4): switchRole is the SECOND skill
  // render path — it does NOT flow through buildPromptForRole, so without
  // this call tw_switch_role would leak raw {{PARTIAL:…}} tokens for every
  // partial-adopting role. The loader mirrors the skill override resolution
  // above (workspace .current/ override > server content/ default).
  // Stack expansion (E594), same step and place as on the prompt path: after
  // the partials, before the frontmatter parse.
  const stacked = expandStack(expandPartials(raw, loadFile), skillFile, {
    stackName: () => resolveTicketStack(workspacePath, activeFeatureOf(workspacePath)) ?? loadConfig(workspacePath).defaultStack,
    loadPack: (f) => loadStackPack(f, workspacePath),
  });
  const { frontmatter, body: taggedBody } = parseSkillFile(stacked.text);
  // Same second-path reasoning for the strip passes: without
  // applyTextTransforms, every SOP delivered via tw_switch_role would leak raw
  // origin/rationale markers to the acting agent. fullDetail: false because
  // tw_switch_role IS a dispatch; body only, since recommended_model is read
  // from the frontmatter parsed off above. (E51) The install-root fill runs
  // after the transforms, as on the prompt path. (E478)
  // A stack with no pack: its warning is the first line of the sop field.
  const body = withStackWarning(
    fillInstallRoot(applyTextTransforms(taggedBody, { fullDetail: false })),
    stacked.warning,
  );

  let instruction =
    `Context-loading only: the server is returning the "${role}" SOP for you to follow. ` +
    `No server-side role enforcement exists — other tw_* tools remain callable regardless. ` +
    `Follow the SOP below exclusively until the task is complete or you switch roles again.`;
  if (frontmatter.recommended_model) {
    instruction +=
      ` Recommended model for this role: ${frontmatter.recommended_model}. ` +
      `Honor via client subagent config or /model switch.`;
  }

  const response: SwitchRoleResponse = {
    role,
    instruction,
    sop: body,
  };
  if (frontmatter.recommended_model) {
    response.recommended_model = frontmatter.recommended_model;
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
