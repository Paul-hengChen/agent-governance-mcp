// Coded by @sr-engineer
// Stack packs: the {{STACK:<slot>}} slot registry per role, the stack-neutral
// sentences for unfilled slots, the pack parser, the stack-name check, the
// expander and the not-found warning. One non-recursive pass, run after
// partial expansion and before frontmatter parsing on both skill render paths
// (prompts/build.ts buildPromptForRole, tools/role.ts switchRole). Loaders are
// injected so this module stays fs-free, like prompts/partials-manifest.ts.
// Contract: specs/e594-stack-pack-slots.md, Interface Contracts.

export type StackRole = "sr-engineer" | "qa-engineer" | "code-reviewer";

// The ten slots, per role.
export const STACK_SLOTS: Readonly<Record<StackRole, readonly string[]>> = {
  "sr-engineer": ["references", "geometry-read", "render-self-check", "build-check", "security-checks"],
  "qa-engineer": ["references", "test-runner"],
  "code-reviewer": ["references", "coverage", "suite-run"],
};

// What an unfilled slot becomes. `references` has no neutral sentence: unfilled = empty.
export const STACK_NEUTRAL: Readonly<Record<string, string>> = {
  "references": "",
  "geometry-read":
    "      - **Read method:** read the root container's declared width, height, outer margins and stage type from the implementation's source and compare those numbers with the `## Layout / Canvas` values.",
  "render-self-check": "build the widget in an isolated view and render it (with the project's existing render harness",
  "build-check": "the project's type checker and linter.",
  "security-checks": "   - No injection vectors in the inputs this stack handles.",
  "test-runner": "the project's test command",
  "coverage": "when the project's coverage tool measures it",
  "suite-run": "with no human interaction",
};

export const DEFAULT_STACK = "default";

const STACK_NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const STACK_TOKEN_RE = /\{\{STACK:([a-z0-9-]+)\}\}/g;
const STACK_TOKEN_PREFIX = "{{STACK:";
const HAS_STACK_TOKEN_RE = /\{\{STACK:[a-z0-9-]+\}\}/;

/** A name that may become part of a file name; anything else is a stack with no pack, and no file is read for it. */
export function isStackName(name: string): boolean {
  return STACK_NAME_RE.test(name);
}

/** The pack's file name, under `.current/` (workspace) or `content/` (built in). Only for a name isStackName accepts. */
export function stackPackFile(name: string): string {
  return `stack-${name}.md`;
}

/** The one warning line a stack with no pack gets; the name is JSON-quoted so any value stays on one line. */
export function stackWarning(name: string): string {
  return `Warning: stack ${JSON.stringify(name)} has no pack (built-in or in .current/); the stack-specific steps below use stack-neutral text.`;
}

export type StackPack = Record<string, Record<string, string>>;

/**
 * A pack file: `## <role>` opens a role section (to the next `## ` line); inside it `### <slot>` opens a slot whose
 * value runs to the next `### ` / `## ` line or end of file, leading and trailing blank lines removed, the other
 * lines verbatim, joined by "\n". The first heading of a duplicated slot wins; text before the first `## ` line and
 * `### ` lines outside a role section are ignored.
 */
export function parseStackPack(text: string): StackPack {
  const out: StackPack = {};
  let role: string | null = null;
  let slot: string | null = null;
  let buf: string[] = [];
  const flush = (): void => {
    if (role !== null && slot !== null) {
      while (buf.length > 0 && buf[0].trim() === "") buf.shift();
      while (buf.length > 0 && buf[buf.length - 1].trim() === "") buf.pop();
      if (!Object.prototype.hasOwnProperty.call(out[role], slot)) out[role][slot] = buf.join("\n");
    }
    slot = null;
    buf = [];
  };
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    if (line.startsWith("## ")) {
      flush();
      role = line.slice(3).trim();
      if (!Object.prototype.hasOwnProperty.call(out, role)) out[role] = {};
      continue;
    }
    if (line.startsWith("### ")) {
      flush();
      if (role !== null) slot = line.slice(4).trim();
      continue;
    }
    if (slot !== null) buf.push(line);
  }
  flush();
  return out;
}

/** `skill-<role>.md` -> the stack role, or null for a skill with no slots. */
export function stackRoleOf(skillFile: string): StackRole | null {
  const role = skillFile.replace(/^skill-/, "").replace(/\.md$/, "");
  return Object.prototype.hasOwnProperty.call(STACK_SLOTS, role) ? (role as StackRole) : null;
}

export interface StackSources {
  // The configured stack name (`defaultStack`), undefined when not set. Called only when the text holds a token.
  stackName: () => string | undefined;
  // The pack file's text (workspace `.current/` first, then `content/`), or null when neither exists.
  loadPack: (packFile: string) => string | null;
}

export interface StackExpansion {
  text: string;
  // The warning line for a stack with no pack; null when the pack was found or the text held no token.
  warning: string | null;
}

/**
 * Fill every `{{STACK:<slot>}}` token of a role's composed skill text. Text without a token is returned unchanged
 * and no config or pack is read. A filled slot takes the pack's value (a non-empty `references` value with one
 * leading space); an unfilled one takes its neutral sentence; a token naming no slot of the role becomes a visible
 * error marker. Single pass: a token inside a pack value stays verbatim.
 */
export function expandStack(text: string, skillFile: string, sources: StackSources): StackExpansion {
  if (!text.includes(STACK_TOKEN_PREFIX)) return { text, warning: null };
  const role = stackRoleOf(skillFile);
  const known = new Set<string>(role === null ? [] : STACK_SLOTS[role]);

  let values: Record<string, string> = {};
  let warning: string | null = null;
  if (role !== null && HAS_STACK_TOKEN_RE.test(text)) {
    const name = sources.stackName() ?? DEFAULT_STACK;
    const packText = isStackName(name) ? sources.loadPack(stackPackFile(name)) : null;
    if (packText === null) {
      warning = stackWarning(name);
    } else {
      values = parseStackPack(packText)[role] ?? {};
    }
  }

  const expanded = text.replace(STACK_TOKEN_RE, (_match, slot: string) => {
    if (!known.has(slot)) return `[ERROR: unknown stack slot '${slot}']`;
    if (!Object.prototype.hasOwnProperty.call(values, slot)) return STACK_NEUTRAL[slot];
    const value = values[slot];
    return slot === "references" && value !== "" ? ` ${value}` : value;
  });
  return { text: expanded, warning };
}

/** Put the warning line, if any, in front of the role SOP part (after the text transforms). */
export function withStackWarning(sop: string, warning: string | null): string {
  return warning === null ? sop : `${warning}\n${sop}`;
}
