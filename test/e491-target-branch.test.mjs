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

const TARGET_LINE =
  "Add a `target: <branch>` line under `base:`, naming the branch the wave merges into (`<target>` below): under a conductor, the `target` in `agc-conductor.json`; otherwise the branch the human names in this session, else the branch `git ls-remote --symref origin HEAD` names, else `main` — never the checked-out branch; show it with the manifest at Stage 2.";
const BRANCH_NAMING = "Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch.";
const S5B_STEP1_START =
  "1. `git fetch`, then on `<target>` (the manifest's `target:`; `main` when it has none) `git -c pull.rebase=false pull --ff-only`";
const S5B_STEP1_MAIN = "`main` when it has none";
const S5B_STEP2 = "2. `git switch -c integ/<feature> <target>`.";
const S6_INTRO = "`<target>` moves only by pull request merge, never by a push from this role.";
const CONST_PULL_OLD = "`git -c pull.rebase=false pull --ff-only` on `main` is on the base list";
const CONST_PULL_NEW = "`git -c pull.rebase=false pull --ff-only` on `main` or the fan-out's target branch is on the base list";
const PULL_CMD = "git -c pull.rebase=false pull --ff-only";

const WAVE_ANCHOR = "**Wave and dependency columns**";
const WAVE_RULE = "a lane never depends on a lane of its own wave";
const OVERVIEW6_LABEL = "| 6. Bookkeeping, main, teardown |";
const BEFORE_CONST_LINE14 =
  "  - `git -c pull.rebase=false pull --ff-only` on `main` is on the base list as read-plus-ff: a `fetch` plus a fast-forward of the tracking branch, never a merge commit. A protected default branch moves only by pull request merge — no role pushes it.";
const STAGE6_HEADING = "## Stage 6 — `main` and teardown";
const PULL_COUNT = 4;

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
function only(lines, prefix, what) {
  const hits = lines.filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one ${what}`);
  return hits[0];
}
const step = (lines, n, where) => only(lines, `${n}. `, `${where} step ${n}`);

test("S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence and before its wave and dependency sentences", () => {
  assert.ok(!BARE_TICKET_RE.test(TARGET_LINE), "sop.target-line carries no bare ticket id");

  const served = section(composedIntegrator().split("\n"), "## Stage 1");
  const servedStep6 = step(served, 6, "Stage 1");
  assert.equal(count(servedStep6, TARGET_LINE), 1, "served Stage 1 step 6 holds sop.target-line exactly once");
  assert.ok(servedStep6.includes(BRANCH_NAMING + " " + TARGET_LINE), "sop.target-line follows the branch-naming sentence after one space");
  assert.ok(servedStep6.includes(WAVE_ANCHOR) && servedStep6.includes(WAVE_RULE), "served step 6 still holds the wave and dependency sentences and their own-wave rule");
  assert.ok(servedStep6.indexOf(TARGET_LINE) < servedStep6.indexOf(WAVE_ANCHOR), "sop.target-line sits before the wave and dependency sentences");

  const sop = readSop();
  const step6 = step(section(sop.split("\n"), "## Stage 1"), 6, "Stage 1");
  assert.ok(step6.includes(BRANCH_NAMING + " " + TARGET_LINE), "content step 6 holds sop.target-line right after the branch-naming sentence");
  assert.ok(step6.includes(WAVE_ANCHOR) && step6.includes(WAVE_RULE), "content step 6 still holds the wave and dependency sentences and their own-wave rule");
  assert.ok(step6.indexOf(TARGET_LINE) < step6.indexOf(WAVE_ANCHOR), "content sop.target-line sits before the wave and dependency sentences");
  assert.equal(count(sop, TARGET_LINE), 1, "sop.target-line occurs exactly once in the content file");
});

test("S2: Stage 5b step 1 and Stage 6 steps 3, 4 and 5 merge into the target and name main only as the no-target default", () => {
  const lines = composedIntegrator().split("\n");
  const s5b = section(lines, "### 5b. Merge");
  const s6 = section(lines, "## Stage 6");
  assert.ok(step(s5b, 1, "Stage 5b").startsWith(S5B_STEP1_START), "Stage 5b step 1 starts as sop.target-rule says");
  assert.ok(step(s6, 3, "Stage 6").startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`"), "step 3 opens the pull request with base <target>");
  assert.ok(step(s6, 4, "Stage 6").includes("`git fetch` until `origin/<target>` contains the pull request head"), "step 4 waits for origin/<target>");
  assert.ok(step(s6, 5, "Stage 6").startsWith("5. `git switch <target>`, then `" + PULL_CMD + "`."), "step 5 switches to <target>, then pulls");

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
  assert.equal(step(section(lines, "### 5b. Merge"), 2, "Stage 5b"), S5B_STEP2, "step 2 cuts integ/<feature> from <target>");
  const s5a = section(lines, "### 5a. Lane layer");
  const head = only(s5a, "| HEAD and commits |", "HEAD and commits row");
  assert.ok(head.includes("`git log --oneline <target>..<branch>`"), "HEAD and commits compares with <target>");
  const oob = only(s5a, "| out of bounds |", "out of bounds row");
  assert.ok(oob.includes("/scripts/fanout.mjs check <manifest> <lane>` (exit 1"), "out of bounds runs fanout check <manifest> <lane>");
  assert.ok(!oob.includes("--base"), "the fanout check call carries no --base");
  assert.equal(only(s5a, "- branch sha + ", "lane report commit-list item"), "- branch sha + the `<target>..<branch>` commit list;", "the lane report lists <target>..<branch>");
  assert.ok(only(section(lines, "## Status"), "Read-only:", "read-only commands line").includes("`git log <target>..<branch>`"), "the read-only commands compare with <target>");
  assert.equal(count(served, "main..<branch>"), 0, "no comparison against main is served");
  const s6 = section(lines, "## Stage 6");
  const intro = s6.slice(1).find((l) => l.trim() !== "");
  assert.ok(intro.startsWith(S6_INTRO + " Everything below runs on"), "the Stage 6 intro names <target>, then continues unchanged");

  const file = readSop().split("\n");
  const overview6 = only(section(file, "## Work overview"), "| 6. ", "Work overview row 6");
  assert.ok(overview6.startsWith(OVERVIEW6_LABEL), "Work overview row 6 keeps its label");
  assert.ok(overview6.includes("pull the target branch, prune"), "Work overview row 6 pulls the target branch");
  assert.ok(!overview6.includes("pull `main`"), "Work overview row 6 no longer pulls main");
  const lifecycle6 = only(section(file, "## Lifecycle"), "| 6 |", "Lifecycle row 6");
  assert.ok(lifecycle6.includes("landed on the target branch by pull request"), "Lifecycle row 6 lands on the target branch by pull request");
  assert.ok(!lifecycle6.includes("landed on `main`"), "Lifecycle row 6 no longer lands on main");
  assert.equal(only(file, "## Stage 6", "Stage 6 heading"), STAGE6_HEADING, "the Stage 6 heading is unchanged");
  assert.equal(lines.filter((l) => l === STAGE6_HEADING).length, 1, "the served Stage 6 heading is unchanged");
});

test("S4: the launcher re-run waits for local target to be pulled, the git grant pairs switch target with pull --ff-only, and the pull command occurs 4 times", () => {
  const lines = composedIntegrator().split("\n");
  const launcher = only(section(lines, "## Stage 3").filter((l) => l.includes("**Lane launcher**:")), "**Render**:", "Stage 3 launcher line");
  assert.ok(launcher.includes("Re-run it after each `波次`'s pull request has merged and local `<target>` is pulled (Stage 6 step 5), to start the next `波次`."), "the re-run waits for local <target>");
  const git = section(lines, "## Git operations").join("\n");
  assert.ok(git.includes("`" + PULL_CMD + "` on `<target>` (5b-1, 6-5)"), "the base-list pull runs on <target>");
  assert.ok(git.includes("`switch <target>` (never `--force` / `--discard-changes`) followed by `pull --ff-only` (6-5)"), "the grant pairs switch <target> with pull --ff-only (6-5)");
  assert.ok(git.includes("`<target>` itself is never pushed"), "the target branch is never pushed");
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

test("S6: the Stage 6 heading is unchanged", () => {
  const lines = readSop().split("\n");
  assert.deepEqual(lines.filter((l) => l.startsWith("## Stage 6")), [STAGE6_HEADING], "the Stage 6 heading is unchanged");
});
