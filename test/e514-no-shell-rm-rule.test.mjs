// Coded by @qa-engineer
// E514 (docs/tickets/E514.md, specs/e514-no-shell-rm-rule.md): Constitution section 6 forbids a shell
// `rm` / `rmdir` on a computed target and names `agc trial`, because some hosts stop for a human on that
// pattern even with permissions bypassed and an unattended lane then stalls. One test per scenario S1-S3;
// S4 is a command scenario (node scripts/check-scenario-tests.mjs --run) the judge runs.
//
// Resident-test hygiene: later lanes edit const-15 and the composition, so nothing here pins a line number,
// a whole-file hash or a golden: the bullet is found by its own text and its neighbours by their bold heads.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "content");

const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

// const6.computed-path-rm, byte for byte from docs/tickets/E514.md S1 (without the leading `- `).
const RULE_TEXT = "**Computed-path rm**: no role runs or writes a shell `rm` or `rmdir` whose target is command-substitution output or a variable (e.g. `rm -rf \"$d\"` after `d=$(mktemp -d)`), inside `bash -c` / `sh -c` or not: some hosts stop for a human on it even with permissions bypassed. Remove a scratch copy through `agc trial` or the language's own file API (`fs.rmSync`, `shutil.rmtree`).";
const RULE_LINE = `- ${RULE_TEXT}`;
const RULE_HEAD = "**Computed-path rm**";

const count = (hay, needle) => hay.split(needle).length - 1;

// Section 6 = from the `## 6.` heading to the next `## ` heading.
function section6(text) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => l.startsWith("## 6."));
  assert.ok(start >= 0, "const-15 has no `## 6.` heading");
  let end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  if (end < 0) end = lines.length;
  return lines.slice(start, end);
}

test("E514 S1 — section 6 carries the rule: a column-0 Computed-path rm bullet with the exact ticket text sits right before the Information hygiene line, after Tool-internal ops", () => {
  // WHY: the rule must be a top-level section 6 bullet (not a git-operations sub-bullet, which would scope
  // it to git), worded exactly as ruled, and placed where the existing section 6 order pins allow.
  const s6 = section6(fs.readFileSync(path.join(CONTENT_DIR, "const-15-core-tail.md"), "utf-8"));
  const idx = s6.findIndex((l) => l.includes(RULE_HEAD));
  assert.ok(idx >= 0, "section 6 of content/const-15-core-tail.md has no **Computed-path rm** line");
  assert.equal(s6.filter((l) => l.includes(RULE_HEAD)).length, 1, "section 6 holds the rule once");
  const line = s6[idx];
  assert.ok(line.startsWith("- **Computed-path rm**"), `rule line must start at column 0 with \`- **Computed-path rm**\`, got: ${JSON.stringify(line.slice(0, 40))}`);
  assert.equal(line, RULE_LINE, "rule text must be exactly the ticket's S1 text");
  assert.ok(idx + 1 < s6.length && s6[idx + 1].startsWith("- **Information hygiene**"), "the line right after the rule must be the `- **Information hygiene**` line");
  const toolOps = s6.findIndex((l) => l.includes("**Tool-internal ops**"));
  assert.ok(toolOps >= 0 && toolOps < idx, "the rule must come after the **Tool-internal ops** sub-bullet");
});

// Mirrors scripts/capture-constitution-golden.mjs makeWorkspace: a handoff state, plus a design file
// with a non-no-design `## Mode` on the design arm.
const FEATURE = "e514-arm-feat";
async function makeWorkspace({ design }) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e514-arm-"));
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

test("E514 S2 — the rule ships on every dispatch arm: the built lite and chain prompts, each with and without a design source, hold the bullet once", async () => {
  // WHY: the rule protects every role on every dispatch; a fence or a segment tag that drops it from one
  // arm (or a strip pass that eats it) would leave that arm's agents composing the stalling command.
  const arms = [
    ["lite, non-design", "skill-coordinator-lite.md", false],
    ["lite, design", "skill-coordinator-lite.md", true],
    ["chain, non-design", "skill-sr-engineer.md", false],
    ["chain, design", "skill-sr-engineer.md", true],
  ];
  for (const [label, skillFile, design] of arms) {
    const ws = await makeWorkspace({ design });
    try {
      const text = buildPromptForRole(skillFile, "e514", ws, false).messages[0].content.text;
      assert.equal(count(text, RULE_LINE), 1, `built prompt (${label}) must hold the Computed-path rm bullet exactly once`);
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  }
});

test("E514 S3 — the rule is written once: of every content/*.md file only const-15-core-tail.md holds **Computed-path rm**", () => {
  // WHY: one copy cannot drift; restating the rule in a role SOP is out of scope (ruling R10).
  const holders = fs.readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .filter((f) => fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8").includes(RULE_HEAD));
  assert.deepEqual(holders, ["const-15-core-tail.md"]);
});
