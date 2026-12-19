// Coded by @qa-engineer
// Tests (T-E604-01) for docs/tickets/E604.md S1 and S2 (specs/e604-core-sop-wins.md): the core SOP wins over a
// user's role guide. S1: every Claude Code dispatch brief tells the subagent to load the core SOP through
// tw_switch_role, because a user may rewrite the subagent template that used to say so. S2: the constitution's
// Document Priority ranks the core SOP above the role guide, and const-04 stops pointing at sr-engineer text that
// E603 moved out of agc.
// S3 (the user docs) is command-verified: tests never read a document (docs/ticket-format.md, *Tests never read
// documents*; test/e538-no-doc-reads.test.mjs). S4 (the full suite) is command-verified.
//
// Resident-test hygiene: no line number, sha or cap is pinned. The three lines checked byte for byte are the exact
// text the ticket fixes (Context items 1, 2 and 4); every other line of the fragments is someone else's.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { CONSTITUTION_SEGMENTS } = await import(path.join(ROOT, "dist", "prompts", "constitution-manifest.js"));

// The exact texts the ticket fixes.
// E618 re-pin (docs/tickets/E618.md change 7): the line names the role reviewer-visual loads (code-reviewer).
const ROLE_GUIDE_LINE =
  "Role guide: after `tw_get_state`, call `tw_switch_role(\"<role>\")` (for `reviewer-visual`: `tw_switch_role(\"code-reviewer\")`) and follow the SOP it returns; where it has a core SOP section, that section wins over any role guide of your own.";
const DP_LINE = "Workspace `.antigravityrules` / `CLAUDE.md` > Constitution > Skill (its core SOP, then its role guide) > Templates.";
const DP_OLD_LINE = "Workspace `.antigravityrules` / `CLAUDE.md` > Constitution > Skill > Templates.";
const DP_NEXT = "Higher-priority document wins on conflict.";
const SELF_CONVERGE_LABEL = "Self-converge relaxation";
const SELF_CONVERGE_NEW = "inside sr-engineer's pre-handoff self-converge loop ONLY, when its role guide has one";
const SELF_CONVERGE_OLD = "(the whole-surface Scoped Render Self-Check — see skill-sr-engineer)";
const DISPATCH_MECHANISM_PREFIX = "On your own `tw_update_state` write(s) this hop, set `dispatch_mechanism: \"task\"`";
const FENCE = "````";

const GOLDEN_DIR = path.join(ROOT, "test", "fixtures", "compose-golden");
const CONSTITUTION_GOLDENS = [
  "build-lite-nondesign.txt",
  "build-lite-design.txt",
  "build-lite-nondesign-fd.txt",
  "build-lite-design-fd.txt",
  "build-full-nondesign.txt",
  "build-full-design.txt",
  "build-full-nondesign-fd.txt",
  "build-full-design-fd.txt",
  "hook-lite.txt",
  "hook-full.txt",
  "constitution-monolith.txt",
];
const DESIGN_GOLDENS = new Set([
  "build-lite-design.txt",
  "build-lite-design-fd.txt",
  "build-full-design.txt",
  "build-full-design-fd.txt",
  "hook-lite.txt",
  "hook-full.txt",
  "constitution-monolith.txt",
]);

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

function tempDir(prefix) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(d);
  return d;
}

/** The `teamwork` prompt as served to the Claude Code host (coord-02 is a host:claude-code segment). */
function servedTeamwork() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "teamwork");
  assert.ok(entry, "the teamwork prompt is registered");
  const ws = tempDir("e604-teamwork-");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host: "claude-code" }));
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

/** The Dispatch Brief Template fence body and the prose paragraph after the closing fence. */
function briefTemplate(served) {
  const head = served.indexOf("**Dispatch Brief Template**");
  assert.ok(head >= 0, "the served coordinator prompt holds the Dispatch Brief Template");
  const open = served.indexOf(FENCE, head);
  const bodyStart = served.indexOf("\n", open) + 1;
  const close = served.indexOf(FENCE, bodyStart);
  assert.ok(close > bodyStart, "the Dispatch Brief Template fence is closed");
  const fence = served.slice(bodyStart, close);
  assert.ok(fence.includes("Assignment:"), "sanity: located the Dispatch Brief Template fence");
  const rest = served.slice(close + FENCE.length).replace(/^[^\n]*\n/, "").replace(/^\s+/, "");
  const blank = rest.search(/\n\s*\n/);
  return { fence, prose: blank < 0 ? rest : rest.slice(0, blank) };
}

test("E604 S1: every brief tells the subagent to load the core SOP — the Role guide line is an invariant line of the claude-code Dispatch Brief Template, directly after the dispatch_mechanism line, and Red-test manifest still directly follows Test-file placement", () => {
  // WHY: a Task-dispatched Claude Code subagent gets agc's core SOP only if it calls tw_switch_role. The subagent
  // template used to be the only place saying so, and the user may rewrite it; the brief is the coordinator's, so
  // the instruction must ride in every brief, unconditionally, and must say the core SOP wins over a role guide.
  const { fence, prose } = briefTemplate(servedTeamwork());
  const lines = fence.split("\n");
  const hits = lines.filter((l) => l.startsWith("Role guide:"));
  assert.equal(hits.length, 1, `the template fence holds exactly one \`Role guide:\` line — found ${hits.length}`);
  assert.equal(hits[0], ROLE_GUIDE_LINE, "the Role guide line is the ticket's text, byte for byte");
  const at = lines.indexOf(ROLE_GUIDE_LINE);
  assert.ok(at > 0 && lines[at - 1].startsWith(DISPATCH_MECHANISM_PREFIX),
    `the Role guide line sits directly after the dispatch_mechanism line — got previous line: ${JSON.stringify(lines[at - 1])}`);
  assert.equal(lines[at + 1], "", "a blank line follows the Role guide line (it stays above `Assignment:`)");
  assert.ok(lines[at + 2]?.startsWith("Assignment:"), "the `Assignment:` delta line follows that blank line");

  // Invariant, not target-conditional: no prose rule restricts it to some dispatch targets.
  const sentences = prose.split(/(?<=\.)\s+/);
  const conditional = sentences.filter((s) => /`Role guide`/.test(s) && /ONLY when/.test(s));
  assert.deepEqual(conditional, [], "no fill-instruction sentence makes the Role guide line target-conditional");

  // The E593 placement survives: Red-test manifest stays directly after Test-file placement.
  const manifestAt = lines.findIndex((l) => l.startsWith("Red-test manifest:"));
  assert.ok(manifestAt > 0 && lines[manifestAt - 1].startsWith("Test-file placement:"),
    "`Red-test manifest:` still directly follows `Test-file placement:`");
});

// ---- S2 -----------------------------------------------------------------------------------------------------

const FEATURE = "e604-compose-feat";
async function makeWorkspace({ design }) {
  const ws = tempDir("e604-compose-");
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

const BUILD_SEP = "\n\n---\n\n";
function constitutionOf(promptText) {
  const i = promptText.indexOf(BUILD_SEP);
  assert.notEqual(i, -1, "no skill separator found in prompt output");
  return promptText.slice(0, i);
}

async function hookConstitution(env) {
  const ws = await makeWorkspace({ design: false });
  const out = execFileSync("node", [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: ws, AGC_SERVER_ROOT: ROOT, ...env },
    encoding: "utf-8",
  });
  const parts = JSON.parse(out).hookSpecificOutput.additionalContext.split("\n---\n");
  assert.ok(parts.length >= 4, "unexpected hook body shape");
  return parts[1];
}

/** Asserts the Document Priority block and, where present, the const-04 Self-converge line. */
function checkComposition(label, text, { design }) {
  const lines = text.split("\n");
  const head = lines.indexOf("## Document Priority");
  assert.ok(head >= 0, `${label}: holds the \`## Document Priority\` heading`);
  const first = lines.slice(head + 1).find((l) => l.trim() !== "");
  assert.equal(first, DP_LINE, `${label}: the Document Priority line ranks the core SOP above the role guide`);
  const at = lines.indexOf(DP_LINE, head);
  assert.equal(lines[at + 1], DP_NEXT, `${label}: "${DP_NEXT}" directly follows the Document Priority line`);
  assert.ok(!text.includes(DP_OLD_LINE), `${label}: the old undivided-Skill line is gone`);

  const sc = lines.filter((l) => l.includes(SELF_CONVERGE_LABEL));
  if (design) {
    assert.equal(sc.length, 1, `${label}: a design composition carries the const-04 Self-converge relaxation line once`);
    assert.ok(sc[0].includes(SELF_CONVERGE_NEW), `${label}: the Self-converge relaxation applies "${SELF_CONVERGE_NEW}"`);
    assert.ok(!sc[0].includes("skill-sr-engineer"), `${label}: the Self-converge relaxation no longer names skill-sr-engineer`);
    assert.ok(!sc[0].includes(SELF_CONVERGE_OLD), `${label}: the old Scoped Render Self-Check pointer is gone`);
    assert.ok(sc[0].includes("sr MAY fix all VSA-detected structural deviations in a single pass"),
      `${label}: the rest of the Self-converge line stays`);
  } else {
    assert.equal(sc.length, 0, `${label}: a non-design composition carries no Self-converge relaxation line`);
  }
}

test("E604 S2: the constitution ranks core SOP above role guide — every composition (lite and chain, design and not, full detail or not, the SessionStart hook, the fragment concatenation) serves the new Document Priority line followed by the conflict rule, and a design composition's Self-converge relaxation no longer names skill-sr-engineer; the goldens hold the same lines", async () => {
  // WHY: after E602/E603 a role's guide is agc's core SOP plus the user's role guide. If Document Priority keeps
  // ranking "Skill" as one undivided document, a conflicting role guide can claim equal rank with the core and
  // override agc's process. And const-04 must not send sr-engineer to text E603 removed from agc.
  const modes = [];
  for (const skill of ["skill-coordinator-lite.md", "skill-sr-engineer.md"]) {
    for (const design of [false, true]) {
      for (const fullDetail of [false, true]) modes.push({ skill, design, fullDetail });
    }
  }
  for (const { skill, design, fullDetail } of modes) {
    const ws = await makeWorkspace({ design });
    const text = constitutionOf(buildPromptForRole(skill, "e604-check", ws, fullDetail).messages[0].content.text);
    checkComposition(`build(${skill}, design=${design}, fullDetail=${fullDetail})`, text, { design });
  }
  // The SessionStart hook serves every fragment (no design gating), so it carries the const-04 line.
  checkComposition("hook (lite)", await hookConstitution({}), { design: true });
  checkComposition("hook (AGC_DEFAULT_SKILL=full)", await hookConstitution({ AGC_DEFAULT_SKILL: "full" }), { design: true });
  const catted = CONSTITUTION_SEGMENTS.map((s) => fs.readFileSync(path.join(ROOT, "content", s.file), "utf-8")).join("");
  // The raw concatenation still holds origin markers inside the bold label; check the Document Priority block and
  // the Self-converge wording, which carry no marker.
  assert.ok(catted.includes(`## Document Priority\n\n${DP_LINE}\n${DP_NEXT}\n`), "fragments: the Document Priority block is the new line then the conflict rule");
  assert.ok(catted.includes(SELF_CONVERGE_NEW) && !catted.includes(SELF_CONVERGE_OLD), "fragments: const-04 carries the new Self-converge wording only");

  // The regenerated goldens carry the same lines (byte identity with the composition is compose-equivalence's).
  for (const file of CONSTITUTION_GOLDENS) {
    const g = fs.readFileSync(path.join(GOLDEN_DIR, file), "utf-8");
    assert.ok(g.includes(`${DP_LINE}\n${DP_NEXT}\n`), `${file}: holds the new Document Priority line followed by the conflict rule`);
    assert.ok(!g.includes(DP_OLD_LINE), `${file}: the old Document Priority line is gone`);
    assert.ok(!g.includes(SELF_CONVERGE_OLD), `${file}: the old Self-converge pointer is gone`);
    if (DESIGN_GOLDENS.has(file)) assert.ok(g.includes(SELF_CONVERGE_NEW), `${file}: holds the new Self-converge wording`);
  }
  const coord = fs.readFileSync(path.join(GOLDEN_DIR, "skill-coordinator-monolith.txt"), "utf-8").split("\n");
  const at = coord.indexOf(ROLE_GUIDE_LINE);
  assert.ok(at > 0 && coord[at - 1].startsWith(DISPATCH_MECHANISM_PREFIX),
    "skill-coordinator-monolith.txt: holds the Role guide brief line directly after the dispatch_mechanism line");
});
