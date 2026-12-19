// Coded by @qa-engineer
// Tests (T-E606-01) for docs/tickets/E606.md S1-S4 and S6-S8 (specs/e606-code-reviewer-core.md): code-reviewer's
// bundled SOP is cut to agc's process and registered for role guides (beside sr-engineer and qa-engineer), its step 6a
// reads only the bundled visual sub-skill, its process text is corrected (claim rejection, checkpoint, the two reports,
// the verdict and design-defect routes, the integrator's merge-review row), and the visual sub-skill records findings
// and leaves every state write to code-reviewer.
// WHY: agc ships every adopter the same code-reviewer core; one maintainer's review craft (persona, the different-model
// recommendation, the coverage bar) belongs in a role guide the adopter owns (E602), and process text that misstates
// who writes state or where a defect goes sends every adopter's judge the wrong way.
// S5 (full suite) and S10 (role guide body vs test/fixtures/e606/role-guide-body.txt) are command-verified; S9 is the
// existing test/error-code-contract.test.mjs c12 test; no test here. The role guide file and docs/config.md are tracked
// documents, which tests may not read (test/e538-no-doc-reads.test.mjs): S3 checks only what the composition serves
// for the guide, and S4's docs/config.md half is a command listed in qa_reports/tests_e606-code-reviewer-core.md.
// Tests may not read git history, so the expected core is the frozen fixture test/fixtures/e606/expected-core.md (the
// core before this ticket with only ticket changes 2-5, 9 and 10 applied). No absolute local path or sha is pinned.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "e606");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");
const { GATE_REGISTRY } = await imp("dist/gates/registry.js");

const CR_FILE = "skill-code-reviewer.md";
const RV_FILE = "skill-reviewer-visual.md";
const readContent = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
const readCr = () => readContent(CR_FILE);
const readRv = () => readContent(RV_FILE);
const fixture = (rel) => fs.readFileSync(path.join(FIXTURES, rel), "utf-8");
const lineStarting = (text, prefix) => text.split("\n").find((l) => l.startsWith(prefix));
const count = (hay, needle) => hay.split(needle).length - 1;
const trimEnd = (s) => s.replace(/\s+$/, "");

// The three removed blocks (ticket change 2), split from the S10 fixture: blocks in file order, one blank line apart.
const REMOVED_BLOCKS = fixture("role-guide-body.txt").replace(/\n$/, "").split("\n\n");

// Ticket strings, verbatim (docs/tickets/E606.md changes 3-5, 9, 10; spec Copy / Strings).
const ROLE_GUIDE_CHECKS =
  "Role guide checks: run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none; if it lists none, skip this.";
const PERFORMANCE_END = "This is review for *obvious* regressions only.";
const STEP_6A =
  "6a. **Visual verdict**: WHEN `design/<feature>.md` declares `## Visual Baselines` → DO read `<agc install>/content/skill-reviewer-visual.md` and follow it on the visual checks' output from step 6; it writes `qa_reports/visual_<task-id>.md` and reads an image only for a surface over its threshold → ELSE do not read it.";
const CLEAN_CONTEXT_INSERT =
  "`qa_reports/tests_<feature>.md`; and, when step 6a applies, `design/<feature>.md`, the visual checks' records from your own suite run and the images `skill-reviewer-visual` has you read. Do NOT read sr-engineer's";
const ARTIFACT_LINES = [
  "## Artifact",
  "Two files per round (`<task-id>` from `tasks.md`).",
  "- Review report `review_reports/review_<task-id>.md` — the schema below; append-only: later rounds append a `## Round N — <verdict> — by code-reviewer` section to the same file, never overwrite, and need not restate earlier open findings.",
  "- Judge report `qa_reports/review_<task-id>.md` — the server appends a section to it for each PASS / FAIL write, from the fields of that write (steps 7, 8); never by hand.",
  "",
  "## Review Report Schema (`review_reports/review_<task-id>.md`)",
].join("\n");
const STEP2 =
  "2. **Claim review**: `tw_update_state(status=In_Progress, agent_id=\"code-reviewer\", pending_notes=[\"code-reviewer: claiming review of <task-ids>\"])`, no `completed_tasks`. Rejected `REPRO_MANIFEST_MISSING` (a bug ticket whose reproduction manifest `qa_reports/expected-red_<feature>.txt` does not exist yet) → STOP: write no state and reply with the rejection line in place of the Output rule reply, so the coordinator dispatches sr-engineer again.";
const STEP5C_TAIL =
  "citing an artifact not written by you that predates this review: pm's cut-approving `pm:In_Progress` write, or the ticket file or design file that carries the human's ruling. No such artifact → implementation defect.";
const STEP6_CHECKPOINT =
  "checkpoint first (`tw_update_state(status=In_Progress, agent_id=\"code-reviewer\", pending_notes=[\"checkpoint: awaiting suite\"])`).";
const STEP9 =
  "9. **Verdict**: every step clean → *Escalation Routes: PASS*; else the row for the cause, the findings in the visual report (step 6a) included; a design defect is written by *Escalation Routes: design defect* even when other findings exist (the review is redone when you resume).";
const SCENARIO_ROW =
  "| scenario defect (incl. a copy / visual-token coverage gap, and a value the design file has that the spec or ticket left out; a value missing from the design file itself is a design defect) | FAIL | `code-reviewer: scenario defect — <finding>` | pm |";
const CONTRACT_ROW =
  "| contract defect | Blocked | `code-reviewer: contract defect — <assertion> superseded by <approved-divergence ref>` | pm |";
const DESIGN_ROW =
  "| design defect (the design file or an exported baseline image itself is missing or wrong: a missing baseline file, a wrong export scale, a missing per-context baseline, a design value the design file lacks) | Blocked | `code-reviewer: design defect — <finding>` | human |";
const DESIGN_BULLET =
  "- **Design defect row**: `tw_update_state(status=Blocked, agent_id=\"code-reviewer\", blocking_reason=\"<one line>\", pending_notes=[\"code-reviewer: design defect — <finding>\"])` with no `next_role`, no `review_verdict` and no `completed_tasks`: the human reopens spec-workshop to fix the design file or its exported images, and you resume from `(code-reviewer, Blocked)`.";
const INTEGRATOR_SECTION = [
  "## Integrator dispatch",
  "",
  "When the integrator's brief names a row of this table, follow that row instead of the SOP above.",
  "",
  "| row | state writes | output | scope |",
  "|---|---|---|---|",
  "| Integrator merge review | none: steps 1, 2 and 6 to 9 do not apply; never call `tw_update_state`, `tw_complete_task` or `tw_rollback_task` | `review_reports/review_merge-<short-sha>.md` per the Review Report Schema, with `AC Completeness: SKIP — merge review` as its AC Completeness line and `APPROVED` or `CHANGES_REQUESTED` as its Verdict, left uncommitted for the integrator to commit; final reply `Done. Review in review_reports/review_merge-<short-sha>.md.` | only the conflict resolution of the merge commit the brief names, as `git show --remerge-diff <merge-sha>` shows it, judged per steps 4 to 5d on the hunks it changes; no suite run (the integration branch's CI run is the integration verdict) |",
].join("\n");

// E602 render strings, verbatim (docs/tickets/E602.md strings table).
const CORE_HEADING = "## Core SOP (agc)";
const CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";
const GUIDE_HEADING = "## Role guide";
const CR_STEP = 4; // ticket change 1: code-reviewer's role guide is loaded before core step 4
const GUIDE_DIR = ".claude/skills/agc-code-reviewer";
const GUIDE_BLOCK =
  "## Role guide\n" +
  `Role guide folder: \`${GUIDE_DIR}\` — read the files it names from there.\n\n` +
  `Before core step ${CR_STEP}, invoke the skill \`agc-code-reviewer\` with the Skill tool and follow it as this role guide.`;
const HINT = "Recommended model for this role:";
const SEP = "\n\n---\n\n";
const FEATURE = "e606-cr-core-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e606-cr-core-")));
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

/** code-reviewer's core text as served: shipped content/, partial expansion, transforms, install-root fill (as e602). */
function coreText(host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill(CR_FILE, hostCapabilitiesFor(host), load, () => false);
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

/** Compose `role` through both render paths. */
function both(role, ws) {
  const res = JSON.parse(switchRole(role, ws));
  assert.equal(res.error, undefined, `switchRole(${role}) served without error: ${res.error}`);
  const promptText = buildPromptForRole(`skill-${role}.md`, "e606", ws).messages[0].content.text;
  return { res, sop: res.sop, prompt: promptPart(promptText) };
}

/** The data rows of the markdown table that follows `heading` (header and separator rows excluded). */
function tableRows(text, heading, headerStart) {
  const at = text.indexOf(`\n${heading}\n`);
  assert.ok(at >= 0, `${heading} present`);
  const rest = text.slice(at + heading.length + 2).split("\n");
  const first = rest.findIndex((l) => l.startsWith("|"));
  const rows = [];
  for (let i = first; i >= 0 && i < rest.length && rest[i].startsWith("|"); i++) rows.push(rest[i]);
  return rows.filter((l) => !l.startsWith(headerStart) && !l.startsWith("|---"));
}

const cells = (row) => row.replace(/^\| /, "").replace(/ \|$/, "").split(" | ");

// ---------------------------------------------------------------------------------------------------------------

test("E606 S1: content/skill-code-reviewer.md keeps only process — the kept parts with changes 9 and 10, the role guide checks sentence in place of the coverage sentence, the Performance line ending \"regressions only.\", the new step 6a, unchanged step numbers, none of the three removed blocks", () => {
  // WHY: the core is what agc serves every adopter (R1, R2); nothing but the ticket's edits may change the kept text,
  // and the step numbers stay so cross-references ("step 5c", "step 6a", "steps 7, 8") keep pointing at the same steps.
  const cr = readCr();
  assert.ok(cr.startsWith("---\nrecommended_model: opus\n---\n# Skill: code-reviewer\n"), "front matter and title kept");
  assert.equal(REMOVED_BLOCKS.length, 3, "the fixture holds the three removed blocks");
  for (const block of REMOVED_BLOCKS) {
    assert.ok(!cr.includes(block), `removed block gone from the core: ${block.split("\n")[0].slice(0, 60)}`);
  }
  assert.ok(!cr.includes("## Persona"), "no ## Persona section");
  assert.ok(!cr.includes("**Recommended (not enforced)**"), "no Recommended (not enforced) bullet");
  assert.ok(!cr.includes("Coverage: ≥ 80%"), "no coverage sentence");
  const step4 = lineStarting(cr, "4. **Review the tests**");
  assert.ok(step4 && step4.includes(`an existing interface. ${ROLE_GUIDE_CHECKS} A file the lane changed`),
    "the role guide checks sentence sits where the coverage sentence was, one space on each side");
  assert.equal(count(cr, ROLE_GUIDE_CHECKS), 1, "the role guide checks sentence appears once");
  const perf = lineStarting(cr, "- **Performance** —");
  assert.ok(perf && perf.endsWith(PERFORMANCE_END), "the Performance line ends \"regressions only.\"");
  assert.ok(!cr.includes("micro-benchmarking"), "no micro-benchmarking clause");
  assert.equal(lineStarting(cr, "6a. "), STEP_6A, "step 6a is the change 5 text");
  const sop = cr.slice(cr.indexOf("\n## SOP\n"), cr.indexOf("\n## Integrator dispatch\n"));
  const steps = sop.split("\n").map((l) => /^(\d+[a-d]?)\. /.exec(l)?.[1]).filter(Boolean);
  assert.deepEqual(steps, ["1", "2", "3", "4", "4a", "5", "5a", "5b", "5c", "5d", "6", "6a", "7", "8", "9"], "step numbers unchanged");
  assert.equal(cr, fixture("expected-core.md"), "the whole file equals the kept text with only changes 2-5, 9 and 10 applied");
});

test("E606 S2: with no roleGuides key, the code-reviewer prompt and tw_switch_role(\"code-reviewer\") each serve the core heading, the core sentence and the code-reviewer core text, with no role guide heading and no warning, identical on both paths", async () => {
  // WHY: registering code-reviewer (R5) makes agc's core always served under the fixed heading block that tells the
  // agent the core wins over any role guide; a workspace that names no guide gets the core alone, without noise.
  const ws = await workspace();
  const { sop, prompt, res } = both("code-reviewer", ws);
  assert.equal(sop, CORE_BLOCK + coreText(undefined), "core heading block, then the code-reviewer core text");
  assert.ok(sop.startsWith(`${CORE_HEADING}\n`), "the role SOP part opens with the core heading");
  assert.ok(!sop.includes(GUIDE_HEADING), "no role guide heading");
  assert.ok(!sop.includes("Warning:"), "no warning");
  assert.equal(prompt, sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});

test("E606 S3: composing tw_switch_role(\"code-reviewer\") in this repository serves the core, then a role guide block with the host-load line naming step 4 and agc-code-reviewer", () => {
  // WHY: the removed craft is not dropped, it is this repository's own role guide (R6); with `host: "claude-code"`
  // and a `.claude/skills/` path E602 hands it to the host to load, so the composed SOP names the skill and pastes
  // none of its body. Both render paths must serve the same role SOP part.
  setActiveStorage(new FileHandoffStorage());
  assert.ok(fs.existsSync(path.join(ROOT, GUIDE_DIR, "SKILL.md")), "the role guide file exists");
  const res = JSON.parse(switchRole("code-reviewer", ROOT));
  assert.equal(res.error, undefined, `switchRole(code-reviewer) served without error: ${res.error}`);
  const sop = res.sop;
  const expected = CORE_BLOCK + coreText("claude-code").replace(/\n+$/, "") + "\n\n" + GUIDE_BLOCK;
  assert.ok(!sop.includes("Warning: role guide"), "no role guide warning");
  assert.equal(trimEnd(sop), trimEnd(expected), "core heading block + core text, then the host-load role guide block");
  assert.ok(sop.includes(GUIDE_BLOCK), "the role guide block holds the folder line and the host-load line");
  for (const label of ["## Persona", "**Recommended (not enforced)**", "Coverage: ≥ 80%"]) {
    assert.ok(!sop.includes(label), `the role guide body is loaded by the host, not pasted: ${label}`);
  }
  const promptText = buildPromptForRole(CR_FILE, "e606", ROOT).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});

test("E606 S4: with a workspace .current/skill-reviewer-visual.md, the served code-reviewer step 6a names only the install path of skill-reviewer-visual.md and not the workspace file", async () => {
  // WHY: the visual sub-skill is all core (R2) and is not registered (R3); a workspace copy would let an adopter's
  // file replace agc's visual process, so step 6a reads only the bundled file and the workspace copy is never named.
  // The docs/config.md half of S4 is a command (tests may not read docs): see the test report.
  const ws = await workspace();
  const marker = "E606-S4-WORKSPACE-RV-COPY";
  fs.writeFileSync(path.join(ws, ".current", RV_FILE), `# Skill: reviewer-visual\n\nWorkspace copy. Marker ${marker}.\n`);
  const { sop, prompt } = both("code-reviewer", ws);
  for (const [where, text] of [["switchRole", sop], ["prompt", prompt]]) {
    const step6a = text.split("\n").filter((l) => l.startsWith("6a. "));
    assert.equal(step6a.length, 1, `${where}: one step 6a`);
    assert.equal(step6a[0], fillInstallRoot(STEP_6A), `${where}: step 6a is the change 5 text with the install root filled`);
    assert.ok(step6a[0].includes(fillInstallRoot("`<agc install>/content/skill-reviewer-visual.md`")), `${where}: step 6a names the install path`);
    assert.ok(!text.includes(".current/skill-reviewer-visual.md"), `${where}: the workspace file is not named`);
    assert.ok(!text.includes(marker), `${where}: the workspace copy is not served`);
  }
});

test("E606 S6: code-reviewer's Clean context, Artifact lines, step 2, step 5c, step 6, step 9 and scenario defect row hold the change 9 text; the Escalation Routes table has six data rows ending with the design defect row (Blocked, human), and the Design defect row bullet's call carries no next_role", () => {
  // WHY: the judge must know what it may read on a design feature, which report it appends and which the server
  // appends, what a REPRO_MANIFEST_MISSING claim rejection means (stop, no state), how to checkpoint with a valid
  // agent_id, and that a design defect is a Blocked stop for the human, not a rejection routed to a role.
  const cr = readCr();
  const clean = lineStarting(cr, "- **Clean context**");
  assert.ok(clean && clean.includes(CLEAN_CONTEXT_INSERT), "Clean context holds the design-file / visual-records insert");
  assert.equal(count(cr, ARTIFACT_LINES), 1, "the Artifact paragraph is the three change 9 lines, then the schema heading");
  assert.equal(lineStarting(cr, "2. **Claim review**"), STEP2, "step 2 ends with the REPRO_MANIFEST_MISSING stop");
  assert.ok(STEP2.includes("`REPRO_MANIFEST_MISSING`"), "step 2 backtick-quotes REPRO_MANIFEST_MISSING");
  const c5 = lineStarting(cr, "5c. **Contract defect**");
  assert.ok(c5 && c5.endsWith(STEP5C_TAIL), "step 5c cites the ticket file or design file that carries the human's ruling");
  assert.ok(!cr.includes("a pm divergence table"), "the pm divergence table citation is gone");
  const s6 = lineStarting(cr, "6. **Run the full suite**");
  assert.ok(s6 && s6.includes(`; ${STEP6_CHECKPOINT} **Negative control**`), "step 6 checkpoints with the full tw_update_state call");
  assert.equal(lineStarting(cr, "9. **Verdict**"), STEP9, "step 9 is the change 9 text");
  const rows = tableRows(cr, "## Escalation Routes", "| situation |");
  assert.equal(rows.length, 6, "the Escalation Routes table has six data rows");
  assert.equal(rows[3], SCENARIO_ROW, "the scenario defect row has the change 9 situation cell, other cells unchanged");
  assert.equal(rows[4], CONTRACT_ROW, "the contract defect row is unchanged");
  assert.equal(rows[5], DESIGN_ROW, "the design defect row follows the contract defect row");
  const [, status, , nextRole] = cells(rows[5]);
  assert.equal(status, "Blocked", "design defect status is Blocked");
  assert.equal(nextRole, "human", "design defect next_role is human");
  const lines = cr.split("\n");
  const iReject = lines.findIndex((l) => l.startsWith("- **Rejection rows**:"));
  assert.ok(iReject > 0, "Rejection rows bullet present");
  assert.equal(lines[iReject + 1], DESIGN_BULLET, "the Design defect row bullet follows the Rejection rows bullet");
  const call = /`(tw_update_state\([^`]*\))`/.exec(DESIGN_BULLET)[1];
  assert.ok(!call.includes("next_role"), "the design defect call carries no next_role");
  assert.ok(call.includes("status=Blocked") && call.includes('agent_id="code-reviewer"'), "the call is a code-reviewer Blocked write");
});

test("E606 S7: a ## Integrator dispatch section sits between step 9 and ## Escalation Routes with the change 10 sentence and table verbatim, one data row named Integrator merge review whose state-writes cell allows no tw_* write", () => {
  // WHY: an integrator's merge review must not run the full SOP or write state (R37, finding I3); the row sits in its
  // own section so the Escalation Routes table, which other tests count, keeps exactly its routes.
  const cr = readCr();
  const step9 = cr.indexOf("\n9. **Verdict**");
  const sec = cr.indexOf("\n## Integrator dispatch\n");
  const esc = cr.indexOf("\n## Escalation Routes\n");
  assert.ok(step9 >= 0 && sec > step9 && esc > sec, "## Integrator dispatch sits between step 9 and ## Escalation Routes");
  assert.equal(count(cr, "## Integrator dispatch"), 1, "one Integrator dispatch section");
  assert.equal(cr.slice(sec + 1, esc + 1), `${INTEGRATOR_SECTION}\n\n`, "the section holds the change 10 sentence and table verbatim, one blank line before Escalation Routes");
  assert.ok(cr.slice(0, sec + 1).endsWith("(the review is redone when you resume).\n\n"), "one blank line separates step 9 from the section");
  const rows = tableRows(cr, "## Integrator dispatch", "| row |");
  assert.equal(rows.length, 1, "one data row");
  const [name, writes] = cells(rows[0]);
  assert.equal(name, "Integrator merge review", "the data row is named Integrator merge review");
  assert.ok(writes.startsWith("none:"), "the state-writes cell starts with none:");
  const never = writes.indexOf("never call");
  assert.ok(never > 0, "the state-writes cell says never call");
  for (const m of writes.matchAll(/tw_[a-z_]+/g)) {
    assert.ok(m.index > never, `${m[0]} is named only as a call never made`);
  }
});

// Gate codes reviewer-visual backtick-quotes before this ticket (change 11 keeps every code).
// E612 re-pin (docs/tickets/E612.md change 6, S7): the three Source-manifest error rows go, so
// BASELINE_MANIFEST_MISSING and BASELINE_PROVENANCE_INCOMPLETE leave the quoted set (and the registry).
const RV_CODES = [
  "PIXEL_GATE_ATTESTATION_MISSING", "VISUAL_EVIDENCE_MISSING",
  "VISUAL_PROVENANCE_MISSING", "VISUAL_REPORT_INCOMPLETE", "VISUAL_WIDGETS_UNVERIFIED",
];

// Change 11 replacement texts, verbatim (docs/tickets/E606.md change 11; spec Copy rv.change-11).
const RV = {
  oneReport: "absence triggers `VISUAL_EVIDENCE_MISSING`. Write one report per task id in the round: a `covers:` line batches review reports only and does not stand in for a visual report.",
  overRead: "Only a surface `over` threshold has its `baseline path` image and its actual image read (Step B2). A capture or diff check that is red is not judged here: step 7 handles it, except a diff check red on a dimension mismatch, which takes the dimension row of the error table.",
  stepA: "for an over-threshold surface, read its widgets' isolation captures (*Per-widget isolation* below) and the actual image the diff check's record names for it:",
  stepAx: "- `[x]` = widget shape rendered correctly in that actual image.",
  multiValue: "**Multi-value guard:** if a property has MORE than one correct value depending on context (focused vs unfocused, selected vs unselected) and the design file has no baseline for each context, you MUST NOT adjudicate one value as \"correct\": record the surface in the visual report as a design defect with the note \"context-dependent property requires per-context baseline\" (error table: missing baseline). Per Constitution §3.2, single-choice adjudication of a multi-value property is a **specification ambiguity**, not an implementation defect: the human adds a baseline per context to the design file in spec-workshop. No approved divergence is on record here, so the contract-defect route (`skill-code-reviewer` step 5c) does not apply.",
  twoStages: "Step B runs in two sub-stages",
  b1b2: "B1 and B2 alike",
  threshold: "against the `threshold` column of the surface's `## Visual Baselines` row in `design/<feature>.md` (`0` when the cell is empty or the column is absent: `0%` / `0` pixels / tool-reported \"identical\")",
  b2: "Read both the row's `baseline path` image and the actual image the diff check's record names via the Read tool (multimodal vision against the baseline exported when the ticket was cut)",
  fingerprint: "- `baseline:` value = fingerprint — the content hash of the row's `baseline path` file, or the row's `source node`.",
  stepC5c: "it is a contract defect: `skill-code-reviewer` step 5c.",
  isolation: "For every custom widget (non-`N/A` `## Visual Widgets` row), qa-engineer's isolation captures cover each state the row lists (default/focused/selected/disabled/drawer-open/modal-open) in `/dev/kitchen-sink` (or the story route). For a surface over threshold, first read the isolation captures of the widgets on it and judge each against the shape and states its `## Visual Widgets` row in `design/<feature>.md` describes, before the screen-level diff: this shrinks blast radius and stops fix-A-break-B screen loops.",
  verdictFail: "(evidence schema v2, normalized-contains match). Otherwise write `## Verdict — FAIL` and under it one line per finding, `<error-table row> — <surface or widget> — <finding>`; code-reviewer step 9 writes the rejection or the design-defect stop from them.",
  routes: "Every visual rejection is a code-reviewer `CHANGES_REQUESTED` (`status=FAIL`) and counts once in `review_round`, like any other code-reviewer rejection: an implementation defect (widget shape, material drift) routes to sr-engineer; a check defect (wrong canonical state, wrong compare region, actuals in the baseline dir) routes to qa-engineer. A design defect (the cause is in the design file or a baseline image itself: a missing baseline file, a wrong export scale, a missing per-context baseline) is not a rejection: it goes `Blocked` with no `next_role`, and the human reopens spec-workshop. No row below writes state: record each finding in the visual report, finish the report, and go back to `skill-code-reviewer` step 7; its step 9 writes the rejection or the design-defect stop (*Escalation Routes: design defect*).",
  rowWidget: "Implementation defect: record the missing widgets in the visual report; code-reviewer step 9 writes the rejection with `next_role=\"sr-engineer\"`.",
  rowDrift: "Implementation defect: record the difference in the visual report; code-reviewer step 9 writes the rejection with `next_role=\"sr-engineer\"`.",
  rowCheck: "Check defect: record the check and its defect in the visual report; code-reviewer step 9 writes the rejection with `next_role=\"qa-engineer\"`.",
  rowBaseline: "Design defect: record `missing baseline <path>` in the visual report; code-reviewer step 9 writes the design-defect stop.",
  rowScale: "A baseline exported at the wrong scale is a design defect: record `dimension mismatch @Nx vs @Nx <surface>` in the visual report, as for a missing baseline.",
  rowProvenance: "| A surface missing `baseline:` or carrying a placeholder `diff-metric:` | `VISUAL_PROVENANCE_MISSING` | Record real provenance per the matrix, or take the material-drift route. |",
  rowAttest: "| A surface missing `pixel_gate_complete: true` (B1 LLM-fallback included) | `PIXEL_GATE_ATTESTATION_MISSING` | Attest once the comparison completes. |",
};

test("E606 S8: content/skill-reviewer-visual.md holds the change 11 text at each anchor, writes no state, has no impl path, Step B0, carry-forward row, canonical-exemplar sentence, Missing impl capture row, user-supplied baseline, Figma node id fingerprint or <agc install> path, names the threshold column with default 0, and quotes the same gate codes", () => {
  // WHY: the visual sub-skill runs inside code-reviewer's review; when it wrote its own FAIL / Blocked calls, step 9
  // was not the one place a visual rejection or design-defect stop is written, and a design defect went to pm, which
  // cannot fix a design file (R35, R80). The design file's threshold column and the actual image the diff check
  // records replace the retired `impl path` column and carry-forward (R24, R34, X1).
  const rv = readRv();
  const line = (prefix) => lineStarting(rv, prefix);
  assert.ok(line("code-reviewer's visual sub-skill,").endsWith(RV.oneReport), ":6 ends with the one-report-per-task-id sentence");
  assert.ok(line("**Measure first, judge over threshold.**").endsWith(RV.overRead), ":8 reads the baseline image and the actual image");
  assert.ok(line("For each row of the spec's `## Visual Widgets` table").endsWith(RV.stepA), ":20 Step A reads isolation captures and the actual image");
  assert.ok(rv.split("\n").includes(RV.stepAx), ":22 [x] row names that actual image");
  const a5 = line("The impl capture MUST be in the SAME state");
  assert.ok(a5 && a5.endsWith(RV.multiValue), ":28 multi-value guard records a design defect");
  assert.ok(rv.includes(RV.twoStages) && !rv.includes("three sub-stages"), ":36 Step B runs in two sub-stages");
  assert.ok(rv.includes(RV.b1b2) && !rv.includes("B0, B1, and B2 alike"), ":48 B1 and B2 alike");
  const b1 = line("**Step B1 — the diff check's measurement (tool-first).**");
  assert.ok(b1 && b1.includes(RV.threshold), ":40 names the threshold column of ## Visual Baselines with the default 0");
  const b2 = line("**Step B2 — image read (over-threshold surfaces only).**");
  assert.ok(b2 && b2.includes(RV.b2), ":46 Step B2 reads the baseline image and the actual image");
  const fp = line("- `baseline:` value = fingerprint");
  assert.ok(fp && fp.startsWith(RV.fingerprint), ":61 fingerprint is the baseline file hash or the source node");
  assert.ok(!fp.includes("Figma node id"), "no Figma node id in the fingerprint line");
  assert.ok(rv.includes(RV.stepC5c), ":69 step 5c pointer without the install path");
  const iso = rv.slice(rv.indexOf("### Per-widget isolation\n\n") + "### Per-widget isolation\n\n".length).split("\n")[0];
  assert.equal(iso, RV.isolation, ":77 per-widget isolation paragraph");
  assert.ok(line("PASS requires ALL of:").endsWith(RV.verdictFail), ":81 PASS sub-verdict ends with the FAIL-verdict sentence");
  assert.ok(rv.split("\n").includes(RV.routes), ":87 routing paragraph");
  const rows = tableRows(rv, "### Error codes & STOP routes", "| trigger |");
  const row = (prefix) => {
    const hit = rows.filter((r) => r.startsWith(prefix));
    assert.equal(hit.length, 1, `one error-table row starts with ${prefix}`);
    return cells(hit[0]);
  };
  assert.deepEqual(row("| Widget shape miss — any unchecked Step A row |").slice(1), ["`VISUAL_WIDGETS_UNVERIFIED`", RV.rowWidget], "widget row third cell");
  assert.deepEqual(row("| Material drift —").slice(1), ["—", RV.rowDrift], "material drift row third cell");
  assert.deepEqual(row("| Check defect —").slice(1), ["—", RV.rowCheck], "check defect row third cell");
  assert.deepEqual(row("| Missing baseline file on disk |").slice(1), ["—", RV.rowBaseline], "missing baseline row third cell");
  assert.ok(row("| Dimension/scale mismatch —")[2].endsWith(RV.rowScale), "dimension row records the mismatch in the visual report");
  assert.ok(rows.includes(RV.rowProvenance), ":101 provenance row without carry-forward");
  assert.ok(rows.includes(RV.rowAttest), ":102 attestation row without carry-forward");
  // E612 re-pin (docs/tickets/E612.md change 6): the :98-:100 Source-manifest rows are deleted.
  for (const prefix of ["| Step A.0: Source manifest or its frozen node-id list absent |", "| Armed design's `## Source` manifest has zero `status: audited` rows", "| Multi-surface manifest (≥ 2 audited rows)"]) {
    assert.ok(!rows.some((r) => r.startsWith(prefix)), `row deleted by E612: ${prefix}`);
  }

  // Absences.
  assert.ok(!/tw_update_state\(/.test(rv), "no tw_update_state call");
  for (const gone of ["impl path", "Step B0", "| Carry-forward", "canonical exemplar", "| Missing impl capture", "user-supplied baseline", "<agc install>", "Non-carry-forward", "carried forward"]) {
    assert.ok(!rv.includes(gone), `gone: ${gone}`);
  }
  // Gate codes: the same backtick-quoted set as before.
  const quoted = GATE_REGISTRY.map((g) => g.errorCode).filter((c) => rv.includes(`\`${c}\``)).sort();
  assert.deepEqual(quoted, [...RV_CODES].sort(), "the same set of gate codes is backtick-quoted");
});
