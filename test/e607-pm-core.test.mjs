// Coded by @qa-engineer
// Tests (T-E607-01) for docs/tickets/E607.md S1-S7 (specs/e607-pm-core.md): pm's bundled SOP is cut to agc's process
// and registered for role guides (load step 2, beside sr-engineer, qa-engineer and code-reviewer), its five craft
// blocks move to this repository's role guide, its process faults are fixed and every pm stop routes through one
// Escalation Routes table.
// WHY: agc ships every adopter the same pm core; one maintainer's spec craft (persona, Problem Statement / User
// Stories / Out of Scope sections, an example spec) belongs in a role guide the adopter owns (E602), and process text
// that names Figma, writes ad-hoc Blocked calls, routes to design-auditor or has pm plan lanes sends every adopter's
// planner the wrong way.
// S8 (full suite) and S9 (role guide body vs test/fixtures/e607/role-guide-body.txt) are command-verified; no test
// here. The role guide file is a tracked document, which tests may not read (test/e538-no-doc-reads.test.mjs): S3
// checks only what the composition serves for the guide. Tests may not read git history, so the expected core is the
// frozen fixture test/fixtures/e607/expected-core.md (the core before this ticket with only ticket changes 2, 3, 9
// and 10 applied) and the removed text is test/fixtures/e607/role-guide-body.txt. No absolute local path or sha is
// pinned.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "e607");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");

const PM_FILE = "skill-pm.md";
const readPm = () => fs.readFileSync(path.join(ROOT, "content", PM_FILE), "utf-8");
const fixture = (rel) => fs.readFileSync(path.join(FIXTURES, rel), "utf-8");
const linesOf = (text) => text.replace(/\n$/, "").split("\n");
const lineStarting = (text, prefix) => {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one line starts with ${JSON.stringify(prefix.slice(0, 50))}`);
  return hits[0];
};
const count = (hay, needle) => hay.split(needle).length - 1;
const trimEnd = (s) => s.replace(/\s+$/, "");

// The five removed blocks (ticket change 2), split from the S9 fixture: blocks in file order, one blank line apart.
// The example spec holds no blank-line-separated paragraph of its own except between its H2 sections, so it is
// rejoined from the fifth block onward.
const BODY_PARTS = fixture("role-guide-body.txt").replace(/\n$/, "").split("\n\n");
const REMOVED_BLOCKS = [...BODY_PARTS.slice(0, 4), BODY_PARTS.slice(4).join("\n\n")];

// Ticket strings, verbatim (docs/tickets/E607.md changes 3, 9, 10; spec Copy / Strings).
const SPEC_SCHEMA_HEAD =
  "Every spec MUST contain these H2 sections, in order; sections your role guide adds may go before, between or after them:";
const STEP6 =
  "6. Write `specs/<feature>.md` using the Spec Schema, then run every check your role guide lists on the spec; if it lists none, skip this.";
const OUTPUT_RULE =
  "Final reply: `Done. Spec in specs/<feature>.md, tasks in the lane ledger.` A Gate Summary row that sets its own final reply takes precedence.";
const STEP2_HEAD =
  "2. Review user requirements, any research notes the human supplies (by convention under `research/`), and any `design/<feature>.md`.";
const STEP8_COUNTERS =
  "Loop counters: `review_round` (code-reviewer rejections) and `sr_return` (sr-engineer returns to qa-engineer), plus `hop_count` (role transitions); past any of their caps only pm takes the feature, and you re-scope it with the human before you route it again.";
const CUT_PAREN =
  "(`<agc install>/docs/ticket-format.md`, *Batch summary*: a `需要更新基準` note the integrator writes in the lane's scope-cut cell, or a red test you find)";
const WIDGETS_STOP =
  "if it exists with `## Mode` ≠ `no-design` and has no `## Visual Widgets` section, STOP: escalate per *Escalation Routes: design gap*; the human amends the design file in spec-workshop. With no design file, or `## Mode` = `no-design`, enumerate the widgets from the PRD wireframes. If a non-primitive widget is required but has no canonical source, STOP: escalate per *Escalation Routes: widget missing source*.";
const TOKENS_SOURCE =
  "*Source* MUST be the design file's `source node`, a design-tool style name, a design-system token name, or `authored-here` with a one-line justification, only for a feature with no design source.";
const COPY_AUTHORED =
  "(d) the literal token `authored-here` followed by a one-line justification, only for a string that is not part of the design (an error message, log text) or a feature with no design source.";
const DESIGN_SOURCES =
  "**Design sources**: a ticket `design` field that names a design file means the source was fetched when the ticket was cut — do not fetch it again; record `{ref: \"design/<name>.md\", state: \"fetched\"}` and never write the design-tool link into `external_refs`. `design: ignored` means the human ruled the source ignorable and the feature has no design: record it as `user-confirmed-ignorable` with a `ref` that describes it by class only, e.g. `design source (ruled ignorable, <ticket id>)`. A design-source hit with no ticket, or with a ticket that has no `design` field, STOPs: escalate per *Escalation Routes: design gap* — the human opens spec-workshop first. A source the ticket or the design file describes only by class is not an external reference.";
const PARALLEL_ACTION =
  "Recommend a fan-out in your final reply; the integrator plans the lanes, the waves and the seed and join tickets. Your part: cut the tasks into pairwise-disjoint `touches` sets, and run the **Per-AC `proof:` audit** (explicit step): assign each AC to the set whose `touches` holds the file its `proof:` asserts on — NOT the set its subject suggests; a `proof:` spanning two sets is left for the join ticket the integrator plans. Never parallelize for its own sake: if two sets would share a file, declare `serial — shared layer` and cut serially. <!-- rationale:start -->Reason: parallelism comes from pure, contract-driven units against an early-frozen type, not from `depends_on` ordering; a subject-based assignment re-couples lanes.<!-- rationale:end -->";
const SCOPE_ACTION =
  "Resolve on the same routing write: set `scope_decision: \"single-feature\"` on your step-8 `tw_update_state` call, with `scope_decision_why` recording any split per the rows above (otherwise optional). If the work is more than one feature, do not route: STOP and escalate per *Escalation Routes: multiple features*, naming the features; the human splits it. You never write `.current/feature-split.md`.";
const STATE_COUNT_ACTION =
  "Split into surface-state tasks — shared shell + shared widgets FIRST, then per-screen states — and record the split in the task order and in `scope_decision_why` on your step-8 write.";
const DENSITY_RECORD =
  "and record it as for the state-count split: in the task order and in `scope_decision_why` on your step-8 write.";
const AMBIGUITY_ACTION = "STOP: escalate per *Escalation Routes: ambiguous requirements*. Do NOT guess.";
const SAME_CONTEXT = "Same-context dispatch (full non-subagent or tw_switch_role fallback):";
const ESCALATION_SECTION = [
  "## Escalation Routes",
  "",
  "Call shape: Constitution §3 *Escalation call format* (`agent_id=\"pm\"`; `next_role` is the first-class field — a `human` row means omit it). Every route below STOPs after the write. A *design gap* is closed by the human in spec-workshop (a new or amended design file), never by you.",
  "",
  "| situation | status | pending note | next_role |",
  "|---|---|---|---|",
  "| copy missing source | Blocked | `PM blocked: copy missing source for <string id>` | human |",
  "| visual token missing source | Blocked | `PM blocked: visual token missing source for <token id>` | human |",
  "| widget missing source | Blocked | `PM blocked: widget missing source for <widget id>` | human |",
  "| design gap (a design source with no design file, or a design file that lacks a table or value the spec needs) | Blocked | `PM blocked: design gap — <detail>` | human |",
  "| ambiguous requirements | Blocked | `PM blocked: ambiguous — <detail>` | human |",
  "| multiple features | Blocked | `PM blocked: multiple features — <feature names>` | human |",
].join("\n");
const TOUCHES_LINE =
  "`touches` = the actual repo paths/globs the ticket writes, excluding governance bookkeeping (`tasks.md`, `.current/**`, `qa_reports/**`, `review_reports/**`); lane tickets' sets must be disjoint.";

// E602 render strings, verbatim (docs/tickets/E602.md strings table).
const CORE_HEADING = "## Core SOP (agc)";
const CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";
const GUIDE_HEADING = "## Role guide";
const PM_STEP = 2; // ticket change 1: pm's role guide is loaded before core step 2
const GUIDE_DIR = ".claude/skills/agc-pm";
const GUIDE_BLOCK =
  "## Role guide\n" +
  `Role guide folder: \`${GUIDE_DIR}\` — read the files it names from there.\n\n` +
  `Before core step ${PM_STEP}, invoke the skill \`agc-pm\` with the Skill tool and follow it as this role guide.`;
const HINT = "Recommended model for this role:";
const SEP = "\n\n---\n\n";
const FEATURE = "e607-pm-core-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e607-pm-core-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

/** A temp managed workspace with a handoff (no design arm) and an optional .current/.config.json. */
async function workspace({ roleGuides } = {}) {
  const ws = path.join(TMP, `ws-${seq++}`);
  fs.mkdirSync(ws, { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  const config = { schema_version: 2 };
  if (roleGuides !== undefined) config.roleGuides = roleGuides;
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config));
  return ws;
}

/** pm's core text as served: shipped content/, partial expansion, transforms, install-root fill (as e602). */
function coreText(host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill(PM_FILE, hostCapabilitiesFor(host), load, () => false);
  const { body } = parseSkillFile(expandPartials(raw, load));
  return fillInstallRoot(applyTextTransforms(body, { fullDetail: false }));
}

/** The role SOP part of a role prompt: after the constitution's separator, before the model hint / state. */
function promptPart(text) {
  const start = text.indexOf(SEP);
  assert.notEqual(start, -1, "the prompt has a constitution / skill separator");
  const rest = text.slice(start + SEP.length);
  const hint = rest.indexOf(`\n\n${HINT}`);
  const end = hint !== -1 ? hint : rest.lastIndexOf(SEP);
  assert.ok(end > 0, "the role SOP part is followed by the model hint or the state block");
  return rest.slice(0, end);
}

/** The Gate Summary row whose first cell is `**<name>**` (optionally followed by more text). */
function gateRow(pm, name) {
  return lineStarting(pm, `| **${name}**`);
}
/** The last cell (clearing action) of a three-cell Gate Summary row. */
function clearing(row) {
  const parts = row.replace(/ \|$/, "").split(" | ");
  assert.equal(parts.length, 3, `the row has three cells: ${row.slice(0, 50)}`);
  return parts[2];
}

// ---------------------------------------------------------------------------------------------------------------

test("E607 S1: content/skill-pm.md keeps only process — 89 lines, the kept parts with unchanged text, the R4 Spec Schema head, the R3 step 6, steps 1 to 8, none of the five removed blocks", () => {
  // WHY: the core is what agc serves every adopter (R1); nothing but the ticket's edits may change the kept text, and
  // the step numbers stay so cross-references ("step 8", "step 5") keep pointing at the same steps.
  const pm = readPm();
  // E612 re-pin (docs/tickets/E612.md change 6, S6): the Gate Summary row **Source-Credibility Gate** is deleted, 88
  // lines; test/fixtures/e607/expected-core.md follows. The title keeps "89 lines" because docs/tickets/E611.md S8 and
  // docs/tickets/E607.md cite it verbatim.
  // E615 re-pin (docs/tickets/E615.md change 8, S9): the Release-bookkeeping ownership rule paragraph and the blank
  // line after it are deleted, 86 lines; test/fixtures/e607/expected-core.md follows.
  assert.equal(linesOf(pm).length, 86, "the file has 86 lines (119 - 42 - 1 + 13 - 1 - 2, E612, E615)");
  assert.ok(pm.startsWith("---\nrecommended_model: sonnet\n---\n# Skill: pm\n"), "front matter and title kept");
  assert.equal(REMOVED_BLOCKS.length, 5, "the fixture holds the five removed blocks");
  assert.ok(REMOVED_BLOCKS[0].startsWith("## Persona\n"), "fixture block 1 is the Persona section");
  assert.ok(REMOVED_BLOCKS[4].startsWith("### Example — minimal complete passing spec"), "fixture block 5 is the example spec");
  for (const block of REMOVED_BLOCKS) {
    assert.ok(!pm.includes(block), `removed block gone from the core: ${block.split("\n")[0].slice(0, 60)}`);
  }
  for (const label of ["## Persona", "**Problem Statement**", "**User Stories**", "**Out of Scope**", "### Example — minimal complete passing spec"]) {
    assert.ok(!pm.includes(label), `gone: ${label}`);
  }
  assert.equal(lineStarting(pm, "Every spec MUST contain these H2 sections"), SPEC_SCHEMA_HEAD, "the R4 sentence heads the Spec Schema");
  assert.equal(lineStarting(pm, "6. "), STEP6, "step 6 is the R3 text");
  const sop = pm.slice(pm.indexOf("\n## SOP\n"), pm.indexOf("\n## Gate Summary\n"));
  const steps = sop.split("\n").map((l) => /^(\d+)\. /.exec(l)?.[1]).filter(Boolean);
  // Step 1 is the {{PARTIAL:step1-preflight}} token in the raw file.
  assert.ok(sop.includes("\n{{PARTIAL:step1-preflight}}\n"), "step 1 is the preflight partial");
  assert.deepEqual(steps, ["2", "3", "4", "5", "6", "7", "8"], "steps 2 to 8 follow step 1, numbers unchanged");
  assert.equal(pm, fixture("expected-core.md"), "the whole file equals the kept text with only changes 2, 3, 9 and 10 applied");
});

test("E607 S2: with no roleGuides key, the pm prompt and tw_switch_role(\"pm\") each serve the core heading, the core sentence and the pm core text, with no role guide heading and no warning, identical on both paths", async () => {
  // WHY: registering pm (R2) makes agc's core always served under the fixed heading block that tells the agent the
  // core wins over any role guide; a workspace that names no guide gets the core alone, without noise.
  const ws = await workspace();
  const res = JSON.parse(switchRole("pm", ws));
  assert.equal(res.error, undefined, `switchRole(pm) served without error: ${res.error}`);
  const sop = res.sop;
  assert.equal(sop, CORE_BLOCK + coreText(undefined), "core heading block, then the pm core text");
  assert.ok(sop.startsWith(`${CORE_HEADING}\n`), "the role SOP part opens with the core heading");
  assert.ok(!sop.includes(GUIDE_HEADING), "no role guide heading");
  assert.ok(!sop.includes("Warning:"), "no warning");
  const promptText = buildPromptForRole(PM_FILE, "e607", ws).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "sonnet", "model hint stays the core's sonnet");
});

test("E607 S3: composing tw_switch_role(\"pm\") in this repository serves the core, then a role guide block with the host-load line naming step 2 and agc-pm", () => {
  // WHY: the removed craft is not dropped, it is this repository's own role guide (R5); with `host: "claude-code"`
  // and a `.claude/skills/` path E602 hands it to the host to load, so the composed SOP names the skill and pastes
  // none of its body. Both render paths must serve the same role SOP part.
  setActiveStorage(new FileHandoffStorage());
  assert.ok(fs.existsSync(path.join(ROOT, GUIDE_DIR, "SKILL.md")), "the role guide file exists");
  const res = JSON.parse(switchRole("pm", ROOT));
  assert.equal(res.error, undefined, `switchRole(pm) served without error: ${res.error}`);
  const sop = res.sop;
  const expected = CORE_BLOCK + coreText("claude-code").replace(/\n+$/, "") + "\n\n" + GUIDE_BLOCK;
  assert.ok(!sop.includes("Warning: role guide"), "no role guide warning");
  assert.equal(trimEnd(sop), trimEnd(expected), "core heading block + core text, then the host-load role guide block");
  assert.ok(sop.includes(GUIDE_BLOCK), "the role guide block holds the folder line and the host-load line");
  for (const label of ["## Persona", "Staff-level Technical Product Manager", "**Problem Statement**", "### Example — minimal complete passing spec"]) {
    assert.ok(!sop.includes(label), `the role guide body is loaded by the host, not pasted: ${label}`);
  }
  const promptText = buildPromptForRole(PM_FILE, "e607", ROOT).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "sonnet", "model hint stays the core's sonnet");
});

test("E607 S4: content/skill-pm.md ends with the change 10 ## Escalation Routes section; every pm stop names its row as *Escalation Routes: <situation>*; no tw_update_state(status=Blocked and no next_role=\"design-auditor\" is left", () => {
  // WHY: every pm stop must reach the human with one known note through one table (P2); an ad-hoc Blocked call or a
  // route to design-auditor sends the block to a role that cannot resolve it.
  const pm = readPm();
  assert.ok(pm.endsWith(`${TOUCHES_LINE}\n\n${ESCALATION_SECTION}\n`), "the touches definition, one blank line, then the Escalation Routes section closes the file");
  assert.equal(count(pm, "## Escalation Routes"), 1, "one Escalation Routes section");
  const route = (situation) => `*Escalation Routes: ${situation}*`;
  const expectations = [
    ["- **Copy / Strings**", ["copy missing source"]],
    ["- **Visual Tokens**", ["visual token missing source"]],
    ["- **Visual Widgets**", ["design gap", "widget missing source"]],
    ["- **Visual Structural Assertions**", ["design gap"]],
    ["| **Resource Audit Gate**", ["design gap"]],
    ["| **Ambiguity Gate**", ["ambiguous requirements"]],
    ["| **Scope Decision Gate**", ["multiple features"]],
  ];
  for (const [prefix, situations] of expectations) {
    const line = lineStarting(pm, prefix);
    for (const s of situations) {
      assert.ok(line.includes(`STOP`) || line.includes("STOPs"), `${prefix} stops`);
      assert.ok(line.includes(route(s)), `${prefix} names ${route(s)}`);
    }
  }
  // Every *Escalation Routes: <situation>* cited names an existing row.
  const rows = ESCALATION_SECTION.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| situation"));
  const situations = rows.map((r) => r.slice(2).split(" | ")[0].replace(/ \(.*\)$/, ""));
  assert.deepEqual(situations, ["copy missing source", "visual token missing source", "widget missing source", "design gap", "ambiguous requirements", "multiple features"]);
  for (const m of pm.matchAll(/\*Escalation Routes: ([^*]+)\*/g)) {
    assert.ok(situations.includes(m[1]), `cited route exists: ${m[1]}`);
  }
  assert.ok(!pm.includes("tw_update_state(status=Blocked"), "no tw_update_state(status=Blocked call is left");
  assert.ok(!pm.includes('next_role="design-auditor"'), "no next_role=\"design-auditor\" is left");
  assert.ok(!pm.includes("same protocol as Copy / Strings"), "no \"same protocol as Copy / Strings\" stop is left");
});

test("E607 S5: the Resource Audit Gate holds the **Design sources** text; the Visual Widgets bullet stops on a design file with no ## Visual Widgets section; Copy / Strings, Visual Tokens and Visual Widgets name the design file's `source node` and no Figma", () => {
  // WHY: pm takes design values only from the design file spec-workshop froze (R74, R75, R84); a Figma node id or a
  // re-fetch of the design tool bypasses that file, and an authored-here value for a designed string drifts from it.
  const pm = readPm();
  const audit = gateRow(pm, "Resource Audit Gate");
  assert.ok(audit.includes(`passing the field REPLACES the array wholesale. ${DESIGN_SOURCES} An entry left \`unresolved\``),
    "the Design sources text sits right after \"REPLACES the array wholesale.\", the rest of the row unchanged");
  const widgets = lineStarting(pm, "- **Visual Widgets**");
  assert.ok(widgets.endsWith(`If \`design/<feature>.md\` exists and contains a \`## Visual Widgets\` section, copy its rows verbatim; ${WIDGETS_STOP}`),
    "the Visual Widgets bullet ends with the change 9 stop");
  assert.ok(widgets.includes("*Source-node* MUST be the design file's `source node`,"), "Visual Widgets source-node names the design file's source node");
  const copy = lineStarting(pm, "- **Copy / Strings**");
  assert.ok(copy.includes("(b) the design file's `source node`"), "Copy / Strings (b) names the design file's source node");
  assert.ok(copy.includes(COPY_AUTHORED), "Copy / Strings limits authored-here");
  const tokens = lineStarting(pm, "- **Visual Tokens**");
  assert.ok(tokens.includes(TOKENS_SOURCE), "Visual Tokens source names the design file's source node");
  for (const [name, line] of [["Copy / Strings", copy], ["Visual Tokens", tokens], ["Visual Widgets", widgets]]) {
    assert.ok(!/figma/i.test(line), `${name} names no Figma`);
    assert.ok(line.includes("the design file's `source node`"), `${name} names the design file's source node`);
  }
  assert.ok(!pm.includes("otherwise enumerate by reading the design source or PRD wireframes."), "the old enumerate-from-design-source clause is gone");
});

test("E607 S6: no *Integrator Stage 0 cut* row and no Deferred-surface gate; `.current/feature-split.md` only in the sentence that says pm never writes it; the Parallel-Lane Cut clearing action is the change 9 text; the Cut-Approval same-context parenthesis has no lite", () => {
  // WHY: the integrator plans lanes and waves and owns its own cut (R18, R36); a pm-written split file or lane
  // template gives the fan-out plan two authors, and lite mode has no chain to dispatch pm in.
  const pm = readPm();
  assert.ok(!pm.includes("Integrator Stage 0 cut"), "no Integrator Stage 0 cut row");
  assert.ok(!pm.includes("Deferred-surface gate"), "no Deferred-surface gate");
  assert.ok(!pm.includes("Backwards-compat"), "no Backwards-compat sentence");
  assert.equal(count(pm, ".current/feature-split.md"), 1, "`.current/feature-split.md` is named once");
  assert.ok(SCOPE_ACTION.endsWith("You never write `.current/feature-split.md`."), "the one mention is the never-writes sentence");
  assert.equal(clearing(gateRow(pm, "Scope Decision Gate")), SCOPE_ACTION, "Scope Decision Gate clearing action is the change 9 text");
  assert.equal(clearing(gateRow(pm, "Parallel-Lane Cut")), PARALLEL_ACTION, "Parallel-Lane Cut clearing action is the change 9 text");
  for (const gone of ["**S0 seed**", "**J join**", "Use the fixed template"]) assert.ok(!pm.includes(gone), `no pm lane template: ${gone}`);
  assert.equal(clearing(gateRow(pm, "Visual State-Count Split")), STATE_COUNT_ACTION, "Visual State-Count Split clearing action is the change 9 text");
  assert.ok(clearing(gateRow(pm, "Geometric-Density Split Gate")).includes(DENSITY_RECORD), "Geometric-Density records the split as the state-count split does");
  const cut = gateRow(pm, "Cut-Approval Gate");
  assert.ok(cut.includes(SAME_CONTEXT), "the same-context parenthesis is the change 9 text");
  assert.ok(!cut.includes("(lite,"), "the same-context parenthesis has no lite");
});

test("E607 S7: the Output rule, step 2's first sentence, step 7's task cut, step 8's counters sentence, Bugfix mode without (AC1) and AC4, and the Cut bullet's *Batch summary* parenthesis hold the change 9 text", () => {
  // WHY: the final reply names where pm's output lives now (the lane ledger), research notes are the human's input
  // not a role's artifact, the loop counters include hop_count, and stale AC labels and parentheses point nowhere.
  const pm = readPm();
  const out = pm.slice(pm.indexOf("## Output rule\n"));
  assert.equal(out.split("\n")[1], OUTPUT_RULE, "the Output rule is the change 9 text");
  const step2 = lineStarting(pm, "2. ");
  assert.ok(step2.startsWith(`${STEP2_HEAD} **If \`design/<feature>.md\` exists**`), "step 2's first sentence is the change 9 text, the rest unchanged");
  const step7 = lineStarting(pm, "7. ");
  assert.ok(step7.includes("present the task cut inline in chat"), "step 7 presents the task cut");
  assert.ok(!step7.includes("ticket cut"), "step 7 no longer says ticket cut");
  const step8 = lineStarting(pm, "8. ");
  assert.ok(step8.endsWith(` ${STEP8_COUNTERS}`), "step 8 ends with the change 9 counters sentence");
  assert.ok(step8.includes("Decide architect vs qa-engineer based on complexity (≥ 3 modules, new data model, or cross-cutting API → architect)."), "step 8 routing criterion unchanged (P8)");
  const bugfix = lineStarting(pm, "**Bugfix mode**");
  assert.ok(bugfix.includes("with architect skipped. Bugfix mode"), "(AC1) is deleted");
  assert.ok(bugfix.includes("**Opt back in**:") && !bugfix.includes("AC4"), "**AC4 opt-back-in** is **Opt back in**");
  assert.ok(!bugfix.includes("(AC1)"), "no (AC1)");
  const cutBullet = lineStarting(pm, "- **Cut** — ");
  assert.ok(cutBullet.includes(`When the cut names a test that only needs a re-baseline ${CUT_PAREN}, first add a scenario`), "the Cut bullet carries the *Batch summary* parenthesis");
  assert.ok(!cutBullet.includes("the ticket format's batch rule"), "the old parenthesis is gone");
  assert.equal(lineStarting(pm, "- **Dependencies / Prerequisites**"), "- **Dependencies / Prerequisites** — blocking tasks or conditions.", "the Layout / Canvas sentence is deleted (P3)");
  assert.equal(clearing(gateRow(pm, "Ambiguity Gate")), AMBIGUITY_ACTION, "Ambiguity Gate clearing action is the change 9 text");
});
