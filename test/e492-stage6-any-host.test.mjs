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
// follow. Each served line is found by its section heading or its own text, never by a line number, and each test
// asserts the rule sentences it is about, so an unrelated edit to the SOP breaks none of them. Step 3 is read from the
// COMPOSED integrator prompt (what an adopter's integrator receives) and from the content file. S4 still pins
// const-15 line 15 against its frozen before-text (a constitution line, outside the integrator SOP).
// Every title starts with its scenario id.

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

// FROZEN: content/const-15-core-tail.md line 15 before this ticket (lane base 0b7febbf), byte for byte.
const BEFORE_CONST15 = "  - **Integrator-only grant**: only the `integrator` role may also run `git merge --no-ff`, `git merge --ff-only`, `git switch -c`, `git switch <existing-branch>` (never `--force` / `--discard-changes`), `git worktree remove` (never `--force`), `git branch -d` (never `-D`), `git update-ref -d <ref> <expected-sha>` (compare-and-delete), `gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), when `skill-integrator` says. Two namespaces sit beside it: `release-engineer` limited to `release/*` and the coordinator limited to `docs/*` each share `git switch -c`, `git switch main`, `git branch -d` (its own merged branches only), `gh pr create` and `gh pr merge --auto --merge`, when the owning SOP says; every other role stays on the base list.";
// The sentence after the integrator clause on const-15 line 15.
const TWO_NAMESPACES = "Two namespaces sit beside it:";
// E516 re-pin: E516's const.sw-namespace clause and the closing clause it replaced on line 15.
const E516_CLAUSE = "; `spec-workshop` shares the `docs/*` namespace on the same terms; every other role stays on the base list.";
const E516_WAS = "; every other role stays on the base list.";
// E615 re-pin (docs/tickets/E615.md change 7): the namespace sentence now opens "One namespace sits beside it: the
// coordinator, limited to `docs/*`, shares"; swap it back too, so this test still checks only what E492 changed.
const E615_HEAD = "One namespace sits beside it: the coordinator, limited to `docs/*`, shares";
const E615_WAS = "Two namespaces sit beside it: `release-engineer` limited to `release/*` and the coordinator limited to `docs/*` each share";
// E610 re-pin (docs/tickets/E610.md change 4): the namespace's shared commands name `git switch <target>` and the
// host-neutral pull-request commands (`agc pr-host`); swap them back too.
const E610_SHARED = "`git switch <target>`, `git branch -d` (its own merged branches only), and the commands that open a pull request and arm its auto-merge on the workspace's pull-request host (`agc pr-host`), when the owning SOP says";
const E610_WAS = "`git switch main`, `git branch -d` (its own merged branches only), `gh pr create` and `gh pr merge --auto --merge`, when the owning SOP says";
function swapE516Clause(line) {
  assert.equal(line.split(E516_CLAUSE).length - 1, 1, "line 15 carries E516's const.sw-namespace clause once");
  assert.equal(line.split(E615_HEAD).length - 1, 1, "line 15 carries E615's one-namespace opening once");
  assert.equal(line.split(E610_SHARED).length - 1, 1, "line 15 carries E610's host-neutral shared commands once");
  return line.replace(E516_CLAUSE, () => E516_WAS).replace(E615_HEAD, () => E615_WAS).replace(E610_SHARED, () => E610_WAS);
}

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

// The rules step 3 kept from before this ticket: the clean-status wait and the pr-open prohibition.
const CLEAN_STATUS_WAIT = "When GitHub refuses that command with *Pull request is in clean status*";
const PR_OPEN_RULE = "Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`";

/** const-15 line 15 (1-based) of the content file. */
const const15Line = () => fs.readFileSync(CONST_FILE, "utf8").split("\n")[14];

test("S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, and still holds the clean-status wait and the pr-open rule", () => {
  const composed = composedIntegrator();
  const sop = fs.readFileSync(SOP_FILE, "utf8");

  // Then: the four strings, each in its place and each once, on the composed line and on the content file's line.
  for (const [where, text] of [["composed prompt", composed], ["content file", sop]]) {
    const line = step3Of(text);
    assert.ok(line.startsWith("3. " + HOST_FIRST + "`gh pr create` with base "), `${where}: step 3 starts with sop.host-first, then the existing \`gh pr create\` text`);
    assert.ok(line.endsWith(" " + AUTO_MERGE + " " + HOSTS), `${where}: step 3 ends with sop.auto-merge then sop.hosts, one space before each`);
    assert.ok(!line.includes(MERGED_OLD), `${where}: the old merged clause (no prAutoMerge condition) is gone from step 3`);
    for (const [label, s] of [["sop.host-first", HOST_FIRST], ["sop.merged-armed", MERGED_ARMED], ["sop.auto-merge", AUTO_MERGE], ["sop.hosts", HOSTS]]) {
      assert.equal(count(line, s), 1, `${where}: ${label} occurs exactly once in step 3`);
      assert.equal(count(text, s), 1, `${where}: ${label} occurs exactly once in the whole text`);
    }
    // And: the rules step 3 kept from before this ticket are still on it.
    assert.equal(count(line, CLEAN_STATUS_WAIT), 1, `${where}: step 3 still holds the clean-status wait`);
    assert.equal(count(line, PR_OPEN_RULE), 1, `${where}: step 3 still holds the pr-open rule`);
  }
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

test("S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each in place of the text it replaced", () => {
  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const lines = sop.split("\n");

  // Each line is found by its section heading and its own opening text; sop.watch-host and sop.grant sit right after
  // the text they follow, sop.armed-trigger and sop.overview replace the old text.
  const launcher = only(section(lines, "Stage 3"), "**Render**: ", "Stage 3 launcher paragraph");
  assert.equal(count(launcher, WATCH_ANCHOR + WATCH_HOST), 1, "the launcher paragraph holds sop.watch-host once, right after the watch parenthesis");

  const gitops = only(section(lines, "Git operations"), "Constitution §6 is the authority", "Git operations paragraph");
  assert.equal(count(gitops, GRANT_ANCHOR + SOP_GRANT), 1, "the Git operations paragraph holds sop.grant once, right after the gh pr merge grant");

  const step4 = only(section(lines, "Stage 6"), "4. ", "Stage 6 step 4");
  assert.equal(count(step4, ARMED_TRIGGER), 1, "step 4 holds sop.armed-trigger once");
  assert.ok(!step4.includes(ARMED_OLD), "step 4 no longer holds the old armed-trigger text");

  const overview = only(section(lines, "Work overview"), "| 6. ", "Work overview row 6");
  assert.equal(count(overview, OVERVIEW_NEW), 1, "the Work overview row 6 holds sop.overview once");
  assert.ok(!overview.includes(OVERVIEW_OLD), "the Work overview row 6 no longer holds the old text");

  // What an adopter's integrator receives carries each new string once.
  const composed = composedIntegrator();
  for (const [label, s] of [["sop.watch-host", WATCH_ANCHOR + WATCH_HOST], ["sop.grant", GRANT_ANCHOR + SOP_GRANT], ["sop.armed-trigger", ARMED_TRIGGER], ["sop.overview", OVERVIEW_NEW]]) {
    assert.equal(count(composed, s), 1, `${label} occurs exactly once in the composed integrator prompt`);
  }
});

test("S4: const-15 line 15 holds const.grant as its integrator clause and the two-namespace sentence is byte-identical to before", () => {
  // E516 re-pin: E516 later replaced the sentence's closing clause with its const.sw-namespace clause; swap it back so
  // this test still checks only what E492 changed against the frozen BEFORE_CONST15.
  const line = swapE516Clause(const15Line());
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
  const grant = swapE516Clause(const15Line());
  const integratorClause = grant.slice(0, grant.indexOf(TWO_NAMESPACES));
  assert.ok(integratorClause.includes("**Integrator-only grant**"), "line 15 is the integrator-only grant");
  for (const cmd of [GH_ARM, AZ_ARM]) {
    assert.ok(integratorClause.includes(cmd), `the integrator grant names ${cmd}`);
  }
});
