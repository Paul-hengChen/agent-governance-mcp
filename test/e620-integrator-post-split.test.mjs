// Coded by @qa-engineer
// Tests (T-E620-01) for docs/tickets/E620.md S1–S7 (specs/e620-integrator-post-split.md): the integrator SOP after
// the role splits — Stage 0 gone, no queue / milestone / plan-document bookkeeping, the merge review and
// regeneration dispatches name their `## Integrator dispatch` rows, the manifest's `## Dispatch pins` are written
// and presented, an abandoned lane or wave has a step, the teardown grant names only the integration branch, and
// agc's documents are named as agc's.
// WHY: content/skill-integrator.md is the only text an integrator reads; a sentence that still points at a stage,
// file or role that no longer exists sends it looking for work no step does. The literals below are the ticket's
// replacement texts, verbatim (Copy / Strings of the spec), frozen here. S1 and S3 read the composed `integrator`
// prompt (what an adopter receives); the other scenarios read the raw SOP file. S8 and S9 are commands (the judge
// runs them), so no test reads docs/lane-protocol.md. No line numbers, no sha, no real specs/fanout-*.md content.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf-8");
const SOP = read("content/skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const TMP_DIRS = [];
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

/** The composed text of the registered `integrator` prompt, built the way the registered prompt builds it. */
function servedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e620-integrator-"));
  TMP_DIRS.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

/** Lines of the section whose heading line starts with `heading`, heading excluded, up to the next heading of
 * the same or a shallower depth. */
function section(text, heading) {
  const ls = text.split("\n");
  const i = ls.findIndex((l) => l.startsWith(heading));
  assert.ok(i >= 0, `heading not found: ${heading}`);
  const depth = heading.match(/^#+/)[0].length;
  const out = [];
  for (let j = i + 1; j < ls.length; j++) {
    const m = ls[j].match(/^(#+) /);
    if (m && m[1].length <= depth) break;
    out.push(ls[j]);
  }
  return out;
}
const onlyLine = (lines, prefix, label) => {
  const hits = lines.filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `${label}: exactly one line starts ${prefix}`);
  return hits[0];
};
/** The numbered top-level steps (`<n>. `) of a section's lines. */
const numbered = (lines) => lines.filter((l) => /^\d+\. /.test(l));
/** Stage 6 step 1 with its sub-bullets: from the `1. Per lane` line up to (excluding) the step 2 line. */
function stage6Step1(text) {
  const lines = section(text, "## Stage 6");
  const a = lines.findIndex((l) => l.startsWith("1. Per lane"));
  const b = lines.findIndex((l) => l.startsWith("2. `git push"));
  assert.ok(a >= 0 && b > a, "Stage 6 steps 1 and 2 present, in order");
  return lines.slice(a, b);
}

// ---------------------------------------------------------------------------------------------- frozen literals
// Ticket change 1 / 2.
const INVOCATION = "`fan-out <feature or wave>` (stages 1–3)";
const STAGE1_INPUT = "Input: the cut tickets — backlog rows, ticket files and the approved wave table, or a spec.";
const STAGE0_WORDS = ["Stage 0", "stages 0", "ticket-cut", "Cross-repo hand-off note"];
// Ticket change 3.
const AGC_CONFIG = "(agc's `docs/config.md`)";
const STAGE4_FIRST =
  "Message format, lane-side rules and the report format: agc's generic `docs/lane-protocol.md` §5 and §6";
const BASEFIX_COND3 = "(agc's generic `docs/lane-protocol.md` §7)";
// Ticket change 4.
const PINS_STAGE1 =
  "Write the manifest's `## Dispatch pins` section: one bullet per lane or group of lanes, `<lane>[、<lane>…]：` followed by each pinned role as a backticked `role=tier` (for example `` `sr-engineer=opus` ``) or by `無 pin`, every lane of the Lanes table in exactly one bullet — `validate` refuses a manifest without the section or with a lane missing from it.";
const PINS_STAGE2 = "Show the manifest's `## Dispatch pins` section with the tables; one approval covers the lanes and their pins.";
const TARGET_SENTENCE_END = "show it with the manifest at Stage 2.";
const SISTER_SENTENCE_START = "When the wave depends on work in a repo declared in `sisterRepos`";
const OLD_STAGE2 = "When Stage 0 ran, present the cut file with the manifest; one approval covers both.";
const STAGE2_BEFORE = "may auto-approve its cut under Constitution §3.1 once your cut pre-review has closed.";
const STAGE2_AFTER = "**Wave table approved in `spec-workshop`**";
// Ticket changes 5 and 6.
const MERGE_REVIEW =
  "   - subagent-dispatch `code-reviewer` on that merge commit, the resolution shown by `git show --remerge-diff <merge-sha>`, with a brief that follows the `Integrator merge review` row of code-reviewer's `## Integrator dispatch` — no lane's PASS covers code created at merge time;";
const REGEN =
  "7. Shared artifacts need regeneration (goldens / budget no longer match after the merge) → subagent-dispatch `qa-engineer` to regenerate and explain every hunk, with a brief that follows the `Integrator regeneration` row of qa-engineer's `## Integrator dispatch`; you never run the capture yourself.";
// Ticket change 7: 5c step 1 keeps its first sentences through "full row in `docs/backlog.md`".
const NEW_TICKETS_HEAD =
  "1. **New tickets**: lane `pending-tickets.md` blocks are allocated by `agc feature finish <lane> --shipped --base integ/<feature>` in stage 6 — the single writer<!-- origin:start --> (E124)<!-- origin:end -->; one lane at a time, never in parallel. You allocate only findings that live in no lane file AND clear the filing bar (a confirmed defect that will make users go wrong, or one the human asks for; a defect a lane of this wave introduced goes back to that lane, never filed), full row in `docs/backlog.md`";
const NEW_TICKETS_TAIL =
  "; code-reviewer's `recommended` / `optional` findings are listed in the wave report, not filed. Give each new row, of both kinds, its priority and depends-on; when a remaining wave depends on it, say so in the final report (Stage 6 step 7).";
// Ticket change 8.
const DONE_MARKS =
  "3. **Done-marks** on the backlog rows, citing the lane's merge sha on `integ/<feature>` and the manifest path. Before the bookkeeping commit, run the repo's bookkeeping check when the addendum names one, and require exit 0.";
// Ticket change 10.
const IDS_TO_REPORT = "Newly allocated ids → list them in the final report (step 7).";
const HANDOFF_EDITS = "(backlog rows and done-marks)";
// Ticket change 11.
const ABANDON =
  "   - **A lane or wave the human abandons**: when the human rules in this session that a lane, or every lane of a wave, will not be done, record the ruling as a Decisions row decided by `人類`. Do not merge that lane; run `agc feature finish <lane> --abandoned --base integ/<feature>` for it, one lane at a time with the others (with no integration branch open, `--base` names the branch *Your own commits* below rides); it numbers the lane's committed findings on `--base`, removes the worktree and keeps the branch. Then adjust the manifest's status line: an abandoned lane, or a later `波次` whose lanes are all abandoned, no longer keeps the manifest open — close it as *Close the manifest* says when nothing else remains to open; otherwise name the next wave still to open.";
// Ticket change 12: the whole first `## Git operations` paragraph after the edit (the rest is unchanged).
const TEARDOWN = "`branch -d integ/<feature>` (6-6; never `-D`)";
const GIT_OPS_PARA =
  "Constitution §6 is the authority: the base list for all roles, plus the integrator-only grant. `git fetch` (5b-1) and `git -c pull.rebase=false pull --ff-only` on `<target>` (5b-1, 6-5) are on the base list — the `-c pull.rebase=false` override is there because a user-level `pull.rebase` setting otherwise makes `pull --ff-only` refuse while `.current/` has uncommitted files; `<target>` itself is never pushed — it moves only by pull request merge. When each granted operation is used: `switch -c` (5b-2), `merge --no-ff` (5b-3; also `merge --no-ff <target>` into the integration branch for a `BEHIND` pull request, 6-4; and the base-fix merge `merge --no-ff origin/<target>` run in a lane worktree, Stage 4 *Mid-wave base fix*), `switch <target>` (never `--force` / `--discard-changes`) followed by `pull --ff-only` (6-5), `gh pr create` and `gh pr merge --auto --merge` (6-3; never `--squash` / `--rebase` / `--admin`), `az repos pr create` (6-3; never `--squash`), `az repos pr update --id <n> --auto-complete true` (6-3) and `az repos pr show` (6-3, 6-4), `branch -d integ/<feature>` (6-6; never `-D`). Any git operation hits a wall → stop and report branch, sha and the trigger.";
// Constitution §6's integrator-only grant keeps these (R39: its clean-up is deferred).
const CONST6_GRANT_KEPT = ["`git worktree remove` (never `--force`)", "`git branch -d` (never `-D`)", "`git update-ref -d <ref> <expected-sha>` (compare-and-delete)"];
// Ticket change 13.
const RIGHTS_ROWS = [
  "| a new backlog row's priority and depends-on | policy rulings |",
  "| folding a finding into an existing row | whether a new ticket enters a wave of this manifest |",
];
// Ticket change 14 (Stage 1 step 4).
const ON_CONFLICT_BACK = "goes back to the human, who reopens spec-workshop";
// S2's forbidden words.
const S2_ABSENT = [
  "queue file", "queue them", "current milestone", "post-milestone", "Plan document", "5c-5", "the plan document",
  "reviewer's or QA's", "queue new tickets", "queue commits", "goes back to PM", "PM cuts tickets", "back to PM",
  "PM decides what the tickets are",
];

// ---------------------------------------------------------------------------------------------- scenarios

test("S1 — Stage 0 is gone from the integrator", () => {
  // WHY: tickets reach the integrator already cut by spec-workshop (R36); a Stage 0 left in the SOP would have
  // the integrator dispatch PM for a ticket cut no role writes any more.
  const served = servedIntegrator();
  for (const [label, text] of [["composed prompt", served], ["content/skill-integrator.md", SOP]]) {
    for (const w of STAGE0_WORDS) assert.equal(count(text, w), 0, `${label} must not hold ${w}`);
    assert.ok(text.includes(INVOCATION), `${label}: the Invocation names ${INVOCATION}`);
  }
  const invocation = onlyLine(section(SOP, "## Lifecycle"), "Invocation:", "Lifecycle");
  assert.ok(invocation.includes(INVOCATION), "the Invocation paragraph names the fan-out mode with stages 1–3");
  const perms = section(SOP, "## Permissions").filter((l) => l.startsWith("|"));
  assert.equal(perms.slice(2).length, 4, "the Permissions table has four body rows");
  const input = onlyLine(section(SOP, "## Stage 1"), "Input:", "Stage 1");
  assert.equal(input, STAGE1_INPUT, "the Stage 1 input line is change 2's sentence");
});

test("S2 — The bookkeeping names no queue, milestone or plan document", () => {
  // WHY: no step writes a queue file, a milestone or a plan document; naming them sends the integrator looking for
  // files that do not exist, and a ticket change goes back to the human (spec-workshop), not to PM.
  const s5c = section(SOP, "### 5c.");
  const steps = numbered(s5c);
  assert.deepEqual(steps.map((l) => l.match(/^(\d+)\./)[1]), ["1", "2", "3", "4"], "5c has four numbered steps, 1–4");
  assert.equal(steps[0], NEW_TICKETS_HEAD + NEW_TICKETS_TAIL, "5c step 1 keeps its first sentences and ends with change 7's text");
  assert.equal(steps[2], DONE_MARKS, "5c step 3 is change 8's line");
  const step1 = stage6Step1(SOP).join("\n");
  assert.equal(count(step1, IDS_TO_REPORT), 1, "Stage 6 step 1 lists newly allocated ids in the final report");
  assert.equal(count(step1, HANDOFF_EDITS), 1, "Stage 6 step 1's Write the handoff names backlog rows and done-marks only");
  const rights = section(SOP, "## Decision rights");
  for (const row of RIGHTS_ROWS) assert.equal(rights.filter((l) => l === row).length, 1, `Decision rights row: ${row}`);
  for (const w of S2_ABSENT) assert.equal(count(SOP, w), 0, `the SOP must not hold: ${w}`);
  const step4 = onlyLine(section(SOP, "## Stage 1"), "4. **On conflict**", "Stage 1");
  assert.equal(count(step4, ON_CONFLICT_BACK), 1, "Stage 1 step 4 sends a ticket change back to the human, who reopens spec-workshop");
});

test("S3 — Merge review and regeneration name their rows", () => {
  // WHY: the code-reviewer and qa-engineer cores each carry an `## Integrator dispatch` row for exactly these
  // briefs; a dispatch that names no row lets the subagent run its normal chain SOP (state writes, suite runs).
  const served = servedIntegrator();
  const lines = served.split("\n");
  assert.equal(lines.filter((l) => l === MERGE_REVIEW).length, 1, "change 5's sub-bullet appears once in the composed prompt");
  assert.equal(lines.filter((l) => l === REGEN).length, 1, "change 6's step 7 appears once in the composed prompt");
  const s5b = section(served, "### 5b.");
  const i5 = s5b.findIndex((l) => l.startsWith("5. **Merge-resolution review duty.**"));
  assert.ok(i5 >= 0, "5b step 5 present");
  assert.equal(s5b[i5 + 1], MERGE_REVIEW, "change 5's text is 5b step 5's first sub-bullet");
  assert.ok(s5b[i5 + 2].startsWith("   - the verdict comes back as an evidence file"), "step 5's second sub-bullet unchanged");
  assert.ok(s5b[i5 + 3].startsWith("   - **never open the pull request before that verdict is APPROVED.**"), "step 5's third sub-bullet unchanged");
  assert.equal(numbered(s5b).find((l) => l.startsWith("7. ")), REGEN, "5b step 7 is change 6's text");
  for (const [file, row] of [["content/skill-code-reviewer.md", "Integrator merge review"], ["content/skill-qa-engineer.md", "Integrator regeneration"]]) {
    const dispatch = section(read(file), "## Integrator dispatch");
    assert.ok(dispatch.some((l) => l.startsWith(`| ${row} |`)), `${file} holds an \`## Integrator dispatch\` section with the ${row} row`);
  }
});

test("S4 — Dispatch pins are written and presented", () => {
  // WHY: `validate` refuses a manifest without `## Dispatch pins`, so Stage 1 must write it, and Stage 2 must show
  // it so the human's one approval covers the lanes and their pins.
  const step6 = onlyLine(section(SOP, "## Stage 1"), "6. **Write the manifest**", "Stage 1");
  assert.equal(count(step6, PINS_STAGE1), 1, "Stage 1 step 6 holds the pins sentence once");
  assert.ok(step6.includes(`${TARGET_SENTENCE_END} ${PINS_STAGE1} ${SISTER_SENTENCE_START}`),
    "the pins sentence sits after the target-line sentence and before the sister-repo sentence, one space each side");
  const stage2 = onlyLine(section(SOP, "## Stage 2"), "Present the manifest as tables", "Stage 2");
  assert.equal(count(stage2, PINS_STAGE2), 1, "Stage 2's first paragraph holds the pins sentence once");
  assert.equal(count(SOP, OLD_STAGE2), 0, "the Stage 0 sentence is gone");
  assert.ok(stage2.includes(`${STAGE2_BEFORE} ${PINS_STAGE2} ${STAGE2_AFTER}`), "the pins sentence stands in place of the Stage 0 sentence");
});

test("S5 — An abandoned lane or wave has a step", () => {
  // WHY: an abandoned lane must be torn down by `agc feature finish --abandoned` (its findings numbered, its branch
  // kept), and the manifest's status line must not keep a wave open that will never run.
  const step1 = stage6Step1(SOP);
  assert.equal(step1.filter((l) => l === ABANDON).length, 1, "the abandoned sub-bullet appears once in Stage 6 step 1");
  const at = step1.indexOf(ABANDON);
  const findings = step1.findIndex((l) => l.startsWith("   - **Findings finish did not number**"));
  const close = step1.findIndex((l) => l.startsWith("   - **Close the manifest**"));
  assert.ok(findings >= 0 && close >= 0, "Findings and Close sub-bullets present");
  assert.ok(findings < at && at < close, "after Findings finish did not number, before Close the manifest");
  const subs = step1.filter((l) => l.startsWith("   - "));
  assert.ok(subs[subs.length - 1].startsWith("   - **Per-lane batch summary**"), "Per-lane batch summary stays step 1's last sub-bullet");
  assert.equal(count(SOP, ABANDON), 1, "the sub-bullet appears once in the file");
});

test("S6 — The teardown grant names only the integration branch", () => {
  // WHY: `agc feature finish` already removes lane worktrees and branches; the integrator's own teardown is only
  // `git branch -d integ/<feature>` (R39). Constitution §6's grant is not narrowed in this change.
  const git = section(SOP, "## Git operations").join("\n");
  assert.equal(count(git, TEARDOWN), 1, "the Git operations paragraph names the integration-branch teardown once");
  assert.equal(count(git, "worktree remove"), 0, "no worktree remove");
  assert.equal(count(git, "update-ref"), 0, "no update-ref");
  const para = onlyLine(section(SOP, "## Git operations"), "Constitution §6 is the authority", "Git operations");
  assert.equal(para, GIT_OPS_PARA, "the rest of the paragraph is unchanged");
  const const15 = read("content/const-15-core-tail.md");
  const grant = onlyLine(const15.split("\n"), "  - **Integrator-only grant**", "const-15");
  for (const g of CONST6_GRANT_KEPT) assert.ok(grant.includes(g), `Constitution §6 grant still holds ${g}`);
});

test("S7 — agc's documents are named as agc's", () => {
  // WHY: content/** ships to every adopter; `docs/config.md` and `docs/lane-protocol.md` are agc's files, not the
  // adopter repo's, so every mention must say whose they are.
  const step3 = onlyLine(section(SOP, "## Stage 1"), "3. **Hard constraints**", "Stage 1");
  assert.equal(count(step3, AGC_CONFIG), 1, "Stage 1 step 3 names agc's docs/config.md");
  const stage4 = section(SOP, "## Stage 4").find((l) => l.trim() !== "");
  assert.ok(stage4.startsWith(STAGE4_FIRST), "Stage 4's first paragraph names agc's generic lane protocol");
  const cond3 = onlyLine(section(SOP, "### Mid-wave base fix"), "3. ", "Mid-wave base fix");
  assert.equal(count(cond3, BASEFIX_COND3), 1, "Mid-wave base fix condition 3 names agc's generic lane protocol");
  const bare = [];
  for (const line of SOP.split("\n")) {
    for (const m of line.matchAll(/docs\/(?:config|lane-protocol)\.md/g)) {
      if (!/agc's (?:generic )?`$/.test(line.slice(0, m.index))) bare.push(line.slice(Math.max(0, m.index - 40), m.index + 25));
    }
  }
  assert.deepEqual(bare, [], "every docs/config.md and docs/lane-protocol.md mention has agc's in front of it");
});
