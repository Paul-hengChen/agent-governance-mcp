// Coded by @sr-engineer
// Role SOP composition shared by both render paths, buildPromptForRole
// (prompts/build.ts) and switchRole (tools/role.ts), so the two serve the same
// role SOP part by construction (E602). A role in ROLE_GUIDE_REGISTRY is served
// as the agc core SOP plus the role guide named in `.current/.config.json`
// `roleGuides`; every other role is served exactly as before.

import * as fs from "fs";
import * as path from "path";
import {
  parseRoleGuideFile,
  parseSkillFile,
  type ModelTier,
} from "../tools/skill-frontmatter.js";
import { loadConfig } from "../tools/config.js";
import { composeSkill, hostCapabilitiesFor } from "./skill-manifest.js";
import { expandPartials } from "./partials-manifest.js";
import { applyTextTransforms } from "./text-transforms.js";
import { fillInstallRoot } from "./install-root.js";

// Role -> the core step its role guide is loaded before.
export const ROLE_GUIDE_REGISTRY: Readonly<Record<string, number>> = {
  "sr-engineer": 4,
  "qa-engineer": 4,
  "code-reviewer": 4,
  "pm": 2,
  "architect": 2,
};

export const CORE_HEADING = "## Core SOP (agc)";
export const CORE_SENTENCE =
  "This section is agc's process. Where the role guide below disagrees with it, this section wins. " +
  "If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.";
export const ROLE_GUIDE_HEADING = "## Role guide";

const compatibilityLine = (text: string): string => `Compatibility: ${text}`;
const folderLine = (dir: string): string =>
  `Role guide folder: \`${dir}\` — read the files it names from there.`;
const hostLoadLine = (step: number, name: string): string =>
  `Before core step ${step}, invoke the skill \`${name}\` with the Skill tool and follow it as this role guide.`;
const unreadableWarning = (rel: string): string =>
  `Warning: role guide ${rel} could not be read; this guide carries the core SOP only.`;
const oldFormatWarning = (rel: string): string =>
  `Warning: role guide ${rel} calls tw_update_state( and looks like a whole role SOP; keep only your role guide in it, agc serves the core SOP.`;

// A path Claude Code loads as a project skill: `.claude/skills/<dir>/SKILL.md`.
const HOST_SKILL_PATH_RE = /^\.claude\/skills\/([^/]+)\/SKILL\.md$/;

export interface ComposeRoleSopInput {
  skillFile: string;
  workspacePath: string;
  fullDetail: boolean;
  // Override-aware loader (workspace .current/ file, else server content/).
  load: (file: string) => string;
  // Server content/ only; a registered role's skill file is read through it.
  loadServed: (file: string) => string;
  hasOverride: (file: string) => boolean;
}

export interface ComposedRoleSop {
  sop: string;
  recommendedModel?: ModelTier;
}

export function roleOfSkillFile(skillFile: string): string | null {
  const m = /^skill-(.+)\.md$/.exec(skillFile);
  return m ? m[1] : null;
}

function registeredStep(role: string | null): number | undefined {
  if (role === null || !Object.hasOwn(ROLE_GUIDE_REGISTRY, role)) return undefined;
  return ROLE_GUIDE_REGISTRY[role];
}

// The role guide's text, or null when it is unreadable: an absolute path, a
// path that resolves outside the workspace once symlinks are followed (on the
// path and on the workspace root), a missing file, a non-file, or any error.
// Containment is checked before the one read, so no outside file is opened.
function readRoleGuide(workspacePath: string, rel: string): string | null {
  if (rel.length === 0 || path.isAbsolute(rel) || path.win32.isAbsolute(rel)) return null;
  try {
    const root = fs.realpathSync(workspacePath);
    const target = fs.realpathSync(path.resolve(root, rel));
    const inside = path.relative(root, target);
    if (inside === "" || inside === ".." || inside.startsWith(`..${path.sep}`) || path.isAbsolute(inside)) {
      return null;
    }
    if (!fs.statSync(target).isFile()) return null;
    return fs.readFileSync(target, "utf-8");
  } catch {
    return null;
  }
}

function hostSkillDir(host: string | undefined, rel: string): string | null {
  if (host !== "claude-code") return null;
  const m = HOST_SKILL_PATH_RE.exec(rel);
  if (!m || m[1] === "." || m[1] === "..") return null;
  return m[1];
}

export function composeRoleSop(input: ComposeRoleSopInput): ComposedRoleSop {
  const { skillFile, workspacePath, fullDetail, load, loadServed, hasOverride } = input;
  const role = roleOfSkillFile(skillFile);
  const step = registeredStep(role);
  const config = loadConfig(workspacePath);

  // A registered role never reads its whole-file .current/ override (R23);
  // fragment and partial overrides keep today's resolution.
  const coreLoad =
    step === undefined ? load : (f: string): string => (f === skillFile ? loadServed(f) : load(f));
  const coreHasOverride =
    step === undefined ? hasOverride : (f: string): boolean => f !== skillFile && hasOverride(f);

  const raw = composeSkill(skillFile, hostCapabilitiesFor(config.host), coreLoad, coreHasOverride);
  const { frontmatter, body: taggedBody } = parseSkillFile(expandPartials(raw, coreLoad));
  const core = fillInstallRoot(applyTextTransforms(taggedBody, { fullDetail }));

  let recommendedModel = frontmatter.recommended_model;
  if (step === undefined || role === null) {
    return recommendedModel ? { sop: core, recommendedModel } : { sop: core };
  }

  const guides = config.roleGuides;
  const rel = guides && Object.hasOwn(guides, role) ? guides[role] : undefined;
  const warnings: string[] = [];
  let guideBlock: string | null = null;
  if (rel !== undefined) {
    const text = readRoleGuide(workspacePath, rel);
    if (text === null) {
      warnings.push(unreadableWarning(rel));
    } else {
      const guide = parseRoleGuideFile(text);
      if (guide.body.includes("tw_update_state(")) warnings.push(oldFormatWarning(rel));
      if (guide.frontmatter.recommended_model) recommendedModel = guide.frontmatter.recommended_model;
      const lines = [ROLE_GUIDE_HEADING];
      if (guide.frontmatter.compatibility !== undefined) {
        lines.push(compatibilityLine(guide.frontmatter.compatibility));
      }
      lines.push(folderLine(path.posix.dirname(rel)));
      const dir = hostSkillDir(config.host, rel);
      const tail = dir === null ? guide.body : `${hostLoadLine(step, guide.frontmatter.name ?? dir)}\n`;
      guideBlock = `${lines.join("\n")}\n\n${tail}`;
    }
  }

  const head = warnings.length > 0 ? `${warnings.join("\n")}\n\n` : "";
  const coreBlock = `${CORE_HEADING}\n${CORE_SENTENCE}\n\n`;
  const sop =
    guideBlock === null
      ? head + coreBlock + core
      : `${head}${coreBlock}${core.replace(/\n+$/, "")}\n\n${guideBlock}`;
  return recommendedModel ? { sop, recommendedModel } : { sop };
}
