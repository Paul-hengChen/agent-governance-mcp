// Coded by @qa-engineer
// Acceptance tests for specs/e392-subagent-templates.md (AC1-AC5, AC7-AC9, AC12).
// WHY: `coordinator` is a context-loading switchRole destination ONLY (never a
// chain role), and the teamwork template, release-engineer tier and Task alias
// must agree with the code. Asserts stable structure; never diffs a base sha.
// Requires a built tree (`npm run build`).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const CONTENT_DIR = path.join(ROOT, "content");

const { switchRole } = await import(path.join(ROOT, "dist", "tools", "role.js"));
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
const { applyTextTransforms } = await import(path.join(ROOT, "dist", "prompts", "text-transforms.js"));
const { fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
const { parseSkillFile } = await import(path.join(ROOT, "dist", "tools", "skill-frontmatter.js"));
const { expandPartials } = await import(path.join(ROOT, "dist", "prompts", "partials-manifest.js"));
const { TOOL_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { ALLOWED_TRANSITIONS } = await import(path.join(ROOT, "dist", "tools", "transitions.js"));

const DISPATCH_HEADING = "**Subagent Dispatch (Claude Code)**";
const WATERMARK_HEADING = "## Subagent Reply Watermark Validation";
const ALIAS =
  "`Task(...)` throughout this SOP is shorthand for Claude Code's subagent-dispatch tool, named `Agent`; Task-dispatched and Task-spawned mean dispatched through it.";

function readContent(f) {
  return fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8");
}
function readRepo(...p) {
  return fs.readFileSync(path.join(ROOT, ...p), "utf-8");
}
function mkWorkspace(config) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e392-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  if (config) fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config));
  return ws;
}
function count(haystack, needle) {
  return haystack.split(needle).length - 1;
}
function expectedSop(host) {
  const load = (f) => readContent(f);
  const raw = composeSkill("skill-coordinator.md", hostCapabilitiesFor(host), load);
  return fillInstallRoot(applyTextTransforms(parseSkillFile(expandPartials(raw, load)).body, { fullDetail: false }));
}

const coord01Model = parseSkillFile(readContent("coord-01-core-head.md")).frontmatter.recommended_model;

// ---------------------------------------------------------------------------
// AC1 / AC2 / AC3 — switchRole("coordinator") renders the host-filtered SOP
// ---------------------------------------------------------------------------

test("AC1: switchRole(\"coordinator\") on a claude-code workspace returns the full coordinator SOP with host:claude-code fragments", () => {
  const ws = mkWorkspace({ host: "claude-code" });
  try {
    const resp = JSON.parse(switchRole("coordinator", ws));
    assert.ok(!resp.error, `unexpected error: ${resp.error}`);
    assert.equal(resp.role, "coordinator");
    assert.ok(resp.sop && resp.sop.length > 0, "sop must be non-empty");
    assert.ok(resp.sop.startsWith("# Skill: coordinator"), "sop must start with the coordinator heading");
    assert.ok(resp.sop.includes(DISPATCH_HEADING), "claude-code profile must carry coord-02 dispatch section");
    assert.ok(resp.sop.includes(WATERMARK_HEADING), "claude-code profile must carry coord-04 watermark validation");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("AC2: switchRole(\"coordinator\") on a no-config workspace returns the lean SOP without host:claude-code fragments", () => {
  const ws = mkWorkspace();
  try {
    const resp = JSON.parse(switchRole("coordinator", ws));
    assert.ok(!resp.error, `unexpected error: ${resp.error}`);
    assert.ok(resp.sop && resp.sop.length > 0, "sop must be non-empty");
    assert.ok(resp.sop.startsWith("# Skill: coordinator"));
    assert.ok(!resp.sop.includes(DISPATCH_HEADING), "lean profile drops coord-02");
    assert.ok(!resp.sop.includes(WATERMARK_HEADING), "lean profile drops coord-04");
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

for (const [label, config, host] of [
  ["claude-code", { host: "claude-code" }, "claude-code"],
  ["no-config", null, undefined],
]) {
  test(`AC3: switchRole("coordinator") parity — ${label}: frontmatter model, no markers, byte-identical to the shared compose pipeline`, () => {
    const ws = mkWorkspace(config);
    try {
      const resp = JSON.parse(switchRole("coordinator", ws));
      assert.ok(coord01Model, "coord-01 frontmatter must declare recommended_model");
      assert.equal(resp.recommended_model, coord01Model, "recommended_model must come from coord-01 frontmatter");
      assert.ok(resp.instruction.includes(coord01Model), "instruction must name the model tier");
      assert.ok(!resp.sop.includes("<!-- origin:"), "origin markers must be stripped");
      assert.ok(!resp.sop.includes("<!-- rationale:"), "rationale markers must be stripped");
      assert.equal(resp.sop, expectedSop(host), "sop must be byte-identical to the shared composition pipeline output");
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });
}

// ---------------------------------------------------------------------------
// AC4 — both enums accept `coordinator`
// ---------------------------------------------------------------------------

test("AC4: tw_switch_role inputSchema enum and zod enum both accept coordinator and are the same 7-value set", async () => {
  // Re-pinned by E481 (specs/e480-e481-ticket-reviewer.md S2): ticket-reviewer joins the role enum (was a 10-value set).
  // Re-pinned by E612 (docs/tickets/E612.md change 2): design-auditor leaves the role enum (11 -> 10).
  // Re-pinned by E613 (docs/tickets/E613.md change 3): researcher leaves the role enum (10 -> 9).
  // Re-pinned by E615 (docs/tickets/E615.md change 2): release-engineer leaves the role enum (9 -> 8).
  // Re-pinned by E616 (docs/tickets/E616.md change 2): doc-writer leaves the role enum (8 -> 7).
  const entry = TOOL_REGISTRY.find((e) => e.name === "tw_switch_role");
  assert.ok(entry, "tw_switch_role must be registered");
  const enumVals = entry.inputSchema.properties.role.enum;
  assert.ok(enumVals.includes("coordinator"), "inputSchema enum must contain coordinator");
  assert.ok(enumVals.includes("ticket-reviewer"), "inputSchema enum must contain ticket-reviewer");
  assert.ok(!enumVals.includes("design-auditor"), "inputSchema enum no longer contains design-auditor (E612)");
  assert.ok(!enumVals.includes("researcher"), "inputSchema enum no longer contains researcher (E613)");
  assert.ok(!enumVals.includes("release-engineer"), "inputSchema enum no longer contains release-engineer (E615)");
  assert.ok(!enumVals.includes("doc-writer"), "inputSchema enum no longer contains doc-writer (E616)");
  assert.equal(enumVals.length, 7, "5 existing roles + coordinator + ticket-reviewer");
  assert.equal(new Set(enumVals).size, 7, "no duplicates");

  // Registry entries expose inputSchema + run (not zodSchema): zod acceptance is
  // observed through run(). Every inputSchema value must pass zod; an outsider must not.
  const ws = mkWorkspace();
  try {
    for (const role of enumVals) {
      const result = await entry.run({ workspace_path: ws, role });
      const body = JSON.parse(result.content[0].text);
      assert.ok(!body.error, `zod/handler must accept role "${role}": ${body.error}`);
    }
    await assert.rejects(
      () => Promise.resolve().then(() => entry.run({ workspace_path: ws, role: "not-a-role" })),
      "zod enum must still reject unknown roles (enum sets equal, not widened to string)",
    );
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// AC5 — coordinator is NOT a chain role
// ---------------------------------------------------------------------------

test("AC5: coordinator is not a chain role (ALLOWED_TRANSITIONS keys, next_role enum, dispatch_pins properties)", () => {
  for (const key of ALLOWED_TRANSITIONS.keys()) {
    assert.ok(!key.startsWith("coordinator:"), `ALLOWED_TRANSITIONS must not key on coordinator (got ${key})`);
  }
  for (const targets of ALLOWED_TRANSITIONS.values()) {
    for (const t of targets) assert.notEqual(t.agent, "coordinator", "coordinator must not be a transition target");
  }
  const update = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
  const props = update.inputSchema.properties;
  assert.ok(!props.next_role.enum.includes("coordinator"), "next_role enum must not include coordinator");
  assert.ok(!Object.keys(props.dispatch_pins.properties).includes("coordinator"), "dispatch_pins must not include coordinator");
  // E612 re-pin: design-auditor leaves dispatch_pins, 8 -> 7. E613 re-pin: researcher leaves it, 7 -> 6.
  // E615 re-pin: release-engineer leaves it, 6 -> 5.
  assert.equal(Object.keys(props.dispatch_pins.properties).length, 5, "dispatch_pins keeps its 5 role names");
});

// ---------------------------------------------------------------------------
// AC7 — teamwork template line 9 (+ E280 tightened regex)
// ---------------------------------------------------------------------------

const TEAMWORK_LOAD =
  "This subagent runs the agc coordinator (full) SOP under a pinned Sonnet tier. On invocation, call `tw_get_state` then `tw_detect_drift`, then load the SOP via `tw_switch_role(\"coordinator\")` and follow it exclusively. `content/skill-coordinator.md` is only the SOP's logical name — no such file exists on disk; the server composes the SOP from the ordered `content/coord-01..07-*.md` fragments per `prompts/skill-manifest.ts`, filtered by the workspace's `.current/.config.json` `host`.";

// The pre-E392 line 9, quoted as a fixture: the tightened regex must reject it.
const PRE_E392_LINE9 =
  "This subagent runs the agc coordinator (full) SOP from `content/skill-coordinator.md` under a pinned Sonnet tier. On invocation, call `tw_get_state` then `tw_detect_drift`, then follow the coordinator SOP exclusively (load it via the Read tool, NOT via tw_switch_role — coordinator is not in the RoleName enum).";

test("AC7: teamwork template load line is the tw_switch_role(\"coordinator\") sentence, byte-for-byte", () => {
  const lines = readRepo("templates", "claude-code-agents", "teamwork.md").split("\n");
  const load = lines.find((l) => l.startsWith("This subagent runs the agc coordinator (full) SOP"));
  assert.equal(load, TEAMWORK_LOAD);
  assert.ok(!load.includes("via the Read tool"));
  assert.ok(!load.includes("not in the RoleName enum"));
  assert.ok(load.includes("`content/skill-coordinator.md`"), "logical name string kept");
});

test("AC7: FILE_PATH_DELEGATES.teamwork regex matches the new line 9 and rejects the pre-E392 text", () => {
  const src = readRepo("test", "subagent-templates.test.mjs");
  const m = src.match(/"teamwork":\s*(\/.+\/),\n/);
  assert.ok(m, "FILE_PATH_DELEGATES.teamwork regex literal not found");
  const re = new RegExp(m[1].slice(1, -1));
  assert.ok(re.test(TEAMWORK_LOAD), "tightened regex must match the new sentence");
  assert.ok(!re.test(PRE_E392_LINE9), "tightened regex must NOT match the pre-E392 line 9");
});

// ---------------------------------------------------------------------------
// AC8 / AC9 — release-engineer leaves the haiku tier
// ---------------------------------------------------------------------------

// AC8 deleted by E615 (docs/tickets/E615.md change 1): templates/claude-code-agents/release-engineer.md is deleted.
test("AC8 [E615 re-pin]: the release-engineer template is deleted", () => {
  assert.ok(!fs.existsSync(path.join(ROOT, "templates", "claude-code-agents", "release-engineer.md")));
});

test("AC9 [E418 re-pin]: no haiku-tier list names @release-engineer in coord-04 or the claude-code composition; the tier comes from dispatch_pins/model frontmatter", () => {
  // E418 trimmed coord-04 to a three-line rule and dropped the enumerated haiku list; the
  // surviving invariant is that release-engineer is never described as haiku-tier, and that
  // coord-04 resolves the expected tier from the pin / frontmatter instead of a role list.
  const coord04 = readContent("coord-04-host-watermark.md");
  const composed = expectedSop("claude-code");
  const haikuWithRelease = /haiku[^\n]*@release-engineer|@release-engineer[^\n]*haiku/i;
  assert.ok(!haikuWithRelease.test(coord04), "coord-04 must not pair release-engineer with haiku");
  assert.ok(!haikuWithRelease.test(composed), "composition must not pair release-engineer with haiku");
  assert.ok(!coord04.includes("Haiku-tier subagents"), "the enumerated haiku list is gone from coord-04");
  assert.ok(coord04.includes("`dispatch_pins` entry, else its `model` frontmatter"), "coord-04 states the tier rule that replaced the list");
  assert.ok(composed.includes("`dispatch_pins` entry, else its `model` frontmatter"), "composition carries the tier rule");
});

// ---------------------------------------------------------------------------
// AC12 — Task(...) alias defined once
// ---------------------------------------------------------------------------

test("AC12: coord-02 defines the Task(...) alias exactly once, directly after the dispatch heading on line 1", () => {
  const raw = readContent("coord-02-host-dispatch.md");
  assert.equal(count(raw, ALIAS), 1, "alias sentence appears exactly once in coord-02");
  const line1 = raw.split("\n")[0];
  assert.ok(
    line1.startsWith(`${DISPATCH_HEADING} — preferred when available. ${ALIAS} A host system prompt nudging`),
    "alias sits between 'preferred when available. ' and 'A host system prompt nudging'",
  );
});

test("AC12: the claude-code composition carries the alias once; the lean composition carries it zero times", () => {
  assert.equal(count(expectedSop("claude-code"), ALIAS), 1);
  assert.equal(count(expectedSop(undefined), ALIAS), 0);
});
