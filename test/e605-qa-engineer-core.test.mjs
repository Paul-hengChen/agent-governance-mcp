// Coded by @qa-engineer
// Tests (T-E605-01) for docs/tickets/E605.md S1-S4 and S6-S8 (specs/e605-qa-engineer-core.md): qa-engineer's bundled
// SOP is cut to agc's process and registered for role guides (beside sr-engineer), its process text is corrected
// (where REPRO_MANIFEST_MISSING lands, who appends to the manifest, the visual-check contract, the integrator's
// regeneration row), and the craft it carried becomes this repository's own role guide, served by the host.
// WHY: agc ships every adopter the same qa-engineer core; one maintainer's test craft (persona, intent comments,
// security smoke cases, resident-test hygiene, CI runnability) belongs in a role guide the adopter owns (E602), and
// process text that misstates what the server enforces sends every adopter's qa-engineer the wrong way.
// S5 (full suite) and S9 (role guide body vs test/fixtures/e605/role-guide-body.txt) are command-verified; no test
// here. The role guide file is a tracked document, which tests may not read (test/e538-no-doc-reads.test.mjs), so S3
// checks only what the composition serves for it. Tests may not read git history, so the expected core is the
// frozen fixture test/fixtures/e605/expected-core.md (the core at 6c59c6ff with only ticket changes 2-4 and 8-15).
// No absolute local path or sha is pinned.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "e605");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");

const QA_FILE = "skill-qa-engineer.md";
const readQa = () => fs.readFileSync(path.join(ROOT, "content", QA_FILE), "utf-8");
const fixture = (rel) => fs.readFileSync(path.join(FIXTURES, rel), "utf-8");
const lineStarting = (text, prefix) => text.split("\n").find((l) => l.startsWith(prefix));
const count = (hay, needle) => hay.split(needle).length - 1;

// The five removed blocks (ticket change 2), split from the S9 fixture: blocks in file order, one blank line apart.
const REMOVED_BLOCKS = fixture("role-guide-body.txt").replace(/\n$/, "").split("\n\n");

// Ticket strings, verbatim (docs/tickets/E605.md changes 4, 8-15; spec Copy / Strings).
const ROLE_GUIDE_CHECKS =
  "   - **Role guide checks**: before handoff, run every check your role guide lists; if it lists none, skip this bullet.";
const REPRO_LANDS =
  "Write one of the two files before step 7: with neither, the server rejects sr-engineer's first write after your hand-off with `REPRO_MANIFEST_MISSING`; on a bug ticket it also rejects code-reviewer's claim with the same code while the manifest is missing.";
const E4_TAIL =
  "list them in the manifest, which the server checks on sr-engineer's first write after your hand-off and again on code-reviewer's claim (step 6).";
const MANIFEST_APPEND = "(on a bug ticket where you wrote the no-new-test record, sr-engineer appends its reproduction test)";
const ARTIFACT_VISUAL =
  "`## Red Reasons` (one line per test: why it is red now), and when step 4g applies `## Visual Checks` (where the diff check's record is).";
const STEP3_DESIGN =
  "When `design/<feature>.md` exists, read it and the exported baseline images its `## Visual Baselines` rows name in `baseline path`.";
const INTERFACE_CONTRACTS =
  "When `specs/<feature>-architecture.md` has `## Interface Contracts`, follow them exactly: they are decided, not open.";
const G4_THRESHOLD =
  "the metric (tool output), the threshold (the row's `threshold` column, `0` when the cell is empty or the column is absent), `within` or `over`";
const G4_REACH =
  "The mechanism that drives a surface to its canonical state (e.g. a route parameter) is an open interface detail (step c) unless the Baseline Reachability Matrix of `specs/<feature>-architecture.md` gives it: decide it, list it under `## Open Interface Details`, and sr-engineer builds it to the test.";
const G4_DIMENSIONS = "or the image dimensions differ from the baseline's.";
const G4_SKIP =
  "Each capture, diff and isolation test skips and prints the reason when `design/<feature>.md` does not exist when it runs (any checkout without the knowledge files); while that file exists, a missing baseline file still fails the capture check.";
const G4_SR = "sr-engineer passes both checks before hand-off;";
const INTEGRATOR_SECTION = [
  "## Integrator dispatch",
  "",
  "When the integrator's brief names a row of this table, follow that row instead of the SOP above.",
  "",
  "| row | state writes | output | scope |",
  "|---|---|---|---|",
  "| Integrator regeneration | none: steps 1–8 do not apply; never call `tw_update_state`, `tw_complete_task` or `tw_rollback_task` | the regenerated files, left uncommitted on the integration branch for the integrator to commit, and in your final reply one line per changed hunk naming the merged change that explains it | only the shared artifacts the brief names (e.g. golden files, size or token budgets), regenerated with the repository's own capture command; no test logic, source or other file changes; a hunk no merged change explains → stop and report it |",
].join("\n");

// E602 render strings, verbatim (docs/tickets/E602.md strings table).
const CORE_HEADING = "## Core SOP (agc)";
const CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";
const GUIDE_HEADING = "## Role guide";
const QA_STEP = 4; // ticket change 1: qa-engineer's role guide is loaded before core step 4
const GUIDE_DIR = ".claude/skills/agc-qa-engineer";
const GUIDE_BLOCK =
  "## Role guide\n" +
  `Role guide folder: \`${GUIDE_DIR}\` — read the files it names from there.\n\n` +
  `Before core step ${QA_STEP}, invoke the skill \`agc-qa-engineer\` with the Skill tool and follow it as this role guide.`;
const HINT = "Recommended model for this role:";
const SEP = "\n\n---\n\n";
const FEATURE = "e605-qa-core-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e605-qa-core-")));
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

/** qa-engineer's core text as served: shipped content/, partial expansion, transforms, install-root fill (as e602). */
function coreText(host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill(QA_FILE, hostCapabilitiesFor(host), load, () => false);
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
  const promptText = buildPromptForRole(`skill-${role}.md`, "e605", ws).messages[0].content.text;
  return { res, sop: res.sop, prompt: promptPart(promptText) };
}

const trimEnd = (s) => s.replace(/\s+$/, "");

/** The text of step 4 item `letter` (one line). */
const step4Item = (qa, letter) => lineStarting(qa, `   ${letter}. `);

// ---------------------------------------------------------------------------------------------------------------

test("E605 S1: content/skill-qa-engineer.md keeps only process — the kept parts with changes 8-15, the role guide checks bullet in place of CI Runnability, step 4 lettered a, b, c, e, g, h, top-level steps 1 to 8, none of the five removed blocks", () => {
  // WHY: the core is what agc serves every adopter (R1, R2); nothing but the ticket's edits may change the kept text,
  // and the step letters stay so cross-references ("step 4h", "step c") keep pointing at the same items (R5).
  const qa = readQa();
  assert.ok(qa.startsWith("---\nrecommended_model: opus\n---\n# Skill: qa-engineer\n"), "front matter and title kept");
  for (const block of REMOVED_BLOCKS) {
    assert.ok(!qa.includes(block), `removed block gone from the core: ${block.split("\n")[0].slice(0, 60)}`);
  }
  assert.ok(!qa.includes("## Persona"), "no ## Persona section");
  assert.ok(!qa.includes("**CI Runnability**"), "no CI Runnability bullet");
  assert.equal(count(qa, ROLE_GUIDE_CHECKS + "\n"), 1, "the role guide checks bullet is present once");
  const run = qa.slice(qa.indexOf("5. **Run**:"), qa.indexOf("6. **Record**:"));
  assert.ok(run.includes(ROLE_GUIDE_CHECKS), "the role guide checks bullet sits in step 5");
  const step4 = qa.slice(qa.indexOf("4. **Write the tests**:"), qa.indexOf("5. **Run**:"));
  const letters = step4.split("\n").map((l) => /^   ([a-z])\. /.exec(l)?.[1]).filter(Boolean);
  assert.deepEqual(letters, ["a", "b", "c", "e", "g", "h"], "step 4 lettered a, b, c, e, g, h");
  const sop = qa.slice(qa.indexOf("## SOP"));
  const tops = sop.split("\n").map((l) => /^(\d+)\. /.exec(l)?.[1]).filter(Boolean).map(Number);
  assert.deepEqual(tops, [1, 2, 3, 4, 5, 6, 7, 8], "top-level steps 1 to 8");
  assert.equal(qa, fixture("expected-core.md"), "the whole file equals the kept text with only changes 2-4 and 8-15 applied");
});

test("E605 S2: with no roleGuides key, the qa-engineer prompt and tw_switch_role(\"qa-engineer\") each serve the core heading, the core sentence and the qa-engineer core text, with no role guide heading and no warning, identical on both paths", async () => {
  // WHY: registering qa-engineer (R4) makes agc's core always served under the fixed heading block that tells the
  // agent the core wins over any role guide; a workspace that names no guide gets the core alone, without noise.
  const ws = await workspace();
  const { sop, prompt, res } = both("qa-engineer", ws);
  assert.equal(sop, CORE_BLOCK + coreText(undefined), "core heading block, then the qa-engineer core text");
  assert.ok(sop.startsWith(`${CORE_HEADING}\n`), "the role SOP part opens with the core heading");
  assert.ok(!sop.includes(GUIDE_HEADING), "no role guide heading");
  assert.ok(!sop.includes("Warning:"), "no warning");
  assert.equal(prompt, sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});

test("E605 S3: composing tw_switch_role(\"qa-engineer\") in this repository serves the core, then a role guide block with the host-load line naming step 4 and agc-qa-engineer", () => {
  // WHY: the removed craft is not dropped, it is this repository's own role guide (R6); with `host: "claude-code"`
  // and a `.claude/skills/` path E602 hands it to the host to load, so the composed SOP names the skill and pastes
  // none of its body. Both render paths must serve the same role SOP part.
  setActiveStorage(new FileHandoffStorage());
  assert.ok(fs.existsSync(path.join(ROOT, GUIDE_DIR, "SKILL.md")), "the role guide file exists");
  const res = JSON.parse(switchRole("qa-engineer", ROOT));
  assert.equal(res.error, undefined, `switchRole(qa-engineer) served without error: ${res.error}`);
  const sop = res.sop;
  const expected = CORE_BLOCK + coreText("claude-code").replace(/\n+$/, "") + "\n\n" + GUIDE_BLOCK;
  assert.ok(!sop.includes("Warning: role guide"), "no role guide warning");
  assert.equal(trimEnd(sop), trimEnd(expected), "core heading block + core text, then the host-load role guide block");
  assert.ok(sop.includes(GUIDE_BLOCK), "the role guide block holds the folder line and the host-load line");
  for (const label of ["## Persona", "**Tests verify intent**", "**Security smoke cases**", "**Resident-test hygiene**", "**CI Runnability**"]) {
    assert.ok(!sop.includes(label), `the role guide body is loaded by the host, not pasted: ${label}`);
  }
  const promptText = buildPromptForRole(QA_FILE, "e605", ROOT).messages[0].content.text;
  assert.equal(promptPart(promptText), sop, "both render paths serve the same role SOP part");
  assert.equal(res.recommended_model, "opus", "model hint stays the core's opus");
});

test("E605 S4: a role outside the registry is still served whole — ticket-reviewer is served from .current/skill-ticket-reviewer.md exactly on both paths, with no core heading and its roleGuides entry ignored", async () => {
  // WHY: only registered roles become core plus role guide; every other role keeps its pre-E602 behaviour, whole-file
  // override included. ticket-reviewer is a role R40 never splits, so it stays outside the registry (change 7).
  const rel = "guides/tr/SKILL.md";
  const ws = await workspace({ roleGuides: { "ticket-reviewer": rel } });
  const dest = path.join(ws, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, "tr-guide", "SKILL.md"), dest);
  const override = "# Skill: ticket-reviewer\n\nLocal whole-file override. Marker E605-S4-TR-OVERRIDE.\n";
  fs.writeFileSync(path.join(ws, ".current", "skill-ticket-reviewer.md"), override);

  const { sop, prompt } = both("ticket-reviewer", ws);
  assert.equal(sop, override, "switchRole: served from its .current/ file exactly");
  assert.equal(prompt, override, "prompt: served from its .current/ file exactly");
  assert.ok(!sop.includes(CORE_HEADING), "no core heading");
  assert.ok(!sop.includes("E605-S4-TR-GUIDE") && !sop.includes(GUIDE_HEADING), "its roleGuides entry is ignored");
});

test("E605 S6: the qa core says where the manifest check lands and who appends to it — step 4e's tail, the step 6 manifest parenthesis and the No new test needed sentence; the three old claims are gone", () => {
  // WHY: the server checks the qa -> sr edge on sr-engineer's first write after the hand-off (and, on a bug ticket,
  // again on code-reviewer's claim), not on qa's own hand-off write; and E603 removed sr-engineer's own red append.
  // A qa-engineer told otherwise expects a rejection that never comes and skips writing the manifest.
  const qa = readQa();
  const e = step4Item(qa, "e");
  assert.ok(e && e.startsWith("   e. **Bug ticket** (`dispatch_mode: \"bugfix\"`): the automatable scenarios are the reproduction — write them as red tests against the un-fixed code and "),
    "step 4e opening unchanged");
  assert.ok(e.includes(`${E4_TAIL} When no scenario can be reproduced`), "step 4e's manifest sentence ends with the change 9 text");
  assert.ok(e.endsWith("sr-engineer then writes the reproduction test (Constitution §2 *Test ownership*)."), "rest of 4e unchanged");
  const manifest = lineStarting(qa, "   - `qa_reports/expected-red_<feature>.txt`:");
  assert.ok(manifest && manifest.includes(`Feature-scoped: append, never overwrite ${MANIFEST_APPEND}; on a later pass`),
    "the step 6 manifest bullet holds the change 10 parenthesis");
  const none = lineStarting(qa, "   - **No new test needed**");
  assert.ok(none && none.endsWith(` ${REPRO_LANDS}`), "the No new test needed bullet ends with the change 8 sentence");
  for (const old of ["The server rejects your hand-off to sr-engineer", "the bug-fix gate reads when sr-engineer hands off", "the reds it leaves itself"]) {
    assert.ok(!qa.includes(old), `old claim gone: ${old}`);
  }
});

test("E605 S7: the qa core reads the design file and states the visual checks' threshold, reach mechanism and skip rule — Artifact names ## Visual Checks, step 3 ends with the design read, step 4g holds the threshold, reach and skip sentences, and names no CI", () => {
  // WHY: the visual checks need one contract: the test author reads the design file and its baselines, the
  // threshold defaults to 0 when the design names none, the reach mechanism is an interface detail the test decides,
  // and a checkout without the knowledge files skips (never fails) — agc sets no rule for the user's CI (R76).
  const qa = readQa();
  const report = lineStarting(qa, "- Test report `qa_reports/tests_<feature>.md`");
  assert.ok(report && report.endsWith(ARTIFACT_VISUAL), "the Artifact test-report bullet names ## Visual Checks (change 11)");
  const s3 = lineStarting(qa, "3. **Read first**:");
  assert.ok(s3 && s3.endsWith(`${INTERFACE_CONTRACTS} ${STEP3_DESIGN}`), "step 3 ends with the design-file read (change 12)");
  const g = step4Item(qa, "g");
  assert.ok(g && g.startsWith("   g. **Visual checks**: WHEN `design/<feature>.md` declares `## Visual Baselines`"), "step 4g present");
  assert.ok(g.includes(G4_THRESHOLD), "step 4g holds the threshold text (change 13)");
  assert.ok(!g.includes("the threshold, `within` or `over`"), "the bare threshold wording is gone");
  assert.ok(g.includes(`${G4_DIMENSIONS} ${G4_REACH} A diff check`), "the reach-mechanism sentence follows the dimensions sentence (change 13)");
  assert.ok(g.includes(`${G4_SKIP} ${G4_SR}`), "the skip sentence sits directly before \"sr-engineer passes both checks before hand-off;\" (change 14)");
  assert.equal(count(g, G4_SKIP), 1, "the skip sentence appears once");
  assert.ok(!/\bCI\b/.test(g), "step 4g names no CI");
});

test("E605 S8: the qa core has the Integrator regeneration row — a ## Integrator dispatch section between step 8 and ## Escalation Routes with the sentence and the one-row table verbatim, and the Escalation Routes table keeps its two data rows", () => {
  // WHY: an integrator's regeneration dispatch must not run the full SOP or write state (R37, I4); the row sits in
  // its own section so the Escalation Routes table, which other tests count, keeps exactly its two routes.
  const qa = readQa();
  const step8 = qa.indexOf("\n8. **Return loops**");
  const sec = qa.indexOf("\n## Integrator dispatch\n");
  const esc = qa.indexOf("\n## Escalation Routes\n");
  assert.ok(step8 >= 0 && sec > step8 && esc > sec, "## Integrator dispatch sits between step 8 and ## Escalation Routes");
  assert.equal(count(qa, "## Integrator dispatch"), 1, "one Integrator dispatch section");
  const block = qa.slice(sec + 1, esc + 1);
  assert.equal(block, `${INTEGRATOR_SECTION}\n\n`, "the section holds the change 15 sentence and table verbatim, one blank line before Escalation Routes");
  assert.ok(qa.slice(0, sec + 1).endsWith("in `review_round`.\n\n"), "one blank line separates step 8 from the section");
  const dataRows = block.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| row |"));
  assert.equal(dataRows.length, 1, "one data row");
  assert.ok(dataRows[0].startsWith("| Integrator regeneration |"), "the data row is named Integrator regeneration");
  const escRows = qa.slice(esc).split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| situation |"));
  assert.equal(escRows.length, 2, "the Escalation Routes table still has its two data rows");
});
