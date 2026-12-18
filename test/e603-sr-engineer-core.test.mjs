// Coded by @qa-engineer
// Tests (T-E603-01) for docs/tickets/E603.md S1, S2, S3, S5 (specs/e603-sr-engineer-core.md): sr-engineer's bundled
// SOP is cut to agc's process, and the craft it carried (persona, geometry and render self-checks, type/lint,
// security checklist) becomes this repository's own role guide, served by the host through `roleGuides`.
// WHY: agc ships every adopter the same sr-engineer core; craft that only fits one stack (Figma reads, CSS geometry,
// tsc/mypy) belongs in a role guide the adopter owns (E602), so the core must hold process only, and other role
// SOPs must stop pointing at sr-engineer steps that no longer exist in it.
// S4 (full suite), S6 (grep of the role guide) and S7 (role guide body vs test/fixtures/e603/role-guide-body.txt)
// are command-verified; no test here. The role guide file is a tracked document, which tests may not read
// (test/e538-no-doc-reads.test.mjs), so S2 checks only what the composition serves for it.
// No absolute local path or sha is pinned.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");

const content = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
const lineStarting = (text, prefix) => text.split("\n").find((l) => l.startsWith(prefix));

// The whole of content/skill-sr-engineer.md after the change: the kept text of the file at 8ea7111c with only
// revision changes 1 to 8 applied, the role guide checks line as step 5, and steps 5 (type/lint), 6 and 7a gone.
const EXPECTED_CORE_LINES = [
  "---",
  "recommended_model: opus",
  "---",
  "# Skill: sr-engineer",
  "",
  "## SOP",
  "",
  "{{PARTIAL:step1-preflight}}",
  "1a. **Claim**: before any file edit, `tw_update_state(status=In_Progress, agent_id=\"sr-engineer\", pending_notes=[\"sr-engineer: building <task-ids>\"])`. A claim rejected with `REPRO_MANIFEST_MISSING` means qa-engineer handed over neither the red-test manifest nor the no-new-test record: stop, edit no file, write no further state, and report the rejection so qa-engineer is dispatched again to write one of them.",
  "2. **Clarification Gate**: WHEN the task is ambiguous or requirements conflict → DO reply with ONE clarifying question, then escalate per *Escalation Routes: awaiting clarification*. Do not code. ELSE continue.",
  "3. **Task-Size Check**: WHEN the task exceeds the `task_size` budget → DO STOP and escalate per *Escalation Routes: task oversized*. ELSE continue.",
  "3a. **Design-Aware Pre-Flight**<!-- origin:start --> (v3.14.0)<!-- origin:end -->: if `design/<active_feature>.md` exists, BEFORE any file edit you MUST:",
  "   1. Read `design/<active_feature>.md` end-to-end.",
  "   2. Read the relevant `## Visual Widgets` row(s) for the widget(s) this task implements.",
  "   3. Read every `baseline path` declared in `## Visual Baselines` for the surfaces this task touches.",
  "3b. **Repro-First (bugfix mode)**<!-- origin:start --> (v3.73.0, E2)<!-- origin:end -->: WHEN the handoff state carries `dispatch_mode: \"bugfix\"` → qa-engineer's red scenario test is the reproduction: confirm it is RED, then fix. Only when qa-engineer recorded no new test (`qa_reports/no-new-test_<active_feature>.txt`) do you write the reproduction test (Constitution §2 *Test ownership*; lower-level tests of your own allowed): BEFORE writing any fix, write it, run it, and confirm it is RED (fails against the un-fixed code); then record it in `qa_reports/expected-red_<active_feature>.txt` (`<relative test file path> | <exact test name>` per line, the format qa-engineer uses). Only then implement the fix. The server BLOCKS code-reviewer's claim of your hand-off (`sr-engineer:In_Progress → code-reviewer:In_Progress`) with `REPRO_MANIFEST_MISSING` until that manifest exists — the repro-first discipline is enforced, not advisory. **No reproduction possible**: if repro is genuinely infeasible (the \"bug\" needs no red-first proof, or no reproduction can be constructed), do NOT fake a manifest — escalate `status=Blocked` to pm per *Escalation Routes: scenario cannot be built* (the Blocked edge is never gated). ELSE (feature mode / absent `dispatch_mode`) continue — this step is a no-op.",
  "4. Read the relevant `specs/<feature>.md` + `specs/<feature>-architecture.md` (if any), the ticket's `## Scenarios` and `## Added during build`, and `qa_reports/tests_<feature>.md`. Implement to the pre-written tests and the ticket scenarios. Never edit a pre-written test (only the Constitution §2 import-path carve-out); one you cannot build to goes out by step 4c.",
  "4a. **Crash checkpoint before long steps**<!-- origin:start --> (E21)<!-- origin:end -->: BEFORE launching any long-running build/suite, checkpoint completed artifacts via `tw_update_state(active_feature=<unchanged>, status=In_Progress, agent_id=\"sr-engineer\", pending_notes=[\"checkpoint: completed <artifacts>, awaiting <long step>\"])` — an ordinary write that refreshes the lease (the feature is alive). If the session dies mid-run (external kill, usage limit), Crash-Resume reads the checkpoint instead of doing git archaeology.",
  "4b. **HARD — long runs end in-turn**<!-- origin:start --> (E20)<!-- origin:end -->: long builds/suites run synchronously to completion OR are backgrounded and poll-harvested within the SAME turn. Ending a turn with a run still in flight is a violation — `In_Progress` has no \"waiting\" state; the only legal moves are keep-working or a terminal state write.",
  "4c. **Return routes**: WHEN a test contradicts a scenario or collides with existing code → DO first read `sr_return_count` from `tw_get_state` (absent means 0; SQLite/HTTP mode never counts returns, so there the cap is not enforced) and compare it with the `sr_return` cap: below the cap, return it to qa-engineer (`sr-engineer:In_Progress → qa-engineer:In_Progress`) per *Escalation Routes: test contradicts a scenario or existing code*, with a concrete reason; at the cap, do not return — stop per *Escalation Routes: `sr_return` cap reached*. A return carries back only the compile errors qa-engineer handed over, already listed in the expected-red manifest, and adds none (Constitution §2 *Build gate*). Each return counts toward the cap (in hops, not in `review_round`). The server checks the cap on qa-engineer's claim of the return edge, not on your write: past it, that claim is rejected with `SR_RETURN_CAP_EXCEEDED` until a `(pm, In_Progress)` write resets the count. WHEN a scenario cannot be built → DO stop per *Escalation Routes: scenario cannot be built* — to pm, never to qa-engineer. WHEN the build meets a case no scenario covers → DO not build it unasked: one that extends behaviour the ticket or existing code already decides goes back the same way (return route 1, naming the case where the note names the test) for qa-engineer to append and test; one that decides new behaviour stops per *Escalation Routes: scenario cannot be built*. You never append a scenario or write its test. ELSE build to the tests.",
  "5. **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this step.",
  "7. Confirm full project builds with ZERO errors.",
  "8. `tw_update_state(status=In_Progress, agent_id=\"sr-engineer\", next_role=\"code-reviewer\", pending_notes=[\"sr-engineer: <task-id> ready for code review\"])`.",
  "",
  "## Escalation Routes",
  "",
  "Call shape: Constitution §3 *Escalation call format* (`agent_id=\"sr-engineer\"`; `next_role` is the first-class field — a `human` row means omit it; a `Blocked` write also carries `blocking_reason`). SOP steps reference rows by situation name.",
  "",
  "| situation | status | pending note | next_role |",
  "|---|---|---|---|",
  "| awaiting clarification | Blocked | `sr-engineer: awaiting clarification — <question>` | human |",
  "| task oversized | Blocked | `sr-engineer: task oversized — <id>: recommend PM split` | pm |",
  "| visual structure unspecified | Blocked | `sr-engineer: visual structure unspecified — <surface/state>` | design-auditor |",
  "| test contradicts a scenario or existing code (return route 1) | In_Progress | `sr-engineer: return to qa-engineer — <test>: <concrete reason>` | qa-engineer |",
  "| `sr_return` cap reached (`sr_return_count` at the cap) | Blocked | `sr-engineer: sr_return cap reached — <test>: <reason>` | pm |",
  "| scenario cannot be built (return route 2) | Blocked | `sr-engineer: scenario cannot be built — <scenario id>: <reason>` | pm |",
  "",
  "## Code-Review Round Reply (code-reviewer routed a rejection to you: implementation only)",
  "",
  "1. Read the review doc `review_reports/review_<task-id>.md`.",
  "2. Address each CHANGES_REQUESTED finding in code only; write nothing in the review report. A note code-reviewer's round needs goes in your own `pending_notes` in step 3.",
  "3. `tw_update_state(status=In_Progress, agent_id=\"sr-engineer\", next_role=\"code-reviewer\", pending_notes=[\"sr-engineer: addressed code-reviewer Round <N>\"])`.",
  "",
  "## Rejection Re-Check (a code-reviewer rejection for a test defect, routed via qa-engineer)",
  "",
  "1. Run qa-engineer's fixed tests against the implementation: a failure → fix the code (steps 4–8); all pass → pass it through unchanged.",
  "2. `tw_update_state(status=In_Progress, agent_id=\"sr-engineer\", next_role=\"code-reviewer\", pending_notes=[\"sr-engineer: re-checked after code-reviewer Round <N>\"])`.",
  "",
];
const EXPECTED_CORE = EXPECTED_CORE_LINES.join("\n");

// Ticket strings, verbatim.
const STEP1A =
  '1a. **Claim**: before any file edit, `tw_update_state(status=In_Progress, agent_id="sr-engineer", pending_notes=["sr-engineer: building <task-ids>"])`. A claim rejected with `REPRO_MANIFEST_MISSING` means qa-engineer handed over neither the red-test manifest nor the no-new-test record: stop, edit no file, write no further state, and report the rejection so qa-engineer is dispatched again to write one of them.';
const STEP5 = "5. **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this step.";
const SR_CALL = 'tw_update_state(status=In_Progress, agent_id="sr-engineer", next_role="code-reviewer", ';
const OVERSIZED_ROW = "| task oversized | Blocked | `sr-engineer: task oversized — <id>: recommend PM split` | pm |";
const ROUND_REPLY_2 =
  "2. Address each CHANGES_REQUESTED finding in code only; write nothing in the review report. A note code-reviewer's round needs goes in your own `pending_notes` in step 3.";
const ARCHITECT_NEW =
  "consumed by the sr-engineer render self-check, when its role guide has one, and by the code-reviewer/reviewer-visual verdict (skill-reviewer-visual Steps B/C)";
const SECURITY_LINE = "- **Security** — injection vectors, hardcoded secrets, unvalidated boundaries.";

// E602 render strings, verbatim (docs/tickets/E602.md strings table).
const CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";
const GUIDE_DIR = ".claude/skills/agc-sr-engineer";
const GUIDE_BLOCK =
  "## Role guide\n" +
  `Role guide folder: \`${GUIDE_DIR}\` — read the files it names from there.\n\n` +
  "Before core step 4, invoke the skill `agc-sr-engineer` with the Skill tool and follow it as this role guide.";
const HINT = "Recommended model for this role:";
const SEP = "\n\n---\n\n";

/** sr-engineer's core text as served: shipped content/, partial expansion, transforms, install-root fill (as e602). */
function coreText(host) {
  const load = (f) => content(f);
  const raw = composeSkill("skill-sr-engineer.md", hostCapabilitiesFor(host), load, () => false);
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

const trimEnd = (s) => s.replace(/\s+$/, "");

// ---------------------------------------------------------------------------------------------------------------

test("E603 S1: content/skill-sr-engineer.md holds only the kept process — kept steps and sections with revision changes 1-8, the role guide checks line as step 5, no Persona, no step 6, no step 7a, no removed 3a items", () => {
  // WHY: the core is what agc serves every adopter (R3, R6-R9); it keeps its file name and front matter
  // (`recommended_model: opus`, R15/R31), and nothing but the ticket's edits may change the kept text, so the whole
  // file is compared with the expected text.
  const sr = content("skill-sr-engineer.md");
  assert.ok(sr.startsWith("---\nrecommended_model: opus\n---\n# Skill: sr-engineer\n"), "front matter and title kept");
  assert.ok(!sr.includes("## Persona"), "no ## Persona section");
  assert.ok(!/^6\. /m.test(sr), "no step 6");
  assert.ok(!/^7a\. /m.test(sr), "no step 7a");
  assert.ok(!sr.includes("**Security Checklist**") && !sr.includes("Run type/lint"), "no security checklist, no type/lint step");
  for (const gone of [
    "Geometry Assertion",
    "Scoped Render Self-Check",
    "Flag, don't assume",
    "Declared token must render",
    "Whole-surface self-converge loop",
    "Source assets, don't redraw them",
    "Substituting an HTML primitive for a widget",
  ]) {
    assert.ok(!sr.includes(gone), `removed 3a text gone from the core: ${gone}`);
  }
  assert.equal(lineStarting(sr, "5. "), STEP5, "step 5 is the role guide checks line");
  assert.equal(sr, EXPECTED_CORE, "the whole file equals the kept text with only revision changes 1-8 and the new step 5");
});

test("E603 S2: composing tw_switch_role(\"sr-engineer\") in this repository serves the core, then a role guide block with the host-load line naming step 4 and agc-sr-engineer", async () => {
  // WHY: the removed craft is not dropped, it is this repository's own role guide (R32); with `host: "claude-code"`
  // and a `.claude/skills/` path E602 hands it to the host to load, so the composed SOP names the skill and pastes
  // none of its body. Both render paths must serve the same role SOP part.
  setActiveStorage(new FileHandoffStorage());
  assert.ok(fs.existsSync(path.join(ROOT, GUIDE_DIR, "SKILL.md")), "the role guide file exists");
  const res = JSON.parse(switchRole("sr-engineer", ROOT));
  assert.equal(res.error, undefined, `switchRole(sr-engineer) served without error: ${res.error}`);
  const sop = res.sop;
  const expected = CORE_BLOCK + coreText("claude-code").replace(/\n+$/, "") + "\n\n" + GUIDE_BLOCK;
  assert.ok(!sop.includes("Warning: role guide"), "no role guide warning");
  assert.equal(trimEnd(sop), trimEnd(expected), "core heading block + core text, then the host-load role guide block");
  assert.ok(sop.includes(GUIDE_BLOCK), "the role guide block holds the folder line and the host-load line");
  for (const body of ["Geometry Assertion", "Scoped Render Self-Check", "Security Checklist", "## Persona"]) {
    assert.ok(!sop.includes(body), `the role guide body is loaded by the host, not pasted: ${body}`);
  }
  const promptText = buildPromptForRole("skill-sr-engineer.md", "e603", ROOT).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});

test("E603 S3: the architect line names the sr-engineer render self-check only when its role guide has one, and the code-reviewer Security line ends after \"unvalidated boundaries\"", () => {
  // WHY: the core no longer has a Scoped Render Self-Check or a security checklist (R34, R35), so other role SOPs
  // must not cite them as if every adopter's sr-engineer ran them.
  const arch = content("skill-architect.md");
  const line = arch.split("\n").find((l) => l.includes("**Per-region structural numbers"));
  assert.ok(line, "architect per-region structural numbers line present");
  assert.ok(line.includes(ARCHITECT_NEW), "architect names the render self-check only when the role guide has one");
  assert.ok(!line.includes("whole-surface self-converge self-check"), "old self-converge wording gone");
  assert.ok(!line.includes("*Scoped Render Self-Check*"), "no citation of the removed sr-engineer step");
  assert.ok(line.startsWith("  - **Per-region structural numbers<!-- origin:start --> (v3.31.0)<!-- origin:end -->** — the harness MUST emit"), "line start unchanged");
  assert.ok(line.endsWith("do not invent a parallel format."), "line end unchanged");
  const cr = content("skill-code-reviewer.md");
  assert.equal(lineStarting(cr, "- **Security** —"), SECURITY_LINE, "code-reviewer Security line ends after unvalidated boundaries");
  assert.ok(!cr.includes("sr-engineer security checklist"), "no citation of the removed security checklist");
});

test("E603 S5: the core's process fixes — step 1a claim after the partial, agent_id on the three hand-off calls, the 3b rewording, no impl path, step 4 reads Added during build, Round Reply step 2 writes nothing in the report, the task oversized note", () => {
  // WHY: findings S1-S8 of the 2026-12-18 process review (R25, R27, R28, R30): each fixes a process step the server
  // already enforces differently (the claim is where REPRO_MANIFEST_MISSING fires; every write needs agent_id; the
  // review report is the judge's evidence; step 7a duplicated qa-engineer's manifest).
  const sr = content("skill-sr-engineer.md");
  const lines = sr.split("\n");
  const partial = lines.indexOf("{{PARTIAL:step1-preflight}}");
  assert.notEqual(partial, -1, "step 1 partial line present");
  assert.equal(lines[partial + 1], STEP1A, "the line after the step 1 partial is the step 1a claim");

  for (const [where, prefix] of [
    ["step 8", "8. "],
    ["Code-Review Round Reply step 3", "3. `tw_update_state("],
    ["Rejection Re-Check step 2", "2. `tw_update_state("],
  ]) {
    const l = lineStarting(sr, prefix);
    assert.ok(l, `${where} present`);
    assert.ok(l.includes(SR_CALL), `${where} calls tw_update_state with agent_id="sr-engineer" before next_role`);
  }
  assert.equal(sr.split(SR_CALL).length - 1, 3, "exactly the three hand-off calls carry agent_id before next_role");
  assert.ok(!sr.includes('tw_update_state(status=In_Progress, next_role="code-reviewer"'), "no hand-off call without agent_id");

  const b3 = lineStarting(sr, "3b. **Repro-First (bugfix mode)**");
  assert.ok(b3, "3b line present");
  assert.ok(b3.includes("per line, the format qa-engineer uses)"), "3b names the format qa-engineer uses");
  assert.ok(
    b3.includes("The server BLOCKS code-reviewer's claim of your hand-off (`sr-engineer:In_Progress → code-reviewer:In_Progress`) with `REPRO_MANIFEST_MISSING` until that manifest exists"),
    "3b names code-reviewer's claim",
  );
  assert.ok(b3.includes("**No reproduction possible**:"), "3b names No reproduction possible");
  assert.ok(!b3.includes("AC6") && !b3.includes("step 7a"), "3b holds no AC6 and no step 7a");
  assert.ok(!sr.includes("step 7a") && !sr.includes("Expected-Red Manifest"), "no step 7a anywhere");

  assert.equal(
    lineStarting(sr, "   3. "),
    "   3. Read every `baseline path` declared in `## Visual Baselines` for the surfaces this task touches.",
    "3a item 3 reads only the baseline path",
  );
  assert.ok(!sr.includes("impl path"), "the whole file holds no impl path");

  const s4 = lineStarting(sr, "4. Read the relevant");
  assert.ok(s4 && s4.includes("the ticket's `## Scenarios` and `## Added during build`, and `qa_reports/tests_<feature>.md`."), "step 4 reads Added during build");

  assert.equal(lineStarting(sr, "2. Address each CHANGES_REQUESTED"), ROUND_REPLY_2, "Round Reply step 2 writes nothing in the review report");
  assert.ok(!sr.includes("append a short reply"), "no reply appended to the review report");

  assert.equal(lineStarting(sr, "| task oversized |"), OVERSIZED_ROW, "task oversized row's note");
});
