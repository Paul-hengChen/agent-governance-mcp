# Review — T-E481-01

covers: T-E481-01, T-E481-02, T-E481-03, T-E481-04, T-E481-05, T-E481-06, T-E481-07, T-E481-08, T-E481-09, T-E481-10

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature `e480-e481-ticket-reviewer` (ticket `docs/tickets/E481.md`): new opus `ticket-reviewer` SOP, 15th MCP prompt appended after `conductor`, `tw_switch_role` role (both enum forms + `ROLE_SKILL_MAP`), opus subagent template, four step 5 sentences in the spec-workshop SOP, doc counts 15 / 13 / 15.
- Diff reviewed: `git diff a8b5c3ac..HEAD` (aee8c715 PM cut, 00dbcfc0 + 43250c09 qa tests and re-pins, cabe4323 sr build). Builder commit touches no test file; test commits touch no implementation file.
- Full suite run by this reviewer: `node scripts/test-lock.mjs -- npm test` exit 0, 5093 tests / 5090 pass / 0 fail / 3 skipped. Tree clean after the run apart from the expected `.current/e480/handoff.md` and `dispatch.jsonl` tool writes; no untracked files; the pretest rebuild produced no `dist/` drift.
- Negative control: `test/e481-ticket-reviewer.test.mjs` run against an export of base `a8b5c3ac` (outside the worktree) fails all 7 tests (S1–S7).
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — tools/registry.ts:1217-1222 (last `PROMPT_REGISTRY` entry), prompts/ticket-reviewer.ts
AC S2 — implemented — tools/registry.ts:586 (zod enum), tools/registry.ts:1056 (JSON Schema enum), tools/role.ts:47-48; no `ticket-reviewer` in tools/transitions.ts, gates/, the `next_role` enum or `dispatch_pins` keys
AC S3 — implemented — templates/claude-code-agents/ticket-reviewer.md (byte-equal to the spec Copy, 9 lines)
AC S4 — implemented — content/skill-ticket-reviewer.md `## What you read`, `## Checks`, `## Governance state` (byte-equal to the spec Copy)
AC S5 — implemented — content/skill-ticket-reviewer.md `## Blocking and closing`
AC S6 — implemented — content/skill-spec-workshop.md step 5 (four sentences after the verification sentence, directly before the Figma sentence)
AC S7 — implemented — CLAUDE.md:7,10,33,38,41,42,121,132; README.md:93,105,137; CONTRIBUTING.md:85,92,97,138; docs/architecture.md:18,22,232; docs/install.md:349,365

## Correctness
No required findings.

Tests vs scenarios: one test per scenario, titles byte-equal to each `Verification:` line (step 4a checked for S1–S7). Assertions are on the public interface (prompts/list and prompts/get over stdio, the `tw_switch_role` tool entry's `run`, `buildPromptForRole` composed text, files on disk) and each fails on base. S4 additionally byte-compares the SOP file with the spec Copy and runs the content-wide scan (repo-only paths per e423 AC11, bare ticket id, URL, `Task` alias per e410, backtick gate code); S6 runs the same scan on the four new sentences; S7 finds doc lines by content and compares counts with the registry and the files on disk.

S6 short-form judgment (scope decision accepted at cut pre-review): the ticket asks that the reviewer be dispatched "in the full and the short form". The served spec-workshop SOP is delivered whole, and its step 5 dispatch sentence names the short form explicitly and places the dispatch "there on the drafted ticket, before its one confirmation", which is the short form's own approval point ("ask for one confirmation"). An agent following the served text in short form therefore has an explicit instruction to dispatch before that confirmation. S6 is met by the served text.
- optional: the `## Short form` section itself carries no pointer back to step 5's review; a later ticket that is allowed to edit `test/e480-spec-workshop-sourcing.test.mjs` could add one for a reader who skims only that section.
- optional: test/e481-ticket-reviewer.test.mjs:468 asserts a property of the test's own constant (`SW.dispatch`), which can never fail; harmless, the real check is the `includes` at :463-466.

Re-pins: the 11 manifest-listed readers plus the e178a AC17 skill-count regex (it reads `test/skill-frontmatter.test.mjs`, so it moves with that re-pin; file is in allowed paths) and the optional e478 `ROLES` entry. Every re-pin carries a one-line history comment naming E481. `test/e480-*`, AGENTS.md, .antigravityrules and index.ts are untouched. `docs/tickets/E481.md` changes only the seven `Verification:` lines.

Expected-red: 28 manifest entries (12 files), all green after the build; no red off the manifest.

## Quality
No findings. `prompts/ticket-reviewer.ts` mirrors `prompts/conductor.ts`; the registry entry, enum appends and `ROLE_SKILL_MAP` comment follow the spec Copy exactly (`tools/role.ts` contains neither `spec-workshop` nor `integrator`). Counts are fixed numbers (Q18) at the ticket-named lines: prompts 15 (CLAUDE.md, README role table, CONTRIBUTING.md:138, docs/architecture.md, docs/install.md), templates 13 (CLAUDE.md:132, CONTRIBUTING.md:97, docs/architecture.md:232, README.md:137 after the table insert), single-file role SOPs 15 (README.md:93, CONTRIBUTING.md:92), matching 15 registered prompts, 13 template files and 15 `content/skill-*.md` files on disk. CLAUDE.md stays 250 lines; `ticket-reviewer` gets its own sentence, not the prompt-only sentence (Q19). Comment check: the two new code comments (role.ts, prompts/ticket-reviewer.ts header) are one line of purpose each; kept.

## Architecture
Fits the spec: `ticket-reviewer` is a prompt + `tw_switch_role` role only; no transition, no `next_role` value, no `dispatch_pins` key, no gate. Append-only registry change keeps every earlier prompt index. dist diff is limited to `dist/prompts/ticket-reviewer.*`, `dist/tools/registry.*`, `dist/tools/role.*`.

## Security
No findings. No new input crosses a trust boundary: the new enum value is validated by both zod and JSON Schema; the SOP file name is a constant. New served text holds no URL, no repo-only path and no secrets.

## Performance
No findings. One more registry entry and one more static map key; served SOP growth for spec-workshop is +176 ~tok, re-baselined in test/context-budget.test.mjs AC21 (cap 2122, measured).

## Verdict
APPROVED — every scenario S1–S7 is implemented and covered by a test that fails on base and passes here, the full suite is green, and every changed file is within the ticket's allowed paths or lane bookkeeping.

## Round 2 — APPROVED — by code-reviewer (feature e481-test-names)

## Summary
- Renames the E481 S2 and S3 test names in test/e481-ticket-reviewer.test.mjs (drops the two `\"` escapes each) and syncs the two matching `Verification:` lines of docs/tickets/E481.md.
- Scope: `git diff ca0cefeb...HEAD` touches only that test file, the two ticket Verification lines, and lane bookkeeping (.current/e481/**, specs/e481-test-names.md, qa_reports/*e481-test-names*); `node scripts/fanout.mjs check --base ca0cefeb specs/fanout-e480.md e481` reports 0 out of bounds.
- Verdict: APPROVED.

## AC Completeness
AC-done — implemented — CI-reporter run on the clean tree: suite=0, `check-scenario-tests: ok — 64 named test(s) in 15 done ticket(s) passed`, check=0.

## Correctness
No findings. Each test name differs from the old one only by the removed quotes (test/e481-ticket-reviewer.test.mjs:350, :388); bodies and assertions are byte-identical (diff is two one-line hunks). Ticket Verification titles (docs/tickets/E481.md:65, :73) equal the new names byte for byte, matching spec Copy / Strings test.S2.new / test.S3.new. No other test name changed; the remaining `tw_switch_role(\"ticket-reviewer\")` strings at :129, :280, :402-403 are assertion data/messages, not names, and are correctly untouched. Scenario Given/When/Then text unchanged.

## Quality
No findings. No comments added.

## Architecture
No architecture spec; no source or dist change.

## Security
No findings. Evidence files (qa_reports/tests_e481-test-names.md, qa_reports/no-new-test_e481-test-names.txt, specs/e481-test-names.md, .current/e481/handoff.md, tasks.md) contain no absolute local paths.

## Performance
No findings. Test-name change only.

## Verdict
APPROVED — both renamed tests now round-trip through the CI reporter and the scenario check passes; scope and hygiene are clean.
