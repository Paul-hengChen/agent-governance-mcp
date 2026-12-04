// Coded by @qa-engineer
// Tests (T-E492-01) for docs/tickets/E492.md S1, S2, S3, S4 and S7 (specs/e486-e492-stage6-any-host.md, Copy / Strings
// sop.host-first, sop.merged-armed, sop.auto-merge, sop.hosts, sop.watch-host, sop.armed-trigger, sop.overview,
// sop.grant, const.grant). S5 is the full suite (command npm test) with the re-pinned literals, goldens and caps; S6
// is device-or-person.
// WHY: Stage 6 of the integrator SOP opened, armed and watched the wave's pull request only with `gh`, and the
// constitution granted the integrator only the two `gh pr` commands, so on any other host the integrator could do
// none of it. Stage 6 also armed auto-merge on every `merged` wave, although some repositories have a person review
// and merge each pull request. Step 3 now starts from `agc pr-host`, arms auto-merge only with `prAutoMerge` `true` or
// the human's yes, and lists the `azure-devops` commands; the watch, step 4, the Work overview row and both grants
// follow. Every edit stays on its line: the SOP keeps its line count (other tests pin rows and the count), and the
// rest of each edited line is byte-identical to before (frozen below from the lane base 0b7febbf, the E497 tree).
// Step 3 is read from the COMPOSED integrator prompt (what an adopter's integrator receives); byte-identity of the
// other lines and the line count are read from the content files. Every title starts with its scenario id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const CONST_FILE = path.join(ROOT, "content", "const-15-core-tail.md");
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

// FROZEN: Copy / Strings of docs/tickets/E492.md, verbatim.
// sop.host-first: follows "3. " at the head of step 3; ends with one space.
const HOST_FIRST = "Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. ";
// sop.merged-armed and the text it replaces in step 3.
const MERGED_OLD = "Under `waveDoneAt` `merged` (`.current/.config.json`; the default), then";
const MERGED_ARMED = "Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then";
// sop.auto-merge: appended to step 3 after one space.
const AUTO_MERGE = "`prAutoMerge` `false`: arm nothing — tell the human the pull request is theirs to merge, then wait for the merge as in step 4. Under `merged` with no `prAutoMerge` key: once the pull request is open and before arming anything, ask the human whether to merge it automatically and whether to keep that for later runs (**Under a conductor**, as a `type: question`), and record the answer in a Decisions row decided by `human`; to keep it, print `agc init --pr-auto-merge=<true|false>` for the human to run — never change the config yourself; an answer for this run only is asked again at the next fan-out.";
// sop.hosts: appended after sop.auto-merge, after one space.
const HOSTS = "Host list — `azure-devops`: open with `az repos pr create --source-branch integ/<feature> --target-branch <target> --title … --description …` (never `--squash`), adding `--auto-complete true` only where the rules above arm auto-merge; on a pull request already open, where those rules arm it after the question, use `az repos pr update --id <n> --auto-complete true`; either way it is set without waiting for checks, so the clean-status wait above is `github`-only; read the state with `az repos pr show --id <n> --query status --output tsv` (`completed` = merged; `abandoned` → stop and report) and the merge state with `--query mergeStatus` (`conflicts` takes step 4's `BEHIND` remedy). `unknown` or `none`, or the host's tool missing or not signed in → stop and ask the human to open and merge the pull request.";
// sop.watch-host (starts with one space) and the launcher-paragraph text it follows.
const WATCH_ANCHOR = "watch that pull request (`gh pr view <number> --json state`)";
const WATCH_HOST = " — on another host, the state command in Stage 6 step 3's host list";
// sop.armed-trigger and the step 4 text it replaces.
const ARMED_OLD = "because auto-merge is already armed, the push IS the merge trigger";
const ARMED_TRIGGER = "when auto-merge is armed, the push IS the merge trigger";
// sop.overview: "auto-merge" in the Work overview row for Stage 6 becomes this text.
const OVERVIEW_OLD = "open the pull request, auto-merge, wait for the merge";
const OVERVIEW_NEW = "open the pull request, auto-merge when the repository allows it, wait for the merge";
// sop.grant and the Git operations text it follows.
const GRANT_ANCHOR = "`gh pr merge --auto --merge` (6-3; never `--squash` / `--rebase` / `--admin`)";
const SOP_GRANT = ", `az repos pr create` (6-3; never `--squash`), `az repos pr update --id <n> --auto-complete true` (6-3) and `az repos pr show` (6-3, 6-4)";
// const.grant and the const-15 line 15 clause it replaces.
const CONST_OLD = "`gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), when `skill-integrator` says.";
const CONST_GRANT = "`gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), `az repos pr create` (never `--squash`), `az repos pr update --id <n> --auto-complete true` and `az repos pr show`, when `skill-integrator` says.";

// FROZEN: content/skill-integrator.md lines before this ticket (lane base 0b7febbf), byte for byte.
// Work overview row for Stage 6 (line 30).
const BEFORE_OVERVIEW6 = "| 6. Bookkeeping, main, teardown | Allocate and queue new tickets, done-marks, roll-up; `agc feature finish <lane> --shipped --base integ/<feature>` per lane on the integration branch; push it, open the pull request, auto-merge, wait for the merge; pull the target branch, prune; final report — releasing is the human's call |";
// Stage 3 launcher paragraph (line 107).
const BEFORE_LAUNCHER = "**Render**: `node <agc install>/scripts/fanout.mjs render <manifest> <lane> --summary … --reading … --mailbox-root <lanes-root>/_mailbox --base <sha>`<!-- origin:start --> (E177a)<!-- origin:end -->. The dispatch-prompt template is the single copy inside that tool (`PROMPT_TEMPLATE_3B`); do not write prompts by hand and do not keep a second copy. Shared rules live in two layers only — agc's generic `docs/lane-protocol.md` and, when `laneProtocolAddendum` is set in `.current/.config.json`, the repo addendum it names (`render` points the lane at both); the prompt carries lane-specific fields only. **Lane launcher**: when the manifest has the `波次` column and checks 1–3 hold, run `node <agc install>/scripts/lane-launch.mjs <manifest>` as a background process instead of handing out prompts: it starts each batch lane of the current wave in its own terminal window with `render --batch`'s output, at most `laneLaunchLimit` (a `.current/.config.json` key) open at once, lists every lane it leaves unstarted with the reason, and polls until each started lane has sent its final report (a lane report, or the report after a batch stop) or is paused. Re-run it after each `波次`'s pull request has merged and local `<target>` is pulled (Stage 6 step 5), to start the next `波次`. **Under a conductor** — `agc-conductor.json` in the directory `git rev-parse --git-common-dir` prints exists, its `step` is not `done`, and it names this manifest or, for the first wave, the discussion record of your `fan-out` line; its mailbox is the folder `agc-conductor/` beside that file — the conductor opens you with `fan-out <record>` (first wave) or `接手 <manifest>，開始第 <n> 波次` (after *Take-over* passes, run Stage 3 checks 1–3, then start wave `<n>` with the launcher), and you carry the wave through Stage 6 in this session (no `fan-in` line comes). At the moment `waveDoneAt` (`.current/.config.json`) names — the wave's pull request merged (`merged`, the default: after Stage 6 step 6) or opened (`pr-open`: after Stage 6 step 3) — report wave-done to the conductor's mailbox: one `type: report` sent with `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type report --re \"wave-done <n>\" --body …` in the session-report format of agc's generic `docs/lane-protocol.md` §5, its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>`; it replaces the re-run above and Stage 6 step 7's (the next integrator starts the next `波次`). Then watch `<mailbox>/to-integrator.md`: a reply names an unmet fact — fix it and report again; the conductor closes this session once every fact holds. Under `pr-open`, when your launcher run lists lanes waiting on the earlier wave's pull request, watch that pull request (`gh pr view <number> --json state`); when it merges, run Stage 6 steps 5–6 for it and re-run the launcher — your own wave is not done until those waiting lanes finish. Without a conductor, a wave it refuses stays hand-started: render and hand out the prompts as above. Under a conductor, a refusal stops you: send its reasons and their fixes to the conductor's mailbox as one `type: question`, change no wave the human approved, never propose or start hand-started lanes, and re-run the launcher once the human answers; hand-start a wave only when the human says so in this session, with a Decisions row decided by `human`.";
// Stage 6 step 3 (line 211).
const BEFORE_STEP3 = "3. `gh pr create` with base `<target>`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links. Under `waveDoneAt` `merged` (`.current/.config.json`; the default), then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green. When GitHub refuses that command with *Pull request is in clean status* (the base branch requires no check, or the checks have not started yet), wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check) (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command), then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human, and run no other merge command. Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human the pull request is theirs to merge, and report wave-done once the pull request is open (**Under a conductor**, Stage 3).";
// Stage 6 step 4 (line 212).
const BEFORE_STEP4 = "4. Wait for the merge: poll `gh pr view <n> --json state,mergeCommit` until `state` is `MERGED`, or `git fetch` until `origin/<target>` contains the pull request head. This wait is the wave's CI check — a red sha cannot reach `<target>` under the branch ruleset, so nothing lands unverified. A red required check means stop and report; the fix is a commit on the integration branch by the owning lane, never a new ticket and never by hand on `<target>` (no single owner → report to the human). A `BEHIND` merge state (`gh pr view <n> --json mergeStateStatus`; `<target>` moved after the pull request opened and the branch-up-to-date rule holds it) is your own remedy, not a stop: first bring local `<target>` up to date — `git switch <target>`, `git -c pull.rebase=false pull --ff-only`, `git switch integ/<feature>` (or `git fetch` and merge `origin/<target>` instead) — then `git merge --no-ff <target>` into `integ/<feature>` (inside the grant), `node <agc install>/scripts/merge-invariants.mjs`, then a push of the integration branch and the repo's CI check on `<HEAD>` (the local full suite only under the *CI fallback*, 5a) — the pull request picks up the new head and auto-merge proceeds once the checks are green. A conflict in that merge is resolved hunk by hunk under 5b-4 and, when substantive, 5b-5, like any other — and because auto-merge is already armed, the push IS the merge trigger: when the resolution is substantive, push only after the 5b-5 code-reviewer verdict is APPROVED and its evidence file is committed on the integration branch; CHANGES_REQUESTED → stop and report.";
// Git operations paragraph (line 231).
const BEFORE_GITOPS = "Constitution §6 is the authority: the base list for all roles, plus the integrator-only grant. `git fetch` (5b-1) and `git -c pull.rebase=false pull --ff-only` on `<target>` (5b-1, 6-5) are on the base list — the `-c pull.rebase=false` override is there because a user-level `pull.rebase` setting otherwise makes `pull --ff-only` refuse while `.current/` has uncommitted files; `<target>` itself is never pushed — it moves only by pull request merge. When each granted operation is used: `switch -c` (5b-2), `merge --no-ff` (5b-3; also `merge --no-ff <target>` into the integration branch for a `BEHIND` pull request, 6-4; and the base-fix merge `merge --no-ff origin/<target>` run in a lane worktree, Stage 4 *Mid-wave base fix*), `switch <target>` (never `--force` / `--discard-changes`) followed by `pull --ff-only` (6-5), `gh pr create` and `gh pr merge --auto --merge` (6-3; never `--squash` / `--rebase` / `--admin`), `worktree remove` (never `--force`) and `branch -d` (never `-D`) only for teardown the tool does not already do (6-6), `update-ref -d <ref> <expected-sha>` only to compare-and-delete a stray ref you verified points at `<expected-sha>` — never to get past a refusal. Any git operation hits a wall → stop and report branch, sha and the trigger.";
// FROZEN: content/const-15-core-tail.md line 15 before this ticket (lane base 0b7febbf), byte for byte.
const BEFORE_CONST15 = "  - **Integrator-only grant**: only the `integrator` role may also run `git merge --no-ff`, `git merge --ff-only`, `git switch -c`, `git switch <existing-branch>` (never `--force` / `--discard-changes`), `git worktree remove` (never `--force`), `git branch -d` (never `-D`), `git update-ref -d <ref> <expected-sha>` (compare-and-delete), `gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), when `skill-integrator` says. Two namespaces sit beside it: `release-engineer` limited to `release/*` and the coordinator limited to `docs/*` each share `git switch -c`, `git switch main`, `git branch -d` (its own merged branches only), `gh pr create` and `gh pr merge --auto --merge`, when the owning SOP says; every other role stays on the base list.";
// FROZEN: content/skill-integrator.md line count (e410, e473, e474, e430, e472, e491, e496 pin it too).
const SOP_LINES = 269;
// The sentence after the integrator clause on const-15 line 15.
const TWO_NAMESPACES = "Two namespaces sit beside it:";

/** Lines of the `## <name>` section (heading included), up to the next `## ` heading. */
function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The one line of `lines` starting with `prefix`. */
function only(lines, prefix, label) {
  const hits = lines.filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `exactly one ${label} line`);
  return hits[0];
}

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e492-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

/** Stage 6 step 3 of `text`: the one `## Stage 6` line starting with "3. " (whatever follows the number). */
const step3Of = (text) => only(section(text.split("\n"), "Stage 6"), "3. ", "Stage 6 step 3");

/** Step 3 as this ticket's Copy places it: the pre-change line with only the four step-3 strings applied. */
function expectedStep3() {
  assert.ok(BEFORE_STEP3.startsWith("3. `gh pr create` with base "), "fixture: the pre-change step 3 starts with `gh pr create`");
  assert.equal(count(BEFORE_STEP3, MERGED_OLD), 1, "fixture: the pre-change step 3 holds the replaced merged clause once");
  return ("3. " + HOST_FIRST + BEFORE_STEP3.slice(3)).replace(MERGED_OLD, () => MERGED_ARMED) + " " + AUTO_MERGE + " " + HOSTS;
}

/** const-15 line 15 (1-based) of the content file. */
const const15Line = () => fs.readFileSync(CONST_FILE, "utf8").split("\n")[14];

test("S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, the rest is byte-identical to before, and the SOP keeps 269 lines", () => {
  const expected = expectedStep3();
  const composed = composedIntegrator();
  const line = step3Of(composed);

  // Then: the four strings, each in its place and each once.
  assert.ok(line.startsWith("3. " + HOST_FIRST + "`gh pr create` with base "), "step 3 starts with sop.host-first, then the existing `gh pr create` text");
  assert.ok(line.endsWith(" " + AUTO_MERGE + " " + HOSTS), "step 3 ends with sop.auto-merge then sop.hosts, one space before each");
  assert.ok(!line.includes(MERGED_OLD), "the old merged clause (no prAutoMerge condition) is gone from step 3");
  for (const [label, s] of [["sop.host-first", HOST_FIRST], ["sop.merged-armed", MERGED_ARMED], ["sop.auto-merge", AUTO_MERGE], ["sop.hosts", HOSTS]]) {
    assert.equal(count(line, s), 1, `${label} occurs exactly once in step 3`);
    assert.equal(count(composed, s), 1, `${label} occurs exactly once in the composed integrator prompt`);
  }

  // And: everything else, including the clean-status wait, is byte-identical to before.
  assert.equal(line, expected, "step 3 equals the pre-change line with only sop.host-first, sop.merged-armed, sop.auto-merge and sop.hosts applied");
  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const lines = sop.split("\n");
  assert.equal(step3Of(sop), expected, "the content file's step 3 is the same line");
  assert.equal(lines.length - (sop.endsWith("\n") ? 1 : 0), SOP_LINES, `the SOP stays ${SOP_LINES} lines (every edit on its own line)`);
});

test("S2: no gh pr merge --auto and no --auto-complete is named as a command to run under pr-open or prAutoMerge false, and sop.hosts adds --auto-complete true only by reference to the rules that arm auto-merge", () => {
  const line = step3Of(composedIntegrator());
  const iPrOpen = line.indexOf("Under `waveDoneAt` `pr-open`");
  const iFalse = line.indexOf(AUTO_MERGE);
  const iHosts = line.indexOf(HOSTS);
  assert.ok(iPrOpen >= 0, "step 3 has the pr-open sentence");
  assert.ok(iFalse > iPrOpen, "sop.auto-merge follows the pr-open sentence in step 3");
  assert.ok(iHosts > iFalse, "sop.hosts follows sop.auto-merge in step 3");

  // The pr-open sentence: from its opening words to sop.auto-merge. Its only mention of an auto-merge command is the
  // prohibition itself; with that taken out, nothing names `gh pr merge --auto` or `--auto-complete`.
  const prOpen = line.slice(iPrOpen, iFalse);
  const NEGATION = "do not run `gh pr merge --auto`";
  assert.equal(count(prOpen, NEGATION), 1, "the pr-open sentence forbids gh pr merge --auto");
  const prOpenRest = prOpen.replace(NEGATION, "");
  assert.ok(!prOpenRest.includes("gh pr merge"), "the pr-open sentence names no gh pr merge command to run");
  assert.ok(!prOpen.includes("--auto-complete"), "the pr-open sentence names no --auto-complete");

  // The prAutoMerge false sentence: the first sentence of sop.auto-merge.
  const falseEnd = line.indexOf("as in step 4.", iFalse);
  assert.ok(falseEnd > iFalse, "the prAutoMerge false sentence ends with 'as in step 4.'");
  const falseSentence = line.slice(iFalse, falseEnd + "as in step 4.".length);
  assert.ok(falseSentence.startsWith("`prAutoMerge` `false`: arm nothing"), "prAutoMerge false arms nothing");
  assert.ok(!falseSentence.includes("gh pr merge"), "the prAutoMerge false sentence names no gh pr merge command");
  assert.ok(!falseSentence.includes("--auto-complete"), "the prAutoMerge false sentence names no --auto-complete");
  // Nothing between the pr-open sentence and the host list names an auto-merge command either.
  const autoMerge = line.slice(iFalse, iHosts);
  assert.ok(!autoMerge.includes("gh pr merge") && !autoMerge.includes("--auto-complete"), "sop.auto-merge names no auto-merge command");

  // sop.hosts: every clause naming --auto-complete ties it to the rules that arm auto-merge.
  const hosts = line.slice(iHosts);
  const clauses = hosts.split(";").filter((c) => c.includes("--auto-complete"));
  assert.equal(clauses.length, 2, "sop.hosts names --auto-complete in two clauses (open, and arm an open pull request)");
  assert.ok(clauses[0].includes("adding `--auto-complete true` only where the rules above arm auto-merge"), "opening adds --auto-complete true only where the rules above arm auto-merge");
  assert.ok(clauses[1].includes("where those rules arm it after the question, use `az repos pr update --id <n> --auto-complete true`"), "arming an open pull request is tied to those rules");
  assert.equal(count(hosts, "--auto-complete"), 2, "sop.hosts names --auto-complete nowhere else");
});

test("S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each line otherwise byte-identical to before", () => {
  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const lines = sop.split("\n");

  const launcher = only(section(lines, "Stage 3"), "**Render**: ", "Stage 3 launcher paragraph");
  assert.equal(count(BEFORE_LAUNCHER, WATCH_ANCHOR), 1, "fixture: the pre-change launcher paragraph holds the watch once");
  assert.equal(launcher, BEFORE_LAUNCHER.replace(WATCH_ANCHOR, () => WATCH_ANCHOR + WATCH_HOST), "the launcher paragraph is the old line with sop.watch-host right after the watch parenthesis");

  const gitops = only(section(lines, "Git operations"), "Constitution §6 is the authority", "Git operations paragraph");
  assert.equal(count(BEFORE_GITOPS, GRANT_ANCHOR), 1, "fixture: the pre-change Git operations paragraph holds the gh pr merge grant once");
  assert.equal(gitops, BEFORE_GITOPS.replace(GRANT_ANCHOR, () => GRANT_ANCHOR + SOP_GRANT), "the Git operations paragraph is the old line with sop.grant right after the gh pr merge grant");

  const step4 = only(section(lines, "Stage 6"), "4. ", "Stage 6 step 4");
  assert.equal(count(BEFORE_STEP4, ARMED_OLD), 1, "fixture: the pre-change step 4 holds the old armed-trigger text once");
  assert.equal(step4, BEFORE_STEP4.replace(ARMED_OLD, () => ARMED_TRIGGER), "step 4 is the old line with sop.armed-trigger in place");

  const overview = only(section(lines, "Work overview"), "| 6. ", "Work overview row 6");
  assert.equal(count(BEFORE_OVERVIEW6, OVERVIEW_OLD), 1, "fixture: the pre-change Work overview row holds the old text once");
  assert.equal(overview, BEFORE_OVERVIEW6.replace(OVERVIEW_OLD, () => OVERVIEW_NEW), "the Work overview row is the old row with sop.overview in place");

  // What an adopter's integrator receives carries each new string once.
  const composed = composedIntegrator();
  for (const [label, s] of [["sop.watch-host", WATCH_ANCHOR + WATCH_HOST], ["sop.grant", GRANT_ANCHOR + SOP_GRANT], ["sop.armed-trigger", ARMED_TRIGGER], ["sop.overview", OVERVIEW_NEW]]) {
    assert.equal(count(composed, s), 1, `${label} occurs exactly once in the composed integrator prompt`);
  }
});

test("S4: const-15 line 15 holds const.grant as its integrator clause and the two-namespace sentence is byte-identical to before", () => {
  const line = const15Line();
  assert.equal(count(BEFORE_CONST15, CONST_OLD), 1, "fixture: the pre-change line 15 holds the old integrator clause once");
  assert.equal(count(line, CONST_GRANT), 1, "line 15 holds const.grant once");
  assert.ok(line.indexOf(CONST_GRANT) < line.indexOf(TWO_NAMESPACES), "const.grant ends the integrator clause, before the two-namespace sentence");
  assert.equal(line.slice(line.indexOf(TWO_NAMESPACES)), BEFORE_CONST15.slice(BEFORE_CONST15.indexOf(TWO_NAMESPACES)), "the two-namespace sentence is byte-identical to before");
  assert.equal(line, BEFORE_CONST15.replace(CONST_OLD, () => CONST_GRANT), "line 15 is the old line with only the integrator clause replaced by const.grant");
  // What an adopter's integrator receives carries the new grant once.
  assert.equal(count(composedIntegrator(), CONST_GRANT), 1, "the composed integrator prompt carries const.grant once");
});

test("S7: the command each host uses to arm auto-merge on an open pull request is gh pr merge --auto --merge for github and az repos pr update --auto-complete true for azure-devops, and the integrator grant names each", () => {
  const line = step3Of(composedIntegrator());
  const GH_ARM = "`gh pr merge --auto --merge`";
  const AZ_ARM = "`az repos pr update --id <n> --auto-complete true`";

  // github: step 3 arms the open pull request with gh pr merge --auto --merge ("on that pull request").
  assert.ok(line.includes(MERGED_ARMED + ", on that pull request, " + GH_ARM), "github arms the open pull request with gh pr merge --auto --merge, under the arming rule");
  // azure-devops: the host list arms an already-open pull request with az repos pr update.
  const iHosts = line.indexOf(HOSTS);
  assert.ok(iHosts >= 0, "step 3 carries the host list");
  const hosts = line.slice(iHosts);
  assert.ok(hosts.startsWith("Host list — `azure-devops`:"), "the host list is for azure-devops");
  assert.ok(hosts.includes("on a pull request already open, where those rules arm it after the question, use " + AZ_ARM), "azure-devops arms an open pull request with az repos pr update --auto-complete true");

  // Each is named in the constitution's integrator grant (the clause before the two-namespace sentence).
  const grant = const15Line();
  const integratorClause = grant.slice(0, grant.indexOf(TWO_NAMESPACES));
  assert.ok(integratorClause.includes("**Integrator-only grant**"), "line 15 is the integrator-only grant");
  for (const cmd of [GH_ARM, AZ_ARM]) {
    assert.ok(integratorClause.includes(cmd), `the integrator grant names ${cmd}`);
  }
});
