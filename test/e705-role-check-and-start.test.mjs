import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { PROMPT_REGISTRY, TOOL_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e705-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

const INSTALL = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standInInstall = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join(INSTALL), text);

const SEP = "\n\n---\n\n";
const WINDOW_COMMAND =
  `claude --permission-mode bypassPermissions --settings '{"permissions":{"denyInsteadOfPrompting":true}}'`;

const FOUR_POINTS = [
  "the chain's roles can carry out",
  "under the constitution and their SOPs",
  `\`${INSTALL}/content/skill-<role>.md\``,
  "each git operation it needs is granted to the role that would run it",
  "the code compiles at every hand-off that the *Build gate* covers",
  "the work divides into tasks within the `task_size` budget",
  "each file, tests included, has a role that may write it",
];

function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: missing: ${start}`);
  const j = text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: missing after "${start}": ${end}`);
  return text.slice(i, j);
}

function says(text, phrases, label) {
  const flat = text.toLowerCase();
  for (const p of phrases) assert.ok(flat.includes(p.toLowerCase()), `${label}: must say: ${p}`);
}

function inOrder(text, phrases, label) {
  let from = 0;
  for (const p of phrases) {
    const at = text.indexOf(p, from);
    assert.ok(at !== -1, `${label}: must say, in this order: ${phrases.join(" … ")} (missing: ${p})`);
    from = at + p.length;
  }
}

function promptSop(name) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  setActiveStorage(new FileHandoffStorage());
  const text = standInInstall(buildPromptForRole(entry.skillFile, entry.description, mkWs()).messages[0].content.text);
  const at = text.indexOf(`# Skill: ${name}`);
  assert.ok(at !== -1, `the ${name} prompt holds its SOP`);
  const end = text.indexOf(SEP, at);
  return text.slice(at, end === -1 ? text.length : end);
}

async function switchRoleSop(role) {
  const tool = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(tool, "tw_switch_role is registered");
  const res = JSON.parse((await tool.run({ workspace_path: mkWs(), role })).content[0].text);
  assert.equal(res.error, undefined, `tw_switch_role("${role}") serves without error: ${res.error}`);
  return standInInstall(res.sop);
}

async function servedSops(role) {
  return [
    [`${role} prompt`, promptSop(role)],
    [`tw_switch_role ${role}`, await switchRoleSop(role)],
  ];
}

test("S1: spec-workshop asks before approval whether the chain's roles can carry out every ticket: git grants, the Build gate, the task_size budget and who may write each file", async () => {
  for (const [label, sop] of await servedSops("spec-workshop")) {
    const step5 = between(sop, "5. **Done condition**", "6. **End without filing**", label);
    const sentence = step5.split(/(?<=\.) (?=[A-Z])/).filter((s) => s.includes("the chain's roles can carry out"));
    assert.equal(sentence.length, 1, `${label}: one sentence of the done condition asks what the roles may do`);
    says(sentence[0], ["the work is ready only when", "every ticket", ...FOUR_POINTS], label);
    assert.ok(
      step5.indexOf(sentence[0]) < step5.indexOf("Before asking for approval"),
      `${label}: the check is part of the done condition, before the approval is asked for`,
    );
  }
});

test("S2: ticket-reviewer reads the constitution and the SOPs of the chain's roles, and its eighth check blocks a ticket that the chain's roles cannot carry out", async () => {
  for (const [label, sop] of await servedSops("ticket-reviewer")) {
    const readList = between(sop, "Read only ", "; never the conversation", `${label}, What you read`);
    says(readList, ["the constitution", "the SOPs of the chain's roles", "the code"], `${label}, What you read`);

    const checks = between(sop, "## Checks\n", "## Blocking and closing", label);
    says(checks, ["Then check eight things:"], label);
    const numbered = checks.split("\n").filter((l) => /^\d+\. /.test(l));
    assert.deepEqual(
      numbered.map((l) => Number(l.split(".")[0])),
      [1, 2, 3, 4, 5, 6, 7, 8],
      `${label}: as many numbered checks as the sentence before the list says`,
    );
    says(numbered[7], [...FOUR_POINTS, "A ticket that fails this check is a blocking challenge."], `${label}, check 8`);
  }
});

test("S3: the last section of the spec-workshop SOP brings main up to date, runs precheck, and gives the human the window command and two messages for each way to start the run", () => {
  const sop = promptSop("spec-workshop");
  const last = sop.slice(sop.lastIndexOf("\n## ") + 1);
  assert.equal(last.split("\n")[0], "## Start of the run", "the start is the last section of the SOP");
  assert.ok(!last.includes("<agc install>"), "the install directory is filled in");
  says(last, ["Only in the session with the human; a subagent skips this section."], "who follows the section");

  const precheck = `node ${INSTALL}/scripts/conductor.mjs precheck --record <record>`;
  inOrder(last, [
    "wait until it is on the target branch, by a direct push or by its pull request",
    "`git -c pull.rebase=false pull --ff-only` on `main` in the primary checkout",
    `\`${precheck}\``,
    "On exit 1, pass every `not ready — <reason>` line on to the human with its fix",
    "on exit 0, give the human this command to paste in the primary checkout",
    WINDOW_COMMAND,
    "runs commands without asking",
    "refuses any that would still need a Yes / No answer",
  ], "record, pull, precheck, unmet conditions, window");
  assert.equal(
    last.split("\n").filter((l) => l.trim() === WINDOW_COMMAND).length,
    1,
    "the window command stands alone on one line, ready to paste",
  );

  const bullets = last.split(/^(?=- \*\*)/m).slice(1);
  const bullet = (phrase) => {
    const found = bullets.filter((b) => b.includes(phrase));
    assert.equal(found.length, 1, `one bullet says: ${phrase}`);
    return found[0];
  };
  inOrder(bullet(WINDOW_COMMAND), [
    "two messages",
    "`/mcp__agent-governance-mcp__conductor`",
    "`/agent-governance-mcp:conductor` where the first is unknown",
    "then the record's path",
  ], "the conductor's messages");
  inOrder(bullet("When a condition cannot be met on this machine"), [
    "two other messages",
    "the `integrator` prompt",
    "then `fan-out <record>`",
  ], "the integrator's messages");
  inOrder(bullet("For a ticket of the short form"), [
    "two messages",
    "the `teamwork` prompt",
    "then the ticket's path",
  ], "the short form's messages");

  says(last, [
    "Never put the second message on the line of the prompt",
    "the text after a prompt's name is taken for the workspace path",
  ], "why there are two messages");
});
