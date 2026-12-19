// Coded by @qa-engineer
// Tests for docs/tickets/E611.md (specs/e611-design-file.md): S1, S3 and S4. S2 and S5 are command-verified
// (the files they read are documents scripts/check-doc-reads.mjs forbids a test to read), S6 is the full suite,
// and S7-S9 are re-baselines of test/e603-sr-engineer-core.test.mjs, test/e607-pm-core.test.mjs and
// test/e178a-integrator-role.test.mjs. Every expected string below is quoted verbatim from the ticket.
//
// WHY: a design source has no carrier after spec-workshop unless the ticket names the design file, the checker
// proves that file and every file it lists exist, every role stops to the human on a design gap instead of
// filling it, and reviewer-visual takes its baselines from the table the human ruled at the cut.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------------------------------------------
// S1 — check-tickets checks the design field and the files the design file lists
// ---------------------------------------------------------------------------------------------------------------

const FIXTURE_ROOT = path.join(ROOT, "test", "fixtures", "e611", "repo");
const CHECKER = path.join(ROOT, "scripts", "check-tickets.mjs");
const TICKETS = ["design-ok", "design-ignored", "design-gone", "design-wrong", "design-broken"].map((n) => `tickets/${n}.md`);

test("S1 — check-tickets checks the design field and the files the design file lists", () => {
  // WHY: a ticket whose design field names no design file, or a design file whose baselines or assets were never
  // exported, reaches the chain with no design contract; the checker must catch it at the cut, by name.
  // Precondition: the fixture's good design file really lists files that exist.
  for (const rel of ["design/demo.md", "design/demo/home.png", "design/demo/assets/logo.svg", "design/broken.md"]) {
    assert.ok(fs.existsSync(path.join(FIXTURE_ROOT, rel)), `fixture ${rel} exists`);
  }
  for (const rel of ["design/gone.md", "design/broken/home.png", "design/broken/assets/logo.svg"]) {
    assert.ok(!fs.existsSync(path.join(FIXTURE_ROOT, rel)), `fixture ${rel} does not exist`);
  }
  const r = spawnSync(process.execPath, [CHECKER, ...TICKETS], { cwd: FIXTURE_ROOT, encoding: "utf8" });
  const out = r.stdout;
  assert.equal(r.status, 1, `a problem found exits 1:\n${out}${r.stderr}`);
  const lines = out.split("\n").filter(Boolean);
  const problemsOf = (file) => lines.filter((l) => l.startsWith(`check-tickets: ${file}: `)).map((l) => l.slice(`check-tickets: ${file}: `.length));

  // The first two pass.
  assert.ok(lines.includes("check-tickets: ok tickets/design-ok.md (1 scenarios)"), `design/demo.md with its files passes:\n${out}`);
  assert.ok(lines.includes("check-tickets: ok tickets/design-ignored.md (1 scenarios)"), `design: ignored passes:\n${out}`);
  assert.deepEqual(problemsOf("tickets/design-ok.md"), []);
  assert.deepEqual(problemsOf("tickets/design-ignored.md"), []);

  // The third and fourth are each reported once, naming the field `design`.
  assert.deepEqual(problemsOf("tickets/design-gone.md"), ["design file design/gone.md does not exist"]);
  assert.deepEqual(problemsOf("tickets/design-wrong.md"), ['design "specs/demo.md" is not empty, ignored or design/<name>.md']);

  // The fifth is reported once for the missing baseline and once for the missing asset, each naming the path.
  assert.deepEqual(problemsOf("tickets/design-broken.md").sort(), [
    "design file design/broken.md: baseline path design/broken/home.png does not exist",
    "design file design/broken.md: exported file path design/broken/assets/logo.svg does not exist",
  ]);

  assert.equal(lines[lines.length - 1], "check-tickets: 5 file(s), 5 scenario(s), 4 problem(s)");
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — Design gaps stop to the human and the design file is named by the ticket
// ---------------------------------------------------------------------------------------------------------------

function served(skillFile, description) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e611-served-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(skillFile, description, ws).messages[0].content.text;
}

/** The one served line that starts with `prefix`. */
function lineStarting(text, prefix) {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one served line starts with ${JSON.stringify(prefix)}`);
  return hits[0];
}

// E469 stand-in: the served text names the serving install root where the SOP says `<agc install>`.
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const STAND_IN = "<AGC_INSTALL_ROOT>";
const standIn = (t) => INSTALL_ROOTS.reduce((s, r) => s.split(r).join(STAND_IN), t.split("<agc install>").join(STAND_IN));

// Copy / Strings of specs/e611-design-file.md, verbatim from docs/tickets/E611.md changes 3, 5 and 6.
const PM_VSA_COPY = "copy the design file's `## Visual Structural Assertions` table";
const PM_STEP2_SOURCE = "(written by spec-workshop and named in the ticket's `design` field)";
const PM_STEP2_NO_DESIGN_VALUE =
  "Add entries yourself only for strings that carry no design value (error messages, log text) and that the design file does not list; flag those as `authored-here`. A design value the design file lacks (a color, a type size, on-screen copy) is not yours to fill: STOP and escalate per *Escalation Routes: design gap*; the human amends the design file in spec-workshop.";
const PM_STEP8_DESIGN = "When the ticket's `design` field points to a design file, `active_feature` is that file's name without `design/` and `.md`.";
const COORD_ROW18 =
  "| **design source detected** with no ticket, or a ticket whose `design` field is empty (see *Design-source detection* below) | stop (see *Design-source detection*) |";
const COORD_DETECTION =
  "If ≥ 1 hit: when the ticket's `design` field points to a design file, route to PM as usual (PM copies its tables into `specs/<feature>.md`); when it is `ignored`, the human ruled the design source ignorable, so continue as with 0 hits; with no ticket file, or a ticket whose `design` field is empty, reply only with \"No design file for this design source — start the `spec-workshop` prompt first.\" and stop (no chain). If 0 hits, nothing changes; the per-prompt cost is zero. A ticket file is a Markdown file in the ticket format, by default under `docs/tickets/` (`ticketDir` in `.current/.config.json`).";
const SW_DESIGN_BULLET =
  "- **Design file** — when the work has a design source, write `design/<name>.md` in the design format `<agc install>/docs/design-format.md` once the human has ruled the baseline surfaces, and set the ticket's `design` field to it; when the human rules the design source ignorable, set the field to `ignored` and write no design file. It is committed as the last bullet of this section says.";

test("S3 — Design gaps stop to the human and the design file is named by the ticket", () => {
  // WHY: a design value nobody ruled must reach the human, never be filled by pm, sr-engineer or the coordinator;
  // and the design file must be reachable from the ticket, since a ticket may not hold a design-tool link.

  // pm — the change 3 sites (ticket Decisions: the Source-Credibility row keeps design-auditor until E612).
  const pm = served("skill-pm.md", "Product manager — writes the spec and cuts the tasks.");
  const vsa = lineStarting(pm, "- **Visual Structural Assertions**");
  assert.ok(vsa.includes(PM_VSA_COPY), "pm Visual Structural Assertions bullet copies the design file's table");
  const step2 = lineStarting(pm, "2. Review user requirements");
  assert.ok(step2.includes(PM_STEP2_SOURCE), "pm step 2 names the design file as spec-workshop's, named by the ticket");
  assert.ok(step2.includes(PM_STEP2_NO_DESIGN_VALUE), "pm step 2 holds the no-design-value sentence and its STOP");
  assert.ok(!step2.includes("next_role"), "pm step 2's STOP names no next_role (the route is the Escalation Routes row)");
  const step8 = lineStarting(pm, "8. `tw_update_state(");
  assert.ok(step8.includes(`${PM_STEP8_DESIGN} Loop counters:`), "pm step 8 holds the design field sentence, right before Loop counters:");
  const bugfix = lineStarting(pm, "**Bugfix mode**");
  assert.ok(bugfix.includes("with architect skipped. Bugfix mode"), "pm Bugfix mode skips architect only");
  for (const [site, line] of [["Visual Structural Assertions bullet", vsa], ["step 2", step2], ["step 8", step8], ["Bugfix mode", bugfix]]) {
    assert.ok(!line.includes("design-auditor"), `pm ${site} names no design-auditor`);
  }

  // sr-engineer — the Escalation Routes row.
  const sr = served("skill-sr-engineer.md", "Senior engineer — builds to the tests.");
  const row = lineStarting(sr, "| visual structure unspecified |");
  assert.ok(row.endsWith("| human |"), `the visual structure unspecified row routes to human: ${row}`);
  assert.ok(!row.includes("design-auditor"), "the sr row names no design-auditor");

  // coordinator — the routing row and Design-source detection.
  const coord = served("skill-coordinator.md", "Agent Governance Coordinator. Route tasks or execute them.");
  assert.equal(coord.split("\n").filter((l) => l === COORD_ROW18).length, 1, "coord-01 routing row of change 5, verbatim, once");
  const at = coord.indexOf("## Design-source detection");
  assert.ok(at >= 0, "Design-source detection section served");
  const nextH2 = coord.indexOf("\n## ", at + 1);
  const detection = coord.slice(at, nextH2 < 0 ? coord.length : nextH2);
  assert.ok(detection.split("\n").includes(COORD_DETECTION), "Design-source detection holds the change 5 paragraph as one line");
  assert.ok(detection.includes("when it is `ignored`, the human ruled the design source ignorable"), "the ignored clause");
  assert.ok(!detection.includes("design-auditor"), "Design-source detection routes nowhere to design-auditor");
  assert.ok(!coord.includes("| `design-auditor` |"), "no routing row names design-auditor as its candidate role");

  // spec-workshop — the Outputs bullet.
  const sw = standIn(served("skill-spec-workshop.md", "Spec workshop — turn a source into rulings, ticket files and a wave table."));
  const outAt = sw.indexOf("## Outputs");
  assert.ok(outAt >= 0, "spec-workshop Outputs served");
  const outEnd = sw.indexOf("\n## ", outAt + 1);
  const outputs = sw.slice(outAt, outEnd < 0 ? sw.length : outEnd).split("\n");
  assert.ok(outputs.includes(standIn(SW_DESIGN_BULLET)), "Outputs holds the Design file bullet verbatim");
  const ticketFiles = outputs.findIndex((l) => l.startsWith("- **Ticket files** — "));
  assert.equal(outputs[ticketFiles + 1], standIn(SW_DESIGN_BULLET), "the Design file bullet follows the Ticket files bullet");
  assert.ok(SW_DESIGN_BULLET.includes("docs/design-format.md") && SW_DESIGN_BULLET.includes("`ignored`"), "sanity: the bullet names the format and ignored");
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — reviewer-visual takes its baselines from Visual Baselines
// ---------------------------------------------------------------------------------------------------------------

// docs/tickets/E611.md change 7, verbatim.
const RV_STEP_A0 =
  "Before any widget/state/diff work, fix WHICH baselines (`source node` ids) you compare against. The authoritative source is the `## Visual Baselines` table of `design/<feature>.md`, ruled by the human when the ticket was cut: copy its rows and `source node` ids **verbatim**. You MUST NOT re-derive the baseline set from the design source (its link, file or exports): no re-fetching the board and re-picking frames, no name-globbing, no spatial/`componentId` grouping of your own. The list was frozen when the ticket was cut precisely so baseline identity cannot drift between the cut and verification; do NOT substitute a set you derived yourself. No server check catches re-derivation — the verbatim copy is on you. (§3 builder ≠ judge provenance.)";

test("S4 — reviewer-visual takes its baselines from Visual Baselines", () => {
  // WHY: the judge must compare against the baselines the human ruled at the cut; a set re-derived from the design
  // source at verification time lets baseline identity drift between the cut and the verdict.
  const rv = fs.readFileSync(path.join(ROOT, "content", "skill-reviewer-visual.md"), "utf-8");
  const lines = rv.split("\n");
  const h = lines.findIndex((l) => l.startsWith("### Step A.0 — Baseline Source-of-Truth"));
  assert.ok(h >= 0, "Step A.0 heading present");
  let end = lines.findIndex((l, i) => i > h && /^#{2,3} /.test(l));
  if (end < 0) end = lines.length;
  const section = lines.slice(h + 1, end).join("\n").trim();
  assert.equal(section, RV_STEP_A0, "the Step A.0 paragraph is change 7's text");
  assert.ok(section.includes("The authoritative source is the `## Visual Baselines` table"), "names ## Visual Baselines as authoritative");
  assert.ok(section.includes("**verbatim**"), "keeps **verbatim**");
  assert.ok(section.includes("You MUST NOT re-derive the baseline set from the design source"), "keeps the re-derivation prohibition");
  assert.ok(section.includes("§3 builder ≠ judge"), "keeps §3 builder ≠ judge");
  assert.ok(!section.includes("Source manifest"), "names no Source manifest");
  assert.ok(!/figma|sketch|adobe xd|\bxd\b|penpot/i.test(section), "names no design tool");
});
