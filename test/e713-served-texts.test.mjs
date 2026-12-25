import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { GATE_REGISTRY } from "../dist/gates/registry.js";
import { buildPromptForRole } from "../dist/prompts/build.js";
import { buildSrEngineerPrompt } from "../dist/prompts/sr-engineer.js";
import { resolveCurrentLanePaths } from "../dist/tools/lane-paths.js";
import { PROMPT_REGISTRY, TOOL_REGISTRY } from "../dist/tools/registry.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLEAN_RUN = { passed: 1, total: 1, failed: 0, exit_code: 0 };
const ARMED_DESIGN = `# design

## Mode

figma

## Visual Baselines

| surface id | source node | baseline path | viewport | route | canonical state | compare region | threshold | notes |
|---|---|---|---|---|---|---|---|---|
| home | n1 | design/f1/home.png | 1x1 | / | open | all | 0 | |

## Visual Structural Assertions

| assertion id | surface | required element/state | source node/token |
|---|---|---|---|
| a1 | home | a button | n1 |
`;

setActiveStorage(new FileHandoffStorage());

const made = [];
after(() => {
  for (const dir of made.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function mkWs() {
  const ws = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e713-")));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"));
  return ws;
}

function put(ws, rel, text) {
  const file = path.join(ws, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const tool = (name) => TOOL_REGISTRY.find((t) => t.name === name);
const fieldText = (name) => tool("tw_update_state").inputSchema.properties[name].description;

async function run(ws, name, args = {}) {
  try {
    const res = await tool(name).run({ workspace_path: ws, ...args });
    return { ok: !res.isError, text: res.content[0].text };
  } catch (err) {
    return { ok: false, text: err.message };
  }
}

async function call(ws, name, args) {
  await run(ws, "tw_get_state");
  return run(ws, name, args);
}

const result = async (ws, name) => JSON.parse((await call(ws, name)).text);
const write = (ws, args) => call(ws, "tw_update_state", { active_feature: "f1", ...args });
const claim = (ws, agent_id, args = {}) => write(ws, { agent_id, status: "In_Progress", ...args });
const judge = (ws, status, args = {}) => write(ws, { agent_id: "code-reviewer", status, ...args });
const pass = (ws, ids, args = {}) =>
  judge(ws, "PASS", { completed_tasks: ids, qa_review: "reviewed", qa_suite_result: CLEAN_RUN, ...args });

function accepted(res, what) {
  assert.ok(res.ok, `${what} must be accepted: ${res.text}`);
  return res.text;
}

function rejected(res, code, what) {
  assert.ok(!res.ok && res.text.startsWith(`⛔ ${code}`), `${what} must be rejected ${code}: ${res.text}`);
  return res.text;
}

function says(text, pattern, where) {
  assert.match(text, pattern, `${where} must say ${pattern}: ${text}`);
}

async function toJudge(ws, ids, pmArgs = {}) {
  for (const id of ids) accepted(await call(ws, "tw_add_task", { task_id: id, description: "a task" }), `adding ${id}`);
  put(ws, "qa_reports/no-new-test_f1.txt", "none\n");
  accepted(await claim(ws, "pm", { cut_approved: true, ...pmArgs }), "pm's claim");
  for (const role of ["qa-engineer", "sr-engineer", "code-reviewer"]) accepted(await claim(ws, role), `${role}'s claim`);
}

const writeReviews = (ws, ids) => ids.forEach((id) => put(ws, `review_reports/review_${id}.md`, "# review\n"));

test("S1: The sr-engineer prompt says that it builds until qa-engineer's tests pass", () => {
  const { description: listed, skillFile } = PROMPT_REGISTRY.find((p) => p.name === "sr-engineer");
  says(listed, /build the ticket until qa-engineer's tests pass/i, "the prompt list");
  says(listed, /no verdict/, "the prompt list");
  for (const opened of [buildPromptForRole(skillFile, listed, mkWs(), false), buildSrEngineerPrompt(mkWs())]) {
    assert.equal(opened.description, listed, "the prompt and the list give one text");
  }
});

test("S2: The texts state the suite-run rule as the server applies it", async () => {
  const ws = mkWs();
  await toJudge(ws, ["T-1"]);
  writeReviews(ws, ["T-1"]);
  const redRun = (failed, args) => pass(ws, ["T-1"], { qa_suite_result: { passed: 1, total: 2, failed, exit_code: 1 }, ...args });

  for (const args of [{}, { review_verdict: "APPROVED" }]) {
    const told = rejected(await redRun(0, args), "REVIEW_VERDICT_STATUS_MISMATCH", "a red run that reports no failure");
    says(told, /failed ≥ 1 equal to the number of/, "the rejection");
  }
  says(fieldText("qa_suite_result"), /failed ≥ 1 equal to the number of/, "qa_suite_result");
  says(fieldText("review_verdict"), /with or without it, the same code also rejects a PASS/, "review_verdict");

  const listed = { manifest_entries: 0, still_red: [], red_off_manifest: [{ test: "a.test.mjs > b", disposition: "red before" }] };
  accepted(await redRun(1, { expected_red_diff: listed }), "a red run with one failure and one listed row");
});

test("S3: The routing fields say which write gets a warning and which is rejected", async () => {
  const warned = JSON.parse(accepted(await claim(mkWs(), "pm", { next_role: "sr-engineer" }), "a next_role that cannot follow"));
  says(String(warned.warnings), /next_role/, "the warning of the accepted write");
  says(fieldText("next_role"), /adds a warning to the result and never rejects the write/, "next_role");

  for (const dispatch_mode of ["feature", "bugfix"]) {
    const ws = mkWs();
    accepted(await claim(ws, "pm", { cut_approved: true, dispatch_mode }), "pm's claim");
    accepted(await claim(ws, "qa-engineer"), "qa-engineer's claim");
    rejected(await claim(ws, "sr-engineer"), "REPRO_MANIFEST_MISSING", `a ${dispatch_mode} hand-off without either file`);
    put(ws, "qa_reports/no-new-test_f1.txt", "none\n");
    accepted(await claim(ws, "sr-engineer"), `a ${dispatch_mode} hand-off with the no-new-test record`);
  }
  says(fieldText("dispatch_mode"), /In both modes the qa-engineer → sr-engineer hand-off is rejected/, "dispatch_mode");
  says(fieldText("dispatch_mode"), /no-new-test_<feature>\.txt/, "dispatch_mode");

  rejected(await write(mkWs(), { status: "In_Progress" }), "AGENT_ID_REQUIRED", "a write without agent_id");
  const unsigned = await write(mkWs(), { status: "PASS" });
  assert.equal(unsigned.ok, false, "a PASS without agent_id is rejected");
  says(unsigned.text, /requires agent_id=\\?"code-reviewer/, "a PASS without agent_id");
  says(fieldText("agent_id"), /Needed on every write: .* rejected AGENT_ID_REQUIRED \(a PASS already by its argument check\)/, "agent_id");
});

test("S4: The texts on roles name the roles that the server accepts", async () => {
  const roles = Object.keys(tool("tw_update_state").inputSchema.properties.dispatch_pins.properties);
  const ws = mkWs();
  for (const role of roles) {
    accepted(await claim(ws, "pm", { dispatch_pins: { [role]: "opus" } }), `a pin for ${role}`);
    for (const field of ["dispatch_pins", "agent_id"]) {
      says(fieldText(field), new RegExp(`(?<![\\w-])${role}(?![\\w-])`), field);
    }
  }
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  const counted = new RegExp(`\\b(\\d+|${words.join("|")}) (?:role names|roles)\\b`, "gi");
  for (const field of ["dispatch_pins", "agent_id"]) {
    for (const [, count] of fieldText(field).matchAll(counted)) {
      const right = [words[roles.length], String(roles.length)].includes(count.toLowerCase());
      assert.ok(right, `${field} counts ${count} roles, the schema ${roles.length}`);
    }
  }
  assert.ok(!(await claim(ws, "pm", { dispatch_pins: { "doc-writer": "opus" } })).ok, "a pin for another name must be rejected");
  rejected(await claim(ws, "doc-writer"), "AGENT_ID_REQUIRED", "another agent name");
});

test("S5: tw_sync and tw_detect_drift ask for no repair of a task that passed in an earlier feature", async () => {
  const ws = mkWs();
  await toJudge(ws, ["T-1"]);
  writeReviews(ws, ["T-1"]);
  accepted(await pass(ws, ["T-1"]), "the PASS");
  assert.deepEqual((await result(ws, "tw_sync")).synced, ["T-1"]);
  accepted(await claim(ws, "pm", { active_feature: "f2" }), "the next feature");

  const { handoffPath, tasksPath } = resolveCurrentLanePaths(ws);
  const files = () => [handoffPath, tasksPath].map((file) => fs.readFileSync(file, "utf-8"));
  const before = files();
  const sync = await result(ws, "tw_sync");
  assert.deepEqual([sync.synced, sync.refusedVibeDrift], [[], ["T-1"]]);
  assert.deepEqual(files(), before, "tw_sync changes neither the handoff nor the task list");
  says(sync.message, /passed in an earlier feature needs nothing \(in file mode tw_detect_drift shows no drift for it, unless its judge report is gone\)/, "the tw_sync message");
  says(sync.message, /any other is vibe drift and needs a code-reviewer PASS/, "the tw_sync message");
  assert.doesNotMatch(sync.message, /qa-engineer/, "qa-engineer gives no PASS");
  assert.doesNotMatch(sync.message, /already matches/, "the task list does not match the handoff while a task is refused");

  const drift = await result(ws, "tw_detect_drift");
  assert.deepEqual([drift.driftDetected, drift.evidenceBackedIds], [false, ["T-1"]]);
  says(drift.details.join("\n"), /tw_sync changes nothing for these tasks/, "the drift report");
});

function nameGiven(text, kind) {
  const found = new RegExp(`T-01a is (${kind}_[\\w.-]+\\.md)`).exec(text);
  assert.ok(found, `the hint gives the name of the ${kind} report of T-01a: ${text}`);
  return found[1];
}

test("S6: A hint names everything that its gate checks", async () => {
  const visual = mkWs();
  put(visual, "design/f1.md", ARMED_DESIGN);
  await toJudge(visual, ["T-01a"], { scope_decision: "single-feature" });
  const absent = rejected(await pass(visual, ["T-01a"]), "VISUAL_EVIDENCE_MISSING", "a PASS without a visual report");
  put(visual, `qa_reports/${nameGiven(absent, "visual")}`, "# visual\n");
  const empty = "an empty visual report under the name that the hint gives";
  const [listing, hint] = rejected(await pass(visual, ["T-01a"]), "VISUAL_REPORT_INCOMPLETE", empty).split("Evidence schema:");
  const sections = [...listing.matchAll(/## ([^,;}]+)/g)].map((m) => m[1]);
  assert.ok(sections.length > 1, `the gate lists the missing sections: ${listing}`);
  for (const section of sections) assert.ok(hint.includes(section), `the hint names the section ${section}: ${hint}`);
  const cited = /skill-reviewer-visual §([^;)]+)/.exec(hint)?.[1];
  const procedure = fs.readFileSync(path.join(ROOT, "content", "skill-reviewer-visual.md"), "utf-8");
  const headings = procedure.split("\n").filter((line) => /^#+ /.test(line));
  assert.ok(cited && headings.some((h) => h.includes(cited)), `the visual procedure has the heading that the hint cites: ${cited}`);

  const review = mkWs();
  await toJudge(review, ["T-01a"]);
  const unwritten = rejected(await pass(review, ["T-01a"]), "MISSING_REVIEW_EVIDENCE", "a PASS without a review report");
  put(review, `review_reports/${nameGiven(unwritten, "review")}`, "# review\n");
  accepted(await pass(review, ["T-01a"]), "a review report under the name that the hint gives");

  const two = mkWs();
  await toJudge(two, ["T-1", "T-2"]);
  writeReviews(two, ["T-1", "T-2"]);
  put(two, "qa_reports/review_T-2.md", "# no recorded verdict\n");
  const both = (review_task_ids) => pass(two, ["T-1", "T-2"], { qa_review: "T-1 and T-2 are fine", review_task_ids });
  const unnamed = rejected(await both(["T-1"]), "MISSING_EVIDENCE", "an id that only the text of qa_review names");
  says(unnamed, /with the id in review_task_ids/, "the hint");
  accepted(await both(["T-1", "T-2"]), "both ids in review_task_ids");
});

function textsIn(value, at) {
  if (typeof value === "string") return [[at, value]];
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, inner]) => textsIn(inner, `${at}.${key}`));
}

test("S7: A path of agc's own files reads as agc's in every served text", async () => {
  const stats = await result(mkWs(), "tw_gate_stats");
  const served = [
    ...TOOL_REGISTRY.flatMap((t) => textsIn([t.description, t.inputSchema], t.name)),
    ...PROMPT_REGISTRY.flatMap((p) => textsIn(p.description, p.name)),
    ...GATE_REGISTRY.flatMap((g) => textsIn(g.hintStatic, g.errorCode)),
    ...textsIn(stats, "tw_gate_stats result"),
  ];
  const ownPath = /(agc's `?)?\b((?:content|docs|gates|prompts|scripts|tools)\/[\w./-]+\.\w+)/g;
  const bareName = /(?<![\w./-])(?:const|coord|partial|skill)-[\w-]+\.md\b/;
  const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
  const ownNames = new Set(["content", "docs", "gates", "prompts", "scripts", "tools"].flatMap((dir) => fs.readdirSync(path.join(ROOT, dir))));
  for (const [at, text] of served) {
    assert.doesNotMatch(text, bareName, `${at} names a file of agc without its folder`);
    for (const [name] of text.matchAll(/(?<![\w./-])[\w-]+(?:\.\w+)+/g)) assert.ok(!ownNames.has(name), `${at} names ${name} without its folder`);
    for (const [, owner, rel] of text.matchAll(ownPath)) assert.ok(owner || !exists(rel), `${at} names ${rel} without "agc's"`);
  }
  for (const { rule, where } of stats.prose_behavioral) {
    const paths = [...where.matchAll(ownPath)].map((m) => m[2]);
    assert.ok(paths.length > 0 && paths.every(exists), `the file for "${rule}" exists: ${where}`);
  }
});

test("S8: The descriptions of tw_detect_drift and tw_switch_role say what they return and who calls them", async () => {
  const ticked = async (count) => {
    const ws = mkWs();
    accepted(await claim(ws, "pm"), "pm's claim");
    const lines = Array.from({ length: count }, (_, i) => `- [x] T-${i + 1} a task`);
    fs.writeFileSync(resolveCurrentLanePaths(ws).tasksPath, `<!-- schema_version: 1 -->\n## Active\n${lines.join("\n")}\n`);
    return (await result(ws, "tw_detect_drift")).details;
  };
  const [small, large] = [await ticked(2), await ticked(7)];
  assert.deepEqual([small.length, large.length], [1, 1], "tasks with the same finding share one line");
  says(small[0], /T-1.*T-2/, "the line for two tasks");
  says(large[0], /7 tasks.*T-1.*T-7/, "the line for seven tasks");
  assert.doesNotMatch(large[0], /T-4/, "a larger group shows only the first and the last id");
  says(tool("tw_detect_drift").description, /tasks with the same finding share one line; for a larger group it gives only their number and the first and last id/, "tw_detect_drift");

  const loaded = JSON.parse((await call(mkWs(), "tw_switch_role", { role: "sr-engineer" })).text);
  assert.ok(loaded.role === "sr-engineer" && loaded.sop.length > 0, "tw_switch_role loads the role that is asked for");
  says(tool("tw_switch_role").description, /subagent calls it to load its own role/, "tw_switch_role");
});

test("S10: The texts name every judge field that makes a task id necessary", async () => {
  const ws = mkWs();
  await toJudge(ws, ["T-1"]);
  const entry = { scenario_id: "S1", ran: "npm test", outcome: "exit 1", result: "fail" };
  const fields = {
    qa_review: { qa_review: "not yet" },
    exit_code: { qa_suite_result: { passed: 0, total: 1, exit_code: 1 } },
    failed: { qa_suite_result: { passed: 0, total: 1, failed: 1 } },
    expected_red_diff: { expected_red_diff: "skipped-no-manifest" },
    ac_execution_log: { ac_execution_log: [entry] },
  };
  for (const [field, args] of Object.entries(fields)) {
    const told = rejected(await judge(ws, "FAIL", args), "QA_REVIEW_TARGET_REQUIRED", `a FAIL with ${field} and no task id`);
    says(told, new RegExp(`\\b${field}\\b`), "the rejection");
    says(fieldText("review_task_ids"), new RegExp(`\\b${field}\\b`), "review_task_ids");
  }
  accepted(await judge(ws, "FAIL"), "a FAIL without any of these fields");
});

const TICKET = `---
id: E901
title: A small change
priority: P2
depends on: []
allowed paths: [src/one.ts]
needs device or person: no
status: not started
source:
---

## Scenarios

### S1 — It prints

- Given the program
- When it runs
- Then it prints one line
- Verification: automated test

### S2 — It stops

- Given the program
- When it has printed
- Then it stops
- Verification: command npm test
`;

async function judgedTicket(evidenceSchema) {
  const ws = mkWs();
  await toJudge(ws, ["T-1"]);
  writeReviews(ws, ["T-1"]);
  put(ws, "docs/tickets/E901.md", TICKET);
  put(ws, "specs/f1.md", "# f1\n\nTicket: docs/tickets/E901.md\n");
  put(ws, "qa_reports/review_T-1.md", "# QA\n\n## AC Execution Log\n- S1 — npm test — exit 0 — pass\n- S2 — npm test — exit 0 — pass\n");
  const { handoffPath } = resolveCurrentLanePaths(ws);
  const handoff = fs.readFileSync(handoffPath, "utf-8");
  says(handoff, /^evidence_schema: 4$/m, "a new feature's handoff");
  fs.writeFileSync(handoffPath, handoff.replace(/^evidence_schema: 4$/m, `evidence_schema: ${evidenceSchema}`));
  return ws;
}

test("S11: The rejection for a missing scenario record names the form that the server accepts", async () => {
  const log = (ids) => ({ ac_execution_log: ids.map((id) => ({ scenario_id: id, ran: "npm test", outcome: "exit 0", result: "pass" })) });
  const current = await judgedTicket(4);
  rejected(await pass(current, ["T-1"]), "AC_EXECUTION_LOG_MISSING", "a record written by hand alone, at schema 4");
  const told = rejected(await pass(current, ["T-1"], log(["S1"])), "AC_EXECUTION_LOG_MISSING", "a field that names one scenario of two");
  says(told, /No entry for scenario\(s\): S2\./, "the rejection");
  says(told, /Pass ac_execution_log on the PASS.*v4 the field is required.*Below v4 the section may be written by hand/, "the rejection");
  accepted(await pass(current, ["T-1"], log(["S1", "S2"])), "a field that names both scenarios");
  accepted(await pass(await judgedTicket(3), ["T-1"]), "a record written by hand alone, at schema 3");
});

test("S12: The texts say that pm records the scope decision and the coordinator the split", async () => {
  const ws = mkWs();
  put(ws, "design/f1.md", ARMED_DESIGN);
  accepted(await claim(ws, "pm", { cut_approved: true }), "pm's claim");
  const early = await claim(ws, "qa-engineer", { scope_decision: "single-feature" });
  const told = rejected(early, "CUT_APPROVAL_REQUIRED", "a build write that carries the decision itself");
  says(told, /pm sets scope_decision: single-feature/, "the rejection");
  says(told, /the coordinator, not pm, records the split in \.current\/feature-split\.md/, "the rejection");
  says(fieldText("scope_decision"), /by the coordinator, not by PM/, "scope_decision");
  accepted(await claim(ws, "pm", { scope_decision: "single-feature" }), "pm's decision");
  accepted(await claim(ws, "qa-engineer"), "the build write after it");
});

const withoutBinary = (src) => !/[/\\](build|deps|src)$/.test(src);
function installWithout(name, kept) {
  const dir = mkWs();
  const packages = path.join(ROOT, "node_modules");
  const copy = (rel, filter) => fs.cpSync(path.join(ROOT, rel), path.join(dir, rel), { recursive: true, filter });
  fs.mkdirSync(path.join(dir, "node_modules"));
  for (const rel of ["dist", "content", "package.json"]) copy(rel);
  if (kept) copy(path.join("node_modules", name), kept);
  for (const other of fs.readdirSync(packages)) {
    if (other !== name) fs.symlinkSync(path.join(packages, other), path.join(dir, "node_modules", other));
  }
  return dir;
}

function failedHttpStart(install, db) {
  const args = [path.join(install, "dist", "index.js"), "--port", "3000", "--db", db];
  const { status, stderr } = spawnSync(process.execPath, args, { cwd: mkWs(), encoding: "utf-8", timeout: 20_000 });
  assert.equal(status, 1, `the server must stop with exit code 1: ${stderr}`);
  return stderr;
}

const NPX_REPAIR = /With npx: run `npx clear-npx-cache`, then .* the whole command of agc's `docs\/http-mode\.md` and without `--omit=optional`/;

test("S13: HTTP mode that cannot load better-sqlite3 says how to repair the install", () => {
  const cases = [
    ["the package", undefined, /Cannot find package 'better-sqlite3'/],
    ["the binary", withoutBinary, /Could not locate the bindings file/],
  ];
  for (const [missing, kept, raw] of cases) {
    const install = installWithout("better-sqlite3", kept);
    const told = failedHttpStart(install, path.join(install, "agc.db"));
    const where = `the error without ${missing}`;
    says(told, raw, where);
    const [advice, end] = told.split(raw);
    says(advice, NPX_REPAIR, `${where}, before the raw error,`);
    says(advice, /In a checkout: run `npm install`, or `npm rebuild better-sqlite3` if the package is already there/, `${where}, before the raw error,`);
    assert.doesNotMatch(end, /\bnp[mx] /, `${where} ends with the raw error`);
  }
  const noFolder = failedHttpStart(ROOT, path.join(mkWs(), "absent", "agc.db"));
  says(noFolder, /the directory does not exist/, "the error for a database in a missing folder");
  assert.doesNotMatch(noFolder, /clear-npx-cache/, "an error of the database gets no advice about the install");
});

test("S14: tw_index_prd without its embedding package says how to repair the install", () => {
  const install = installWithout("@xenova");
  const prd = path.join(install, "prd.md");
  fs.writeFileSync(prd, "# Demo\n\nOne paragraph.\n");
  const load = (rel) => `await import(${JSON.stringify(pathToFileURL(path.join(install, "dist", "tools", rel)).href)})`;
  const script = `
    const { TOOL_REGISTRY } = ${load("registry.js")};
    const { setActiveStorage } = ${load("storage.js")};
    const { SqliteHandoffStorage } = ${load("storage-sqlite.js")};
    setActiveStorage(new SqliteHandoffStorage(${JSON.stringify(path.join(install, "agc.db"))}));
    const args = { workspace_path: ${JSON.stringify(install)}, prd_path: ${JSON.stringify(prd)} };
    console.log(JSON.stringify(await TOOL_REGISTRY.find((t) => t.name === "tw_index_prd").run(args)));
  `;
  const { stdout, stderr } = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: install, encoding: "utf-8", timeout: 20_000 });
  assert.ok(stdout, `tw_index_prd must answer: ${stderr}`);
  const answer = JSON.parse(stdout);
  assert.equal(answer.isError, true, `tw_index_prd must fail without its package: ${stdout}`);
  const told = answer.content[0].text;
  says(told, /The first run downloads the model and needs the network/, "the error of tw_index_prd");
  says(told, /lacks @xenova\/transformers or a part of it/, "the error of tw_index_prd");
  says(told, NPX_REPAIR, "the error of tw_index_prd");
  says(told, /In a checkout: run `npm install`\.$/, "the error of tw_index_prd");
});
