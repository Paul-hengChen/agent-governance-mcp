// Coded by @qa-engineer
// Test-local reading of the stack-pack contract (specs/e594-stack-pack-slots.md, Interface Contracts 1-3), shared by
// test/e594-stack-pack.test.mjs and the suites that recompute served skill text (test/skill-manifest.test.mjs,
// test/e469-install-path.test.mjs, test/e478-switch-role-install.test.mjs).
// WHY a test-local copy and not prompts/stack-manifest.ts: the pack file format and the slot tokens are the public
// interface (adopters write packs by hand); the module's exports are internal. Recomputing served text from the
// documented format means a test fails when the served text drifts from what the documented format says, not
// merely when two copies of one implementation disagree.

import * as fs from "node:fs";
import * as path from "node:path";

/** The ten slots per role (ticket change 1, Interface Contracts 1). */
export const STACK_SLOTS = {
  "sr-engineer": ["references", "geometry-read", "render-self-check", "build-check", "security-checks"],
  "qa-engineer": ["references", "test-runner"],
  "code-reviewer": ["references", "coverage", "suite-run"],
};

export const STACK_ROLES = Object.keys(STACK_SLOTS);

/** `{{STACK:<slot>}}` (slot names `[a-z0-9-]+`). */
export const tokenFor = (slot) => `{{STACK:${slot}}}`;
const TOKEN_RE = /\{\{STACK:([a-z0-9-]+)\}\}/g;

/**
 * Parse a pack per Interface Contracts 2: `## <role>` opens a role section (to the next `## ` line); inside it
 * `### <slot>` opens a slot whose value runs to the next `### ` / `## ` line or end of file, leading and trailing
 * blank lines removed, the rest verbatim, joined by "\n". First heading of a duplicated slot wins.
 * Returns { [role]: { [slot]: value } } holding only the slots whose heading is present.
 */
export function parsePack(text) {
  const out = {};
  let role = null;
  let slot = null;
  let buf = [];
  const flush = () => {
    if (role !== null && slot !== null) {
      while (buf.length && buf[0].trim() === "") buf.shift();
      while (buf.length && buf[buf.length - 1].trim() === "") buf.pop();
      if (!Object.prototype.hasOwnProperty.call(out[role], slot)) out[role][slot] = buf.join("\n");
    }
    slot = null;
    buf = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) {
      flush();
      role = line.slice(3).trim();
      if (!out[role]) out[role] = {};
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

/** The built-in `default` pack, parsed from the checkout's content/stack-default.md. */
export function readDefaultPack(root) {
  return parsePack(fs.readFileSync(path.join(root, "content", "stack-default.md"), "utf-8"));
}

/** `skill-<role>.md` -> `<role>`. */
export const roleOfSkillFile = (skillFile) => skillFile.replace(/^skill-/, "").replace(/\.md$/, "");

/**
 * The stack-expansion step with the `default` pack (Interface Contracts 3): text without a `{{STACK:` token is
 * returned unchanged and no pack is read; otherwise each token takes the default pack's value for the role, a
 * non-empty `references` value with one leading space. A token the default pack does not fill becomes a loud
 * `[E594-TEST: …]` marker, so a byte compare against served text fails instead of passing on a guess.
 */
export function expandDefaultStack(text, skillFile, root) {
  if (!text.includes("{{STACK:")) return text;
  const values = readDefaultPack(root)[roleOfSkillFile(skillFile)] ?? {};
  return text.replace(TOKEN_RE, (_m, slot) => {
    if (!Object.prototype.hasOwnProperty.call(values, slot)) return `[E594-TEST: default pack has no ${slot} for ${skillFile}]`;
    const v = values[slot];
    return slot === "references" && v !== "" ? ` ${v}` : v;
  });
}
