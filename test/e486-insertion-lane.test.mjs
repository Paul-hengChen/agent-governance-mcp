// Coded by @qa-engineer
// Tests (T-E486-01) for docs/tickets/E486.md S1, S2, S3 (specs/e486-e486-insertion-lane.md, Copy / Strings
// sop.insertion-lane and sop.close-manifest). S4 is the full suite (command npm test), with the two re-pins in
// test/e428-tracker-mirror.test.mjs and test/e329-integrator-sop-followups.test.mjs.
// WHY: the integrator SOP said only that opening an insertion lane is the human's decision. It did not say which
// wave (`波次`) the lane takes or which integrator session runs it, so a lane that blocked the wave's own pull
// request could be numbered as a later wave and, under a conductor, make it open idle integrators after the
// merge. And Stage 6 step 1 closed the manifest unconditionally, which strands a later wave once the conductor
// opens nothing after a closed manifest. The rule is SOP text only: both edits are in place on existing lines,
// so the SOP keeps its line count (other tests pin it) and the surrounding rules stay byte-identical.
// S1 reads the COMPOSED integrator prompt (what an adopter's integrator receives) and the content file; S2 and S3
// read the content file, because some of their lines are rewritten on the way into the prompt
// (`<agc install>`), and "byte-identical to before the change" is a property of the file. Every title starts with
// its scenario id.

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
const CLOSE_MANIFEST =
  "- **Close the manifest** (the 5c-5 close box, in the bookkeeping commit) only when no later `波次` in it remains to open; otherwise its status line names the next wave to open and never reads `已結案`. When closing, its status line reads";
// The sentence sop.insertion-lane follows on the same line, separated by one space.
const HUMAN_DECISION = "Opening an insertion lane (or any other vehicle for the fix) is the human's decision.";
// The Stage 6 step 1 close sub-bullet's head before this ticket (replaced by sop.close-manifest).
const OLD_CLOSE_HEAD = "   - **Close the manifest** (the 5c-5 close box, in the bookkeeping commit): its status line reads";

// FROZEN: content/skill-integrator.md before this ticket (lane base a8863f8f), byte for byte.
const BEFORE_FIRST_LINE =
  "Getting a shared-base fix into running lanes. Opening an insertion lane (or any other vehicle for the fix) is the human's decision. All five must hold before you merge the target branch into a lane — checked per lane, one lane at a time:";
const BEFORE_CONDITIONS = [
  "1. The fix is merged into the target branch and pushed: after `git fetch`, `git merge-base --is-ancestor <fix sha> origin/<target>` exits 0.",
  "2. Nothing the merge brings in is lane-owned: `node <agc install>/scripts/fanout.mjs owners <manifest> --range <lane branch>...origin/<target>` exits 0 — exit 1 names each path a lane owns through its `擁有` cell or its own bookkeeping, exit 2 is a usage, manifest or git error, and either means the condition does not hold; when the fix came through an insertion lane listed in the manifest, `node <agc install>/scripts/fanout.mjs check <manifest> <insertion lane> --base <dispatch base>` exits 0.",
  "3. The lane has paused and acked (`docs/lane-protocol.md` §7): `git -C <worktree> status --porcelain` is empty and the lane branch sha equals the acked sha.",
  "4. `git merge-tree --write-tree <lane branch> origin/<target>` exits 0 on git 2.38 or newer. Exit 1 (conflict), any other exit, or an older git counts as a predicted conflict, because the grant has no `merge --abort`.",
  "5. Then `git -C <worktree> merge --no-ff origin/<target>`; `node <agc install>/scripts/merge-invariants.mjs HEAD <worktree>` (absolute path); the repo's build (the addendum names it) and the dependency audit Constitution §6 requires, in the worktree; a resume notice to the lane (`type: close` on the pause topic, carrying the merge sha and naming any rebuilt tracked build output the lane must commit); one Decisions row.",
];
const BEFORE_STEP7 =
  "7. Final report: the merge commit sha and the pull request number, lanes torn down, tickets opened, roll-up numbers, that the handoff is written, the pending human decisions (the handoff's `### 待人類決定` items, including whether to release and whether to open another wave), and a recommendation to start a new session. The integrator never proposes the next wave — no next-wave plan, no offer to start one; a later `波次` of this approved manifest is not a next wave: re-run the lane launcher for it (Stage 3). The human may instead say continue in this same session: then first run `node <agc install>/scripts/fanout.mjs handoff --check <manifest>` and continue only on exit 0; exit 1 or 2 → list the mismatches and stop.";
const BEFORE_DECISION_ROW =
  "| a base-fix merge into a lane with all five *Mid-wave base fix* conditions holding | opening an insertion lane, or a base-fix merge with condition 2 or 4 failing |";
const BEFORE_CLOSE_REST =
  " `**狀態：已結案 <日期>。…**` — `node <agc install>/scripts/fanout.mjs validate` treats a manifest as closed only when the status text starts `已結案` right after `狀態：`, so any other wording (`結案 <日期>`, `已合併`) is never checked. A closed manifest carries one `## 接手步驟` section whose `###` sub-items are 核對 primary, 已結案, 待人類決定 and 進行中的背景工作 (each once and non-empty; 進行中的背景工作 reads exactly 無), optionally 裝置 and 工具, with no machine-local absolute path in the section. `node <agc install>/scripts/fanout.mjs validate <manifest>` exits 0 before step 2's push.";
// FROZEN: content/skill-integrator.md line count (test/e472-integrator-merge.test.mjs and others pin it too).
const SOP_LINES = 269;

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

test("S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence, and the SOP keeps 269 lines", () => {
  // Served text: what an integrator actually reads.
  const served = composedIntegrator();
  const servedFirst = baseFixFirstLine(served.split("\n"));
  assert.ok(servedFirst.includes(HUMAN_DECISION + " " + INSERTION_LANE), "served first line holds sop.insertion-lane verbatim, one space after the human-decision sentence");
  assert.equal(count(served, INSERTION_LANE), 1, "sop.insertion-lane occurs exactly once in the composed prompt");

  // Content file: the same, on the same line, and no line added.
  const sop = sopText();
  const lines = sop.split("\n");
  const first = baseFixFirstLine(lines);
  assert.ok(first.includes(HUMAN_DECISION + " " + INSERTION_LANE), "content first line holds sop.insertion-lane verbatim, one space after the human-decision sentence");
  assert.equal(count(sop, INSERTION_LANE), 1, "sop.insertion-lane occurs exactly once in the content file");
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (the rule is in place, no line added)`);
});

test("S2: the rest of the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row are byte-identical to before the change", () => {
  const lines = sopText().split("\n");

  // The first line with the new sentences taken out is the old line, byte for byte: the text before and after
  // sop.insertion-lane is unchanged.
  const first = baseFixFirstLine(lines);
  assert.equal(first.replace(" " + INSERTION_LANE, () => ""), BEFORE_FIRST_LINE, "Mid-wave base fix first line, outside sop.insertion-lane, is unchanged");

  // The five numbered conditions.
  const conds = section(lines, "### Mid-wave base fix").filter((l) => /^[1-5]\. /.test(l));
  assert.deepEqual(conds, BEFORE_CONDITIONS, "the five numbered conditions are unchanged");

  // Stage 6 step 7 (sop.insertion-lane points at it for the no-conductor case).
  const step7 = section(lines, "## Stage 6").filter((l) => l.startsWith("7. "));
  assert.deepEqual(step7, [BEFORE_STEP7], "Stage 6 step 7 is unchanged");

  // The Decision rights row naming opening an insertion lane: still the human's.
  const rows = section(lines, "## Decision rights").filter((l) => l.includes("opening an insertion lane"));
  assert.deepEqual(rows, [BEFORE_DECISION_ROW], "the Decision rights row naming opening an insertion lane is unchanged");
});

test("S3: Stage 6 step 1 Close the manifest starts with sop.close-manifest after its three-space indent, and the rest of the line after its status line reads is unchanged", () => {
  const sop = sopText();
  const stage6 = section(sop.split("\n"), "## Stage 6");
  const hits = stage6.filter((l) => l.startsWith("   - **Close the manifest**"));
  assert.equal(hits.length, 1, "Stage 6 has exactly one Close the manifest sub-bullet");
  const line = hits[0];

  assert.ok(line.startsWith("   " + CLOSE_MANIFEST), "the line, after its three-space indent, starts with sop.close-manifest verbatim");
  assert.equal(line, "   " + CLOSE_MANIFEST + BEFORE_CLOSE_REST, "the rest of the line after its status line reads is byte-identical to before the change");
  assert.equal(count(sop, OLD_CLOSE_HEAD), 0, "the unconditional close head is gone");
});
