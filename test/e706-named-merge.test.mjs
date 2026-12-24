import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { PROMPT_REGISTRY, TOOL_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const FEATURE = "e706-probe";
const SEP = "\n\n---\n\n";
const MODES = [
  { prompt: "teamwork-lite", chain: false, design: false },
  { prompt: "teamwork-lite", chain: false, design: true },
  { prompt: "sr-engineer", chain: true, design: false },
  { prompt: "sr-engineer", chain: true, design: true },
];
const INTEGRATOR_GRANT = "  - **Integrator-only grant**: ";
const TICKET_MERGE = "  - **Ticket-named merge**";
const OWN_CHANGE = "  - **The role's own change in such a ticket**";

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function tempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e706-"));
  made.push(dir);
  return dir;
}

async function workspace({ design = false } = {}) {
  const ws = tempDir();
  const storage = new FileHandoffStorage();
  setActiveStorage(storage);
  await storage.writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"));
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

function promptText(name, ws) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

async function switchRoleSop(role) {
  const tool = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(tool, "tw_switch_role is registered");
  const res = JSON.parse((await tool.run({ workspace_path: await workspace(), role })).content[0].text);
  assert.equal(res.error, undefined, `tw_switch_role("${role}") serves without error: ${res.error}`);
  return res.sop;
}

function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: missing: ${start}`);
  const j = text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: missing after "${start}": ${end}`);
  return text.slice(i, j);
}

function theLine(lines, start, label) {
  const found = lines.filter((l) => l.startsWith(start));
  assert.equal(found.length, 1, `${label}: one line starts with: ${start}`);
  return found[0];
}

function says(text, phrases, label) {
  for (const p of phrases) assert.ok(text.includes(p), `${label}: must say: ${p}`);
}

function inOrder(text, phrases, label) {
  let from = 0;
  for (const p of phrases) {
    const at = text.indexOf(p, from);
    assert.ok(at !== -1, `${label}: must say, in this order: ${phrases.join(" … ")} (missing: ${p})`);
    from = at + p.length;
  }
}

async function servedConstitutions() {
  const served = [];
  for (const { prompt, chain, design } of MODES) {
    const label = `${prompt}, design ${design}`;
    const text = promptText(prompt, await workspace({ design }));
    const constitution = text.slice(0, text.indexOf(SEP));
    assert.equal(/^### 3\.1 /m.test(constitution), chain, `${label}: the chain section is ${chain ? "" : "not "}served`);
    assert.equal(constitution.includes("**Self-converge relaxation"), design, `${label}: the design rules are ${design ? "" : "not "}served`);
    const section6 = between(constitution, "\n## 6. ", "\n## 7. ", label).split("\n");
    served.push({ label, constitution, section6 });
  }
  return served;
}

test("S1: in every dispatch mode section 6 lets sr-engineer make the one merge that a human-approved ticket names, forbids every other merge, and undoes one that cannot be finished", async () => {
  for (const { label, section6 } of await servedConstitutions()) {
    const merge = theLine(section6, TICKET_MERGE, label);
    says(merge, [
      "the one exception to the integrator-only grant",
      "a ticket that the human approved may name one commit in a `Merge:` line of its Context",
      "an agent ruling never adds, changes or approves that line",
      "In that ticket's lane sr-engineer may run `git merge --no-ff <that commit>` once",
      "with the ticket id in the title (`-m`)",
      "resolve every conflict and commit",
      "Every other merge stays forbidden",
      "Start only when no tracked file has an uncommitted change",
      "while the merge is open, stage only its files, never with `git add -A`",
      "Go on with a merge that an earlier session left open",
      "an aborted attempt is not the one merge",
      "the number of conflicts is no reason",
      "When git refuses to begin, STOP at once",
      "Commit the stopped ticket only when no merge is open",
    ], label);
    inOrder(merge, [
      "When a merge that has begun cannot be finished",
      "stage every file of the merge that still has an unstaged edit",
      "one that it deletes and that was created again included",
      "never a state file",
      "then run `git merge --abort`",
      "allowed for this merge only",
      "and STOP as above",
    ], `${label}, a merge that cannot be finished`);

    const integrator = theLine(section6, INTEGRATOR_GRANT, label);
    assert.ok(
      integrator.startsWith(`${INTEGRATOR_GRANT}only the \`integrator\` role may also run \`git merge --no-ff\`, `),
      `${label}: the integrator's grant is still the integrator's only`,
    );
    assert.deepEqual(
      section6.filter((l) => l.includes("`git merge --no-ff")),
      [integrator, merge],
      `${label}: no line but the integrator's grant and the ticket's grants a merge`,
    );
    assert.deepEqual(
      section6.filter((l) => l.includes("`git merge --abort`")),
      [merge],
      `${label}: the abort is allowed for the ticket's merge only`,
    );
  }
});

test("S2: in every dispatch mode section 6 counts only what was resolved by hand and the lane's other commits as the role's own change, and lets sr-engineer resolve conflicts in test files", async () => {
  const srSop = promptText("sr-engineer", await workspace());
  for (const { label, constitution, section6 } of await servedConstitutions()) {
    const merge = theLine(section6, TICKET_MERGE, label);
    const own = theLine(section6, OWN_CHANGE, label);
    assert.equal(
      section6.indexOf(own),
      section6.indexOf(merge) + 1,
      `${label}: "such a ticket" is the one of the line before`,
    );
    inOrder(own, [
      "*Test ownership* and *Comment discipline*",
      "the comment warnings of `agc check` included",
      "cover only what `git show --remerge-diff <merge commit>` lists",
      "and the lane's other commits (`git log --first-parent --no-merges <base>..HEAD`)",
      "the *Build gate* and the full suite cover everything",
    ], `${label}, what counts`);
    says(own, [
      "pm cuts the merge as a task of its own, to which the `task_size` budget does not apply, however many files are in conflict",
      "sr-engineer resolves the conflicts in test files too, in the merge commit only",
      "every other change to a test stays with qa-engineer",
    ], label);

    const neverEdits = "sr-engineer never edits a test qa-engineer wrote";
    const noOthers = "No other exceptions";
    const preWritten = "Never edit a pre-written test";
    inOrder(own, [
      "This overrides by name",
      `*${neverEdits}*`,
      `*${noOthers}*`,
      "(*Test ownership*)",
      `*${preWritten}*`,
      "(`skill-sr-engineer`)",
    ], `${label}, the sentences it overrides`);
    const ownership = theLine(constitution.split("\n"), "- **Test ownership**", label);
    says(ownership, [neverEdits, noOthers], `${label}, the overridden sentences of Test ownership`);
  }
  says(srSop.slice(srSop.indexOf("# Skill: sr-engineer")), ["Never edit a pre-written test"], "the overridden sentence of the sr-engineer SOP");
});

test("S3: git show --remerge-diff on a merge commit lists the file whose conflict was resolved by hand, and no file that the merge only brought in", () => {
  const repo = tempDir();
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
  Object.assign(env, {
    GIT_CONFIG_GLOBAL: os.devNull,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "E706 Test",
    GIT_AUTHOR_EMAIL: "e706@example.invalid",
    GIT_COMMITTER_NAME: "E706 Test",
    GIT_COMMITTER_EMAIL: "e706@example.invalid",
  });
  const git = (...args) => execFileSync("git", args, { cwd: repo, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const write = (file, text) => fs.writeFileSync(path.join(repo, file), text);
  const commit = (title) => {
    git("add", "-A");
    git("commit", "-q", "-m", title);
  };
  const listed = (...args) => git(...args).split("\n").filter(Boolean).sort();
  const lines = (first, last) => [first, "2", "3", "4", "5", "6", "7", "8", last, ""].join("\n");

  git("init", "-q", "-b", "main");
  write("conflict.txt", "base\n");
  write("automatic.txt", lines("1", "9"));
  commit("base");
  git("switch", "-q", "-c", "upstream");
  write("conflict.txt", "upstream\n");
  write("automatic.txt", lines("1", "9 upstream"));
  write("new-a.txt", "a\n");
  write("new-b.txt", "b\n");
  commit("upstream");
  git("switch", "-q", "-c", "lane", "main");
  write("conflict.txt", "lane\n");
  write("automatic.txt", lines("1 lane", "9"));
  commit("lane");

  const merge = spawnSync("git", ["merge", "--no-ff", "-m", "merge", "upstream"], { cwd: repo, env, encoding: "utf8" });
  assert.equal(merge.status, 1, `the merge stops on a conflict: ${merge.stdout}${merge.stderr}`);
  assert.deepEqual(listed("diff", "--name-only", "--diff-filter=U"), ["conflict.txt"], "one file is in conflict");
  write("conflict.txt", "lane and upstream\n");
  commit("merge");

  assert.deepEqual(
    listed("diff", "--name-only", "HEAD^1", "HEAD"),
    ["automatic.txt", "conflict.txt", "new-a.txt", "new-b.txt"],
    "against the lane before it, the merge changes every file",
  );
  assert.deepEqual(
    listed("show", "--remerge-diff", "--format=", "--name-only", "HEAD"),
    ["conflict.txt"],
    "only the file that was resolved by hand is listed",
  );
});

test("S4: for a ticket with a Merge: line the code-reviewer SOP reads the remerge diff and the lane's other commits instead of the diff against the base", async () => {
  const prompt = promptText("code-reviewer", await workspace());
  const served = [
    ["code-reviewer prompt", prompt.slice(prompt.indexOf("# Skill: code-reviewer"))],
    ["tw_switch_role code-reviewer", await switchRoleSop("code-reviewer")],
  ];
  for (const [label, sop] of served) {
    const step3 = between(sop, "\n3. **Read inputs**", "\n4. ", label);
    inOrder(step3, [
      "`git diff <base>...HEAD` is the primary artifact",
      "For a ticket with a `Merge:` line the diff",
      "is instead `git show --remerge-diff <merge commit>`",
      "and the lane's other commits (`git log --first-parent --no-merges -p <base>..HEAD`)",
    ], `${label}, step 3`);
  }
});

test("S6: the ticket checker reports no problem for a ticket whose Context has a Merge: line", () => {
  const file = path.join(tempDir(), "E900.md");
  fs.writeFileSync(file, [
    "---",
    "id: E900",
    "title: Update from the upstream project",
    "priority: P2",
    "depends on: []",
    "allowed paths: ['src/**']",
    "needs device or person: no",
    "status: not started",
    "---",
    "",
    "## Context",
    "",
    "The upstream project fixed its parser.",
    "",
    `Merge: ${"0123456789".repeat(4)} — the release of the upstream project`,
    "",
    "## Scenarios",
    "",
    "### S1 — The parser reads an empty file",
    "",
    "- Given an empty file",
    "- When the parser reads it",
    "- Then it reports no error",
    "- Verification: automated test",
    "",
  ].join("\n"));
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "check-tickets.mjs"), file], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^check-tickets: 1 file\(s\), 1 scenario\(s\), 0 problem\(s\)$/m);
});
