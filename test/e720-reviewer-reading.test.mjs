import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { buildPromptForRole } from "../dist/prompts/build.js";
import { PROMPT_REGISTRY, TOOL_REGISTRY } from "../dist/tools/registry.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";

setActiveStorage(new FileHandoffStorage());

const made = [];
after(() => {
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e720-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"));
  return ws;
}

const READING =
  "Read the record, the ticket files and the design file in full. Of every other file, open the cited lines and as much around them as your judgement needs: search for a name before you open a file, and never print a whole file, a whole diff or a whole log.";
const QUESTION =
  "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check eight things:";
const CHECK_OPENINGS = [
  "1. Every current-state fact in the record matches its cited source;",
  "2. Every ruling lands in a scenario or in the design file,",
  "3. Redo the test-impact check of the spec-workshop SOP (its step 2):",
  "4. Among the tickets of one wave:",
  "5. The ticket checker passes:",
  "6. No item of any class Constitution §6 *Information hygiene* lists:",
  "7. Every claim the record or a ticket makes",
  "8. The chain's roles can carry out the ticket",
];

function servedByPrompt() {
  const { skillFile, description } = PROMPT_REGISTRY.find((p) => p.name === "ticket-reviewer");
  return buildPromptForRole(skillFile, description, mkWs()).messages[0].content.text;
}

async function servedBySwitchRole() {
  const tool = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  const res = await tool.run({ workspace_path: mkWs(), role: "ticket-reviewer" });
  return JSON.parse(res.content[0].text).sop;
}

function checksSection(text, where) {
  const sop = text.slice(text.indexOf("# Skill: ticket-reviewer"));
  const start = sop.indexOf("\n## Checks\n\n");
  const end = sop.indexOf("\n\n## Blocking and closing\n", start);
  assert.ok(start !== -1 && end !== -1, `${where}: the SOP must have its Checks section before Blocking and closing`);
  return sop.slice(start + "\n## Checks\n\n".length, end).split("\n\n");
}

test("S1: The served SOP tells the reviewer how much of a file to open", async () => {
  const served = [
    ["the ticket-reviewer prompt", servedByPrompt()],
    ["tw_switch_role", await servedBySwitchRole()],
  ];
  for (const [where, text] of served) {
    const [opening, checks, ...rest] = checksSection(text, where);
    assert.equal(
      opening,
      `${READING} ${QUESTION}`,
      `${where}: the paragraph that opens the checks must first say how much of a file to open, then ask its question of every ticket`,
    );
    assert.equal(text.split(READING).length - 1, 1, `${where}: the reading rule must stand in one place only`);
    assert.deepEqual(rest, [], `${where}: nothing may stand between the eight checks and the next section`);
    const lines = checks.split("\n");
    assert.equal(lines.length, CHECK_OPENINGS.length, `${where}: the reading rule must not add or remove a check`);
    CHECK_OPENINGS.forEach((words, i) => {
      assert.ok(lines[i].startsWith(words), `${where}: check ${i + 1} must keep its place: ${lines[i].slice(0, 100)}`);
    });
  }
});
