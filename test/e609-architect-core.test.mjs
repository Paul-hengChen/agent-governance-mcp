// Coded by @qa-engineer
// Tests (T-E609-01) for docs/tickets/E609.md S1-S3 (specs/e609-architect-core.md): architect's bundled SOP is cut to
// agc's process and registered for role guides (load step 2, beside sr-engineer, qa-engineer, code-reviewer and pm),
// its craft moves to this repository's role guides, its visual-harness duty is dropped, it reads external refs from
// the handoff ledger and scenarios from the ticket, and it designs baseline reach mechanisms itself.
// WHY: agc ships every adopter the same architect core; one maintainer's craft (persona, Sequence Diagram / Decision
// Records sections, an example artifact, the harness details) belongs in a role guide the adopter owns (E602), and a
// harness-task check architect only runs when pm routes to it was never a reliable guard (R6).
// S4 (full suite) and S5 (role guide bodies vs test/fixtures/e609/architect-body.txt and qa-guide-tail.txt) are
// command-verified; no test here. The role guide files are tracked documents, which tests may not read
// (test/e538-no-doc-reads.test.mjs): S3 checks only what the composition serves. Tests may not read git history, so
// the expected core is the frozen fixture test/fixtures/e609/expected-core.md (the core before this ticket with only
// ticket changes 2-5, 10 and 11 applied), the moved text is test/fixtures/e609/architect-body.txt and
// qa-guide-tail.txt, and the old text that is deleted or replaced is test/fixtures/e609/deleted-text.txt. No absolute
// local path or sha is pinned.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "e609");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");

const ARCH_FILE = "skill-architect.md";
const readArch = () => fs.readFileSync(path.join(ROOT, "content", ARCH_FILE), "utf-8");
const fixture = (rel) => fs.readFileSync(path.join(FIXTURES, rel), "utf-8");
const linesOf = (text) => text.replace(/\n$/, "").split("\n");
const lineStarting = (text, prefix) => {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one line starts with ${JSON.stringify(prefix.slice(0, 50))}`);
  return hits[0];
};
const trimEnd = (s) => s.replace(/\s+$/, "");

// The four blocks moved to the architect role guide (change 7), split from the S5 fixture: one blank line apart. The
// example artifact holds blank lines of its own between its H2 sections, so it is rejoined from the fourth block on.
const BODY_PARTS = fixture("architect-body.txt").replace(/\n$/, "").split("\n\n");
const MOVED_BLOCKS = [...BODY_PARTS.slice(0, 3), BODY_PARTS.slice(3).join("\n\n")];
// The six Visual Harness sub-bullets as they stood (change 2), the Task ordering rule, step 4a and the harness row
// (change 3): one line each.
const DELETED_LINES = linesOf(fixture("deleted-text.txt"));

// Ticket strings, verbatim (docs/tickets/E609.md changes 4, 5, 10, 11).
const SCHEMA_HEAD =
  "Every architecture artifact MUST contain these H2 sections; sections your role guide adds may go before, between or after them:";
const MATRIX =
  "- **Baseline Reachability Matrix** (MANDATORY when architect runs and `design/<feature>.md` has a `## Visual Baselines` H2; OMIT entirely otherwise; precondition to the hand-off to qa-engineer) — for every frozen baseline, a table mapping it to the deterministic mechanism that drives the UI into its capture state:";
const GATE =
  "    - **Gate precondition:** the **hand-off to qa-engineer may not pass until every row has `paper-verifiable: yes`.** A `no` (or missing) value means the blueprint is incomplete: design the reach mechanism yourself (a URL param, store seed or prop the product will ship, listed per the next bullet) and set the row to `yes`. Only when the product cannot be driven into that state by any mechanism it could ship, escalate per *Escalation Routes: baseline unreachable* rather than hand off to qa-engineer.";
const COLOC =
  "    - **Reach-hook co-location rule** — list every reach hook (URL query param, store seed, prop that drives a baseline capture state) in *Affected Files* (the file that handles it) and in *Interface Contracts* (its exact name and value), so it ships in the same task as the surface it reaches, NOT as a reactive second task after a failed visual check. When pm's task list puts a surface in a task that does not also ship that surface's reach hooks, escalate per *Escalation Routes: spec incomplete*.";
const WITHOUT =
  "    - **Without architect** — when pm routes the feature straight to qa-engineer there is no Matrix: qa-engineer's step 4g drives each surface to its canonical state itself, and the reach mechanism it needs (e.g. a route parameter) is an open interface detail it defines under its step 4c.";
const DEFERRED =
  "- **Deferred Resources** — every entry of the handoff's `external_refs` ledger (`tw_get_state`) in state `user-confirmed-ignorable`, listed by its `ref` with the reason the spec or pm's notes record. When the ledger has no such entry, the section reads `_None._`.";
const STEP2 =
  "2. Read `specs/<feature>.md` and, when its Acceptance Criteria name a ticket file (`Ticket:` line), that file's `## Scenarios` and `## Added during build`. WHEN the spec is missing → DO escalate per *Escalation Routes: spec missing*. STOP. ELSE continue.";
const STEP3 =
  "3. **Ambiguity Gate**: WHEN the ticket's scenarios (with no ticket file, the spec's acceptance criteria) are missing or contradictory → DO escalate per *Escalation Routes: spec incomplete*. STOP. ELSE continue.";
const STEP4 =
  "4. **External-reference Sanity Gate**: compare the external references (URL, design file, ticket) that the spec or the ticket file names with the handoff's `external_refs` ledger. The design file named in the ticket's `design` field counts as fetched, and a design source that the ticket or the design file describes only by its class is not an external reference. WHEN a reference has no ledger entry → DO escalate per *Escalation Routes: external reference unclassified*. ELSE continue.";
const STEP5 =
  "5. Produce `specs/<feature>-architecture.md` per the Artifact Schema, then run every check your role guide lists on it; if it lists none, skip this.";
const CALL_SHAPE =
  "Call shape: Constitution §3 *Escalation call format* (`agent_id=\"architect\"`; `next_role` is the first-class field). Every route below STOPs after the write; every route except *baseline unreachable* goes back to PM, and `human` in the `next_role` column means omit the field.";
const UNREACHABLE_ROW =
  "| baseline unreachable | Blocked | `Architect blocked: baseline '<id>' — the product cannot be driven into its capture state` | human |";

// E602 render strings, verbatim (docs/tickets/E602.md strings table).
const CORE_HEADING = "## Core SOP (agc)";
const CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";
const GUIDE_HEADING = "## Role guide";
const ARCH_STEP = 2; // ticket change 1: architect's role guide is loaded before core step 2
const GUIDE_DIR = ".claude/skills/agc-architect";
const GUIDE_BLOCK =
  "## Role guide\n" +
  `Role guide folder: \`${GUIDE_DIR}\` — read the files it names from there.\n\n` +
  `Before core step ${ARCH_STEP}, invoke the skill \`agc-architect\` with the Skill tool and follow it as this role guide.`;
const HINT = "Recommended model for this role:";
const SEP = "\n\n---\n\n";
const FEATURE = "e609-architect-core-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e609-architect-core-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

/** A temp managed workspace with a handoff (no design arm) and a .current/.config.json with no roleGuides key. */
async function workspace() {
  const ws = path.join(TMP, `ws-${seq++}`);
  fs.mkdirSync(ws, { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2 }));
  return ws;
}

/** architect's core text as served: shipped content/, partial expansion, transforms, install-root fill (as e602). */
function coreText(host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill(ARCH_FILE, hostCapabilitiesFor(host), load, () => false);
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

// ---------------------------------------------------------------------------------------------------------------

test("E609 S1: content/skill-architect.md keeps only process — 46 lines, the kept parts with unchanged text, the change 4, 5, 10 and 11 text, steps 1 to 7 with no 4a, the baseline unreachable row, none of the text of changes 2 and 3", () => {
  // WHY: the core is what agc serves every adopter (R1); nothing but the ticket's edits may change the kept text, and
  // steps 1 to 7 keep their numbers so "(see SOP step 6)" and the role guide load step 2 still point at the right step.
  const arch = readArch();
  assert.equal(linesOf(arch).length, 46, "the file has 46 lines (the 45 of the first cut plus the Without architect sub-bullet)");
  assert.ok(arch.startsWith("---\nrecommended_model: opus\n---\n# Skill: architect\n"), "front matter and title kept");

  assert.equal(MOVED_BLOCKS.length, 4, "the S5 fixture holds the four moved blocks");
  assert.ok(MOVED_BLOCKS[0].startsWith("## Persona\n"), "fixture block 1 is the Persona section");
  assert.ok(MOVED_BLOCKS[3].startsWith("### Example — minimal complete passing artifact"), "fixture block 4 is the example artifact");
  for (const block of MOVED_BLOCKS) {
    assert.ok(!arch.includes(block), `moved block gone from the core: ${block.split("\n")[0].slice(0, 60)}`);
  }
  for (const line of [...MOVED_BLOCKS.flatMap((b) => b.split("\n")).filter((l) => l.trim().length > 20 && !l.startsWith("## ") && !l.startsWith("None")), ...DELETED_LINES]) {
    assert.ok(!arch.split("\n").includes(line), `removed or deleted line gone: ${line.trim().slice(0, 60)}`);
  }
  for (const label of ["## Persona", "**Sequence Diagram**", "**Decision Records**", "**Visual Harness**", "**Test runner**", "**Viewport list**",
    "**Diff library + threshold**", "**Per-region structural numbers", "**CI command**", "**Font / rendering pinning**", "**Task ordering rule**",
    "Pre-build reachability self-check", "### Example", "Visual Harness Gate", "4a.", "visual harness task missing", "#### Baseline Reachability Matrix",
    "PM Resource Audit", "all architect escalations route back to PM"]) {
    assert.ok(!arch.includes(label), `gone: ${label}`);
  }

  assert.equal(lineStarting(arch, "Every architecture artifact MUST contain"), SCHEMA_HEAD, "the R4 sentence heads the Artifact Schema");
  assert.equal(lineStarting(arch, "- **Deferred Resources**"), DEFERRED, "Deferred Resources is the change 10 text");
  assert.equal(lineStarting(arch, "- **Baseline Reachability Matrix**"), MATRIX, "the Matrix bullet is the change 4 text");
  assert.equal(lineStarting(arch, "    - **Gate precondition:**"), GATE, "Gate precondition is the change 4 text");
  assert.equal(lineStarting(arch, "    - **Reach-hook co-location rule**"), COLOC, "Reach-hook co-location rule is the change 4 text");
  assert.equal(lineStarting(arch, "    - **Without architect**"), WITHOUT, "Without architect is the change 4 text");
  const openQ = lineStarting(arch, "- **Open Questions**");
  assert.ok(openQ.includes("(see SOP step 6)") && !openQ.includes("(see SOP step 5)"), "Open Questions points at SOP step 6");
  assert.equal(lineStarting(arch, "2. "), STEP2, "step 2 is the change 11 text");
  assert.equal(lineStarting(arch, "3. "), STEP3, "step 3 is the change 11 text");
  assert.equal(lineStarting(arch, "4. "), STEP4, "step 4 is the change 10 text");
  assert.equal(lineStarting(arch, "5. "), STEP5, "step 5 is the R3 text");
  assert.equal(lineStarting(arch, "Call shape:"), CALL_SHAPE, "the call-shape line is the change 5 text");
  assert.equal(lineStarting(arch, "| baseline unreachable"), UNREACHABLE_ROW, "the baseline unreachable row has human in its next_role column");

  const sop = arch.slice(arch.indexOf("\n## SOP\n"), arch.indexOf("\n## Escalation Routes\n"));
  assert.ok(sop.includes("\n{{PARTIAL:step1-preflight}}\n"), "step 1 is the preflight partial");
  const steps = sop.split("\n").map((l) => /^(\d+[a-z]?)\. /.exec(l)?.[1]).filter(Boolean);
  assert.deepEqual(steps, ["2", "3", "4", "5", "6", "7"], "steps 2 to 7 follow step 1, numbers unchanged, no 4a");

  const rows = arch.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| situation"));
  assert.deepEqual(rows.map((r) => r.slice(2).split(" | ")[0]),
    ["spec missing", "spec incomplete", "external reference unclassified", "baseline unreachable", "open questions"],
    "the baseline unreachable row sits where the visual harness task missing row was");
  for (const m of arch.matchAll(/\*Escalation Routes: ([^*]+)\*/g)) {
    assert.ok(rows.some((r) => r.startsWith(`| ${m[1]} |`)), `cited route exists: ${m[1]}`);
  }
  assert.equal(arch, fixture("expected-core.md"), "the whole file equals the kept text with only changes 2-5, 10 and 11 applied");
});

test("E609 S2: with no roleGuides key, the architect prompt and tw_switch_role(\"architect\") each serve the core heading, the core sentence and the architect core text, with no role guide heading and no warning, identical on both paths", async () => {
  // WHY: registering architect (R2) makes agc's core always served under the fixed heading block that tells the agent
  // the core wins over any role guide; a workspace that names no guide gets the core alone, without noise.
  const ws = await workspace();
  const res = JSON.parse(switchRole("architect", ws));
  assert.equal(res.error, undefined, `switchRole(architect) served without error: ${res.error}`);
  const sop = res.sop;
  assert.equal(sop, CORE_BLOCK + coreText(undefined), "core heading block, then the architect core text");
  assert.ok(sop.startsWith(`${CORE_HEADING}\n`), "the role SOP part opens with the core heading");
  assert.ok(!sop.includes(GUIDE_HEADING), "no role guide heading");
  assert.ok(!sop.includes("Warning:"), "no warning");
  const promptText = buildPromptForRole(ARCH_FILE, "architect", ws).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});

test("E609 S3: composing tw_switch_role(\"architect\") in this repository serves the core, then a role guide block with the host-load line naming step 2 and agc-architect", () => {
  // WHY: the removed craft is not dropped, it is this repository's own role guide (R7); with `host: "claude-code"`
  // and a `.claude/skills/` path E602 hands it to the host to load, so the composed SOP names the skill and pastes
  // none of its body. Both render paths must serve the same role SOP part.
  setActiveStorage(new FileHandoffStorage());
  assert.ok(fs.existsSync(path.join(ROOT, GUIDE_DIR, "SKILL.md")), "the architect role guide file exists");
  const res = JSON.parse(switchRole("architect", ROOT));
  assert.equal(res.error, undefined, `switchRole(architect) served without error: ${res.error}`);
  const sop = res.sop;
  const expected = CORE_BLOCK + coreText("claude-code").replace(/\n+$/, "") + "\n\n" + GUIDE_BLOCK;
  assert.ok(!sop.includes("Warning: role guide"), "no role guide warning");
  assert.equal(trimEnd(sop), trimEnd(expected), "core heading block + core text, then the host-load role guide block");
  assert.ok(sop.includes(GUIDE_BLOCK), "the role guide block holds the folder line and the host-load line");
  for (const label of ["## Persona", "Staff-level Software Architect", "**Sequence Diagram**", "### Example — minimal complete passing artifact", "Pre-build reachability self-check"]) {
    assert.ok(!sop.includes(label), `the role guide body is loaded by the host, not pasted: ${label}`);
  }
  const promptText = buildPromptForRole(ARCH_FILE, "architect", ROOT).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});
