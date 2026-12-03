// Coded by @qa-engineer
// Test (T-E496-01) for docs/tickets/E496.md S1 (specs/e486-e496-checks-wait.md, Copy / Strings sop.wait-limit).
// S2 is the full suite (command npm test) with the re-pinned literals in test/e428-tracker-mirror.test.mjs and
// test/e472-integrator-merge.test.mjs.
// WHY: when GitHub refuses `gh pr merge --auto --merge` with "Pull request is in clean status", Stage 6 step 3 of
// the integrator SOP has the integrator wait until the pull request's checks have started, then retry once. That
// wait had no limit: on a base branch that requires no check it never ends and the conductor never receives a
// wave-done report. The wait now lasts at most 10 minutes; with no check started by then the integrator stops,
// tells the human, and runs no merge command. The limit is inserted in place, on the same line, right after the
// wait clause, so the rest of the step is unchanged and the SOP keeps its line count (other tests pin rows and
// the count).
// Byte-identity and line-count checks read the content file ("unchanged" is a property of the file); one check
// reads the COMPOSED integrator prompt (what an adopter's integrator actually receives). The title starts with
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

// FROZEN: Copy / Strings of docs/tickets/E496.md, verbatim. Starts with one space.
const WAIT_LIMIT =
  " (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command)";
// The wait clause sop.wait-limit follows (ticket Copy / Strings placement).
const WAIT_CLAUSE =
  "wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check)";
// FROZEN: Stage 6 step 3 of content/skill-integrator.md before this ticket (lane base dabe8d01, the E491 tree),
// byte for byte.
// Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first, sop.merged-armed, sop.auto-merge, sop.hosts): the pre-change step 3 now carries those four strings; was the same line without them.
const BEFORE_STEP3 =
  "3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links. Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green. When GitHub refuses that command with *Pull request is in clean status* (the base branch requires no check, or the checks have not started yet), wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check), then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human, and run no other merge command. Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human the pull request is theirs to merge, and report wave-done once the pull request is open (**Under a conductor**, Stage 3). `prAutoMerge` `false`: arm nothing — tell the human the pull request is theirs to merge, then wait for the merge as in step 4. Under `merged` with no `prAutoMerge` key: once the pull request is open and before arming anything, ask the human whether to merge it automatically and whether to keep that for later runs (**Under a conductor**, as a `type: question`), and record the answer in a Decisions row decided by `human`; to keep it, print `agc init --pr-auto-merge=<true|false>` for the human to run — never change the config yourself; an answer for this run only is asked again at the next fan-out. Host list — `azure-devops`: open with `az repos pr create --source-branch integ/<feature> --target-branch <target> --title … --description …` (never `--squash`), adding `--auto-complete true` only where the rules above arm auto-merge; on a pull request already open, where those rules arm it after the question, use `az repos pr update --id <n> --auto-complete true`; either way it is set without waiting for checks, so the clean-status wait above is `github`-only; read the state with `az repos pr show --id <n> --query status --output tsv` (`completed` = merged; `abandoned` → stop and report) and the merge state with `--query mergeStatus` (`conflicts` takes step 4's `BEHIND` remedy). `unknown` or `none`, or the host's tool missing or not signed in → stop and ask the human to open and merge the pull request.";
// FROZEN: content/skill-integrator.md line count at this lane's base (e410, e473, e474, e430, e472, e491 pin it too).
const SOP_LINES = 269;

/** Lines of the `## <name>` section (heading included), up to the next `## ` heading. */
function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e496-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

test("S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause, the rest of the step is byte-identical to before, and the SOP keeps 269 lines", () => {
  // Frozen fixture sanity: the before line carries the wait clause exactly once, and not the limit.
  assert.equal(count(BEFORE_STEP3, WAIT_CLAUSE), 1, "fixture: the pre-change step 3 holds the wait clause once");
  assert.equal(count(BEFORE_STEP3, WAIT_LIMIT), 0, "fixture: the pre-change step 3 has no wait limit");
  const expected = BEFORE_STEP3.replace(WAIT_CLAUSE, WAIT_CLAUSE + WAIT_LIMIT);

  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const lines = sop.split("\n");
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first): step 3 now starts with sop.host-first; was "3. `gh pr create`".
  const step3 = section(lines, "Stage 6").filter((l) => l.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create`"));
  assert.equal(step3.length, 1, "## Stage 6 has exactly one step 3 (`gh pr create`) line");
  const line = step3[0];

  // The limit sits right after the wait clause, on the same line.
  assert.ok(line.includes(WAIT_CLAUSE + WAIT_LIMIT), "sop.wait-limit follows the wait clause immediately, on the same line");
  assert.equal(count(sop, WAIT_LIMIT), 1, "sop.wait-limit occurs exactly once in the SOP");
  assert.equal(count(sop, WAIT_CLAUSE), 1, "the wait clause still occurs exactly once in the SOP");
  // The rest of the step: removing the inserted text gives back the pre-change line byte for byte.
  assert.equal(line.replace(WAIT_LIMIT, ""), BEFORE_STEP3, "the rest of Stage 6 step 3 is byte-identical to before");
  assert.equal(line, expected, "Stage 6 step 3 equals the pre-change line with sop.wait-limit inserted after the wait clause");

  // In place: no line added or removed.
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (edit in place)`);

  // What an adopter's integrator receives carries the new step once.
  assert.equal(count(composedIntegrator(), expected), 1, "the composed integrator prompt carries the new step 3 once");
});
