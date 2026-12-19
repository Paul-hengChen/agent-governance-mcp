// Coded by @qa-engineer
// Tests (T-E622-01) for docs/tickets/E622.md S1 and S2 (specs/e622-spec-workshop-design-export.md); S10, which
// reads this SOP too, is one test in test/e622-ticket-reviewer-docs.test.mjs (one test per scenario): spec-workshop fetches and exports the design source at ticket cut,
// hands ticket-reviewer the design file, reads prAutoMerge and "knowledge": "local" at its own commit, and runs the
// reviewer with no round limit.
// WHY: downstream roles take design values only from the ticket and the design file; if spec-workshop never fetches,
// exports or hands the design file to its reviewer, a lane builds from a design nobody checked. The SOP text is what
// the agent receives, so every assertion reads the composed prompt (buildPromptForRole), the text an MCP client gets.
// The sentences below are the ticket's quoted text (changes 1, 2, 4-10, 16), verbatim. Every title starts with its
// scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
const count = (hay, needle) => hay.split(needle).length - 1;

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e622-sw-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

const SW_DESCRIPTION =
  "Spec workshop — turn specs, design sources, issue-tracker items or an idea into dated rulings, ticket files and a wave table, in rounds with the human. Human-started; writes no handoff state.";

// Served text names the real install root where the source says `<agc install>`; put the placeholder back (the
// E469 stand-in convention) so the repo-only scan's `<agc install>/` look-behinds apply to served text too.
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const standIn = (text) => INSTALL_ROOTS.reduce((t, r) => t.split(r).join("<agc install>"), text);

/** The spec-workshop prompt as an MCP client receives it, install root stood in. */
function served() {
  setActiveStorage(new FileHandoffStorage());
  return standIn(buildPromptForRole("skill-spec-workshop.md", SW_DESCRIPTION, mkWs()).messages[0].content.text);
}

// Text from `start` up to (not including) `end`; asserts both anchors exist so a drift fails loudly.
function between(text, start, end, label) {
  const i = text.indexOf(start);
  assert.ok(i !== -1, `${label}: start anchor missing: ${start.slice(0, 80)}`);
  const j = text.indexOf(end, i + start.length);
  assert.ok(j !== -1, `${label}: end anchor missing: ${end.slice(0, 80)}`);
  return text.slice(i, j);
}

// ---------------------------------------------------------------------------------------------------------------
// The ticket's quoted text
// ---------------------------------------------------------------------------------------------------------------

const C1 = {
  third: "   - an issue-tracker item that has no ticket file, whatever its size;",
  fourth:
    "   - a scope draft, or a cross-repo hand-off note written in the sending repository in four parts in this order — **Background** (the settled contract and its sources), **Current state**, **To do**, **Not to do**. The human carries its path; no repository reads another on its own. Record the note in the discussion record, naming the sending repository and the note's repository-relative path (never an absolute path): the human settled the contract and carries the note here; you only record it.",
};
const C2 = {
  before:
    "When a ticket changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and list all of them in the ticket's allowed paths; a grep for the changed string alone does not complete this check.",
  stale: "List in the allowed paths, too, every user document whose text the change makes stale.",
  after: "With a ready diff, run the tests and take the failure list as the answer.",
  mapEnd:
    "When the prompt carries an architecture map index, read the section that matches the question before you state how the project works.",
};
const C4 = {
  done:
    "the work is ready to cut when every scenario has one verification, every device-or-person scenario is marked, every conflict between sources has a ruling, no `needs prototype` question is open, every design reference has been fetched and exported or ruled ignorable by the human, and, when the work has a design source, the design file is written and every row of its `## Visual Baselines` traces to a ruling.",
  fallback:
    "Fetch through a subagent, or in this session on a host without subagents. When a design reference cannot be fetched (no matching tool, or no access), ask the human to export it as images or a PDF, and set the design file's `## Mode` to `image` or `pdf`. A ticket whose design source the human ruled ignorable sets `design: ignored`.",
  verification: "Verification is one of: automated test, command, device-or-person;",
};
const C5 = {
  conflict: "Each divergence between a design-tool file and a prototype is a conflict.",
  // Its position: after the review record line, before the checker sentence (as before the change).
  record: "Before the approval row, write one record line with the review's date, mode, number of challenges and how each was closed.",
  checkers: "Before asking for approval, run every checker the next reader of your outputs runs",
};
const C6 =
  "dispatch the `ticket-reviewer` subagent once the checkers named below pass, naming in the dispatch the source, the design source, the discussion record, the ticket files, the design file, and the manifest or trial manifest the wave-table checker ran on; on a host without subagents, ask the human to start the `ticket-reviewer` prompt in a fresh session with the same list and paste its result back.";
const C7 = "Anything unclear, an item that needs a split, or an item with any design source goes back to the full steps.";
const C8 =
  "- **Exported design files** — when the work has a design source, dispatch a subagent at ticket cut to export the image of each baseline surface into `design/<name>/` (in `prototype` mode, one screenshot per state) and each asset into `design/<name>/assets/`, then fill the design file's `baseline path` column and Asset manifest from what it exported; how a design tool is fetched and exported is the workspace's own method, not this SOP's. In the allowed paths of each ticket that uses an asset, list the product path the asset will be copied to, one file per entry (by the repository's convention, for example `src/assets/<name>/logo.svg`), never a whole directory. Write no design-source link into any file: the record, the tickets and the design file name a source by its class and its `source node` ids. Downstream roles take design values and rulings only from the ticket and the design file, so every design value a ruling settles goes into one of them; a ticket's Context may cite the record as background only.";
const C9 =
  "- **Design change for a running lane** — when this run changes a design file whose ticket is already in a lane, tell the human how the change reaches the lane: with `\"knowledge\": \"local\"` in `.current/.config.json`, `agc feature reseed` in the lane; otherwise the integrator's *Mid-wave base fix*. Once it has arrived, the role that stopped on the defect resumes from its own `Blocked` (for example `code-reviewer:Blocked` → `code-reviewer:In_Progress`).";
const C10 = {
  commit:
    "After the approval row is written, commit together, per the repository's commit rules, the record, the ticket files, the design file with everything exported under `design/<name>/`, and the backlog lines, so the commit can be cited; the commit holds no product code. With `\"knowledge\": \"local\"` in `.current/.config.json`, commit only the record, with one line in it saying that the ticket files, the design file, the exported files and the backlog stay in the primary checkout.",
  pr: "run `gh pr create` and, unless `prAutoMerge` in `.current/.config.json` is `false`, `gh pr merge --auto --merge`; when it is `false`, ask the human to merge the pull request. On any other host, or when auto-merge is unavailable, ask the human to open or merge the pull request.",
  // The rest of the bullet is unchanged.
  rest: "Then `git switch main`. At the start of a later run, after pulling `main` with the same command, delete with `git branch -d` each local `docs/*` branch named after a discussion record that is on `main`.",
};
// Change 16, the spec-workshop sentence.
const C16 = "Ask for approval only after it replies `close`; there is no round limit.";

// The E611 design-file bullet, the anchor of changes 8 and 9 (its start; the bullet is one line).
const DESIGN_FILE_BULLET = "- **Design file** — when the work has a design source, write `design/<name>.md` in the design format ";

// Same patterns as test/e423-spec-workshop.test.mjs AC11 (repo-only paths and ticket ids).
const REPO_ONLY = [
  /(?<![\w<>/-])specs\/(?!<)/,
  /(?<![\w<>/-])research\//,
  /docs\/discussion-/,
  /docs\/backlog\.md/,
  /(?<!<agc install>\/)(?<![\w/-])(?:tools|gates)\/[\w-]+\.ts/,
  /(?<!<agc install>\/)(?<![\w/-])scripts\/[\w-]+\.mjs/,
  /(?<!<agc install>\/)docs\/ticket-format\.md/,
  /(?<!<agc install>\/)templates\/ticket\.md/,
  /\bE\d{3}\b/,
];
// A design tool named by product: the SOP names a source by its class (ruling R57).
const DESIGN_TOOL_NAMES = /\b(?:Figma|Sketch|Penpot|Adobe XD|Framer|Zeplin|InVision|Balsamiq|Axure)\b/;
// A backtick-quoted gate code, as test/e481-ticket-reviewer.test.mjs scans for.
const GATE_CODE = /`[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+`/;

// ---------------------------------------------------------------------------------------------------------------
// S1
// ---------------------------------------------------------------------------------------------------------------

test("S1: the composed spec-workshop prompt holds the hand-off bullet, the stale-documents sentence, the design done condition, fallback, conflict and dispatch sentences, the short form, the two Outputs bullets after the design-file bullet and both commit-bullet replacements", () => {
  // WHY: each sentence is a step a run must take with a design source (fetch, export, hand the reviewer the design
  // file, commit it, respect prAutoMerge and local knowledge); an agent only does what its served prompt says.
  const text = served();

  // Change 1: the entry check's third bullet ends with ";" and the hand-off bullet follows it directly.
  const step1 = between(text, "1. **Entry check**", "2. **Check what exists first**", "step 1");
  assert.ok(step1.includes(`${C1.third}\n${C1.fourth}\n`), "step 1: the third bullet ends with ';' and the hand-off bullet follows it");
  assert.equal(count(step1, "\n   - "), 4, "step 1: four entry-check bullets");

  // Change 2 (K10): the stale-documents sentence between the callers sentence and the ready-diff sentence.
  const step2 = between(text, "2. **Check what exists first**", "3. **Delegate bulk reading**", "step 2");
  assert.ok(step2.includes(`${C2.before} ${C2.stale} ${C2.after}`), "step 2: the stale-documents sentence sits before the ready-diff sentence");
  assert.ok(step2.trimEnd().endsWith(C2.mapEnd), "step 2 still ends with the architecture-map sentence");

  // Changes 4, 5, 6, 16: step 5.
  const step5 = between(text, "5. **Done condition**", "6. **End without filing**", "step 5");
  assert.ok(step5.startsWith(`5. **Done condition** — ${C4.done} ${C4.fallback} ${C4.verification}`), "step 5: the done condition, then the fetch fallback, then the verification sentence");
  assert.ok(step5.includes(C6), "step 5: the dispatch sentence names the reviewer's read list");
  assert.ok(step5.includes(`${C5.record} ${C5.conflict} ${C5.checkers}`), "step 5: the conflict sentence names a design-tool file, in its old position");
  assert.ok(step5.includes(C16), "step 5: approval only after close, no round limit");
  assert.ok(step5.indexOf(C6) < step5.indexOf(C16), "dispatch before the close rule");

  // Change 7: the short form.
  const shortForm = between(text, "## Short form", "## Outputs", "short form");
  assert.ok(shortForm.includes(C7), "short form: an item with any design source goes back to the full steps");

  // Changes 8 and 9: two bullets directly after the design-file bullet.
  const outputs = between(text, "## Outputs", "## Tracker mirror", "outputs");
  const lines = outputs.split("\n");
  const iDesign = lines.findIndex((l) => l.startsWith(DESIGN_FILE_BULLET));
  assert.ok(iDesign !== -1, "Outputs: the design-file bullet exists");
  assert.equal(lines[iDesign + 1], C8, "Outputs: the exported-design-files bullet directly after the design-file bullet");
  assert.equal(lines[iDesign + 2], C9, "Outputs: the running-lane bullet directly after it");

  // Change 10: the last bullet, both replacements, the rest unchanged.
  const last = lines.find((l) => l.startsWith("- After the approval row is written"));
  assert.ok(last, "Outputs: the last bullet exists");
  assert.ok(last.startsWith(`- ${C10.commit} `), "last bullet: the commit sentence of change 10");
  assert.ok(last.includes(C10.pr), "last bullet: prAutoMerge decides auto-merge");
  assert.ok(last.endsWith(C10.rest), "last bullet: the rest is unchanged");
  assert.ok(last.indexOf(C10.pr) < last.indexOf(C10.rest), "the pull-request sentence before the switch back to main");
});

// ---------------------------------------------------------------------------------------------------------------
// S2
// ---------------------------------------------------------------------------------------------------------------

test("S2: the spec-workshop SOP cites no repository-only path, names no design tool by product name, and quotes no gate code", () => {
  // WHY: content/** ships to every adopter; a repository-only path is a dead lead there, a product name ties the
  // SOP to one tool (the workspace owns its fetch method), and a gate code is server internals, not process.
  const sop = fs.readFileSync(path.join(ROOT, "content", "skill-spec-workshop.md"), "utf-8");
  for (const [where, text] of [["content/skill-spec-workshop.md", sop], ["composed prompt SOP", between(served(), "# Skill: spec-workshop", "## Governance state", "served SOP")]]) {
    text.split("\n").forEach((l, n) => {
      for (const re of REPO_ONLY) assert.ok(!re.test(l), `${where}:${n + 1}: ${re} matched: ${l.slice(0, 120)}`);
      assert.ok(!DESIGN_TOOL_NAMES.test(l), `${where}:${n + 1}: design tool named by product: ${l.match(DESIGN_TOOL_NAMES)?.[0]}`);
      assert.ok(!GATE_CODE.test(l), `${where}:${n + 1}: gate code ${l.match(GATE_CODE)?.[0]}`);
    });
  }
  // Sanity: the scan sees the new text (a missing change would make S2 vacuously green on that text).
  assert.ok(sop.includes(C8) && sop.includes(C9), "the scanned SOP holds the Outputs bullets of changes 8 and 9");
});
