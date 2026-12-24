import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import type { ModelTier } from "./skill-frontmatter.js";
import { SKILL_SEGMENTS } from "../prompts/skill-manifest.js";
import { composeRoleSop } from "../prompts/role-guide.js";
import {
  ARCHITECTURE_MAP_SKILL_FILES,
  composeServedConstitution,
  renderArchitectureMapBlock,
} from "../prompts/build.js";
import type { ToolResult, SwitchRoleInput } from "./registry.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = fs.existsSync(path.join(PROJECT_ROOT, "content"))
  ? path.join(PROJECT_ROOT, "content")
  : path.join(PROJECT_ROOT, "..", "content");

export const ROLE_SKILL_MAP = {
  "pm": "skill-pm.md",
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "architect": "skill-architect.md",
  "coordinator": "skill-coordinator.md",
  "ticket-reviewer": "skill-ticket-reviewer.md",
  "spec-workshop": "skill-spec-workshop.md",
} as const satisfies Record<string, string>;

export type RoleName = keyof typeof ROLE_SKILL_MAP;

type SwitchRoleResponse = {
  role: RoleName;
  instruction: string;
  constitution: string;
  sop: string;
  recommended_model?: ModelTier;
  architecture_map_index?: string;
};

export function switchRole(role: RoleName, workspacePath: string): string {
  const skillFile = ROLE_SKILL_MAP[role];

  const hasOverride = (f: string): boolean =>
    fs.existsSync(path.join(workspacePath, ".current", f));
  const loadFile = (f: string): string => {
    const overridePath = path.join(workspacePath, ".current", f);
    return fs.readFileSync(
      fs.existsSync(overridePath) ? overridePath : path.join(CONTENT_DIR, f),
      "utf-8",
    );
  };

  const isSplit = Object.prototype.hasOwnProperty.call(SKILL_SEGMENTS, skillFile);
  if (!isSplit && !hasOverride(skillFile) && !fs.existsSync(path.join(CONTENT_DIR, skillFile))) {
    return JSON.stringify({ error: `Skill file not found for role "${role}": ${path.join(CONTENT_DIR, skillFile)}` });
  }

  const { sop: body, recommendedModel } = composeRoleSop({
    skillFile,
    workspacePath,
    fullDetail: false,
    load: loadFile,
    loadServed: (f) => fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8"),
    hasOverride,
  });

  let instruction =
    `Context-loading only: the server is returning the constitution and the "${role}" SOP for you to follow. ` +
    `No server-side role enforcement exists — other tw_* tools remain callable regardless. ` +
    `The constitution binds in every role. Beside it, follow the SOP below, and no other role's SOP, ` +
    `until the task is complete or you switch roles again.`;
  if (recommendedModel) {
    instruction +=
      ` Recommended model for this role: ${recommendedModel}. ` +
      `Honor via client subagent config or /model switch.`;
  }

  const response: SwitchRoleResponse = {
    role,
    instruction,
    constitution: composeServedConstitution(skillFile, workspacePath).constitution,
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

export async function handleSwitchRole(args: SwitchRoleInput): Promise<ToolResult> {
  const { workspace_path, role } = args;
  const result = switchRole(role as RoleName, workspace_path);
  return { content: [{ type: "text" as const, text: result }] };
}
