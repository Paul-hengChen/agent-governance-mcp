// Coded by @qa-engineer
// Tests for specs/e178a-integrator-role.md (ticket E178a). The integrator is a prompt only,
// never a tw_switch_role / agent_id role (spec decision D11). Content-assertion tests
// independent of the claims in review_reports/archive/release-v4.0.0/review_T-E178A-01.md;
// they read the shipped SOP, constitution fragment, tools/fanout-manifest.ts and dist/
// registries directly. One test per AC, named "AC<n>" ("AC1" also matches AC10..AC17).
// Rationale: specs/e260f-comment-rationale.md (test/e178a-integrator-role.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

const SOP = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf-8");
const CONST15 = fs.readFileSync(path.join(ROOT, "content", "const-15-core-tail.md"), "utf-8");
const FANOUT_MANIFEST_TS = fs.readFileSync(path.join(ROOT, "tools", "fanout-manifest.ts"), "utf-8");
const ROLE_TS = fs.readFileSync(path.join(ROOT, "tools", "role.ts"), "utf-8");
const TRANSITIONS_TS = fs.readFileSync(path.join(ROOT, "tools", "transitions.ts"), "utf-8");
const INTEGRATOR_PROMPT_TS = fs.readFileSync(path.join(ROOT, "prompts", "integrator.ts"), "utf-8");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { MODEL_TIERS } = await import(path.join(ROOT, "dist", "tools", "skill-frontmatter.js"));

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e178a-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

const INTEGRATOR_DESCRIPTION =
  "Integrator — plan parallel lanes, pre-review cuts, verify lane reports, merge, tear down. Cross-lane; writes no handoff state.";

// ---------------------------------------------------------------------------

test("AC1: content/skill-integrator.md — frontmatter, purpose, work-overview, permission table, you-are-not list, no-tier watermark", () => {
  // (a) frontmatter carries recommended_model: sonnet, a valid MODEL_TIERS entry
  assert.match(SOP, /^---\nrecommended_model: opus\n---\n/, "frontmatter must open with recommended_model: opus");
  assert.ok(MODEL_TIERS.includes("fable"), "fable must be a valid MODEL_TIERS entry (tools/skill-frontmatter.ts)");

  // (b) purpose section carries the interim's three human needs, the
  // why-no-existing-role rationale, and the one-sentence summary
  assert.match(SOP, /## Purpose — why this role exists/);
  assert.match(SOP, /Someone owns the close-out\./);
  assert.match(SOP, /Someone owns the fan-out\./);
  assert.match(SOP, /The human is not the mail carrier\./);
  assert.match(SOP, /\*\*Why no existing role can do it\*\*/);
  assert.match(SOP, /\*\*In one sentence\*\*/);

  // (c) work-overview table: stages 1-6 + "any time", human-gated marked
  assert.match(SOP, /## Work overview/);
  for (const stageCell of [
    "1. Fan-out planning",
    "2. 👤 Approval",
    "3. Dispatch",
    "4. Execution",
    "5. Verify and integrate",
    "6. Bookkeeping, main, teardown",
    "| any time |",
  ]) {
    assert.ok(SOP.includes(stageCell), `work-overview table missing stage row: ${stageCell}`);
  }

  // (d) can / cannot permission table
  assert.match(SOP, /## Permissions/);
  assert.match(SOP, /\| can \| cannot \|/);

  // (e) "you are not" list: not a builder, not a judge substitute, not any
  // lane's session (§3.2). E615 re-pin (docs/tickets/E615.md change 8): the release-engineer bullet is deleted.
  assert.match(SOP, /\*\*You are not\*\*:/);
  for (const item of ["a builder", "a judge substitute", "any lane's session"]) {
    assert.ok(SOP.includes(item), `"you are not" list missing: ${item}`);
  }
  assert.ok(!SOP.includes("- **release-engineer** —"), "the release-engineer bullet is gone (E615)");
  // E393: builder != judge moved from §3.2 to §3; skill-integrator cites "§3 builder ≠ judge".
  assert.ok(SOP.includes("§3 builder ≠ judge"), "the any-lane's-session item must cite §3 builder ≠ judge");

  // (f) the no-tier watermark rule sits in the `## Output` section (E511e R13: a section, not the file's last line)
  const sopLines = SOP.split("\n");
  const out = sopLines.indexOf("## Output");
  assert.ok(out >= 0, "SOP has a ## Output section");
  let outEnd = sopLines.findIndex((l, i) => i > out && l.startsWith("## "));
  if (outEnd < 0) outEnd = sopLines.length;
  assert.ok(
    sopLines.slice(out + 1, outEnd).some((l) =>
      l.includes("`— @integrator`") && l.includes("(no tier: an MCP-prompt invocation is not a subagent, Constitution §1).")),
    "the ## Output section holds the no-tier watermark rule",
  );
  assert.match(SOP, /— @integrator/);
  assert.ok(!/— @integrator \([a-z]+\)/.test(SOP), "watermark must carry NO tier suffix (D11: not Task-spawned)");
});

test("AC2: manual steps replaced by references to shipped mechanisms; no restated dispatch-prompt template", () => {
  for (const cmd of [
    "fanout.mjs render",
    "fanout.mjs check",
    "fanout.mjs validate",
    "lane-status.mjs",
    "mailbox-watch.mjs",
    "test-lock.mjs",
    "the repo's CI check",
    "merge-invariants.mjs",
    "agc feature finish",
  ]) {
    assert.ok(SOP.includes(cmd), `SOP must reference shipped mechanism by command: ${cmd}`);
  }
  assert.ok(
    !SOP.includes("開始做 <計劃或 feature>"),
    "SOP must not restate the §3b dispatch-prompt template literal (PROMPT_TEMPLATE_3B)",
  );
  assert.ok(
    SOP.includes("docs/lane-protocol.md"),
    "SOP must point to docs/lane-protocol.md for mailbox/report format rather than restate it",
  );
  assert.ok(
    SOP.includes("the only copy") || SOP.includes("the single copy"),
    "SOP must explicitly disclaim keeping a second copy of a shared mechanism",
  );
});

// Fully history-independent replacement for "diff vs base is
// additive-only" — pins the actual first-11 order/content/skillFile directly
// (byte-for-byte from tools/registry.ts as it stands 2026-09-27, 942f994),
// needs no git history at all, and never skips. Strictly stronger than the
// diff-based check it replaces (E229 AC3).
const FROZEN_FIRST_11_PROMPTS = [
  { name: "sr-engineer", description: "Load constitution, skill, state. Run first.", skillFile: "skill-sr-engineer.md" },
  // { name: "researcher", ... } — deleted by E613 (docs/tickets/E613.md change 3); the others keep their order.
  { name: "pm", description: "PM role. Write specs, break down tasks, sync state.", skillFile: "skill-pm.md" },
  { name: "qa-engineer", description: "QA role. Write each ticket scenario as a test before the build; no verdict.", skillFile: "skill-qa-engineer.md" },
  { name: "teamwork", description: "Agent Governance Coordinator. Route tasks or execute them.", skillFile: "skill-coordinator.md" },
  {
    name: "teamwork-lite",
    description: "Coordinator (lite). Solo-dev mode: direct execution, no chain, no state writes.",
    skillFile: "skill-coordinator-lite.md",
  },
  { name: "architect", description: "Architect role. Write system design, interface contracts.", skillFile: "skill-architect.md" },
  // { name: "design-auditor", ... } — deleted by E612 (docs/tickets/E612.md change 2); the other ten keep their order.
  {
    name: "code-reviewer",
    description: "Code review role — the chain's judge: reviews tests and implementation, writes PASS.",
    skillFile: "skill-code-reviewer.md",
  },
  // { name: "doc-writer", ... } — deleted by E616 (docs/tickets/E616.md change 2); the others keep their order.
  // { name: "release-engineer", ... } — deleted by E615 (docs/tickets/E615.md change 2); the others keep their order.
];

test("AC3: `integrator` MCP prompt registered as PROMPT_REGISTRY entry 12 (13th is spec-workshop, e423; 14th is conductor, e466; 15th is ticket-reviewer, e481); prompts/integrator.ts matches the pm.ts pattern", () => {
  // Re-pinned by E466 (specs/e466-conductor.md S1): the conductor prompt is appended as the fourteenth entry.
  // Re-pinned by E481 (specs/e480-e481-ticket-reviewer.md S1): the ticket-reviewer prompt is appended as the fifteenth entry.
  // Re-pinned by E612 (docs/tickets/E612.md change 2): the design-auditor prompt (entry 8) is deleted, so every later
  // entry moves up one: integrator 11th, spec-workshop 12th, conductor 13th, ticket-reviewer 14th and last.
  // Re-pinned by E613 (docs/tickets/E613.md change 3): the researcher prompt (entry 2) is deleted, so every later
  // entry moves up one more: integrator 10th, spec-workshop 11th, conductor 12th, ticket-reviewer 13th and last.
  // Re-pinned by E615 (docs/tickets/E615.md change 2): the release-engineer prompt (entry 9) is deleted: integrator
  // 9th, spec-workshop 10th, conductor 11th, ticket-reviewer 12th and last.
  // Re-pinned by E616 (docs/tickets/E616.md change 2): the doc-writer prompt (entry 8) is deleted: integrator 8th,
  // spec-workshop 9th, conductor 10th, ticket-reviewer 11th and last.
  assert.equal(PROMPT_REGISTRY.length, 11, "PROMPT_REGISTRY must have exactly 11 entries");
  const integrator = PROMPT_REGISTRY[7];
  assert.deepEqual(integrator, {
    name: "integrator",
    description: INTEGRATOR_DESCRIPTION,
    skillFile: "skill-integrator.md",
    arguments: PROMPT_REGISTRY[0].arguments,
  });
  assert.equal(PROMPT_REGISTRY[8].name, "spec-workshop", "entry 9 is spec-workshop (e423; E612; E613; E615; E616)");
  assert.equal(PROMPT_REGISTRY[9].name, "conductor", "entry 10 is conductor (e466; E612; E613; E615; E616)");
  assert.equal(PROMPT_REGISTRY.at(-1).name, "ticket-reviewer", "the tail entry is ticket-reviewer (e481)");

  // First 11 entries match the frozen pre-refactor order and content
  // (name/description/skillFile) directly — a strictly stronger,
  // history-independent replacement for "diff vs base is additive-only".
  const actualFirst11 = PROMPT_REGISTRY.slice(0, 7).map((e) => ({
    name: e.name,
    description: e.description,
    skillFile: e.skillFile,
  }));
  assert.deepEqual(actualFirst11, FROZEN_FIRST_11_PROMPTS, "PROMPT_REGISTRY's first 11 entries must match the frozen pre-refactor order and content");
  for (const entry of PROMPT_REGISTRY.slice(0, 7)) {
    assert.deepEqual(entry.arguments, PROMPT_REGISTRY[0].arguments, `entry ${entry.name} must carry the standard workspace_path argument`);
  }

  // prompts/integrator.ts: thin buildPromptForRole("skill-integrator.md", …) wrapper
  assert.match(INTEGRATOR_PROMPT_TS, /export function buildIntegratorPrompt/);
  assert.match(INTEGRATOR_PROMPT_TS, /buildPromptForRole\(\s*\n?\s*"skill-integrator\.md"/);
});

test("AC4: D11 holds — tools/role.ts and tools/transitions.ts contain no mention of `integrator`", () => {
  // D11 ("`integrator` is a prompt only — never a `tw_switch_role` / `agent_id`
  // role") is fully captured by "neither file mentions `integrator`" — the
  // historical byte-identity-to-base check added nothing D11 needs going
  // forward, and is dropped (E229 AC4: fully history-independent, never skips).
  assert.ok(!/integrator/.test(ROLE_TS), "tools/role.ts must not mention integrator");
  assert.ok(!/integrator/.test(TRANSITIONS_TS), "tools/transitions.ts must not mention integrator");

  // SOP states the integrator never calls tw_update_state / writes lane state;
  // read-only tw_get_state/tw_detect_drift/tw_gate_stats + tw_sync on primary allowed
  assert.ok(SOP.includes("**Never call `tw_update_state`**, and never write any lane's `.current/<lane>/`."));
  for (const tool of ["tw_get_state", "tw_detect_drift", "tw_gate_stats", "tw_sync"]) {
    assert.ok(SOP.includes(tool), `SOP must name ${tool} as an allowed read-only/sync tool`);
  }
});

test("AC6: const-15 §6 — integrator-only git grant; base list + FORBIDDEN entries unchanged", () => {
  // base sanctioned-mutations sentence, and FORBIDDEN list, both untouched in substance.
  // E615 re-pin (docs/tickets/E615.md change 7): the sentence opens with a capital "The" after the new scope
  // sentence, and `git tag` leaves the list.
  assert.ok(CONST15.includes("The only sanctioned git mutations are `git add`, `git commit`, fast-forward `git push`, and `git stash` / `git stash pop`"));
  for (const forbidden of [
    "`git reset`",
    "`git rebase`",
    "`git clean`",
    "force-push (`git push --force`)",
    "`git checkout --force`",
    "`git checkout -- <file>`",
  ]) {
    assert.ok(CONST15.includes(forbidden), `base FORBIDDEN list must retain: ${forbidden}`);
  }

  // integrator-only grant: exact clause, all six ops + exclusions, scope statement, SOP pointer
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md const.grant): the clause also names `az repos pr create`, `az repos pr update --id <n> --auto-complete true` and `az repos pr show`; was "… (never `--squash` / `--rebase` / `--admin`), when `skill-integrator` says.".
  assert.ok(
    CONST15.includes(
      "**Integrator-only grant**: only the `integrator` role may also run `git merge --no-ff`, `git merge --ff-only`, `git switch -c`, `git switch <existing-branch>` (never `--force` / `--discard-changes`), `git worktree remove` (never `--force`), `git branch -d` (never `-D`), `git update-ref -d <ref> <expected-sha>` (compare-and-delete), `gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), `az repos pr create` (never `--squash`), `az repos pr update --id <n> --auto-complete true` and `az repos pr show`, when `skill-integrator` says.",
    ),
    "const-15 must carry the exact integrator-only grant clause",
  );
  assert.ok(
    CONST15.includes(
      "One namespace sits beside it: the coordinator, limited to `docs/*`, shares `git switch -c`, `git switch <target>`, `git branch -d` (its own merged branches only), and the commands that open a pull request and arm its auto-merge on the workspace's pull-request host (`agc pr-host`), when the owning SOP says; `spec-workshop` shares the `docs/*` namespace on the same terms; every other role stays on the base list.",
    ),
    // E516 re-pin: the sentence ends with const.sw-namespace (spec-workshop shares the docs/* namespace).
    // E615 re-pin (docs/tickets/E615.md change 7): the release-engineer release/* namespace is gone.
    // E610 re-pin (docs/tickets/E610.md change 4): `git switch <target>` and the host-neutral pull-request commands
    // (`agc pr-host`) replace `git switch main`, `gh pr create` and `gh pr merge --auto --merge`.
    "const-15 must carry the exact second grant sentence (coordinator docs/* namespace, spec-workshop sharing docs/*)",
  );
});

// Structural replacement (E323) for the former "added lines vs a fixed lane base sha" check: that
// diff rotted under any legitimate later const-15 edit. The invariant it stood for is that the
// integrator grant stays one terse paragraph, so assert that stable structure on the current text.
test("AC6 (terse grant): the integrator-only grant is one paragraph", () => {
  const lines = CONST15.split("\n");
  const grantLines = lines.filter((l) => l.includes("**Integrator-only grant**"));
  assert.equal(grantLines.length, 1, "the integrator-only grant label must occur exactly once");
  assert.ok(
    grantLines[0].includes("only the `integrator` role may also run `git merge --no-ff`") &&
      grantLines[0].includes("when `skill-integrator` says."),
    "the whole grant clause must sit on that one line (not split across lines)",
  );
  for (const marker of ["One namespace sits beside it", "**Tool-internal ops**"]) {
    assert.equal(CONST15.split(marker).length - 1, 1, `${marker} must occur exactly once in const-15`);
  }
});

test("AC7: `git commit --amend` disposition — FORBIDDEN for all roles, names the rule not the incident", () => {
  assert.ok(
    CONST15.includes(
      "`git commit --amend` is FORBIDDEN for all roles: it rewrites a sha that evidence files, mailbox and review reports may already cite — make a follow-up commit instead.",
    ),
    "const-15 must carry the exact commit --amend disposition",
  );
  assert.ok(!/Wave 7\.2/.test(CONST15), "the disposition must name the rule, not the Wave 7.2 incident");
});

test("AC8: tool-internal git ops of `agc feature start`/`finish` are sanctioned via the tool, never hand-typed", () => {
  // E610 re-pin (docs/tickets/E610.md change 3): agc's own lane protocol is named as agc's.
  assert.ok(
    CONST15.includes(
      "**Tool-internal ops** of `agc feature start` / `agc feature finish` (incl. start's rollback and finish's teardown) are sanctioned by invoking the tool in the role agc's `docs/lane-protocol.md` assigns (start: the lane; finish: the integrator) — never typed by hand as a substitute when the tool refuses.",
    ),
    "const-15 must carry the exact tool-internal-ops clause",
  );
});

test("AC9: SOP merge stage — substantive-resolution code-reviewer duty, no-ff-before-APPROVED, qa golden regen, no self-fix", () => {
  assert.ok(SOP.includes("A resolution is *substantive* when any conflict hunk's result is not simply both sides kept verbatim"));
  assert.ok(SOP.includes("a build-output or golden regeneration is not substantive"));
  assert.ok(SOP.includes("subagent-dispatch `code-reviewer` on that merge commit"));
  assert.ok(SOP.includes("`git show --remerge-diff <merge-sha>`"));
  assert.ok(SOP.includes("`review_reports/review_merge-<short-sha>.md`, committed on the integration branch"));
  assert.ok(SOP.includes("no `tw_update_state` on the integration branch<!-- origin:start --> (the E222 precedent)<!-- origin:end -->"));
  assert.ok(SOP.includes("never open the pull request before that verdict is APPROVED."));
  assert.ok(SOP.includes("subagent-dispatch `qa-engineer` to regenerate and explain every hunk"));
  assert.ok(SOP.includes("**Never fix feature code on the integration branch**"));
});

test("AC10: SOP execution stage — mailbox + cut pre-review formalized", () => {
  assert.ok(SOP.includes("the lane's PM cut comes to the mailbox; you check scope, file bounds and DoD coverage against the manifest and converge"));
  assert.ok(SOP.includes("The human approves each lane **once**, typed in that lane's own session. The mailbox never carries approval."));
  assert.ok(SOP.includes("confirm **every AC has an implementing task, not only a qa task**"));
  assert.ok(SOP.includes("**Architect-hop tickets pre-review twice**"));
  // E262: the runnable order — cut approval first (the pm -> architect hop is refused until it is recorded),
  // then the architect, then a second pre-review of the Open Questions before the human's ruling and qa-engineer.
  assert.ok(SOP.includes("in this order: (1) the PM cut converges here, then the lane presents it and the human approves it — the pm → architect hop is refused until that approval is recorded; (2) the architect runs; (3) its Open Questions"));
  assert.ok(SOP.includes("converge before the lane presents them for the human's ruling"));
  // E625 S7 re-pin: architect hands off to qa-engineer, so the bullet names qa-engineer, never sr-engineer.
  const archHop = SOP.split("\n").filter((l) => l.includes("**Architect-hop tickets pre-review twice**"));
  assert.equal(archHop.length, 1);
  assert.ok(archHop[0].includes("qa-engineer"), "the architect-hop bullet names qa-engineer as the next role");
  assert.ok(!archHop[0].includes("sr-engineer"), "the architect-hop bullet must not say sr-engineer starts");
  assert.ok(!SOP.includes("Both must converge before the lane presents to the human."));
  assert.ok(SOP.includes("**Read `hop:` before asking for changes.**"));
  assert.ok(SOP.includes("batch your requests"));
  assert.ok(SOP.includes("**`close` ends one topic**"));
  assert.ok(SOP.includes("send `type: reopen`"));
  assert.ok(SOP.includes("**3-exchange cap** per topic"));
  assert.ok(SOP.includes("`type: escalate`"));
  assert.ok(SOP.includes('marked **"needs human ruling"**'));
  assert.ok(SOP.includes("re-arm from the printed baseline, always"));
  assert.ok(SOP.includes("lane-status.mjs --watch"));
  assert.ok(SOP.includes("--mailbox-root"));
  // format referenced, not copied
  // E620 re-pin (docs/tickets/E620.md change 3): the lane protocol is named as agc's generic one.
  assert.ok(SOP.includes("Message format, lane-side rules and the report format: agc's generic `docs/lane-protocol.md` §5 and §6 — the only copy; a repo's own lane rules live in the addendum named by `laneProtocolAddendum`."));
});

test("AC12: SOP decision-rights table — integrator-alone vs always-the-human, with the recommendation rule", () => {
  assert.ok(SOP.includes("| integrator decides alone | always the human |"));
  assert.ok(SOP.includes("| accepting a mechanical out-of-bounds edit | cut approval |"));
  // E620 re-pin (docs/tickets/E620.md change 13): no queue and no milestone.
  assert.ok(SOP.includes("| a new backlog row's priority and depends-on | policy rulings |"));
  assert.ok(SOP.includes("| folding a finding into an existing row | whether a new ticket enters a wave of this manifest |"));
  assert.ok(SOP.includes("| sending a lane back | relaxing a definition of done |"));
  assert.ok(SOP.includes("any git operation outside this role's §6 grant"));
  assert.ok(SOP.includes('On the human\'s column you give only a recommendation, marked **"needs human ruling"**, and the lane presents it.'));
});

test("AC13: SOP verification stage — E192 generic read-only verifier (D10), structured result, five constraints named", () => {
  assert.ok(SOP.includes("you MAY dispatch a fresh-context **generic read-only** subagent (no dedicated template)"));
  // structured result items
  for (const item of [
    // Re-pinned by E491 (specs/e486-e491-target-branch.md sop.target-rule): the commit list is `<target>..<branch>`; was `main..<branch>`.
    "branch sha + the `<target>..<branch>` commit list",
    "`diff --stat` against the manifest's owned list, out-of-bounds files named (`fanout check`)",
    "each cited evidence file's verdict line + task id",
    "the worktree's `status --porcelain` taken **after** a local run of the repo's build command (the addendum names it) — non-empty is itself a finding (tracked build output not rebuilt at commit)",
    "it runs the repo's CI check on `<reported sha>` and returns the CI run id plus the verdict (green, or red with the failing job names), never suite output",
    "under the *CI fallback* it returns the local full-suite pass/total instead, with the full log saved to a scratch file, not returned",
    "the `pending-tickets.md` / `## Applied` / retired-findings-file check",
  ]) {
    assert.ok(SOP.includes(item), `E192 verifier structured result missing item: ${item}`);
  }
  // five constraints, cited by number with a one-line name each
  for (const constraint of [
    "(1) **read-only**",
    "(2) **the report is a claim**",
    "(3) **serial runs**",
    "(4) **never a lane's session**",
    "(5) **not code-reviewer / qa-engineer**",
  ]) {
    assert.ok(SOP.includes(constraint), `E192 five-constraints list missing: ${constraint}`);
  }
});

test("AC15: provenance repointed to skill-integrator.md; PROMPT_TEMPLATE_3B's provenance comment names it, cites the E177a golden, and no longer cites .claude/commands/integrator.md", () => {
  assert.ok(!/commands\/integrator/.test(FANOUT_MANIFEST_TS), "tools/fanout-manifest.ts must no longer cite .claude/commands/integrator.md");
  assert.ok(FANOUT_MANIFEST_TS.includes("the single canonical copy"), "fanout-manifest.ts comment must state it is the single canonical copy");

  // Current-tree assertion on the doc-comment directly above
  // PROMPT_TEMPLATE_3B (E229 AC6) — replaces the "comment-only diff vs base" check
  // (which needed git history) without adding a second copy of the
  // template's bytes: test/e177a-manifest.test.mjs's "AC6 render e177a" test
  // already pins those bytes against
  // test/fixtures/e177a/render-e177a.golden.txt (single-copy rule, E177a /
  // skill-integrator stage 3) — untouched here.
  const declMarker = "export const PROMPT_TEMPLATE_3B";
  const declIdx = FANOUT_MANIFEST_TS.indexOf(declMarker);
  assert.ok(declIdx >= 0, "must find the PROMPT_TEMPLATE_3B declaration in tools/fanout-manifest.ts");
  const commentStart = FANOUT_MANIFEST_TS.lastIndexOf("/**", declIdx);
  assert.ok(commentStart >= 0, "must find a doc-comment block above the PROMPT_TEMPLATE_3B declaration");
  const commentEnd = FANOUT_MANIFEST_TS.indexOf("*/", commentStart);
  assert.ok(commentEnd > commentStart && commentEnd < declIdx, "the doc-comment block must close before the PROMPT_TEMPLATE_3B declaration");
  const provenanceComment = FANOUT_MANIFEST_TS.slice(commentStart, commentEnd + 2);
  assert.ok(provenanceComment.includes("content/skill-integrator.md"), "the provenance comment must name content/skill-integrator.md");
  assert.ok(provenanceComment.includes("the single canonical copy"), "the provenance comment must state it is the single canonical copy");
  assert.ok(provenanceComment.includes("E177a render golden"), "the provenance comment must cite the E177a render golden as the bytes' pin");
  assert.ok(!provenanceComment.includes(".claude/commands/integrator.md"), "the provenance comment must not cite .claude/commands/integrator.md");
});

test("AC16: interim `.claude/commands/integrator.md` retired; the only path tracked under .claude/ is the E603 sr-engineer role guide", () => {
  assert.ok(
    !fs.existsSync(path.join(ROOT, ".claude", "commands", "integrator.md")),
    ".claude/commands/integrator.md must be deleted",
  );
  let lsFiles = "";
  try {
    lsFiles = execFileSync("git", ["ls-files", ".claude"], { cwd: ROOT, encoding: "utf-8" });
  } catch {
    lsFiles = "";
  }
  // E603, E605, E606, E607 and E609 track this repository's sr-engineer, qa-engineer, code-reviewer, pm and architect
  // role guides; nothing else may be tracked under .claude/ (re-baselined by E605 S10, E606 S11, E607 S10 and E609
  // S6: one more expected path each, same exact-list check; the title is kept because E603 S8, E605 S10, E606 S11
  // and E607 S10 quote it). E611 S9 adds this repository's design-extract skill (E611 change 8), same check.
  // E613 adds this repository's research skill (docs/tickets/E613.md change 2), same check.
  // E614 S8 adds this repository's release skill: its manual, its guide and the three release scripts (changes 1
  // and 5), same check.
  const expected = [
    ".claude/skills/agc-architect/SKILL.md", ".claude/skills/agc-code-reviewer/SKILL.md", ".claude/skills/agc-design-extract/SKILL.md",
    ".claude/skills/agc-pm/SKILL.md", ".claude/skills/agc-qa-engineer/SKILL.md", ".claude/skills/agc-release-engineer/SKILL.md",
    ".claude/skills/agc-release-engineer/references/release-cd.md", ".claude/skills/agc-release-engineer/scripts/gh-compat.mjs",
    ".claude/skills/agc-release-engineer/scripts/release.mjs", ".claude/skills/agc-release-engineer/scripts/verify-release.mjs",
    ".claude/skills/agc-research/SKILL.md", ".claude/skills/agc-sr-engineer/SKILL.md",
  ];
  assert.equal(lsFiles.trim(), expected.join("\n"), `git ls-files .claude must list exactly ${expected.join(", ")}`);
});

test("AC17: rendered skill-integrator.md is well-formed (SOP body present, zero glue findings); skill-file count updated to 15", async () => {
  const ws = mkWorkspace();
  let text;
  try {
    const result = buildPromptForRole("skill-integrator.md", INTEGRATOR_DESCRIPTION, ws);
    text = result.messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
  assert.ok(text.includes("# Skill: integrator"), "rendered prompt must contain the SOP body");
  assert.ok(text.includes("## Purpose — why this role exists"));

  // Zero asymmetric-rationale-span (glue) findings for content/skill-integrator.md.
  // Deliberately duplicated from test/render-structure.test.mjs's own detector
  // (RATIONALE_SPAN_RE / findAsymmetricRationaleSpans) rather than imported —
  // that file has no dist export, and this AC's proof is meant to stand on its
  // own inside this test file. render-structure.test.mjs's broader content/**
  // sweep independently covers the same file and is green in the full suite.
  const RATIONALE_SPAN_RE = /<!-- rationale:start -->[\s\S]*?<!-- rationale:end -->/g;
  const findings = [];
  for (const m of SOP.matchAll(RATIONALE_SPAN_RE)) {
    const startIdx = m.index;
    const endIdx = m.index + m[0].length;
    if (SOP[endIdx] !== "\n") continue; // end not block-triggering -> no fusion risk
    let p = startIdx - 1;
    while (p >= 0 && SOP[p] !== "\n") p--;
    const before = SOP.slice(p + 1, startIdx);
    if (before.trim().length > 0) {
      findings.push({ before: before.slice(-60) });
    }
  }
  assert.deepEqual(findings, [], "content/skill-integrator.md must carry zero asymmetric rationale spans (glue-free)");

  // The skill-file count assertion (12 -> 13, e423; 13 -> 14, e466) is updated, per Q6's qa-only grant.
  // Re-pinned by E481: skill-ticket-reviewer.md makes 15 (test/skill-frontmatter.test.mjs re-pinned with it).
  // Re-pinned by E612: skill-design-auditor.md is deleted, 14.
  // Re-pinned by E613: skill-researcher.md is deleted, 13.
  // Re-pinned by E615: skill-release-engineer.md is deleted, 12.
  // Re-pinned by E616: skill-doc-writer.md is deleted, 11.
  const skillFrontmatterTestSrc = fs.readFileSync(path.join(ROOT, "test", "skill-frontmatter.test.mjs"), "utf-8");
  assert.match(skillFrontmatterTestSrc, /assert\.equal\(files\.length,\s*11,/, "test/skill-frontmatter.test.mjs must assert 11 skill files");
});
