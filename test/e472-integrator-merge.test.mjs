// Coded by @qa-engineer
// Tests (T-E472-01) for docs/tickets/E472.md S1, S2 (specs/e472-integrator-merge.md, Copy / Strings
// sop.s6-step3.old and sop.s6-step3.new).
// WHY: the integrator's Stage 6 step 3 always ran `gh pr merge --auto --merge`. GitHub refuses that with
// "Pull request is in clean status" when the base branch requires no check or the checks have not started, and
// the integrator may run no other merge command, so the wave stopped. The rule now (a) under `waveDoneAt`
// `pr-open` hands the merge to the human instead of arming auto-merge, and reports wave-done once the pull
// request is open; (b) on a clean-status refusal waits for the checks to start and retries the same command
// once, and on a second refusal stops and tells the human — never a different merge command (the integrator's
// merge grant is auto-merge only).
// The scenarios are read from the COMPOSED integrator prompt (what an adopter's integrator actually receives),
// not only the raw content file. The edit is in place on one line: the SOP keeps its line count (other tests pin
// rows and the count) and the served line carries no bare ticket id. Every title starts with its scenario id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

// FROZEN: Copy / Strings of specs/e472-integrator-merge.md, verbatim.
// sop.s6-step3.old — the step 3 line as served before this ticket (removed).
const OLD_STEP3 =
  "3. `gh pr create` with base `main`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links; then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green.";
// sop.s6-step3.new — the replacement line.
// Re-pinned by E491 (specs/e486-e491-target-branch.md sop.target-rule): the pull request's base is `<target>`; was "base `main`".
// Re-pinned by E496 (specs/e486-e496-checks-wait.md sop.wait-limit): the wait clause is followed by the 10-minute limit; was the same line without it.
// Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first, sop.merged-armed, sop.auto-merge, sop.hosts): step 3 starts with `agc pr-host`, arms auto-merge only with `prAutoMerge` `true` or the human's yes, and ends with the no-key question and the host list; was the same line without them.
const NEW_STEP3 =
  "3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links. Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green. When GitHub refuses that command with *Pull request is in clean status* (the base branch requires no check, or the checks have not started yet), wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check) (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command), then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human, and run no other merge command. Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human the pull request is theirs to merge, and report wave-done once the pull request is open (**Under a conductor**, Stage 3). `prAutoMerge` `false`: arm nothing — tell the human the pull request is theirs to merge, then wait for the merge as in step 4. Under `merged` with no `prAutoMerge` key: once the pull request is open and before arming anything, ask the human whether to merge it automatically and whether to keep that for later runs (**Under a conductor**, as a `type: question`), and record the answer in a Decisions row decided by `human`; to keep it, print `agc init --pr-auto-merge=<true|false>` for the human to run — never change the config yourself; an answer for this run only is asked again at the next fan-out. Host list — `azure-devops`: open with `az repos pr create --source-branch integ/<feature> --target-branch <target> --title … --description …` (never `--squash`), adding `--auto-complete true` only where the rules above arm auto-merge; on a pull request already open, where those rules arm it after the question, use `az repos pr update --id <n> --auto-complete true`; either way it is set without waiting for checks, so the clean-status wait above is `github`-only; read the state with `az repos pr show --id <n> --query status --output tsv` (`completed` = merged; `abandoned` → stop and report) and the merge state with `--query mergeStatus` (`conflicts` takes step 4's `BEHIND` remedy). `unknown` or `none`, or the host's tool missing or not signed in → stop and ask the human to open and merge the pull request.";
// FROZEN: content/skill-integrator.md line count at this lane's base (test/e466-integrator-sop.test.mjs pins it too).
const SOP_LINES = 269;

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e472-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

/** Lines of the `## <name>` section (heading included), up to the next `## ` heading. */
function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The single Stage 6 step 3 line of the composed prompt. */
function step3Line(text) {
  const stage6 = section(text.split("\n"), "Stage 6");
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first): step 3 now starts with sop.host-first; was "3. `gh pr create`".
  const hits = stage6.filter((l) => l.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create`"));
  assert.equal(hits.length, 1, "Stage 6 has exactly one step 3 (`gh pr create` …) line");
  return hits[0];
}

test("S1: under waveDoneAt pr-open the composed integrator prompt opens the pull request, runs no gh pr merge --auto, hands the merge to the human, and reports wave-done once the pull request is open", () => {
  const text = composedIntegrator();
  const line = step3Line(text);

  // The served step 3 is the cut's line, byte-exact, once in the whole composed prompt.
  assert.equal(line, NEW_STEP3, "Stage 6 step 3 equals sop.s6-step3.new byte-exact");
  assert.equal(count(text, NEW_STEP3), 1, "sop.s6-step3.new occurs exactly once in the composed prompt");

  // Then: open the pull request (unchanged head of the line).
  // Re-pinned by E491 (specs/e486-e491-target-branch.md sop.target-rule): was "base `main`".
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first): sop.host-first sits after "3. "; was "3. `gh pr create` with base …".
  assert.ok(line.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`"), "opens the pull request");
  // Auto-merge is armed only under `merged`, never unconditionally.
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.merged-armed): "(…; the default), then" became "(…; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then".
  assert.ok(line.includes("Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then, on that pull request, `gh pr merge --auto --merge`"), "auto-merge is scoped to waveDoneAt merged (the default)");
  assert.ok(!line.includes("internal links; then, on that pull request, `gh pr merge --auto --merge`"), "auto-merge no longer follows gh pr create unconditionally");
  // Under pr-open: no auto-merge, the human merges, wave-done once open.
  const prOpen = line.slice(line.indexOf("Under `waveDoneAt` `pr-open`"));
  assert.ok(line.includes("Under `waveDoneAt` `pr-open`"), "a pr-open branch exists");
  assert.ok(prOpen.includes("do not run `gh pr merge --auto`"), "pr-open: do not run gh pr merge --auto");
  assert.ok(prOpen.includes("tell the human the pull request is theirs to merge"), "pr-open: the human merges");
  assert.ok(prOpen.includes("report wave-done once the pull request is open"), "pr-open: wave-done once the pull request is open");
  assert.ok(!/gh pr merge --auto --merge/.test(prOpen), "the pr-open branch names no auto-merge command to run");
});

test("S2: a 'Pull request is in clean status' refusal of gh pr merge --auto --merge is retried once after the checks start; a second refusal stops and tells the human with no other merge command", () => {
  const line = step3Line(composedIntegrator());

  assert.equal(line, NEW_STEP3, "Stage 6 step 3 equals sop.s6-step3.new byte-exact");

  const at = line.indexOf("When GitHub refuses that command with *Pull request is in clean status*");
  assert.ok(at >= 0, "the clean-status refusal is named");
  // The retry rule sits after the auto-merge command it retries and before the pr-open branch.
  assert.ok(at > line.indexOf("`gh pr merge --auto --merge`"), "the refusal rule follows the auto-merge command");
  assert.ok(at < line.indexOf("Under `waveDoneAt` `pr-open`"), "the refusal rule belongs to the merged branch, before pr-open");
  const rule = line.slice(at, line.indexOf("Under `waveDoneAt` `pr-open`"));

  assert.ok(rule.includes("(the base branch requires no check, or the checks have not started yet)"), "both causes of the refusal are named");
  assert.ok(rule.includes("wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check)"), "wait until the checks have started, with an observable test");
  assert.ok(rule.includes("then run the same `gh pr merge --auto --merge` once more"), "retry the same command exactly once");
  assert.ok(rule.includes("refused again → stop and tell the human, and run no other merge command"), "a second refusal stops and tells the human");
  // No other merge command anywhere in the rule.
  assert.equal(count(rule, "gh pr merge"), 1, "the rule names exactly one merge command (the same one)");
  for (const flag of ["--squash", "--rebase", "--admin"]) {
    assert.ok(!rule.includes(flag), `the retry rule never offers ${flag}`);
  }
});

test("S1, S2 in-place: content/skill-integrator.md replaces the old step 3 on the same line, keeps 269 lines, and the new line carries no bare ticket id", () => {
  const sop = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf-8");
  const lines = sop.split("\n");

  assert.equal(count(sop, OLD_STEP3), 0, "sop.s6-step3.old is gone from the content file");
  assert.equal(count(sop, NEW_STEP3), 1, "sop.s6-step3.new occurs exactly once in the content file");
  assert.equal(lines.filter((l) => l === NEW_STEP3).length, 1, "sop.s6-step3.new is a whole line on its own");
  assert.ok(section(lines, "Stage 6").includes(NEW_STEP3), "the new line sits in ## Stage 6");
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (no line added or removed)`);

  const composed = composedIntegrator();
  assert.equal(count(composed, OLD_STEP3), 0, "sop.s6-step3.old is gone from the composed prompt");

  // Served text ships to every adopter: no bare ticket id on the new line.
  assert.ok(!BARE_TICKET_RE.test(NEW_STEP3), "no bare ticket id in sop.s6-step3.new");
});
