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

const OLD_STEP3 =
  "3. `gh pr create` with base `main`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links; then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green.";
const NEW_STEP3 =
  "3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links. Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green. When GitHub refuses that command with *Pull request is in clean status* (the base branch requires no check, or the checks have not started yet), wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check) (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command), then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human, and run no other merge command. Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human the pull request is theirs to merge, with a merge commit, never a squash or a rebase (`handoff --check` knows a merged wave only by its commits), and report wave-done once the pull request is open (**Under a conductor**, Stage 3). `prAutoMerge` `false`: arm nothing — tell the human the pull request is theirs to merge, with a merge commit as above, then wait for the merge as in step 4. Under `merged` with no `prAutoMerge` key: once the pull request is open and before arming anything, ask the human whether to merge it automatically and whether to keep that for later runs (**Under a conductor**, as a `type: question`), and record the answer in a Decisions row decided by `人類`; to keep it, print `agc init --pr-auto-merge=<true|false>` for the human to run — never change the config yourself; an answer for this run only is asked again at the next fan-out. Host list — `azure-devops`: open with `az repos pr create --source-branch integ/<feature> --target-branch <target> --title … --description …` (never `--squash`), adding `--auto-complete true` only where the rules above arm auto-merge; on a pull request already open, where those rules arm it after the question, use `az repos pr update --id <n> --auto-complete true`; either way it is set without waiting for checks, so the clean-status wait above is `github`-only; read the state with `az repos pr show --id <n> --query status --output tsv` (`completed` = merged; `abandoned` → stop and report) and the merge state with `--query mergeStatus` (`conflicts` takes step 4's `BEHIND` remedy). `unknown` or `none`, or the host's tool missing or not signed in → stop and ask the human to open the pull request and to merge it, with a merge commit as above.";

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

function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

function step3Line(text) {
  const stage6 = section(text.split("\n"), "Stage 6");
  const hits = stage6.filter((l) => l.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create`"));
  assert.equal(hits.length, 1, "Stage 6 has exactly one step 3 (`gh pr create` …) line");
  return hits[0];
}

test("S1: under waveDoneAt pr-open the composed integrator prompt opens the pull request, runs no gh pr merge --auto, hands the merge to the human, and reports wave-done once the pull request is open", () => {
  const text = composedIntegrator();
  const line = step3Line(text);

  assert.equal(line, NEW_STEP3, "Stage 6 step 3 equals sop.s6-step3.new byte-exact");
  assert.equal(count(text, NEW_STEP3), 1, "sop.s6-step3.new occurs exactly once in the composed prompt");

  assert.ok(line.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create` with base `<target>`, head `integ/<feature>`"), "opens the pull request");
  assert.ok(line.includes("Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then, on that pull request, `gh pr merge --auto --merge`"), "auto-merge is scoped to waveDoneAt merged (the default)");
  assert.ok(!line.includes("internal links; then, on that pull request, `gh pr merge --auto --merge`"), "auto-merge no longer follows gh pr create unconditionally");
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
  assert.ok(at > line.indexOf("`gh pr merge --auto --merge`"), "the refusal rule follows the auto-merge command");
  assert.ok(at < line.indexOf("Under `waveDoneAt` `pr-open`"), "the refusal rule belongs to the merged branch, before pr-open");
  const rule = line.slice(at, line.indexOf("Under `waveDoneAt` `pr-open`"));

  assert.ok(rule.includes("(the base branch requires no check, or the checks have not started yet)"), "both causes of the refusal are named");
  assert.ok(rule.includes("wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check)"), "wait until the checks have started, with an observable test");
  assert.ok(rule.includes("then run the same `gh pr merge --auto --merge` once more"), "retry the same command exactly once");
  assert.ok(rule.includes("refused again → stop and tell the human, and run no other merge command"), "a second refusal stops and tells the human");
  assert.equal(count(rule, "gh pr merge"), 1, "the rule names exactly one merge command (the same one)");
  for (const flag of ["--squash", "--rebase", "--admin"]) {
    assert.ok(!rule.includes(flag), `the retry rule never offers ${flag}`);
  }
});

test("S1, S2 in-place: content/skill-integrator.md replaces the old step 3 with the new step 3 as one whole line in Stage 6, and the new line carries no bare ticket id", () => {
  const sop = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf-8");
  const lines = sop.split("\n");

  assert.equal(count(sop, OLD_STEP3), 0, "sop.s6-step3.old is gone from the content file");
  assert.equal(count(sop, NEW_STEP3), 1, "sop.s6-step3.new occurs exactly once in the content file");
  assert.equal(lines.filter((l) => l === NEW_STEP3).length, 1, "sop.s6-step3.new is a whole line on its own");
  assert.ok(section(lines, "Stage 6").includes(NEW_STEP3), "the new line sits in ## Stage 6");

  const composed = composedIntegrator();
  assert.equal(count(composed, OLD_STEP3), 0, "sop.s6-step3.old is gone from the composed prompt");

  assert.ok(!BARE_TICKET_RE.test(NEW_STEP3), "no bare ticket id in sop.s6-step3.new");
});
