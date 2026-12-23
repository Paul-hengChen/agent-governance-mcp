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

const PURPOSE =
  "The human starts this role by invoking its prompt; the one other way in is named under *Governance state*. It is not a routing-chain role: no `agent_id`, no feature lease, and it hands nothing to the chain itself — the human or the integrator takes the approved tickets from here.";
const EXCEPTION =
  "This role is never dispatched as a subagent, because a subagent has no channel for rounds of dialogue with the human, with one exception: in unattended mode it is dispatched for one agent ruling, or to write the ticket that a human's reply calls for. When you were dispatched that way, read *An agent ruling* in `<agc install>/docs/unattended-mode.md` first and follow it instead of the steps above, except for what it takes from them.";
const REVIEWER_SECTION =
  "## An agent ruling\n\nWhen the dispatch names one agent ruling in unattended mode, or a ticket written from a human's reply, read *An agent ruling* in `<agc install>/docs/unattended-mode.md` first. Where it differs from this SOP, it wins for that review only, its limit on the number of replies included; the review of a ticket cut before the human approves keeps no round limit.\n\n";
const NO_ROUND_LIMIT = "There is no round limit: review round after round until you reply `close`.";

const TEMPLATE_COPY = [
  "---",
  "name: spec-workshop",
  "model: opus",
  "description: Rules on one question the human has not answered in unattended mode, or writes the ticket a human's reply calls for; asks the human nothing.",
  "---",
  "",
  "CRITICAL: End every reply with `— @spec-workshop (<the model tier you were actually invoked with>)` per Constitution §1 (watermark).",
  "",
  "This subagent runs the agc spec-workshop SOP under a pinned model tier. On invocation, call `tw_get_state` then `tw_switch_role(\"spec-workshop\")` and follow the returned SOP exclusively.",
  "",
].join("\n");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs(config, files = {}) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e697-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  if (config) fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...config }));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(ws, rel)), { recursive: true });
    fs.writeFileSync(path.join(ws, rel), text);
  }
  return ws;
}

const STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standInInstall = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join(STAND_IN), text);
const standInPlaceholder = (text) => text.split("<agc install>").join(STAND_IN);

const tool = (name) => {
  const entry = TOOL_REGISTRY.find((t) => t.name === name);
  assert.ok(entry, `${name} registered`);
  return entry;
};

async function switchRole(role, ws) {
  let result;
  try {
    result = await tool("tw_switch_role").run({ workspace_path: ws, role });
  } catch (err) {
    assert.fail(`tw_switch_role refused role ${role}: ${err.message}`);
  }
  const res = JSON.parse(result.content[0].text);
  assert.equal(res.error, undefined, `tw_switch_role(${role}) served without error: ${res.error}`);
  return res;
}

function composedPrompt(name, ws) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `prompt ${name} registered`);
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

function sectionOf(text, heading, next, label) {
  const i = text.indexOf(`\n${heading}\n`);
  assert.ok(i !== -1, `${label}: "${heading}" present`);
  const j = text.indexOf(`\n${next}\n`, i + 1);
  assert.ok(j !== -1, `${label}: "${next}" follows "${heading}"`);
  return text.slice(i + 1, j + 1);
}

test("S1: tw_switch_role(spec-workshop) returns the spec-workshop SOP with recommended model opus and the architecture map index when the workspace names a map, and spec-workshop is still not an agent_id role", async () => {
  const bare = mkWs();
  const res = await switchRole("spec-workshop", bare);
  assert.equal(res.role, "spec-workshop", "role echoed");
  assert.equal(res.recommended_model, "opus", "recommended model opus");
  assert.match(res.instruction, /Recommended model for this role: opus\./, "the instruction names the recommendation");
  assert.ok(res.sop.startsWith("# Skill: spec-workshop"), "the SOP body, frontmatter stripped");
  assert.ok(composedPrompt("spec-workshop", bare).includes(res.sop.trimEnd()), "the same SOP the human's prompt serves");
  assert.ok(!res.sop.includes("<agc install>"), "the install placeholder is filled, so the subagent can open the files the SOP names");
  assert.ok(!Object.hasOwn(res, "architecture_map_index"), "no map index when the workspace names no map");

  const mapped = mkWs({ architectureMap: "docs/map.md" }, { "docs/map.md": "# Map\n## Alpha\nalpha\n## Beta\nbeta\n" });
  const index = (await switchRole("spec-workshop", mapped)).architecture_map_index;
  assert.equal(typeof index, "string", "map index served when the workspace names a map");
  assert.ok(index.includes("docs/map.md\n2-3 Alpha\n4-5 Beta"), "the index lists the map's path and its sections with their line ranges");
  assert.ok(composedPrompt("spec-workshop", mapped).includes(index), "the same index block the prompt carries");

  setActiveStorage(new FileHandoffStorage());
  const ws = mkWs();
  await tool("tw_get_state").run({ workspace_path: ws });
  const write = await tool("tw_update_state").run({
    workspace_path: ws,
    active_feature: "e697-probe",
    status: "In_Progress",
    agent_id: "spec-workshop",
    pending_notes: ["probe"],
  });
  assert.equal(write.isError, true, "a state write as spec-workshop is refused");
  assert.match(write.content[0].text, /AGENT_ID_REQUIRED[\s\S]*Unknown agent_id/, "refused because it is no agent_id role");
  const props = tool("tw_update_state").inputSchema.properties;
  assert.ok(!props.next_role.enum.includes("spec-workshop"), "no hand-off can name it as next_role");
  assert.ok(!Object.hasOwn(props.dispatch_pins.properties, "spec-workshop"), "dispatch_pins has no spec-workshop key");
});

test("S2: templates/claude-code-agents/spec-workshop.md pins model opus, carries the watermark line, and loads its SOP with tw_get_state then tw_switch_role(spec-workshop)", () => {
  const file = path.join(ROOT, "templates", "claude-code-agents", "spec-workshop.md");
  assert.ok(fs.existsSync(file), "templates/claude-code-agents/spec-workshop.md exists");
  assert.equal(fs.readFileSync(file, "utf-8"), TEMPLATE_COPY, "model pin, watermark line first in the body, then tw_get_state and tw_switch_role(\"spec-workshop\")");
});

test("S3 (SOP half): the composed spec-workshop SOP names docs/unattended-mode.md and when to read it, and its never-a-subagent line names the one exception", () => {
  const text = standInInstall(composedPrompt("spec-workshop", mkWs()));
  const purpose = sectionOf(text, "## Purpose", "## Steps", "spec-workshop");
  assert.ok(purpose.trimEnd().endsWith(PURPOSE), "Purpose ends by pointing to the one other way in");
  assert.ok(!text.includes("It is prompt-only"), "the SOP no longer calls the role prompt-only");
  const governance = text.slice(text.indexOf("\n## Governance state\n"));
  assert.ok(governance.includes(`\n\n${standInPlaceholder(EXCEPTION)}\n`), "Governance state carries the exception, with the file under the serving install");
  assert.equal(text.split("never dispatched as a subagent").length - 1, 1, "one never-a-subagent line, the one that names the exception");
});

test("S4 (SOP half): the served and composed ticket-reviewer SOP names docs/unattended-mode.md and when to read it, and its review of a ticket cut keeps no round limit", async () => {
  const served = standInInstall((await switchRole("ticket-reviewer", mkWs())).sop);
  const composed = standInInstall(composedPrompt("ticket-reviewer", mkWs()));
  for (const [where, text] of [["tw_switch_role", served], ["composed prompt", composed]]) {
    const closing = sectionOf(text, "## Blocking and closing", "## An agent ruling", where);
    assert.ok(closing.includes(NO_ROUND_LIMIT), `${where}: the review of a ticket cut still has no round limit`);
    assert.equal(
      sectionOf(text, "## An agent ruling", "## Governance state", where),
      standInPlaceholder(REVIEWER_SECTION),
      `${where}: the section names the file and when to read it, and keeps its reply limit to that review`,
    );
  }
});
