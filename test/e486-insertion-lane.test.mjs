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

const INSERTION_LANE =
  "When you propose an insertion lane, say whether it blocks this wave's pull request, and why; the human rules on that classification when approving the lane, and a Decisions row records it with its reason. A lane that blocks it takes this wave's `波次` and runs in this session, however long it takes. Under a conductor, a lane that does not block it takes a later `波次`: record it in the manifest and do not launch it; the conductor opens a fresh integrator for that wave after this wave's pull request merges. Without a conductor, a later `波次` follows Stage 6 step 7. A lane this wave takes never lists another lane of this wave in `相依`: its base is the integration branch, which already holds them.";
const CLOSE_MANIFEST =
  "- **Close the manifest** (in the bookkeeping commit) only when no later `波次` in it remains to open; otherwise its status line names the next wave to open and never reads `已結案`. When closing, its status line reads";
const HUMAN_DECISION = "Opening an insertion lane (or any other vehicle for the fix) is the human's decision.";
const OLD_CLOSE_HEAD = "   - **Close the manifest** (the 5c-5 close box, in the bookkeeping commit): its status line reads";

const BASE_FIX_OPENING = "Getting a shared-base fix into running lanes.";
const ALL_FIVE = "All five must hold before you merge the target branch into a lane";
const CONDITION_ANCHORS = [
  "git merge-base --is-ancestor",
  "fanout.mjs owners",
  "status --porcelain",
  "git merge-tree --write-tree",
  "merge --no-ff origin/<target>",
];
const STEP7_RULE =
  "a later `波次` of this approved manifest is not a next wave: re-run the lane launcher for it (Stage 3)";
const CLOSE_RULES = [
  "`**狀態：已結案 <日期>。…**`",
  "treats a manifest as closed only when the status text starts `已結案` right after `狀態：`",
  "exits 0 before step 2's push",
];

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

function section(lines, heading) {
  const at = lines.findIndex((l) => l.startsWith(heading));
  assert.ok(at >= 0, `section ${heading} present`);
  const depth = heading.match(/^#+/)[0].length;
  const end = lines.findIndex((l, i) => i > at && /^#+ /.test(l) && l.match(/^#+/)[0].length <= depth);
  return lines.slice(at, end < 0 ? lines.length : end);
}

function baseFixFirstLine(lines) {
  const sec = section(lines, "### Mid-wave base fix");
  const first = sec.slice(1).find((l) => l.trim() !== "");
  assert.ok(first, "### Mid-wave base fix has a first line");
  return first;
}

const sopText = () => fs.readFileSync(SOP_FILE, "utf-8");

test("S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence", () => {
  const served = composedIntegrator();
  const servedFirst = baseFixFirstLine(served.split("\n"));
  assert.ok(servedFirst.includes(HUMAN_DECISION + " " + INSERTION_LANE), "served first line holds sop.insertion-lane verbatim, one space after the human-decision sentence");
  assert.equal(count(served, INSERTION_LANE), 1, "sop.insertion-lane occurs exactly once in the composed prompt");

  const sop = sopText();
  const lines = sop.split("\n");
  const first = baseFixFirstLine(lines);
  assert.ok(first.includes(HUMAN_DECISION + " " + INSERTION_LANE), "content first line holds sop.insertion-lane verbatim, one space after the human-decision sentence");
  assert.equal(count(sop, INSERTION_LANE), 1, "sop.insertion-lane occurs exactly once in the content file");
});

test("S2: the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row still hold their rules", () => {
  const lines = sopText().split("\n");

  const first = baseFixFirstLine(lines);
  assert.ok(first.startsWith(BASE_FIX_OPENING), "Mid-wave base fix first line still opens with what the section is for");
  assert.ok(first.includes(HUMAN_DECISION), "Mid-wave base fix first line still says opening an insertion lane is the human's decision");
  assert.ok(first.includes(ALL_FIVE), "Mid-wave base fix first line still says all five conditions must hold before the merge");

  const conds = section(lines, "### Mid-wave base fix").filter((l) => /^[1-5]\. /.test(l));
  assert.deepEqual(conds.map((l) => l.split(".")[0]), ["1", "2", "3", "4", "5"], "Mid-wave base fix keeps exactly five numbered conditions, 1-5 in order");
  CONDITION_ANCHORS.forEach((anchor, i) => {
    assert.ok(conds[i].includes(anchor), `condition ${i + 1} still holds its rule: ${anchor}`);
  });

  const step7 = section(lines, "## Stage 6").filter((l) => l.startsWith("7. "));
  assert.equal(step7.length, 1, "Stage 6 has exactly one step 7");
  assert.ok(step7[0].includes(STEP7_RULE), "Stage 6 step 7 still says a later wave of the approved manifest is re-launched, not a next wave");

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
