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
  "Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check eight things:";
const TR_CHECK7 =
  "7. Every claim the record or a ticket makes about what an artifact contains, who reads it, or what a process can or cannot do holds for a real instance: open an existing file of that kind, or the code that enforces the rule, and confirm the claim against it, not only against the rule text it cites. A claim a scenario or a ruling depends on that the instance contradicts, or that no instance or enforcing code can confirm, is a blocking challenge.";
const TR_DESCRIPTION =
  "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.";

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

test("S1: the served Checks list has eight items, the opening says eight, and item 7 confirms each claim about an artifact, its readers or a process against a real instance or the enforcing code, not only the cited rule text", async () => {
  for (const [where, text] of await servedTexts()) {
    const { opening, items } = checksOf(text, where);
    assert.equal(opening, TR_OPENING, `${where}: the opening sentence says eight (tr.opening)`);
    assert.equal(items.length, 8, `${where}: eight numbered checks, got ${items.length}`);
    assert.deepEqual(items.map((l) => l.match(/^(\d+)\. /)[1]), ["1", "2", "3", "4", "5", "6", "7", "8"], `${where}: numbered 1-8 in order`);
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
