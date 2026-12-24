import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const FEATURE = "e702-probe";
const SEP = "\n\n---\n\n";
const DISPATCH = "**Subagent Dispatch (Claude Code)**";
const FALLBACK = "**Fallback (`tw_switch_role`)**";
const HOSTS = ["claude-code", undefined];

const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

async function workspace({ host, design = false } = {}) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e702-sop-"));
  made.push(ws);
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  const config = host === undefined ? { schema_version: 2 } : { schema_version: 2, host };
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config));
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

function promptText(name, ws) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

function split(text) {
  const at = text.indexOf(SEP);
  assert.ok(at > 0, "the prompt holds the constitution and the SOP");
  return { constitution: text.slice(0, at), sop: text.slice(at + SEP.length) };
}

async function servedCoordinator(host) {
  const ws = await workspace({ host });
  const served = [
    { label: `teamwork prompt, host ${host}`, sop: split(promptText("teamwork", ws)).sop },
    { label: `tw_switch_role, host ${host}`, sop: JSON.parse(switchRole("coordinator", ws)).sop },
  ];
  for (const { label, sop } of served) {
    assert.equal(sop.includes(DISPATCH), host === "claude-code", `${label}: only claude-code gets the dispatch paragraph`);
  }
  return served;
}

function onlyLine(text, start, label) {
  const found = text.split("\n").filter((l) => l.startsWith(start));
  assert.equal(found.length, 1, `${label}: exactly one line starts with: ${start}`);
  return found[0];
}

function says(text, phrases, label) {
  for (const p of phrases) assert.ok(text.includes(p), `${label}: must say: ${p}`);
}

const flat = (text) => text.replace(/\s+/g, " ");

const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());

function section(sop, name, label) {
  const lines = sop.split("\n");
  const at = lines.findIndex((l) => l === `## ${name}` || l.startsWith(`## ${name} `));
  assert.ok(at >= 0, `${label}: the SOP has a ## ${name} section`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? lines.length : end).join("\n");
}

test("S1: a step whose role subagent is not registered goes to a new general-purpose subagent, never to a role switch in the same context", async () => {
  for (const host of HOSTS) {
    for (const { label, sop } of await servedCoordinator(host)) {
      const fallback = onlyLine(sop, FALLBACK, label);
      says(fallback, [
        "When only the role's own subagent is missing (its template is not installed), a new general-purpose subagent takes the step, never one that already ran another role's step",
        "it gets the workspace path, the role and the assignment, loads the role's SOP through `tw_switch_role`, and must not inherit this conversation",
        "What talks with the human, the cut approval included, stays here.",
        "the host advertises no subagent-dispatch tool, or the dispatch call returns a tool-error / unknown-subagent-type for a general-purpose subagent too.",
      ], label);
      assert.doesNotMatch(
        fallback,
        /cursor|\bContinue\b|anti-?gravity|claude|codex|gemini|plain MCP client/i,
        `${label}: the fallback paragraph names no client`,
      );
      assert.doesNotMatch(
        sop,
        /without the templates installed|unknown-subagent-type, fall back/,
        `${label}: a missing role subagent is no reason to switch roles in the same context`,
      );

      if (host !== "claude-code") continue;
      const dispatch = onlyLine(sop, DISPATCH, label);
      says(dispatch, [
        'dispatch via `Task(subagent_type="<next_role>", model="<resolved tier>", prompt="<brief composed per the **Dispatch Brief Template** below>")` INSTEAD of `tw_switch_role`',
        'WHEN no subagent named `<next_role>` is registered (not listed, or the call returns unknown-subagent-type) → DO make the same call with `subagent_type="general-purpose"`, a new subagent for each step → ELSE, on a tool-error, fall back',
        "in a fresh context",
      ], label);
      assert.ok(
        sop.includes('Role guide: after `tw_get_state`, call `tw_switch_role("<role>")`'),
        `${label}: the brief has the subagent load its role's SOP`,
      );
    }
  }
});

test("S2: a role with no pin and no installed template gets the model of its shipped template", async () => {
  const roles = ["pm", "architect", "qa-engineer", "sr-engineer", "code-reviewer", "reviewer-visual"];
  for (const { label, sop } of await servedCoordinator("claude-code")) {
    const dispatch = onlyLine(sop, DISPATCH, label);
    const order = [
      "from the `dispatch_pins` entry for `<next_role>` if present",
      "else that role's `~/.claude/agents/<role>.md` `model` frontmatter",
      "else the shipped default: ",
    ].map((p) => dispatch.indexOf(p));
    assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], `${label}: pin, then installed template, then shipped default`);

    const shipped = dispatch.slice(order[2]).split(".")[0];
    const named = new Map();
    for (const [, model, role] of shipped.matchAll(/`([a-z]+)` for (`[a-z-]+`|every other role)/g)) {
      named.set(role.replaceAll("`", ""), model);
    }
    assert.ok(named.has("every other role"), `${label}: the shipped default covers every role`);
    for (const role of roles) {
      const template = fs.readFileSync(path.join(ROOT, "templates", "claude-code-agents", `${role}.md`), "utf-8");
      const model = /^model:\s*(\S+)\s*$/m.exec(template)?.[1];
      assert.ok(model, `the ${role} template names a model`);
      assert.equal(named.get(role) ?? named.get("every other role"), model, `${label}: the model of ${role} is its template's`);
    }

    assert.doesNotMatch(
      dispatch,
      /\bstop\b|report to the human|no resolvable tier/i,
      `${label}: no order to stop when no model is found`,
    );

    const watermark = onlyLine(sop, "Watermark your reply per Constitution §1", label);
    says(watermark, ["`— @<role> (<tier>)`", "`<tier>` = <the `model` of this call>"], label);
    assert.ok(!watermark.includes("frontmatter"), `${label}: a general-purpose subagent has no frontmatter to take its tier from`);

    says(section(sop, "Subagent Reply Watermark Validation", label), [
      "it must be exactly `— @<name> (<tier>)`",
      "`<name>` the dispatched role and `<tier>` its `dispatch_pins` entry, else its `model` frontmatter, else the `model` of the call",
    ], label);
  }
});

test("S3: when no subagent takes the review of a change this conversation built, the work stops before the review and the state stays claimable", async () => {
  for (const host of HOSTS) {
    for (const { label, sop } of await servedCoordinator(host)) {
      const routes = section(sop, "Escalation Routes", label);
      const [trigger, status, note, next] = cells(onlyLine(routes, "| no independent judge for the review", label));
      says(trigger, [
        "this conversation built the change, and no subagent takes the review",
        "the host can open none, the dispatch fails, or `reviewer-visual`/`code-reviewer` hit a rate/session/weekly limit",
      ], label);
      assert.equal(status, "—", `${label}: the row writes no status`);
      assert.equal(next, "human", `${label}: the row hands to the human`);
      says(note, [
        "leave the state as it stands, never `Blocked`, so that a reviewer can still claim it",
        "unless a usage limit is the cause (*Usage limit* below), ask the human for a new session in the same directory that starts the `code-reviewer` prompt or, in a client without MCP prompts, calls `tw_switch_role(\"code-reviewer\")` and follows the SOP it returns",
        "Where the host can open no subagent, a later `stale_dispatch` notice for that role in this conversation is this same stop",
      ], label);
      assert.ok(!note.replace("never `Blocked`", "").includes("Blocked"), `${label}: the row names Blocked only to forbid it`);
      assert.ok(!routes.includes("visual work complete but no independent judge"), `${label}: no second row for visual work`);

      const from = sop.indexOf("- **Unavailable judge");
      assert.ok(from >= 0, `${label}: the Unavailable judge bullet is there`);
      const bullet = flat(sop.slice(from, sop.indexOf("\n\n", from)));
      says(bullet, [
        "WHEN visual work is complete but no independent judge context is available → DO STOP per *Escalation Routes: no independent judge for the review*",
      ], label);
      assert.ok(!bullet.includes("Blocked"), `${label}: the Unavailable judge bullet writes no Blocked`);

      says(onlyLine(sop, FALLBACK, label), [
        "Under the fallback, the conversation that built a change never takes its review: see the *no independent judge* row below.",
      ], label);

      if (host !== "claude-code") continue;
      const sentence = onlyLine(sop, DISPATCH, label)
        .split(/(?<=\.) (?=[A-Z])/)
        .find((s) => s.includes("WHEN the fallback is taken while the host DOES advertise `Task`"));
      assert.ok(sentence, `${label}: the dispatch paragraph covers a fallback taken beside the subagent tool`);
      says(sentence, ["it never covers the review of a change this conversation built"], label);
    }
  }

  const modes = [];
  for (const design of [false, true]) {
    const ws = await workspace({ design });
    for (const name of ["teamwork", "teamwork-lite"]) {
      modes.push({ label: `${name}, design ${design}`, text: split(promptText(name, ws)).constitution });
    }
  }
  assert.equal(new Set(modes.map((m) => m.text)).size, 4, "the four dispatch modes serve four constitutions");
  for (const { label, text } of modes) {
    const bullet = onlyLine(text, "- **Builder ≠ judge (role-collapse guard)**", label);
    says(bullet, ["With no independent judge context available, the work stops — never a builder-signed verdict."], label);
    assert.doesNotMatch(bullet, /status|Blocked|In_Progress|\bFAIL\b/, `${label}: the bullet names no status`);
  }
});
