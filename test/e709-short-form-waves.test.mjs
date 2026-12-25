import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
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
function mkDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e709-")));
  made.push(dir);
  return dir;
}
function mkWs() {
  const ws = mkDir();
  fs.mkdirSync(path.join(ws, ".current"));
  return ws;
}

const ROLE = "spec-workshop";
const SEP = "\n\n---\n\n";

function promptSop() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === ROLE);
  assert.ok(entry, `the ${ROLE} prompt is registered`);
  setActiveStorage(new FileHandoffStorage());
  const text = buildPromptForRole(entry.skillFile, entry.description, mkWs()).messages[0].content.text;
  const at = text.indexOf(`# Skill: ${ROLE}`);
  assert.ok(at !== -1, `the ${ROLE} prompt holds its SOP`);
  const end = text.indexOf(SEP, at);
  return text.slice(at, end === -1 ? text.length : end);
}

async function switchRoleSop() {
  const tool = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(tool, "tw_switch_role is registered");
  const res = JSON.parse((await tool.run({ workspace_path: mkWs(), role: ROLE })).content[0].text);
  assert.equal(res.error, undefined, `tw_switch_role serves without error: ${res.error}`);
  return res.sop;
}

const servedSops = async () => [
  ["prompt", promptSop()],
  ["tw_switch_role", await switchRoleSop()],
];

function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: missing: ${start}`);
  const j = text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: missing after "${start}": ${end}`);
  return text.slice(i, j);
}

function inOrder(text, phrases, label) {
  let from = 0;
  for (const p of phrases) {
    const at = text.indexOf(p, from);
    assert.ok(at !== -1, `${label}: must say, in this order: ${phrases.join(" … ")} (missing: ${p})`);
    from = at + p.length;
  }
}

function oneWith(parts, phrase, label) {
  const found = parts.filter((p) => p.includes(phrase));
  assert.equal(found.length, 1, `${label}: exactly one part says: ${phrase}`);
  return found[0];
}

test("S1 — The short form writes a wave table, and one confirmation approves both", async () => {
  for (const [label, sop] of await servedSops()) {
    const form = between(sop, "## Short form\n", "\n## ", label);
    inOrder(form, [
      "write the ticket file with its scenarios and their verifications",
      "a wave table in the record, one row per ticket",
      "run the checks of step 5",
      "then ask for one confirmation, which approves both",
      "when the human declines, delete the ticket file",
    ], `${label}: the files and their checks come before the one confirmation`);
    assert.equal(form.split("confirmation").length - 1, 1, `${label}: the short form asks once`);
    assert.doesNotMatch(sop, /\b(?:no|without an?|never an?) wave table/i, `${label}: nothing says that a form has no wave table`);
  }
});

const TICKET = `---
id: E901
title: 'A small change'
priority: P2
depends on: []
allowed paths: [src/one.ts, 'test/e901-*.test.mjs']
needs device or person: no
status: not started
source:
---

## Context

One small change.

## Scenarios

### S1 — It works

- Given the program
- When it runs
- Then it prints one line
- Verification: automated test
`;

const RULINGS = [
  "# A small change",
  "",
  "## Rulings",
  "",
  "| # | date | question | ruling | replaces |",
  "|---|---|---|---|---|",
  "| Q1 | 2026-12-25 | Does it print one line? | Yes. | — |",
  "",
];
const ONE_ROW = ["## Waves", "", "| wave | ticket | depends on |", "|---|---|---|", "| 1 | E901 | — |", ""];
const APPROVAL = [
  "## Approval",
  "",
  "| date | decided by | content | source |",
  "|---|---|---|---|",
  "| 2026-12-25 | human | The ticket E901 and the wave table | this session |",
  "",
];

const MANIFEST = [
  "# Fan-out: E901",
  "base: abc1234    integration branch: integ/e901",
  "mailbox: ../lanes/_mailbox",
  "",
  "## Lanes",
  "",
  "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 | approval |",
  "|---|---|---|---|---|---|---|---|---|---|",
  "| e901 | E901 | feat/e901-small-change | ../lanes/e901 | `src/one.ts`、`test/e901-*.test.mjs`、`.current/e901/**` | `src/two.ts` | 做：E901　不做：其他 | 無 | 1 |  |",
  "",
  "## Dispatch pins",
  "",
  "- e901：無 pin。",
  "",
  "## Decisions",
  "",
  "| 日期 | 裁決者 | 內容 | 出處 |",
  "|---|---|---|---|",
  "| 2026-12-25 | 人類 | 核准票檔與波次表 | 討論紀錄 |",
  "",
].join("\n");

function waves(recordLines) {
  const primary = mkDir();
  const put = (rel, text) => {
    const file = path.join(primary, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  };
  put("docs/tickets/E901.md", TICKET);
  const record = put("docs/discussions/2026-12-25-small-change.md", recordLines.join("\n"));
  const manifest = put("specs/fanout-e901.md", MANIFEST);
  return spawnSync(process.execPath, [path.join(ROOT, "scripts", "fanout.mjs"), "waves", manifest, record, "--primary", primary], {
    cwd: primary,
    encoding: "utf8",
  });
}

test("S2 — One row is enough for the integrator to go on", () => {
  const reason =
    "自動：只改順序或分組 — 票組與核准的波次表相同（1 張票），核准的 0 條相依都保留，每條 lane 的擁有檔都在其票的允許路徑內";

  const oneRow = waves([...RULINGS, ...ONE_ROW, ...APPROVAL]);
  assert.equal(oneRow.status, 0, `a table of one row is compared like any other: ${oneRow.stdout}${oneRow.stderr}`);
  assert.equal(oneRow.stdout.trimEnd().split("\n").at(-1), reason, "the last line is the reason for the manifest");

  const noTable = waves([...RULINGS, ...APPROVAL]);
  assert.notEqual(noTable.status, 0, "a record without a wave table still stops the integrator");
  assert.ok(!noTable.stdout.includes("自動："), "and gives it no reason to go on");
});

test("S3 — Approved tickets of several records get one record for their waves", async () => {
  for (const [label, sop] of await servedSops()) {
    const entry = between(sop, "1. **Entry check**", "2. **Check what exists first**", label);
    const sentence = oneWith(entry.split(/(?<=\.) (?=[A-Z])/), "Approved tickets of several records", label);
    inOrder(sentence, [
      "that are to run together fit too",
      "compare their allowed paths",
      "then write a new record that plans their waves in one table",
      "which the human approves once",
      "for that run it replaces the tables of their own records",
    ], label);
  }
});

test("S4 — A ticket of the short form starts like any other", () => {
  const start = between(`${promptSop()}\n## `, "## Start of the run\n", "\n## ", "prompt");
  const bullets = start.split(/^(?=- \*\*)/m).slice(1);

  const short = oneWith(bullets, "For a ticket of the short form", "Start of the run");
  inOrder(short, [
    "the same start",
    "the alternative",
    "two messages",
    "the `teamwork` prompt",
    "then the ticket's path",
    "pm's cut usually needs an approval of its own",
    "`teamwork` does not merge",
    "works without a remote too",
    "never offer it for a ticket with a `Merge:` line",
  ], "the short form's start");
  assert.ok(!short.includes("no check"), "the short form no longer skips the check of the start");

  const check = oneWith(bullets, "conductor.mjs precheck --record <record>", "Start of the run");
  inOrder(check, [
    "It does not read the tickets",
    "depends on a ticket outside the wave table that is not `done`",
    "say with the start that the run has to wait for it",
  ], "what precheck leaves to the role");
});
