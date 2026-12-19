// Coded by @qa-engineer
// Scenario tests for docs/tickets/E610.md S1–S7 (specs/e610-post-split-wording.md, T-E610-01).
// WHY: after the role splits the served Constitution, its rationale, the coordinator SOP and
// coordinator-lite must name code-reviewer as the judge, name agc's own files as agc's, treat the
// design file (not "Figma") as the scope baseline and as a fetched reference, put the spec-workshop
// stop before the Feature-Scope Gate, and the stack-pack fan-out manifest must read closed. These
// texts reach every adopter, so the tests read what each dispatch mode actually serves.
// No fixed sha: every assertion reads the current content/ through the real composers.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { CONSTITUTION_SEGMENTS } = await import(path.join(ROOT, "dist", "prompts", "constitution-manifest.js"));
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));

const readContent = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
const count = (hay, needle) => hay.split(needle).length - 1;

// ---- Expected texts: the ticket's replacement texts, verbatim (docs/tickets/E610.md changes 1–12).
const TERSE_EXAMPLE = "(e.g. `Done. Spec in specs/<feature>.md, tasks in the lane ledger.`)";
const PREFLIGHT_LIST = "(`tw_update_state`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_add_task`, `tw_sync`)";
const TEST_STRATEGY = "- **Test strategy**: unit for pure logic, integration for I/O boundaries. Mock only external dependencies.";
const ESCALATION_SCHEMA = "(handoff schema v7)";
const DEPAUDIT_PAREN = "(a tracked file the workspace keeps for this; this rule names no path for it)";
const TOOL_INTERNAL = "in the role agc's `docs/lane-protocol.md` assigns";
const NAMESPACE = "One namespace sits beside it: the coordinator, limited to `docs/*`, shares `git switch -c`, `git switch <target>`, `git branch -d` (its own merged branches only), and the commands that open a pull request and arm its auto-merge on the workspace's pull-request host (`agc pr-host`), when the owning SOP says; `spec-workshop` shares the `docs/*` namespace on the same terms; every other role stays on the base list.";
const CUT_RATIONALE_END = "Why these §3.1 gates exist: agc's `content/constitution-rationale.md`.";
const CUT_WRITER = "the PM itself in same-context dispatch (full non-subagent, `tw_switch_role` fallback)";
const CONFIG_CITE = "(agc's `docs/config.md`)";
const SELF_CONVERGE_BC = "(b) the judge, code-reviewer through reviewer-visual, still independently verifies every VSA row at PASS (§3.1 visual report schema gate); (c) §3 builder ≠ judge and §3.2 still hold (sr-engineer fixes, code-reviewer judges).";
const BASELINE = "the design file and its exported baseline images are the scope baseline";
const ASSETS = "design-sourced raster/vector assets (icons, logos, illustrations) MUST come from the files the design file's Asset manifest lists, exported to `design/<name>/assets/` when the ticket was cut, not redrawn by hand; hand-authored approximation of a design asset is a **fidelity defect**.";
const SOURCE_NODE = "baseline paths, `source node` ids, route";
const EXTREF_TAIL = "architect surfaces leftover refs in `Deferred Resources`. A design file named by the ticket's `design` field was fetched when the ticket was cut: PM does not fetch its source again and records `{ref: \"design/<name>.md\", state: \"fetched\"}`. A source the ticket or its design file describes by class is not an external reference. A ticket whose `design` field is `ignored` carries a source the human ruled ignorable: PM records it as `user-confirmed-ignorable`, its `ref` only the class description (for example `design source (ruled ignorable, <ticket id>)`).";
const COORD03_ROW = "PM resolves each ref (fetch / index / user-confirm-ignorable; a design file named by the ticket's `design` field counts as fetched, Constitution §7) and re-writes the ledger";
const COORD01_SKIP = "**Text-only — never open a design.** A design-source hit with no ticket `design` field skips this gate: give *Design-source detection*'s stop reply instead.";
const COORD07_STEP4 = "4. **Feature-Scope Gate** (incoming PRD/ticket only; text-only): a design-source hit (*Design-source detection*) with no ticket `design` field skips this step — give that section's stop reply and stop. Otherwise judge single vs multi-feature. **Multi** →";
const LITE_VISUAL = '- **"Fix the visual / make it match the design"** (cross-file visual-fidelity iteration) — compares rendered output to the design across multiple UI files, then applies fixes and re-checks; each iteration is a new cross-context visual comparison, and iterative eyeball loops on visual work hit Constitution §5 anti-loop. When the work has a design file (`design/<feature>.md`), recommend `/teamwork`, where `reviewer-visual` does this by design → **full**; when it has none, recommend starting the `spec-workshop` prompt first, which writes the design file. Lite is appropriate ONLY for a one-shot environment-exclusion diagnosis (e.g. confirming a stale build is the cause): run one diagnostic pass, report the finding, then escalate. Long-running lite visual iteration → **full**.';
const RAT_JUDGE = "the judge (code-reviewer, through reviewer-visual) still independently verifies";
const RAT_BASELINE = "design file and its exported baseline images";
const RAT_DESIGN_FETCHED = "The one reference PM does not fetch is a design file named by a ticket's `design` field: spec-workshop fetched its source, exported the baselines and wrote the file with the human ruling each value when the ticket was cut, so fetching the source again would let values nobody ruled on back into scope; a source described only by class names nothing to fetch, and `design: ignored` records the human's ruling that the source is ignorable.";

// ---- Composition: workspace shape mirrors test/compose-equivalence.test.mjs.
const FEATURE = "e610-compose-feat";
async function makeWorkspace({ design }) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e610-compose-"));
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), `# Design\n\n## Mode\n\nfigma\n`);
  }
  return ws;
}
async function buildText(skillFile, design, fullDetail) {
  const ws = await makeWorkspace({ design });
  try {
    return buildPromptForRole(skillFile, "e610-check", ws, fullDetail).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}
async function hookText(env) {
  const ws = await makeWorkspace({ design: false });
  try {
    const out = execFileSync("node", [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: ws, AGC_SERVER_ROOT: ROOT, ...env },
      encoding: "utf-8",
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

const LITE = "skill-coordinator-lite.md";
const CHAIN = "skill-sr-engineer.md";
// [label, producer, chain?, design?] — four modes × (both strips | origin strip only), both hook
// outputs, and the raw fragment concatenation (no strip).
const MODES = [
  ["build lite non-design", () => buildText(LITE, false, false), false, false],
  ["build lite design", () => buildText(LITE, true, false), false, true],
  ["build lite non-design fullDetail", () => buildText(LITE, false, true), false, false],
  ["build lite design fullDetail", () => buildText(LITE, true, true), false, true],
  ["build chain non-design", () => buildText(CHAIN, false, false), true, false],
  ["build chain design", () => buildText(CHAIN, true, false), true, true],
  ["build chain non-design fullDetail", () => buildText(CHAIN, false, true), true, false],
  ["build chain design fullDetail", () => buildText(CHAIN, true, true), true, true],
  ["SessionStart hook lite", () => hookText({}), false, true],
  ["SessionStart hook full", () => hookText({ AGC_DEFAULT_SKILL: "full" }), true, true],
  ["raw fragment concatenation", async () => CONSTITUTION_SEGMENTS.map((s) => readContent(s.file)).join(""), true, true],
];
const CHAIN_MODES = MODES.filter((m) => m[2] && m[0].startsWith("build chain"));
const DESIGN_CHAIN_MODES = CHAIN_MODES.filter((m) => m[3]);

const lineWith = (text, marker, label) => {
  const hits = text.split("\n").filter((l) => l.includes(marker));
  assert.equal(hits.length, 1, `${label}: exactly one line holds ${JSON.stringify(marker)}`);
  return hits[0];
};

const COORD = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent);

test("S1 — The core Constitution names the right tools, labels and paths", async () => {
  for (const [label, produce] of MODES) {
    const text = await produce();
    assert.equal(count(text, TERSE_EXAMPLE), 1, `${label}: §1 Terse gives the pm final-reply example`);
    assert.equal(count(text, "Done. Tasks in tasks.md."), 0, `${label}: the stale Terse example is gone`);
    const preflight = lineWith(text, "**Pre-flight read**", label);
    assert.ok(preflight.includes(PREFLIGHT_LIST), `${label}: Pre-flight read lists tw_void_task among the guarded tools`);
    assert.equal(count(text, TEST_STRATEGY), 1, `${label}: Test strategy carries no role label`);
    assert.equal(count(text, "**Test strategy** (qa-engineer)"), 0, `${label}: no qa-engineer label on Test strategy`);
    const esc = lineWith(text, "**Escalation call format**", label);
    assert.ok(esc.includes(ESCALATION_SCHEMA), `${label}: Escalation call format reads (handoff schema v7)`);
    assert.ok(!esc.includes("c9-protocol-fields"), `${label}: no internal feature slug in the Escalation call format`);
    const dep = lineWith(text, "**Dependency audit at build gate**", label);
    assert.ok(dep.includes(DEPAUDIT_PAREN), `${label}: Dependency audit parenthesis names no path`);
    assert.equal(count(text, "docs/dependency-advisories.md"), 0, `${label}: agc's own advisory file is not cited`);
    const tio = lineWith(text, "**Tool-internal ops**", label);
    assert.ok(tio.includes(TOOL_INTERNAL), `${label}: Tool-internal ops names agc's lane protocol as agc's`);
    assert.equal(count(text, NAMESPACE), 1, `${label}: the docs/* namespace sentence is change 4's`);
    const grant = lineWith(text, "**Integrator-only grant**", label);
    const ns = grant.slice(grant.indexOf("One namespace sits beside it"));
    assert.ok(!ns.includes("git switch main"), `${label}: the namespace sentence names no git switch main`);
    assert.ok(!ns.includes("gh pr create"), `${label}: the namespace sentence names no gh pr create`);
  }
});

test("S2 — The chain-only §3.1 lines name agc's files and no lite writer", async () => {
  assert.equal(CHAIN_MODES.length, 4);
  for (const [label, produce] of CHAIN_MODES) {
    const text = await produce();
    const cut = lineWith(text, "**Cut-Approval Gate", label);
    assert.ok(cut.endsWith(CUT_RATIONALE_END), `${label}: Cut-Approval Gate line ends citing agc's rationale file`);
    assert.ok(cut.includes(CUT_WRITER), `${label}: the same-context writer list has no lite`);
    assert.ok(!cut.includes("(lite, full non-subagent"), `${label}: lite is not a Cut-Approval writer`);
    const tier = lineWith(text, "**Cut-Approval Auto-Tier", label);
    assert.ok(tier.includes(CONFIG_CITE), `${label}: Auto-Tier cites agc's docs/config.md`);
    const lk = lineWith(text, "**Local knowledge files**", label);
    assert.ok(lk.includes(CONFIG_CITE), `${label}: Local knowledge files cites agc's docs/config.md`);
    assert.equal(count(text, "(`docs/config.md`)"), 0, `${label}: no bare (docs/config.md) cite remains`);
  }
});

test("S3 — The design-armed Constitution names the judge and the design file", async () => {
  assert.equal(DESIGN_CHAIN_MODES.length, 2);
  for (const [label, produce] of DESIGN_CHAIN_MODES) {
    const text = await produce();
    const sc = lineWith(text, "**Self-converge relaxation", label);
    const db = lineWith(text, "**Design-baseline scope", label);
    const da = lineWith(text, "**Design-sourced assets", label);
    const s32 = lineWith(text, "The coordinator and every other role MAY pass context", label);
    assert.ok(sc.includes(SELF_CONVERGE_BC), `${label}: Self-converge (b)/(c) name code-reviewer as judge`);
    assert.ok(db.includes(BASELINE), `${label}: Design-baseline scope names the design file`);
    assert.ok(da.includes(ASSETS), `${label}: Design-sourced assets is change 6's sentence`);
    assert.ok(s32.includes(SOURCE_NODE), `${label}: §3.2 names source node ids`);
    for (const [name, l] of [["Self-converge", sc], ["Design-baseline", db], ["Design-sourced assets", da], ["§3.2 context", s32]]) {
      for (const bad of ["Figma", "QA gate", "qa judges"]) {
        assert.ok(!l.includes(bad), `${label}: ${name} line holds no ${JSON.stringify(bad)}`);
      }
    }
  }
});

test("S4 — §7 treats a ticket's design file as fetched", async () => {
  for (const [label, produce] of MODES) {
    const text = await produce();
    const ext = lineWith(text, "**External-reference policy**", label);
    assert.ok(ext.endsWith(EXTREF_TAIL), `${label}: §7 External-reference policy ends with change 8's three sentences`);
  }
  const row = lineWith(COORD, "**External-refs gate**", "coordinator SOP");
  assert.ok(row.includes(COORD03_ROW), "coordinator External-refs gate row: a ticket's design file counts as fetched");
});

test("S5 — A design source without a design file skips the Feature-Scope Gate", () => {
  const a = COORD.indexOf("## Feature-Scope Gate");
  const b = COORD.indexOf("## Design-source detection", a);
  assert.ok(a >= 0 && b > a, "Feature-Scope Gate section precedes Design-source detection");
  const sec = COORD.slice(a, b);
  assert.equal(count(sec, COORD01_SKIP), 1, "the gate section holds change 9's skip sentence after Text-only");
  assert.equal(count(COORD, COORD07_STEP4), 1, "SOP step 4 opens with the design-source skip before judging single vs multi");
  assert.equal(count(COORD, "4. **Feature-Scope Gate** (incoming PRD/ticket only; text-only): judge single"), 0, "the old step-4 opening is gone");
  const approxTokens = Math.ceil(sec.length / 4);
  assert.ok(approxTokens <= 550, `gate section ~${approxTokens} tok stays within the ~550 footprint (feature-scope-gate AC5)`);
});

test("S6 — coordinator-lite routes visual work by the design file", async () => {
  for (const design of [false, true]) {
    const label = `teamwork-lite prompt (${design ? "design" : "non-design"})`;
    const text = await buildText(LITE, design, false);
    const line = lineWith(text, "(cross-file visual-fidelity iteration)", label);
    assert.equal(line, LITE_VISUAL, `${label}: the visual example is change 10's line`);
    assert.ok(line.includes("recommend `/teamwork`"), `${label}: a design file routes to /teamwork`);
    assert.ok(line.includes("recommend starting the `spec-workshop` prompt first"), `${label}: no design file routes to spec-workshop`);
    assert.ok(!line.includes("Figma"), `${label}: the example holds no Figma`);
  }
});

test("S7 — The rationale matches the rules", () => {
  const r = readContent("constitution-rationale.md");
  const flat = r.replace(/\n> ?/g, " ").replace(/\n/g, " ");
  assert.ok(flat.includes(RAT_JUDGE), "rationale names code-reviewer through reviewer-visual as the judge");
  assert.ok(flat.includes(RAT_BASELINE), "rationale names the design file and its baselines as the scope baseline");
  assert.ok(r.includes(SOURCE_NODE), "rationale names source node ids");
  assert.ok(flat.includes(RAT_DESIGN_FETCHED), "rationale §7 explains why a ticket's design file counts as fetched");
  for (const gone of ["QA still independently verifies", "Figma node or equivalent", "Figma node ids"]) {
    assert.ok(!flat.includes(gone), `rationale no longer holds ${JSON.stringify(gone)}`);
  }
});

// S8 (the stack-pack manifest is closed) is a `command` scenario: its Verification line is the judge's
// command. No test here, because a test may not read a repository document (scripts/check-doc-reads.mjs, E522/E538).
