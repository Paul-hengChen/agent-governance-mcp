// Coded by @qa-engineer
// Tests (T-E491-03) for docs/tickets/E491.md S1..S6 (specs/e486-e491-target-branch.md, Copy / Strings
// sop.target-line, sop.target-rule and const.pull). S7 is the full suite (command npm test), with the re-pinned
// literals in eleven test files, the regenerated compose goldens and the four re-baselined budget caps.
// WHY: a manifest can name the branch its wave merges into (a `target:` line), but nothing wrote that line and
// the integrator SOP merged every wave into `main`: Stage 5b pulled `main` and cut the integration branch from it,
// Stage 6 opened the pull request against `main` and waited for `origin/main`, the lane checks compared lanes
// with `main`, and the constitution's base list allowed `pull --ff-only` only on `main`. An integrator whose
// fan-out targets another branch (say `release/2.3`) had to stop at Stage 6 step 5. Now Stage 1 writes the
// `target:` line, every step that names the branch the wave merges into (or the branch a lane is compared
// against) says `<target>`, and the base list may pull the fan-out's target branch. The section names that other
// tests find sections by keep `main`, and every edit stays on its own line, so the SOP keeps its line count.
// Positive checks read the COMPOSED integrator prompt (what an adopter's integrator receives). Byte-identity,
// line-count and no-`main` checks read the content files: "unchanged" is a property of the file, and the
// composed prompt expands `<agc install>` to this checkout's path, which could itself contain the word `main`.
// Every title starts with its scenario id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const CONST15_FILE = path.join(ROOT, "content", "const-15-core-tail.md");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;
const MAIN_WORD_RE = /\bmain\b/;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

// FROZEN: Copy / Strings of docs/tickets/E491.md, verbatim.
const TARGET_LINE =
  "Add a `target: <branch>` line under `base:`, naming the branch the wave merges into (`<target>` below): under a conductor, the `target` in `agc-conductor.json`; otherwise the branch the human names in this session, else the branch `git ls-remote --symref origin HEAD` names, else `main` — never the checked-out branch; show it with the manifest at Stage 2.";
// The sentence sop.target-line follows, after one space.
const BRANCH_NAMING = "Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch.";
// sop.target-rule, Stage 5b step 1 start.
const S5B_STEP1_START =
  "1. `git fetch`, then on `<target>` (the manifest's `target:`; `main` when it has none) `git -c pull.rebase=false pull --ff-only`";
// The only `main` words step 1 may keep.
const S5B_STEP1_MAIN = "`main` when it has none";
// sop.target-rule, Stage 5b step 2.
const S5B_STEP2 = "2. `git switch -c integ/<feature> <target>`.";
// sop.target-rule, Stage 6 intro sentence.
const S6_INTRO = "`<target>` moves only by pull request merge, never by a push from this role.";
// const.pull: the span before and after.
const CONST_PULL_OLD = "`git -c pull.rebase=false pull --ff-only` on `main` is on the base list";
const CONST_PULL_NEW = "`git -c pull.rebase=false pull --ff-only` on `main` or the fan-out's target branch is on the base list";
const PULL_CMD = "git -c pull.rebase=false pull --ff-only";

// FROZEN: Stage 1 step 6 of content/skill-integrator.md before this ticket (lane base 0b1e1dcd, the E495 tree),
// byte for byte. It already ends with the wave and dependency sentences, earlier-wave phrase included.
const BEFORE_STEP6 =
  "6. **Write the manifest** at `specs/fanout-<feature>.md` (tracked — the fan-out plan is anchored in a versioned spec, never derived from lane `handoff.md` files). Format: the one `node <agc install>/scripts/fanout.mjs validate <manifest>` accepts<!-- origin:start --> (E177a)<!-- origin:end --> — start from the latest `specs/fanout-*.md`; do not hand-invent a layout. Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch. When the wave depends on work in a repo declared in `sisterRepos`, add the optional `## 外部依賴` table (`repo | 票 | branch | sha | 協定出處`, `repo` = the `sisterRepos` name): `validate` checks its format, and `handoff --check` compares each recorded sha with that branch now. **Wave and dependency columns**: when the tickets come with an approved wave table (`| wave | ticket | depends on |`), add the optional `波次` column to the Lanes table, right after `相依`, and fill both columns from that table. `波次` is the lane's wave, a positive integer; a lane holding tickets of several waves takes the latest of them. `相依` is `無` or the comma-separated names of the lanes whose tickets this lane's tickets depend on, each in an earlier wave — a lane never depends on a lane of its own wave; a dependency between two tickets of one lane is kept by listing the depended-on ticket first in the `票` cell. Notes go in `範圍切線`, never in `相依`: while the `波次` column is present, `validate` refuses any other `相依` value.";
// The wave and dependency sentences step 6 ended with before (a tail of BEFORE_STEP6, origin-fence free).
const WAVE_TAIL = BEFORE_STEP6.slice(BEFORE_STEP6.indexOf("**Wave and dependency columns**"));
// FROZEN: the Work overview and Lifecycle rows for Stage 6 before this ticket (lane base 0b1e1dcd), byte for byte.
// Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.overview): "auto-merge" became "auto-merge when the repository allows it".
const BEFORE_OVERVIEW6 =
  "| 6. Bookkeeping, main, teardown | Allocate and queue new tickets, done-marks, roll-up; `agc feature finish <lane> --shipped --base integ/<feature>` per lane on the integration branch; push it, open the pull request, auto-merge when the repository allows it, wait for the merge; pull `main`, prune; final report — releasing is the human's call |";
const BEFORE_LIFECYCLE6 = "| 6 | integrator | integration branch landed on `main` by pull request; lanes torn down; tickets allocated; roll-up |";
// FROZEN: content/const-15-core-tail.md line 14 before this ticket (lane base 0b1e1dcd), byte for byte.
const BEFORE_CONST_LINE14 =
  "  - `git -c pull.rebase=false pull --ff-only` on `main` is on the base list as read-plus-ff: a `fetch` plus a fast-forward of the tracking branch, never a merge commit. A protected default branch moves only by pull request merge — no role pushes it.";
// FROZEN: the Stage 6 heading (other tests find the section by it) and the SOP line count
// (test/e410-task-alias-content-tail.test.mjs and others pin it too).
const STAGE6_HEADING = "## Stage 6 — `main` and teardown";
const SOP_LINES = 269;
// Pull commands the SOP runs: Stage 5b step 1, Stage 6 steps 4 and 5, and the Git operations paragraph.
const PULL_COUNT = 4;

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e491-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}
const readSop = () => fs.readFileSync(SOP_FILE, "utf-8");

/** Lines of the section whose heading starts with `heading` (heading included), up to the next heading of the
 * same or a higher level. */
function section(lines, heading) {
  const level = heading.match(/^#+/)[0].length;
  const at = lines.findIndex((l) => l.startsWith(heading));
  assert.ok(at >= 0, `section ${heading} present`);
  const end = lines.findIndex((l, i) => {
    if (i <= at) return false;
    const m = l.match(/^(#+) /);
    return m !== null && m[1].length <= level;
  });
  return lines.slice(at, end < 0 ? lines.length : end);
}
/** The single line of `lines` starting with `prefix`. */
function only(lines, prefix, what) {
  const hits = lines.filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one ${what}`);
  return hits[0];
}
const step = (lines, n, where) => only(lines, `${n}. `, `${where} step ${n}`);

test("S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence, and still ends with its wave and dependency sentences", () => {
  // Sanity on the frozen literals: the Copy is adopter-portable (content/** ships to every adopter).
  assert.ok(!BARE_TICKET_RE.test(TARGET_LINE), "sop.target-line carries no bare ticket id");
  assert.equal(count(BEFORE_STEP6, BRANCH_NAMING), 1, "sanity: the branch-naming sentence occurs once in the frozen step 6");

  // Served text: what an integrator actually reads.
  const served = section(composedIntegrator().split("\n"), "## Stage 1");
  const servedStep6 = step(served, 6, "Stage 1");
  assert.equal(count(servedStep6, TARGET_LINE), 1, "served Stage 1 step 6 holds sop.target-line exactly once");
  assert.ok(servedStep6.includes(BRANCH_NAMING + " " + TARGET_LINE), "sop.target-line follows the branch-naming sentence after one space");
  assert.ok(servedStep6.endsWith(WAVE_TAIL), "served step 6 still ends with the wave and dependency sentences it ended with before");
  assert.ok(servedStep6.indexOf(TARGET_LINE) < servedStep6.indexOf(WAVE_TAIL), "sop.target-line sits before the wave and dependency sentences");

  // Content file: the line is the old step 6 with only sop.target-line inserted, in place.
  const sop = readSop();
  const step6 = step(section(sop.split("\n"), "## Stage 1"), 6, "Stage 1");
  assert.equal(step6, BEFORE_STEP6.replace(BRANCH_NAMING, () => BRANCH_NAMING + " " + TARGET_LINE), "step 6 is the old line with only sop.target-line inserted");
  assert.equal(count(sop, TARGET_LINE), 1, "sop.target-line occurs exactly once in the content file");
});

test("S2: Stage 5b step 1 and Stage 6 steps 3, 4 and 5 merge into the target and name main only as the no-target default", () => {
  // Served text: the steps an integrator follows to land the wave.
  const lines = composedIntegrator().split("\n");
  const s5b = section(lines, "### 5b. Merge");
  const s6 = section(lines, "## Stage 6");
  assert.ok(step(s5b, 1, "Stage 5b").startsWith(S5B_STEP1_START), "Stage 5b step 1 starts as sop.target-rule says");
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first): sop.host-first sits after "3. "; was "3. `gh pr create` with base …".
  assert.ok(step(s6, 3, "Stage 6").startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`"), "step 3 opens the pull request with base <target>");
  assert.ok(step(s6, 4, "Stage 6").includes("`git fetch` until `origin/<target>` contains the pull request head"), "step 4 waits for origin/<target>");
  assert.ok(step(s6, 5, "Stage 6").startsWith("5. `git switch <target>`, then `" + PULL_CMD + "`."), "step 5 switches to <target>, then pulls");

  // Content file: none of those steps names `main`, except the no-target default in step 1.
  const file = readSop().split("\n");
  const f5b = section(file, "### 5b. Merge");
  const f6 = section(file, "## Stage 6");
  const step1 = step(f5b, 1, "Stage 5b");
  assert.equal(count(step1, S5B_STEP1_MAIN), 1, "step 1 names `main` once, as the default when the manifest has no target line");
  const checked = [
    ["Stage 5b step 1 (without the no-target default)", step1.replace(S5B_STEP1_MAIN, "")],
    ["Stage 6 step 3", step(f6, 3, "Stage 6")],
    ["Stage 6 step 4", step(f6, 4, "Stage 6")],
    ["Stage 6 step 5", step(f6, 5, "Stage 6")],
  ];
  for (const [name, text] of checked) assert.ok(!MAIN_WORD_RE.test(text), `${name} does not name main`);
});

test("S3: Stage 5b step 2, the lane checks, the lane report, the read-only commands and the Stage 6 intro start from the target, and the Stage 6 names are unchanged", () => {
  const lines = composedIntegrator().split("\n");
  const served = lines.join("\n");
  // Stage 5b step 2 cuts the integration branch from <target>.
  assert.equal(step(section(lines, "### 5b. Merge"), 2, "Stage 5b"), S5B_STEP2, "step 2 cuts integ/<feature> from <target>");
  // Lane checks (5a table): the comparisons read <target>..<branch>; fanout check carries no --base, so it
  // checks against the manifest's target line.
  const s5a = section(lines, "### 5a. Lane layer");
  const head = only(s5a, "| HEAD and commits |", "HEAD and commits row");
  assert.ok(head.includes("`git log --oneline <target>..<branch>`"), "HEAD and commits compares with <target>");
  const oob = only(s5a, "| out of bounds |", "out of bounds row");
  assert.ok(oob.includes("/scripts/fanout.mjs check <manifest> <lane>` (exit 1"), "out of bounds runs fanout check <manifest> <lane>");
  assert.ok(!oob.includes("--base"), "the fanout check call carries no --base");
  assert.equal(only(s5a, "- branch sha + ", "lane report commit-list item"), "- branch sha + the `<target>..<branch>` commit list;", "the lane report lists <target>..<branch>");
  assert.ok(only(section(lines, "## Status"), "Read-only:", "read-only commands line").includes("`git log <target>..<branch>`"), "the read-only commands compare with <target>");
  assert.equal(count(served, "main..<branch>"), 0, "no comparison against main is served");
  // Stage 6 intro names <target>.
  const s6 = section(lines, "## Stage 6");
  const intro = s6.slice(1).find((l) => l.trim() !== "");
  assert.ok(intro.startsWith(S6_INTRO + " Everything below runs on"), "the Stage 6 intro names <target>, then continues unchanged");

  // Work overview and Lifecycle rows for Stage 6 say "the target branch" and change nothing else; the row label
  // and the Stage 6 heading keep `main` (other tests find sections by them).
  const file = readSop().split("\n");
  assert.equal(only(section(file, "## Work overview"), "| 6. ", "Work overview row 6"), BEFORE_OVERVIEW6.replace("pull `main`, prune", () => "pull the target branch, prune"), "Work overview row 6 pulls the target branch, label unchanged");
  assert.equal(only(section(file, "## Lifecycle"), "| 6 |", "Lifecycle row 6"), BEFORE_LIFECYCLE6.replace("landed on `main` by", () => "landed on the target branch by"), "Lifecycle row 6 lands on the target branch");
  assert.equal(only(file, "## Stage 6", "Stage 6 heading"), STAGE6_HEADING, "the Stage 6 heading is unchanged");
  assert.equal(lines.filter((l) => l === STAGE6_HEADING).length, 1, "the served Stage 6 heading is unchanged");
});

test("S4: the launcher re-run waits for local target to be pulled, the git grant pairs switch target with pull --ff-only, and the pull command occurs 4 times", () => {
  const lines = composedIntegrator().split("\n");
  // Stage 3 launcher paragraph: the re-run after a merged wave waits for local <target>.
  const launcher = only(section(lines, "## Stage 3").filter((l) => l.includes("**Lane launcher**:")), "**Render**:", "Stage 3 launcher line");
  assert.ok(launcher.includes("Re-run it after each `波次`'s pull request has merged and local `<target>` is pulled (Stage 6 step 5), to start the next `波次`."), "the re-run waits for local <target>");
  // Git operations paragraph: the base-list pull and the granted switch name <target>.
  const git = section(lines, "## Git operations").join("\n");
  assert.ok(git.includes("`" + PULL_CMD + "` on `<target>` (5b-1, 6-5)"), "the base-list pull runs on <target>");
  assert.ok(git.includes("`switch <target>` (never `--force` / `--discard-changes`) followed by `pull --ff-only` (6-5)"), "the grant pairs switch <target> with pull --ff-only (6-5)");
  assert.ok(git.includes("`<target>` itself is never pushed"), "the target branch is never pushed");
  // Content file: no pull command added or removed.
  assert.equal(count(readSop(), PULL_CMD), PULL_COUNT, `${PULL_CMD} occurs exactly ${PULL_COUNT} times in the SOP`);
});

test("S5: constitution line 14 holds const.pull and the rest of the line is byte-identical", () => {
  assert.equal(count(BEFORE_CONST_LINE14, CONST_PULL_OLD), 1, "sanity: the frozen line holds the old span once");
  assert.ok(!BARE_TICKET_RE.test(CONST_PULL_NEW), "const.pull carries no bare ticket id");
  const lines = fs.readFileSync(CONST15_FILE, "utf-8").split("\n");
  const line14 = lines[13];
  assert.ok(line14.includes(CONST_PULL_NEW), "line 14 holds const.pull");
  assert.equal(line14, BEFORE_CONST_LINE14.replace(CONST_PULL_OLD, () => CONST_PULL_NEW), "line 14 is the old line with only const.pull swapped in");
});

test("S6: the SOP still has 269 lines and the Stage 6 heading is unchanged", () => {
  const sop = readSop();
  const lines = sop.split("\n");
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (every edit in place)`);
  assert.deepEqual(lines.filter((l) => l.startsWith("## Stage 6")), [STAGE6_HEADING], "the Stage 6 heading is unchanged");
});
