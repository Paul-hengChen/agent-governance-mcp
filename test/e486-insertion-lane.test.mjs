// Coded by @qa-engineer
// Tests (T-E486-01) for docs/tickets/E486.md S1, S2, S3 (specs/e486-e486-insertion-lane.md, Copy / Strings
// sop.insertion-lane and sop.close-manifest). S4 is the full suite (command npm test), with the two re-pins in
// test/e428-tracker-mirror.test.mjs and test/e329-integrator-sop-followups.test.mjs.
// WHY: the integrator SOP said only that opening an insertion lane is the human's decision. It did not say which
// wave (`波次`) the lane takes or which integrator session runs it, so a lane that blocked the wave's own pull
// request could be numbered as a later wave and, under a conductor, make it open idle integrators after the
// merge. And Stage 6 step 1 closed the manifest unconditionally, which strands a later wave once the conductor
// opens nothing after a closed manifest. The rule is SOP text only, on existing lines; the surrounding rules the
// new text sits among must still hold. Each line is found by its section heading or its own text, never by a
// line index or a frozen copy of the line, so an unrelated edit elsewhere in the SOP does not turn these red.
// S1 reads the COMPOSED integrator prompt (what an adopter's integrator receives) and the content file; S2 and S3
// read the content file, because some of their lines are rewritten on the way into the prompt
// (`<agc install>`). Every title starts with its scenario id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

// FROZEN: Copy / Strings of docs/tickets/E486.md, verbatim.
const INSERTION_LANE =
  "When you propose an insertion lane, say whether it blocks this wave's pull request, and why; the human rules on that classification when approving the lane, and a Decisions row records it with its reason. A lane that blocks it takes this wave's `波次` and runs in this session, however long it takes. Under a conductor, a lane that does not block it takes a later `波次`: record it in the manifest and do not launch it; the conductor opens a fresh integrator for that wave after this wave's pull request merges. Without a conductor, a later `波次` follows Stage 6 step 7. A lane this wave takes never lists another lane of this wave in `相依`: its base is the integration branch, which already holds them.";
// E620 re-pin (docs/tickets/E620.md change 9): the 5c-5 close box is gone; was "(the 5c-5 close box, in the bookkeeping commit)".
const CLOSE_MANIFEST =
  "- **Close the manifest** (in the bookkeeping commit) only when no later `波次` in it remains to open; otherwise its status line names the next wave to open and never reads `已結案`. When closing, its status line reads";
// The sentence sop.insertion-lane follows on the same line, separated by one space.
const HUMAN_DECISION = "Opening an insertion lane (or any other vehicle for the fix) is the human's decision.";
// The Stage 6 step 1 close sub-bullet's head before this ticket (replaced by sop.close-manifest).
const OLD_CLOSE_HEAD = "   - **Close the manifest** (the 5c-5 close box, in the bookkeeping commit): its status line reads";

// The rule sentences the Mid-wave base fix first line still holds around sop.insertion-lane.
const BASE_FIX_OPENING = "Getting a shared-base fix into running lanes.";
const ALL_FIVE = "All five must hold before you merge the target branch into a lane";
// Each of the five numbered conditions, by its rule anchor (the command that decides it), in order 1-5.
const CONDITION_ANCHORS = [
  "git merge-base --is-ancestor",
  "fanout.mjs owners",
  "status --porcelain",
  "git merge-tree --write-tree",
  "merge --no-ff origin/<target>",
];
// Stage 6 step 7: the no-conductor case sop.insertion-lane points at.
const STEP7_RULE =
  "a later `波次` of this approved manifest is not a next wave: re-run the lane launcher for it (Stage 3)";
// The close rules the Close the manifest line still holds after sop.close-manifest.
const CLOSE_RULES = [
  "`**狀態：已結案 <日期>。…**`",
  "treats a manifest as closed only when the status text starts `已結案` right after `狀態：`",
  "exits 0 before step 2's push",
];

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e486-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

/** Lines of the section whose heading line is exactly `heading` (or starts with it), up to the next heading of
 *  the same or a higher level. */
function section(lines, heading) {
  const at = lines.findIndex((l) => l.startsWith(heading));
  assert.ok(at >= 0, `section ${heading} present`);
  const depth = heading.match(/^#+/)[0].length;
  const end = lines.findIndex((l, i) => i > at && /^#+ /.test(l) && l.match(/^#+/)[0].length <= depth);
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The first non-blank line after the `### Mid-wave base fix` heading. */
function baseFixFirstLine(lines) {
  const sec = section(lines, "### Mid-wave base fix");
  const first = sec.slice(1).find((l) => l.trim() !== "");
  assert.ok(first, "### Mid-wave base fix has a first line");
  return first;
}

const sopText = () => fs.readFileSync(SOP_FILE, "utf-8");

test("S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence", () => {
  // Served text: what an integrator actually reads.
  const served = composedIntegrator();
  const servedFirst = baseFixFirstLine(served.split("\n"));
  assert.ok(servedFirst.includes(HUMAN_DECISION + " " + INSERTION_LANE), "served first line holds sop.insertion-lane verbatim, one space after the human-decision sentence");
  assert.equal(count(served, INSERTION_LANE), 1, "sop.insertion-lane occurs exactly once in the composed prompt");

  // Content file: the same, on the same line.
  const sop = sopText();
  const lines = sop.split("\n");
  const first = baseFixFirstLine(lines);
  assert.ok(first.includes(HUMAN_DECISION + " " + INSERTION_LANE), "content first line holds sop.insertion-lane verbatim, one space after the human-decision sentence");
  assert.equal(count(sop, INSERTION_LANE), 1, "sop.insertion-lane occurs exactly once in the content file");
});

test("S2: the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row still hold their rules", () => {
  const lines = sopText().split("\n");

  // The first line still opens the section, keeps the human-decision sentence and leads into the five conditions.
  const first = baseFixFirstLine(lines);
  assert.ok(first.startsWith(BASE_FIX_OPENING), "Mid-wave base fix first line still opens with what the section is for");
  assert.ok(first.includes(HUMAN_DECISION), "Mid-wave base fix first line still says opening an insertion lane is the human's decision");
  assert.ok(first.includes(ALL_FIVE), "Mid-wave base fix first line still says all five conditions must hold before the merge");

  // The five numbered conditions, in order, each with its rule anchor.
  const conds = section(lines, "### Mid-wave base fix").filter((l) => /^[1-5]\. /.test(l));
  assert.deepEqual(conds.map((l) => l.split(".")[0]), ["1", "2", "3", "4", "5"], "Mid-wave base fix keeps exactly five numbered conditions, 1-5 in order");
  CONDITION_ANCHORS.forEach((anchor, i) => {
    assert.ok(conds[i].includes(anchor), `condition ${i + 1} still holds its rule: ${anchor}`);
  });

  // Stage 6 step 7 (sop.insertion-lane points at it for the no-conductor case).
  const step7 = section(lines, "## Stage 6").filter((l) => l.startsWith("7. "));
  assert.equal(step7.length, 1, "Stage 6 has exactly one step 7");
  assert.ok(step7[0].includes(STEP7_RULE), "Stage 6 step 7 still says a later wave of the approved manifest is re-launched, not a next wave");

  // The Decision rights row naming opening an insertion lane: still the human's (the row's last cell).
  const rows = section(lines, "## Decision rights").filter((l) => l.includes("opening an insertion lane"));
  assert.equal(rows.length, 1, "exactly one Decision rights row names opening an insertion lane");
  const cells = rows[0].split("|").map((c) => c.trim()).filter((c) => c !== "");
  assert.ok(cells[cells.length - 1].includes("opening an insertion lane"), "opening an insertion lane sits in the row's last cell, the always-the-human column");
});

test("S3: Stage 6 step 1 Close the manifest starts with sop.close-manifest after its three-space indent, and the rest of the line still holds the close rules", () => {
  const sop = sopText();
  const stage6 = section(sop.split("\n"), "## Stage 6");
  const hits = stage6.filter((l) => l.startsWith("   - **Close the manifest**"));
  assert.equal(hits.length, 1, "Stage 6 has exactly one Close the manifest sub-bullet");
  const line = hits[0];

  assert.ok(line.startsWith("   " + CLOSE_MANIFEST), "the line, after its three-space indent, starts with sop.close-manifest verbatim");
  const rest = line.slice(("   " + CLOSE_MANIFEST).length);
  for (const rule of CLOSE_RULES) {
    assert.ok(rest.includes(rule), `the rest of the Close the manifest line still holds: ${rule}`);
  }
  assert.equal(count(sop, OLD_CLOSE_HEAD), 0, "the unconditional close head is gone");
});
