import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const SOP_PATH = path.join(ROOT, "content", "skill-ticket-reviewer.md");

const { TOOL_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e559-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

const TR_OPENING =
  "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check seven things:";
const TR_CHECK7 =
  "7. Every claim the record or a ticket makes about what an artifact contains, who reads it, or what a process can or cannot do holds for a real instance: open an existing file of that kind, or the code that enforces the rule, and confirm the claim against it, not only against the rule text it cites. A claim a scenario or a ruling depends on that the instance contradicts, or that no instance or enforcing code can confirm, is a blocking challenge.";
const TR_DESCRIPTION =
  "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.";

const BASE_OPENING =
  "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check six things:";
const CHECK6 = "6. No item of any class Constitution §6 *Information hygiene* lists: an employer-internal URL or work-item link, a third-party client or project codename, a design-tool file key, a credential, or an absolute local path or username.";

const BASE_SOP = [
  "---",
  "recommended_model: opus",
  "---",
  "# Skill: ticket-reviewer",
  "",
  "## Purpose",
  "",
  "Challenge the ticket files and the discussion record a spec-workshop run wrote, before the human approves them. You are the independent check on their author: you return challenges, never an approval, and the approval row stays the human's. spec-workshop dispatches you as a subagent in a clean context; on a host without subagents the human starts your prompt in a fresh session and pastes your reply back.",
  "",
  "## What you read",
  "",
  "Read only the source, the design source, the discussion record, the ticket files, the design file each ticket's `design` field names, and the code; never the conversation that produced them. When started as a prompt in a session that already discussed or wrote these tickets, stop and ask the human for a fresh session. When the prompt or the `tw_switch_role` result carries an architecture map index, read the section that matches the question before you state how the project works.",
  "",
  "## Checks",
  "",
  "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check six things:",
  "",
  "1. Every current-state fact in the record matches its cited source; open each `file:line` and re-run each command.",
  "2. Every ruling lands in a scenario or in the design file, every scenario traces to a source or a ruling, and every `## Visual Baselines` row of the design file traces to a ruling; every `baseline path` and every Asset manifest file the design file lists exists. Spot-check the design file's Copy / Strings, Visual Tokens and baseline rows against the design source; when you cannot reach the design source, compare them with the exported baseline images instead.",
  "3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths. For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.",
  "4. Among the tickets of one wave: overlapping allowed paths and missing dependencies.",
  "5. The ticket checker passes: `node <agc install>/scripts/check-tickets.mjs <ticket files>`; when a wave table exists, the wave-table checker passes too: `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>`, on the manifest or trial manifest the workshop named in its dispatch; when it named none, ask for it, and never write one yourself.",
  "6. No item of any class Constitution §6 *Information hygiene* lists: an employer-internal URL or work-item link, a third-party client or project codename, a design-tool file key, a credential, or an absolute local path or username.",
  "",
  "## Blocking and closing",
  "",
  "Only a challenge that would stop a lane mid-wave, make a lane build the wrong thing, or leave a scenario unverifiable blocks approval. Wording and format notes are advice: list them, but they block nothing and count no round.",
  "",
  "Each blocking challenge closes, as you yourself confirm, in one of three ways:",
  "",
  "- **fixed** — the ticket or the record was changed, and you re-check it;",
  "- **refuted** — the workshop answers with a `file:line` or a command output, and you re-run it; an argument alone never closes a challenge;",
  "- **ruled by the human** — the human rules on it.",
  "",
  "A challenge to a human ruling goes to the human, never to a debate with the workshop; once the human keeps the ruling, do not raise it again without new evidence. There is no round limit: review round after round until you reply `close`.",
  "",
  "Each reply lists every challenge with its ticket, its evidence, `blocking` or `advice`, and its state (`open`, `fixed`, `refuted` or `ruled by the human`). Reply `close` only when no blocking challenge is open.",
  "",
  "## Governance state",
  "",
  "**Write no file, and never call `tw_update_state`, `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task` or `tw_sync`**; `tw_get_state` and `tw_detect_drift` are allowed for reading. Never approve: the approval row is written by the workshop only after the human approves.",
  "",
].join("\n");

function expectedSop() {
  const lines = BASE_SOP.split("\n");
  const o = lines.indexOf(BASE_OPENING);
  const c6 = lines.indexOf(CHECK6);
  assert.ok(o !== -1 && c6 !== -1, "frozen base holds the six-things opening and check 6");
  lines[o] = TR_OPENING;
  lines.splice(c6 + 1, 0, TR_CHECK7);
  return lines.join("\n");
}

const STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standInInstall = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join(STAND_IN), text);

const sopFile = () => fs.readFileSync(SOP_PATH, "utf-8");

async function servedSop() {
  const sw = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(sw, "tw_switch_role registered");
  const res = JSON.parse((await sw.run({ workspace_path: mkWs(), role: "ticket-reviewer" })).content[0].text);
  assert.equal(res.error, undefined, `tw_switch_role("ticket-reviewer") served without error: ${res.error}`);
  return standInInstall(res.sop);
}

function composedPrompt() {
  setActiveStorage(new FileHandoffStorage());
  return standInInstall(buildPromptForRole("skill-ticket-reviewer.md", TR_DESCRIPTION, mkWs()).messages[0].content.text);
}

function checksOf(text, where) {
  const i = text.indexOf("Ask of every ticket why it is cut this way");
  assert.ok(i !== -1, `${where}: Checks opening present`);
  const j = text.indexOf("## Blocking and closing", i);
  assert.ok(j !== -1, `${where}: "## Blocking and closing" follows the Checks list`);
  const block = text.slice(i, j);
  return { opening: block.split("\n")[0], items: block.split("\n").filter((l) => /^\d+\. /.test(l)) };
}

async function servedTexts() {
  return [["tw_switch_role", await servedSop()], ["composed prompt", composedPrompt()]];
}

test("S1: the served Checks list has seven items, the opening says seven, and item 7 confirms each claim about an artifact, its readers or a process against a real instance or the enforcing code, not only the cited rule text", async () => {
  for (const [where, text] of await servedTexts()) {
    const { opening, items } = checksOf(text, where);
    assert.equal(opening, TR_OPENING, `${where}: the opening sentence says seven (tr.opening)`);
    assert.equal(items.length, 7, `${where}: seven numbered checks, got ${items.length}`);
    assert.deepEqual(items.map((l) => l.match(/^(\d+)\. /)[1]), ["1", "2", "3", "4", "5", "6", "7"], `${where}: numbered 1-7 in order`);
    const c7 = items[6];
    assert.equal(c7, TR_CHECK7, `${where}: item 7 is tr.check7 verbatim`);
    for (const part of [
      "what an artifact contains",
      "who reads it",
      "what a process can or cannot do",
      "holds for a real instance",
      "open an existing file of that kind, or the code that enforces the rule",
      "not only against the rule text it cites",
    ]) assert.ok(c7.includes(part), `${where}: item 7 says "${part}"`);
  }
});

test("S2: the served item 7 makes a depended-on claim a blocking challenge when an instance contradicts it or nothing can confirm it", async () => {
  const BLOCKS =
    "A claim a scenario or a ruling depends on that the instance contradicts, or that no instance or enforcing code can confirm, is a blocking challenge.";
  for (const [where, text] of await servedTexts()) {
    const c7 = checksOf(text, where).items.find((l) => l.startsWith("7. "));
    assert.ok(c7, `${where}: item 7 present`);
    assert.ok(c7.endsWith(BLOCKS), `${where}: item 7 ends with the blocking sentence: ${BLOCKS}`);
    assert.ok(/depends on/.test(c7) && /contradicts/.test(c7) && /no instance or enforcing code can confirm/.test(c7) && /is a blocking challenge\.$/.test(c7),
      `${where}: depended-on claim, contradicted or unconfirmable, is blocking`);
  }
});

test("S3: item 7 in content/skill-ticket-reviewer.md has no / inside a code span, no ticket id and no repository-only token", () => {
  const c7 = checksOf(sopFile(), "content/skill-ticket-reviewer.md").items.find((l) => l.startsWith("7. "));
  assert.ok(c7, "content/skill-ticket-reviewer.md: item 7 present (the check is not vacuous)");
  for (const span of c7.match(/`[^`]*`/g) || []) assert.ok(!span.includes("/"), `item 7: "/" inside code span ${span}`);
  assert.ok(!/E[0-9]{3}/.test(c7), `item 7: ticket id ${c7.match(/E[0-9]{3}/)?.[0]}`);
  for (const tok of ["docs/", "specs/", ".current/", "agent-map", "qa_reports", "review_reports"]) {
    assert.ok(!c7.includes(tok), `item 7: repository-only token ${tok}`);
  }
});

test("S4: content/skill-ticket-reviewer.md is its cut-base text byte for byte apart from the opening count and the new item 7", () => {
  const now = sopFile();
  assert.equal(now, expectedSop(), "file = frozen cut base with only tr.opening and tr.check7 changed");
  const lines = now.split("\n");
  const at = lines.indexOf(TR_CHECK7);
  assert.ok(at !== -1, "tr.check7 is a whole line of the file");
  assert.equal(lines[at - 1], CHECK6, "item 7 sits directly after check 6");
  assert.equal(lines[at + 1], "", "item 7 is followed by the blank line before ## Blocking and closing");
  lines.splice(at, 1);
  const o = lines.indexOf(TR_OPENING);
  assert.ok(o !== -1, "tr.opening is a whole line of the file");
  lines[o] = BASE_OPENING;
  assert.equal(lines.join("\n"), BASE_SOP, "reverting the two edits gives the cut base byte for byte");
});
