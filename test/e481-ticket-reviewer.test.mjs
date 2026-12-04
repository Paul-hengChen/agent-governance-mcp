// Coded by @qa-engineer
// Tests (T-E481-01) for docs/tickets/E481.md S1-S7 (specs/e480-e481-ticket-reviewer.md): an independent
// ticket-reviewer role challenges a spec-workshop run's ticket files and discussion record before the human
// approves them.
// WHY: spec-workshop wrote tickets that only their author checked, and one shipped with a missing test in its
// allowed paths and an unsourced claim in its record. The contract: (S1) the reviewer is the fifteenth prompt,
// appended so no earlier prompt moves; (S2) tw_switch_role serves its SOP (opus) so its subagent template loads it
// like every other template, while it stays outside the routing chain; (S3) the template pins opus and loads the
// SOP that way; (S4) the reviewer reads only sources, never the conversation, checks six things and writes nothing;
// (S5) a blocking challenge closes only on a fix, re-run evidence or the human's ruling, in at most two rounds;
// (S6) spec-workshop dispatches it before approval and records the review; (S7) the docs count 15 prompts,
// 13 templates and 15 single-file role SOPs and list the new prompt.
// Served text is read as an agent receives it: prompts over stdio, the SOP through tw_switch_role, the composed
// prompts through buildPromptForRole. Served text names the real install root where the source says
// `<agc install>`, so compares go through one stand-in (the E469 convention). Every title starts with its
// scenario id. Doc lines are found by their content, never by line number.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");
const exists = (...p) => fs.existsSync(path.join(ROOT, ...p));
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY, TOOL_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs(label = "e481-") {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), label));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// E469 stand-in convention: the install root (either spelling) and the literal placeholder both map to one token.
const STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standInInstall = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join(STAND_IN), text);
const standInPlaceholder = (text) => text.split("<agc install>").join(STAND_IN);

// ---------------------------------------------------------------------------------------------------------------
// Copy / Strings (spec), verbatim
// ---------------------------------------------------------------------------------------------------------------

const TR_DESCRIPTION =
  "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.";
const SW_DESCRIPTION =
  "Spec workshop — turn specs, design sources, issue-tracker items or an idea into dated rulings, ticket files and a wave table, in rounds with the human. Human-started; writes no handoff state.";

// The prompts registered before this ticket, in order (E466 left conductor as the fourteenth).
const FIRST_14 = [
  "sr-engineer", "researcher", "pm", "qa-engineer", "teamwork", "teamwork-lite", "architect", "design-auditor",
  "code-reviewer", "doc-writer", "release-engineer", "integrator", "spec-workshop", "conductor",
];
// tw_switch_role's role enum before this ticket, in order.
const ROLES_BEFORE = [
  "pm", "researcher", "design-auditor", "sr-engineer", "code-reviewer", "qa-engineer", "architect", "doc-writer",
  "release-engineer", "coordinator",
];

// content/skill-ticket-reviewer.md, the spec's Copy block byte for byte (one trailing newline).
const SOP_COPY = [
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
  "Read only the source, the discussion record, the ticket files and the code; never the conversation that produced them. When started as a prompt in a session that already discussed or wrote these tickets, stop and ask the human for a fresh session.",
  "",
  "## Checks",
  "",
  "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check six things:",
  "",
  "1. Every current-state fact in the record matches its cited source; open each `file:line` and re-run each command.",
  "2. Every ruling lands in a scenario, and every scenario traces to a source or a ruling.",
  // E497 re-pin: check 3 gains sop.tr (raw-text test-impact sentence) at its end; was the line without it.
  "3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths. For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.",
  "4. Among the tickets of one wave: overlapping allowed paths and missing dependencies.",
  "5. The ticket checker passes: `node <agc install>/scripts/check-tickets.mjs <ticket files>`; when a wave table exists, the wave-table checker passes too: `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>`, on the manifest or trial manifest the workshop ran it with.",
  "6. No internal URL or codename.",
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
  "A challenge to a human ruling goes to the human, never to a debate with the workshop; once the human keeps the ruling, do not raise it again without new evidence. There are at most two rounds; whatever is still open after the second goes to the human.",
  "",
  "Each reply lists every challenge with its ticket, its evidence, `blocking` or `advice`, and its state (`open`, `fixed`, `refuted` or `ruled by the human`). Reply `close` only when no blocking challenge is open.",
  "",
  "## Governance state",
  "",
  "**Write no file, and never call `tw_update_state`, `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task` or `tw_sync`**; `tw_get_state` and `tw_detect_drift` are allowed for reading. Never approve: the approval row is written by the workshop only after the human approves.",
  "",
].join("\n");

// templates/claude-code-agents/ticket-reviewer.md, the spec's Copy block byte for byte (9 lines + newline).
const TEMPLATE_COPY = [
  "---",
  "name: ticket-reviewer",
  "model: opus",
  "description: Independent ticket reviewer — challenges spec-workshop's ticket files and discussion record before the human approves; never approves, writes no file.",
  "---",
  "",
  "CRITICAL: End every reply with `— @ticket-reviewer (<the model tier you were actually invoked with>)` per Constitution §1 (watermark).",
  "",
  "This subagent runs the agc ticket-reviewer SOP under a pinned model tier. On invocation, call `tw_get_state` then `tw_switch_role(\"ticket-reviewer\")` and follow the returned SOP exclusively.",
  "",
].join("\n");

// The S4 / S5 sentences of the SOP, in source (placeholder) form.
const S4 = {
  readOnly: "Read only the source, the discussion record, the ticket files and the code; never the conversation that produced them.",
  freshSession: "When started as a prompt in a session that already discussed or wrote these tickets, stop and ask the human for a fresh session.",
  why: "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check six things:",
  checks: [
    "1. Every current-state fact in the record matches its cited source; open each `file:line` and re-run each command.",
    "2. Every ruling lands in a scenario, and every scenario traces to a source or a ruling.",
    // E497 re-pin: check 3 gains sop.tr (raw-text test-impact sentence) at its end; was the line without it.
    "3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths. For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.",
    "4. Among the tickets of one wave: overlapping allowed paths and missing dependencies.",
    "5. The ticket checker passes: `node <agc install>/scripts/check-tickets.mjs <ticket files>`; when a wave table exists, the wave-table checker passes too: `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>`, on the manifest or trial manifest the workshop ran it with.",
    "6. No internal URL or codename.",
  ],
  neverApprove: "you return challenges, never an approval, and the approval row stays the human's.",
  writesNothing:
    "**Write no file, and never call `tw_update_state`, `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task` or `tw_sync`**; `tw_get_state` and `tw_detect_drift` are allowed for reading. Never approve: the approval row is written by the workshop only after the human approves.",
};
const S5 = {
  blocking:
    "Only a challenge that would stop a lane mid-wave, make a lane build the wrong thing, or leave a scenario unverifiable blocks approval. Wording and format notes are advice: list them, but they block nothing and count no round.",
  closeWays: "Each blocking challenge closes, as you yourself confirm, in one of three ways:",
  fixed: "- **fixed** — the ticket or the record was changed, and you re-check it;",
  refuted: "- **refuted** — the workshop answers with a `file:line` or a command output, and you re-run it; an argument alone never closes a challenge;",
  ruled: "- **ruled by the human** — the human rules on it.",
  rulingAndRounds:
    "A challenge to a human ruling goes to the human, never to a debate with the workshop; once the human keeps the ruling, do not raise it again without new evidence. There are at most two rounds; whatever is still open after the second goes to the human.",
  close:
    "Each reply lists every challenge with its ticket, its evidence, `blocking` or `advice`, and its state (`open`, `fixed`, `refuted` or `ruled by the human`). Reply `close` only when no blocking challenge is open.",
};

// spec-workshop step 5 (S6): the anchor before, the four new sentences, the sentence after (placement contract).
const SW = {
  anchor:
    "Verification is one of: automated test, command, device-or-person; a ticket with any device-or-person scenario sets `needs device or person: yes`.",
  dispatch:
    "Before asking for approval, in the full steps and the short form alike (there on the drafted ticket, before its one confirmation), dispatch the `ticket-reviewer` subagent once the checkers named below pass; on a host without subagents, ask the human to start the `ticket-reviewer` prompt in a fresh session and paste its result back.",
  findings: "Fix a factual error it finds yourself and tell the human; a challenge to a ruling becomes the next question batch, never a defence.",
  close: "Ask for approval only after it replies `close`, or after its second round with everything left ruled by the human.",
  record: "Before the approval row, write one record line with the review's date, mode, number of challenges and how each was closed.",
  next: "Each divergence between a Figma file and a prototype is a conflict.",
  pushback:
    "Before asking for approval, if the human accepted every recommendation unchanged, say so once and ask them to confirm the rulings are theirs; a confirmation continues, and a changed answer is never required.",
  // The short form as E480 left it; this ticket keeps it byte-identical.
  shortForm:
    "## Short form\n\nFor a small, clear tracker item: read it, check the code, find the tests that compare any output it changes as step 2 requires, write its scenarios and their verifications, ask for one confirmation, then write the ticket file. The short form writes no wave table. Anything unclear, or an item that needs a split, goes back to the full steps.\n\n",
};
const SW_NEW = [SW.dispatch, SW.findings, SW.close, SW.record];

// ---------------------------------------------------------------------------------------------------------------
// Served-text scan (content/** ships to every adopter)
// ---------------------------------------------------------------------------------------------------------------

// Same patterns as test/e423-spec-workshop.test.mjs AC11 (repo-only paths and ticket ids).
const REPO_ONLY = [
  /(?<![\w<>/-])specs\/(?!<)/,
  /(?<![\w<>/-])research\//,
  /docs\/discussion-/,
  /docs\/backlog\.md/,
  /(?<!<agc install>\/)(?<![\w/-])(?:tools|gates)\/[\w-]+\.ts/,
  /(?<!<agc install>\/)(?<![\w/-])scripts\/[\w-]+\.mjs/,
  /(?<!<agc install>\/)docs\/ticket-format\.md/,
  /(?<!<agc install>\/)templates\/ticket\.md/,
];
const BARE_TICKET = /\bE\d{3}\b/;
const URL_RE = /:\/\/|\bwww\./i;
const GATE_CODE = /`[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+`/;
// test/e410-task-alias-content-tail.test.mjs aliasOccurrences: `Task` as the subagent-tool alias.
const TASK_SKIP = ["TaskStop", "Task-Size", "Tasks Gate"];
function taskAliases(line) {
  const hits = [];
  let i = -1;
  while ((i = line.indexOf("Task", i + 1)) !== -1) {
    const rest = line.slice(i);
    if (TASK_SKIP.some((s) => rest.startsWith(s))) continue;
    if (line.slice(0, i).endsWith("Completed-")) continue;
    hits.push(i);
  }
  return hits;
}
function scanServedText(text, where) {
  for (const re of REPO_ONLY) assert.ok(!re.test(text), `${where}: repository-only path ${re}`);
  assert.ok(!BARE_TICKET.test(text), `${where}: bare ticket id ${text.match(BARE_TICKET)?.[0]}`);
  assert.ok(!URL_RE.test(text), `${where}: URL`);
  text.split("\n").forEach((l, n) => assert.deepEqual(taskAliases(l), [], `${where}:${n + 1}: \`Task\` alias in: ${l.slice(0, 120)}`));
  assert.ok(!GATE_CODE.test(text), `${where}: backtick-quoted gate code ${text.match(GATE_CODE)?.[0]}`);
}

// ---------------------------------------------------------------------------------------------------------------
// Helpers: stdio server, served texts
// ---------------------------------------------------------------------------------------------------------------

const INIT = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "qa-test", version: "0" } } };
const INITIALIZED = { jsonrpc: "2.0", method: "notifications/initialized" };

/** Spawns dist/index.js over stdio, sends `messages`, resolves a map id -> response once every `ids` arrived. */
function stdio(messages, ids, waitMs = 30000) {
  return new Promise((resolve) => {
    const p = spawn("node", [path.join(ROOT, "dist", "index.js")], { stdio: ["pipe", "pipe", "pipe"] });
    const got = {};
    let buf = "";
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(ceiling);
      p.kill();
      resolve(got);
    };
    p.stdout.on("data", (d) => {
      buf += d.toString();
      const parts = buf.split("\n");
      buf = parts.pop();
      for (const line of parts) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg && ids.includes(msg.id)) got[msg.id] = msg;
        } catch {
          // not a JSON-RPC line
        }
      }
      if (ids.every((id) => got[id])) finish();
    });
    p.stderr.on("data", () => {});
    p.on("close", finish);
    for (const m of messages) p.stdin.write(JSON.stringify(m) + "\n");
    const ceiling = setTimeout(finish, waitMs);
  });
}

/** The composed prompt text an MCP client receives for `skillFile`, install root stood in. */
function composed(skillFile, description) {
  setActiveStorage(new FileHandoffStorage());
  return standInInstall(buildPromptForRole(skillFile, description, mkWs()).messages[0].content.text);
}

/** tw_switch_role through its registered tool entry (the MCP path), parsed. */
async function switchRoleTool(role) {
  const sw = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(sw, "tw_switch_role registered");
  const r = await sw.run({ workspace_path: mkWs(), role });
  return JSON.parse(r.content[0].text);
}

/** The ticket-reviewer SOP as tw_switch_role serves it, install root stood in. */
async function servedSop() {
  const res = await switchRoleTool("ticket-reviewer");
  assert.equal(res.error, undefined, `tw_switch_role("ticket-reviewer") served without error: ${res.error}`);
  return standInInstall(res.sop);
}

function sopFile() {
  assert.ok(exists("content", "skill-ticket-reviewer.md"), "content/skill-ticket-reviewer.md exists");
  return read("content", "skill-ticket-reviewer.md");
}

// Text from `start` up to (not including) `end`; asserts both anchors exist so a drift fails loudly.
function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: start anchor missing: ${start}`);
  const j = text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: end anchor missing: ${end}`);
  return text.slice(i, j);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — The prompt is registered
// ---------------------------------------------------------------------------------------------------------------

test("S1: ticket-reviewer is the fifteenth and last prompt, every earlier prompt keeps its order, and its message holds the constitution and the ticket-reviewer SOP", async () => {
  // WHY: an append keeps every adopter's existing prompt list where it was; the human starts this prompt in a
  // fresh session when the host has no subagents, so it must carry the constitution and the reviewer SOP.
  assert.equal(PROMPT_REGISTRY.length, 15, "fifteen prompts registered");
  assert.deepEqual(PROMPT_REGISTRY.slice(0, 14).map((e) => e.name), FIRST_14, "the fourteen earlier prompts keep their order");
  assert.deepEqual(PROMPT_REGISTRY.at(-1), {
    name: "ticket-reviewer",
    description: TR_DESCRIPTION,
    skillFile: "skill-ticket-reviewer.md",
    arguments: PROMPT_REGISTRY[0].arguments,
  }, "tr.registry.entry, appended last");

  const ws = mkWs("e481-s1-");
  const got = await stdio(
    [
      INIT,
      INITIALIZED,
      { jsonrpc: "2.0", id: 2, method: "prompts/list" },
      { jsonrpc: "2.0", id: 3, method: "prompts/get", params: { name: "ticket-reviewer", arguments: { workspace_path: ws } } },
    ],
    [2, 3],
  );
  const list = got[2];
  assert.ok(list && list.result, `prompts/list answered: ${JSON.stringify(list).slice(0, 200)}`);
  assert.deepEqual(list.result.prompts.map((p) => p.name), [...FIRST_14, "ticket-reviewer"], "prompts/list: ticket-reviewer last, the rest in order");
  assert.equal(list.result.prompts.at(-1).description, TR_DESCRIPTION, "listed with tr.prompt.description");

  const get = got[3];
  assert.ok(get && get.result, `prompts/get answered: ${JSON.stringify(get).slice(0, 200)}`);
  assert.equal(get.result.messages.length, 1, "one message");
  const text = standInInstall(get.result.messages[0].content.text);
  assert.match(text, /^# Constitution$/m, "the message holds the constitution");
  assert.ok(text.includes("# Skill: ticket-reviewer"), "the message holds the ticket-reviewer SOP heading");
  assert.ok(text.includes(S4.readOnly) && text.includes(S5.close), "the message holds the SOP body");
  assert.ok(text.indexOf("# Constitution") < text.indexOf("# Skill: ticket-reviewer"), "constitution first, then the SOP");

  // The builder file (tr.prompt.ts), shaped like prompts/conductor.ts.
  assert.ok(exists("prompts", "ticket-reviewer.ts"), "prompts/ticket-reviewer.ts exists");
  const ts = read("prompts", "ticket-reviewer.ts");
  assert.ok(ts.includes("// MCP Prompt: ticket-reviewer role. Also loaded through tw_switch_role for its\n// subagent template; not an agent_id role."), "header comment");
  assert.match(ts, /export function buildTicketReviewerPrompt\(workspacePath: string\): PromptResult/);
  assert.match(ts, /buildPromptForRole\(\s*\n?\s*"skill-ticket-reviewer\.md"/, "thin buildPromptForRole wrapper over skill-ticket-reviewer.md");
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — tw_switch_role serves the reviewer SOP
// ---------------------------------------------------------------------------------------------------------------

test("S2: tw_switch_role(ticket-reviewer) returns the ticket-reviewer SOP with recommended model opus, every earlier role is still accepted, and the role stays outside the routing chain", async () => {
  // WHY: the subagent template loads its SOP through tw_switch_role like every other template (ruling Q9); the
  // enum grows by one without dropping or reordering a role, and the reviewer gets no agent_id or transition.
  const res = await switchRoleTool("ticket-reviewer");
  assert.equal(res.error, undefined, `served without error: ${res.error}`);
  assert.equal(res.role, "ticket-reviewer", "role echoed");
  assert.equal(res.recommended_model, "opus", "recommended model opus");
  assert.match(res.instruction, /Recommended model for this role: opus\./, "instruction names the opus recommendation");
  const sop = standInInstall(res.sop);
  assert.ok(sop.includes("# Skill: ticket-reviewer"), "the ticket-reviewer SOP heading");
  assert.ok(!sop.includes("recommended_model:"), "frontmatter stripped, as for every role");
  assert.ok(!sop.includes("<agc install>"), "the install placeholder is filled");
  assert.ok(sop.includes(standInPlaceholder(S4.checks[4])), "check 5 names the checkers by the serving install path");

  // Both enum forms: the ten earlier roles in their order, ticket-reviewer appended.
  const sw = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.deepEqual(sw.inputSchema.properties.role.enum, [...ROLES_BEFORE, "ticket-reviewer"], "JSON Schema enum: earlier roles kept in order, ticket-reviewer last");
  for (const role of ROLES_BEFORE) {
    const r = await switchRoleTool(role);
    assert.equal(r.error, undefined, `earlier role ${role} still accepted: ${r.error}`);
    assert.equal(r.role, role);
  }
  await assert.rejects(
    () => Promise.resolve().then(() => sw.run({ workspace_path: mkWs(), role: "not-a-role" })),
    "the zod enum still rejects an unknown role",
  );

  // Not a routing-chain role: no transition, no next_role value, no dispatch_pins key.
  assert.ok(!/ticket-reviewer/.test(read("tools", "transitions.ts")), "tools/transitions.ts does not name ticket-reviewer");
  const us = TOOL_REGISTRY.find((t) => t.name === "tw_update_state");
  assert.ok(!us.inputSchema.properties.next_role.enum.includes("ticket-reviewer"), "next_role enum excludes ticket-reviewer");
  assert.ok(!Object.keys(us.inputSchema.properties.dispatch_pins.properties).includes("ticket-reviewer"), "dispatch_pins has no ticket-reviewer key");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — The subagent template
// ---------------------------------------------------------------------------------------------------------------

test("S3: templates/claude-code-agents/ticket-reviewer.md pins model opus, carries the watermark line, and loads its SOP with tw_get_state then tw_switch_role(ticket-reviewer)", () => {
  // WHY: spec-workshop dispatches the reviewer in a clean context on opus (ruling Q2); the template is how a
  // Claude Code host gets that context, and it must load the SOP the server serves, not a copy.
  const rel = path.join("templates", "claude-code-agents", "ticket-reviewer.md");
  assert.ok(exists(rel), `${rel} exists`);
  const tpl = read(rel);
  assert.equal(tpl, TEMPLATE_COPY, "the template is the spec's Copy byte for byte");
  const lines = tpl.split("\n");
  assert.equal(lines.length, 10, "9 lines and one trailing newline");
  assert.equal(lines[0], "---");
  assert.equal(lines[1], "name: ticket-reviewer");
  assert.equal(lines[2], "model: opus", "model pinned to opus");
  assert.ok(tpl.includes("CRITICAL: End every reply with `— @ticket-reviewer (<the model tier you were actually invoked with>)` per Constitution §1 (watermark)."), "watermark line");
  const get = tpl.indexOf("`tw_get_state`");
  const swi = tpl.indexOf("`tw_switch_role(\"ticket-reviewer\")`");
  assert.ok(get !== -1 && swi !== -1 && get < swi, "tw_get_state, then tw_switch_role(\"ticket-reviewer\")");
  // The tier the template pins equals the tier the SOP recommends.
  assert.match(sopFile(), /^---\nrecommended_model: opus\n---\n/, "SOP frontmatter recommends opus too");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — What the reviewer reads and checks
// ---------------------------------------------------------------------------------------------------------------

test("S4: the served ticket-reviewer SOP reads only sources, asks why each ticket is cut so, checks six things, writes nothing, never approves, and asks for a fresh session", async () => {
  // WHY: the reviewer is independent only if it judges from the sources, not from the conversation that produced
  // the tickets; the six checks are what the author missed before (an unsourced fact, a missing test path, a wave
  // the checker rejects), and the approval stays the human's.
  assert.equal(sopFile(), SOP_COPY, "content/skill-ticket-reviewer.md is the spec's Copy byte for byte");

  const served = await servedSop();
  const prompt = composed("skill-ticket-reviewer.md", TR_DESCRIPTION);
  for (const [where, text] of [["tw_switch_role", served], ["composed prompt", prompt]]) {
    assert.ok(text.includes(`${S4.readOnly} ${S4.freshSession}`), `${where}: reads only the sources, never the conversation; a used session stops for a fresh one`);
    assert.ok(text.includes(S4.why), `${where}: asks of every ticket why it is cut this way`);
    const checks = between(text, S4.why, "## Blocking and closing", `${where} checks`);
    const numbered = checks.split("\n").filter((l) => /^\d+\. /.test(l));
    assert.deepEqual(numbered, S4.checks.map(standInPlaceholder), `${where}: exactly the six checks, in order`);
    assert.ok(text.includes(S4.neverApprove), `${where}: returns challenges, never an approval`);
    assert.ok(text.includes(S4.writesNothing), `${where}: writes no file and calls no state-writing tool`);
  }

  // The whole SOP passes the content-wide rules.
  scanServedText(SOP_COPY, "SOP Copy");
  scanServedText(sopFile(), "content/skill-ticket-reviewer.md");
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — Challenges close only on evidence
// ---------------------------------------------------------------------------------------------------------------

test("S5: the served SOP blocks only on lane-stopping challenges, closes each by fix, re-run evidence or the human's ruling, caps rounds at two, and replies close only when none is open", async () => {
  // WHY: without a closing rule a review either rubber-stamps (an argument closes it) or loops (a ruling is
  // re-argued forever); evidence the reviewer re-runs, the human's word and a two-round cap prevent both.
  const served = await servedSop();
  const prompt = composed("skill-ticket-reviewer.md", TR_DESCRIPTION);
  for (const [where, text] of [["tw_switch_role", served], ["composed prompt", prompt]]) {
    assert.ok(text.includes(S5.blocking), `${where}: what blocks; wording and format notes are advice and count no round`);
    assert.ok(text.includes(`${S5.closeWays}\n\n${S5.fixed}\n${S5.refuted}\n${S5.ruled}\n`), `${where}: exactly three ways to close, as a list`);
    assert.ok(text.includes(S5.rulingAndRounds), `${where}: a ruling challenge goes to the human, not raised again; at most two rounds`);
    assert.ok(text.includes(S5.close), `${where}: reply close only when no blocking challenge is open`);
    const sec = between(text, "## Blocking and closing", "## Governance state", `${where} blocking section`);
    assert.equal(count(sec, "\n- **"), 3, `${where}: no fourth way to close`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — spec-workshop dispatches the reviewer before approval
// ---------------------------------------------------------------------------------------------------------------

test("S6: served spec-workshop step 5 dispatches the ticket reviewer before approval (full and short form), with the no-subagent fallback, fix and ruling handling, the close rule and the review record line", () => {
  // WHY: the reviewer only helps if the workshop always runs it before asking for approval, in both forms, and
  // on hosts without subagents too; the record line makes the review citable next to the approval row.
  const text = composed("skill-spec-workshop.md", SW_DESCRIPTION);
  const s5 = between(text, "5. **Done condition**", "6. **End without filing**", "step 5");
  assert.ok(
    s5.includes([SW.anchor, ...SW_NEW, SW.next].join(" ")),
    "the four sentences sit after the verification sentence and directly before the Figma sentence, one space apart",
  );
  assert.ok(s5.trimEnd().endsWith(SW.pushback), "the accept-all sentence stays the closing sentence of step 5");
  assert.ok(SW.dispatch.includes("in the full steps and the short form alike"), "sanity: the dispatch sentence covers the short form");
  const iDispatch = s5.indexOf(SW.dispatch);
  assert.ok(iDispatch < s5.indexOf(SW.close) && s5.indexOf(SW.close) < s5.indexOf(SW.pushback), "dispatch, then the close rule, before the approval ask");
  for (const s of SW_NEW) {
    assert.equal(count(text, s), 1, `served exactly once: ${s.slice(0, 60)}`);
    scanServedText(s, `step 5 sentence ${s.slice(0, 40)}`);
  }
  // The short form stays byte-identical (its coverage is the dispatch sentence above).
  assert.equal(between(text, "## Short form", "## Outputs", "short form"), SW.shortForm, "short form unchanged");
  // Six numbered steps.
  const steps = between(read("content", "skill-spec-workshop.md"), "## Steps", "## Short form", "steps");
  assert.equal((steps.match(/^\d\. \*\*/gm) || []).length, 6, "the SOP keeps six numbered steps");
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — Docs count and list the new prompt
// ---------------------------------------------------------------------------------------------------------------

const WORDS = { 13: "thirteen", 14: "fourteen", 15: "fifteen" };

/** Every capture of `re` (global) in `text`; asserts at least one exists. */
function allCaptures(text, re, label) {
  const hits = [...text.matchAll(re)].map((m) => m[1]);
  assert.ok(hits.length > 0, `${label}: line not found (${re})`);
  return hits;
}

test("S7: CLAUDE.md, README.md, docs/architecture.md, docs/install.md and CONTRIBUTING.md count 15 prompts, 13 templates and 15 single-file role SOPs, and list ticket-reviewer", () => {
  // WHY: a doc count that disagrees with the registry sends a reader looking for a prompt that is not there, or
  // hides one that is; counts are fixed numbers (ruling Q18), checked against the registry and the files on disk.
  const nPrompts = PROMPT_REGISTRY.length;
  assert.equal(nPrompts, 15, "fifteen prompts registered");
  const nTemplates = fs.readdirSync(path.join(ROOT, "templates", "claude-code-agents")).filter((f) => f.endsWith(".md")).length;
  assert.equal(nTemplates, 13, "thirteen templates on disk");
  const nSkills = fs.readdirSync(path.join(ROOT, "content")).filter((f) => f.startsWith("skill-") && f.endsWith(".md")).length;
  assert.equal(nSkills, 15, "fifteen single-file role SOPs on disk");

  const CLAUDE = read("CLAUDE.md");
  const README = read("README.md");
  const ARCH = read("docs", "architecture.md");
  const INSTALL = read("docs", "install.md");
  const CONTRIB = read("CONTRIBUTING.md");

  // Prompt counts: every one says 15.
  const promptCounts = [
    ["CLAUDE.md registered role prompts", allCaptures(CLAUDE, /\b(\d+) registered role prompts\b/g, "CLAUDE.md")],
    ["CLAUDE.md prompts are registered", allCaptures(CLAUDE, /\b([A-Z][a-z]+) prompts are registered\b/g, "CLAUDE.md").map((w) => w.toLowerCase())],
    ["docs/architecture.md registered prompts", allCaptures(ARCH, /\b(\d+) registered prompts \(tools\/registry\.ts\)/g, "docs/architecture.md")],
    ["docs/install.md registered prompts", allCaptures(INSTALL, /\bAll (\d+) registered prompts\b/g, "docs/install.md")],
    ["CONTRIBUTING.md prompts registered", allCaptures(CONTRIB, /\b(\d+) prompts registered\./g, "CONTRIBUTING.md")],
  ];
  for (const [label, hits] of promptCounts) {
    for (const h of hits) assert.ok(h === String(nPrompts) || h === WORDS[nPrompts], `${label}: says ${h}, registry has ${nPrompts}`);
  }

  // Prompt lists include ticket-reviewer.
  const claudeList = CLAUDE.split("\n").find((l) => l.includes("`conductor`) or, if you opt in, the SessionStart hook.") || l.includes("`ticket-reviewer`) or, if you opt in, the SessionStart hook."));
  assert.ok(claudeList && claudeList.includes("`conductor`, `ticket-reviewer`) or, if you opt in"), `CLAUDE.md prompt list ends with ticket-reviewer: ${claudeList}`);
  assert.ok(CLAUDE.includes("`integrator`, `spec-workshop`, `conductor`, `ticket-reviewer`) use matching `content/skill-<role>.md` file names"), "CLAUDE.md per-role list includes ticket-reviewer");
  assert.ok(CLAUDE.includes("the other thirteen"), "CLAUDE.md: the per-role sentence counts thirteen");
  assert.ok(CLAUDE.includes("(`integrator`, `spec-workshop` and `conductor` are prompt-only — not `tw_switch_role` / `agent_id` roles). `ticket-reviewer` is loaded through `tw_switch_role` but is not an `agent_id` role."), "CLAUDE.md: a separate sentence for ticket-reviewer (ruling Q19)");
  assert.ok(CLAUDE.includes("ticket-reviewer role (also loaded by tw_switch_role; not an agent_id role)"), "CLAUDE.md Layout names prompts/ticket-reviewer.ts");
  assert.equal(CLAUDE.split("\n").length - 1, 251, "CLAUDE.md stays 251 lines");
  const archBox = between(ARCH, "registered prompts (tools/registry.ts):", "├── Layer 2", "docs/architecture.md prompt box");
  assert.ok(/\bticket-reviewer\b/.test(archBox), "docs/architecture.md prompt box lists ticket-reviewer");
  const installList = between(INSTALL, "registered prompts (`tools/registry.ts` → `PROMPT_REGISTRY`):", "Want shorter aliases", "docs/install.md prompt list");
  const bullets = installList.split("\n").filter((l) => l.startsWith("- `/mcp__agent-governance-mcp__"));
  assert.equal(bullets.length, nPrompts, "docs/install.md lists one bullet per registered prompt");
  assert.ok(bullets.some((l) => l.startsWith("- `/mcp__agent-governance-mcp__ticket-reviewer`")), "docs/install.md lists ticket-reviewer");
  const contribList = CONTRIB.split("\n").find((l) => /^\s+code-reviewer,qa-engineer,doc-writer,release-engineer/.test(l));
  assert.ok(contribList && contribList.includes("ticket-reviewer}.ts"), `CONTRIBUTING.md prompt-file list includes ticket-reviewer: ${contribList}`);
  assert.ok(/^\| ticket-reviewer\s+\| high\s+\| `opus`\s+\|/m.test(README), "README.md role table lists ticket-reviewer (opus)");

  // Subagent template counts: every one says 13.
  const templateCounts = [
    ["CLAUDE.md", allCaptures(CLAUDE, /templates\/claude-code-agents\/ (\d+) model-pinned/g, "CLAUDE.md template count")],
    ["CONTRIBUTING.md", allCaptures(CONTRIB, /claude-code-agents\/\s+#\s+(\d+) model-pinned/g, "CONTRIBUTING.md template count")],
    ["docs/architecture.md", allCaptures(ARCH, /^(\d+) templates ship pre-pinned/gm, "docs/architecture.md template count")],
    ["README.md", allCaptures(README, /copy the (\d+) templates into your Claude Code agents dir/g, "README.md template count")],
  ];
  for (const [label, hits] of templateCounts) {
    for (const h of hits) assert.equal(Number(h), nTemplates, `${label}: template count says ${h}`);
  }

  // Single-file role SOP counts: every one says 15.
  const skillCounts = [
    ["README.md", allCaptures(README, /for the (\w+) single-file roles/g, "README.md single-file count")],
    ["CONTRIBUTING.md", allCaptures(CONTRIB, /per-role SOPs \((\d+) single-file roles\)/g, "CONTRIBUTING.md single-file count")],
  ];
  for (const [label, hits] of skillCounts) {
    for (const h of hits) assert.ok(h === String(nSkills) || h === WORDS[nSkills], `${label}: single-file role count says ${h}`);
  }
});
