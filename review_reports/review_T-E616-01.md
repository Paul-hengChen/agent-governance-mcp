# Review — T-E616-01

covers: T-E616-01, T-E616-02, T-E616-03, T-E616-04, T-E616-05, T-E616-06, T-E616-07, T-E616-08, T-E616-09, T-E616-10, T-E616-11

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Removes doc-writer from agc (SOP, prompt, template, `ROLE_SKILL_MAP` entry, both `tw_switch_role` enums, `PROMPT_REGISTRY` entry), drops the open-task check's doc-writer row exemption and the hint's last sentence, updates docs and the agent map, adds the 6.0.0 upgrade notice; tests re-pinned (base ba777a51, 68 files, fan-out check 0 out of bounds).

## AC Completeness
S1 — implemented — tools/registry.ts:635,1161 (enums), PROMPT_REGISTRY entry removed, tools/role.ts entry removed, three files deleted; test/e616-remove-doc-writer.test.mjs S1
S2 — implemented — gates/open-tasks.ts (`POST_PASS_ROW_RE` and its use removed), gates/registry.ts:523 hint shortened; test/e616-remove-doc-writer.test.mjs S2
S3 — implemented — no `doc-writer` hit under content/ or templates/; test/e616-remove-doc-writer.test.mjs S3
S4 — implemented — full suite green (numbers in qa_suite_result); the lane PASS sequence's `check-scenario-tests` step fails, see Correctness

## Correctness
required — docs/tickets/E615.md:175 — `node scripts/check-scenario-tests.mjs --results <file>` exits 1: `E615 S5: test not found: test/e615-remove-releases.test.mjs — S5 — Only doc-writer rows are exempt from the open-task check`. The E616 re-pin renamed E615's S5 test to `S5 — No role row is exempt from the open-task check` (correctly: the old title is now false), but the done ticket E615's Verification line still names the old title, and the checker requires both to change together. docs/tickets/E615.md is outside E616's allowed paths (the implicit bookkeeping covers docs/tickets/E616.md only), so neither qa-engineer nor sr-engineer can fix it in-lane. Scenario/cut defect → pm: amend E616 to own docs/tickets/E615.md for that S5 heading and Verification line (precedent: E615 itself edited E587.md for a test it removed, docs/tickets/E615.md:196-215), then qa-engineer updates the line. Reverting the test title would leave a false title and is not the fix.

## Quality
optional — CHANGELOG.md `[Unreleased]` E615 entry — the line "only `doc-writer` rows stay exempt from the open-task check at PASS" is superseded by the E616 entry above it in the same unreleased 6.0.0 section. Ruled not a defect: the `[Unreleased]` section is stacked per-ticket snapshots (E612 "14 prompts remain", E613 "13", E615 "12" are likewise superseded and left as written), the newest entry states the final behaviour explicitly, and the ticket fixes the content of the E616 notice only. Worth folding when the 6.0.0 entry is consolidated at release.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — the implementation, tests and R4 notice are sound, but the lane's PASS sequence (docs/lane-protocol-addendum.md §3) fails at `check-scenario-tests` because E615's S5 Verification line names a test the re-pin renamed, and the file that must change is outside the ticket's allowed paths (route pm).

### Checks run
- Scope: `node scripts/fanout.mjs check specs/fanout-e601-e622.md e616 --base ba777a51` — 68 files, 0 out of bounds (one WARN: `test/e594-stack-pack.test.mjs` token matches no path; the file was removed by E601, harmless).
- Builder vs test author: `git diff --name-only e0c5dc4d~1..HEAD -- test/` is empty — sr-engineer edited no test.
- Ticket file: only the three `Verification:` lines changed (allowed bookkeeping); `## Added during build` is empty.
- R4 notice (CHANGELOG.md `[Unreleased]` and docs/install.md *Upgrading to 6.0.0*): `/doc-writer` prompt and `tw_switch_role("doc-writer")` removed; doc edits go in the ticket's allowed paths; delete `~/.claude/agents/doc-writer.md`; `.current/skill-doc-writer.md` no longer read; an open `doc-writer` row is no longer exempt; handoffs not affected; no cleanup command — all present in both.
- Copy: `hint.PASS_TASKS_INCOMPLETE` in gates/registry.ts is byte-identical to the spec's Copy / Strings row (pinned by S2, e448, e510).
- Comments (5d): the diff adds one production comment (gates/registry.ts:509, shortened clause); fine.
- Suite: `npm run pretest` exit 0; test-lock node --test with tap + scenario-results reporters exit 0, 5233 tests, 5231 pass, 0 fail, 2 skipped; all 27 expected-red entries green, no red off the manifest; `check-scenario-tests --results` exit 1 (1 problem in 442 named tests from 138 done tickets).
- Coverage tooling is not run in this repo's suite; the removal leaves no new code path to cover.
