import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPromptForRole } from "../../../dist/prompts/build.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const FIXTURE_WORKSPACE = path.resolve(
  __dirname,
  "..",
  "fixtures",
  "workspace",
);

const ROLE_SKILL_FILES = Object.freeze({
  coordinator: "skill-coordinator.md",
  teamwork: "skill-coordinator.md",
  lite: "skill-coordinator-lite.md",
  "coordinator-lite": "skill-coordinator-lite.md",
  "teamwork-lite": "skill-coordinator-lite.md",
  pm: "skill-pm.md",
  architect: "skill-architect.md",
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "reviewer-visual": "skill-reviewer-visual.md",
});

export const KNOWN_ROLES = Object.freeze(Object.keys(ROLE_SKILL_FILES));

export function skillFileForRole(role) {
  const skillFile = ROLE_SKILL_FILES[role];
  if (!skillFile) {
    throw new Error(
      `bundle.mjs: unknown role "${role}" — known roles: ${KNOWN_ROLES.join(", ")}`,
    );
  }
  return skillFile;
}

export function loadBundle(role, opts = {}) {
  const {
    skillFile = skillFileForRole(role),
    workspacePath = FIXTURE_WORKSPACE,
    fullDetail = false,
  } = opts;
  const result = buildPromptForRole(
    skillFile,
    "Load constitution, skill, state. Run first.",
    workspacePath,
    fullDetail,
  );
  return result.messages[0].content.text;
}
