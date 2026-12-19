// Coded by @qa-engineer
// Tests for docs/tickets/E613.md (specs/e613-delete-researcher.md): S1 to S3. S4 (the research skill equals
// test/fixtures/e613/research-body.txt) and S5 (the full suite) are commands.
//
// WHY: no routed flow ever started researcher, so 6.0.0 deletes the role outright (rulings R1, R3): nothing served
// may still offer it, no transition may reach or leave it, and no exit is kept for a handoff a researcher left
// (the human, its only user, edits such a handoff by hand). The chain line and the routing table stop naming it.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { forceSeedStamp, forceSeedStampIfExists } from "./e148-seed-stamp.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { TOOL_REGISTRY, PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { PIN_ROLES } = await imp("dist/tools/fanout-manifest.js");
const { ALLOWED_TRANSITIONS } = await imp("dist/tools/transitions.js");
const { composeConstitution } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { writeHandoffState } = await imp("dist/tools/handoff.js");
const { markStateRead, resetSession } = await imp("dist/guards/session.js");

const ROLE = "researcher";
const CHAIN_LINE = "pm → architect (if complex) → qa-engineer → sr-engineer → code-reviewer";

const tmpDirs = [];
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs(prefix) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// ------------------------------------------------------------------ server harness (the real tool entries)

const UPD = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const text = (r) => r?.content?.[0]?.text ?? "";
const rejected = (r) => Boolean(r?.isError) || text(r).startsWith("⛔");
const state = (ws) => new FileHandoffStorage().parse(ws);

async function seed(ws, feature, agent, status) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status, completedTasks: [], pendingNotes: ["seed"], lastAgent: agent,
  });
  forceSeedStamp(ws);
  resetSession(ws);
  markStateRead(ws);
}
async function upd(ws, args) {
  setActiveStorage(new FileHandoffStorage());
  forceSeedStampIfExists(ws);
  resetSession(ws);
  markStateRead(ws);
  try {
    return await UPD.run({ workspace_path: ws, completed_tasks: [], pending_notes: [], ...args });
  } catch (err) {
    return { isError: true, content: [{ type: "text", text: `⛔ ${err.message}` }] };
  }
}

// Every file under a directory, relative to the repository root.
function walk(rel) {
  const abs = path.join(ROOT, rel);
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) => {
    const child = path.posix.join(rel, d.name);
    return d.isDirectory() ? walk(child) : [child];
  });
}

// ================================================================== S1

test("S1 — researcher is gone from the served surface", async () => {
  // The prompt list: 11 prompts (E615 re-pin: release-engineer is deleted too; E616 re-pin: doc-writer too), none of
  // them researcher, none loading the deleted SOP.
  const prompts = PROMPT_REGISTRY.map((p) => p.name);
  assert.ok(!prompts.includes(ROLE), `prompt list holds no ${ROLE}: ${prompts.join(", ")}`);
  assert.equal(prompts.length, 11, `11 prompts: ${prompts.join(", ")}`);
  assert.ok(!PROMPT_REGISTRY.some((p) => p.skillFile === "skill-researcher.md"), "no prompt loads the deleted SOP");

  // tw_switch_role: the JSON schema enum, and the zod boundary refuses the role.
  const sw = TOOL_REGISTRY.find((e) => e.name === "tw_switch_role");
  const roleEnum = sw.inputSchema.properties.role.enum;
  assert.ok(!roleEnum.includes(ROLE), `tw_switch_role role enum holds no ${ROLE}: ${roleEnum.join(", ")}`);
  let swResult;
  try {
    swResult = await sw.run({ workspace_path: mkWs("e613-s1-sw-"), role: ROLE });
  } catch (err) {
    swResult = { isError: true, content: [{ type: "text", text: err.message }] };
  }
  assert.ok(swResult.isError, `tw_switch_role(${ROLE}) is refused at the tool boundary: ${text(swResult)}`);

  // tw_update_state: the next_role enum and the dispatch_pins keys, in the schema and at the boundary.
  const props = UPD.inputSchema.properties;
  assert.ok(!props.next_role.enum.includes(ROLE), `next_role enum holds no ${ROLE}`);
  assert.ok(!Object.keys(props.dispatch_pins.properties).includes(ROLE), `dispatch_pins properties hold no ${ROLE}`);
  const F = "e613-s1-feat";
  const pinWs = mkWs("e613-s1-pins-");
  await seed(pinWs, F, "pm", "In_Progress");
  const pinned = await upd(pinWs, { active_feature: F, status: "In_Progress", agent_id: "pm", dispatch_pins: { [ROLE]: "opus" } });
  assert.ok(rejected(pinned), `a dispatch_pins key ${ROLE} is refused: ${text(pinned)}`);
  const routed = await upd(pinWs, { active_feature: F, status: "In_Progress", agent_id: "pm", next_role: ROLE });
  assert.ok(rejected(routed), `next_role ${ROLE} is refused: ${text(routed)}`);

  // PIN_ROLES (the fan-out manifest's dispatch-pins line).
  assert.ok(!PIN_ROLES.includes(ROLE), `PIN_ROLES holds no ${ROLE}: ${PIN_ROLES.join(", ")}`);

  // The shipped templates: no file named for the role, no text naming it.
  for (const rel of walk("templates")) {
    assert.ok(!rel.includes(ROLE), `no template file named for ${ROLE}: ${rel}`);
    assert.ok(!fs.readFileSync(path.join(ROOT, rel), "utf-8").includes(ROLE), `${rel} does not name ${ROLE}`);
  }

  // The three deleted files.
  for (const rel of ["content/skill-researcher.md", "prompts/researcher.ts", "templates/claude-code-agents/researcher.md"]) {
    assert.ok(!fs.existsSync(path.join(ROOT, rel)), `${rel} does not exist`);
  }
});

// ================================================================== S2

test("S2 — No transition reaches or leaves researcher", async () => {
  const F = "e613-s2-feat";

  // A write with agent_id "researcher" from a fresh workspace and from pm:In_Progress is rejected AGENT_ID_REQUIRED.
  for (const [agent, status] of [[null, null], ["pm", "In_Progress"]]) {
    const ws = mkWs("e613-s2-id-");
    if (agent !== null) await seed(ws, F, agent, status);
    const r = await upd(ws, { active_feature: F, status: "In_Progress", agent_id: ROLE });
    assert.ok(rejected(r), `agent_id ${ROLE} from ${agent}:${status} is rejected: ${text(r)}`);
    assert.match(text(r), /AGENT_ID_REQUIRED/, `from ${agent}:${status}: ${text(r)}`);
    if (agent !== null) assert.equal(state(ws).last_agent, agent, "no state written");
  }

  // A handoff left by researcher (In_Progress): no exit key, so pm's take-over is rejected TRANSITION_REJECTED.
  const oldWs = mkWs("e613-s2-old-");
  await seed(oldWs, F, ROLE, "In_Progress");
  const pm = await upd(oldWs, { active_feature: F, status: "In_Progress", agent_id: "pm", pending_notes: ["pm: taking over"] });
  assert.ok(rejected(pm), `pm write from ${ROLE}:In_Progress is rejected: ${text(pm)}`);
  assert.match(text(pm), /TRANSITION_REJECTED/, text(pm));
  assert.equal(state(oldWs).last_agent, ROLE, "no state written");

  // The table: no researcher:* key and no researcher destination.
  const keys = [...ALLOWED_TRANSITIONS.keys()];
  assert.deepEqual(keys.filter((k) => k.startsWith(`${ROLE}:`)), [], `no ${ROLE}:* key`);
  for (const [k, targets] of ALLOWED_TRANSITIONS.entries()) {
    assert.ok(!targets.some((t) => t.agent === ROLE), `${k} lists no ${ROLE} destination`);
  }
});

// ================================================================== S3

test("S3 — Routing and the chain no longer name the role", () => {
  // content/ and templates/ hold no "researcher".
  const hits = [];
  for (const rel of [...walk("content"), ...walk("templates")]) {
    fs.readFileSync(path.join(ROOT, rel), "utf-8").split("\n").forEach((line, i) => {
      if (line.includes(ROLE)) hits.push(`${rel}:${i + 1}: ${line}`);
    });
  }
  assert.deepEqual(hits, [], `no hits for ${ROLE}:\n${hits.join("\n")}`);

  // The composed constitution's chain line, on every arm.
  for (const design of [false, true]) {
    const lines = composeConstitution({ chain: true, design }).split("\n");
    // The chain line is the one unindented line that ends with the chain's tail; indented lines below it (the
    // rejection routes) also contain "→ qa-engineer → sr-engineer → code-reviewer" and are not the chain line.
    const chain = lines.filter((l) => /^\S/.test(l) && l.endsWith("→ qa-engineer → sr-engineer → code-reviewer"));
    assert.deepEqual(chain, [CHAIN_LINE], `design=${design}: the chain line reads ${CHAIN_LINE}`);
    assert.ok(!lines.some((l) => l.includes(ROLE)), `design=${design}: the composed constitution names no ${ROLE}`);
  }
});
