# Review — T-E601-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-18T14:57:31.753Z — FAIL — by code-reviewer

suite-result: 5412/5414 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

S1 holds (git diff --exit-code 8ea7111c exit 0 after build); S2 suite 5412/5414 pass, 0 fail; fanout check, check:agent-map, npm audit all exit 0. Implementation and tests are correct. Required (scenario defect): node scripts/check-scenario-tests.mjs exits 1 with 15 problems, because done tickets E594 (S1-S8, S10) and E595 (S1-S5, S7) name tests in test/e594-stack-pack.test.mjs and test/e595-ticket-stack-field.test.mjs, which this ticket deletes. Fixing it needs an edit to docs/tickets/E594.md and docs/tickets/E595.md (e.g. status: stopped - <reason>, which the checker skips), outside the allowed paths and excluded by the ticket Context. pm must amend the cut. Report: review_reports/review_T-E601-01.md.

## Expected-Red Diff

- manifest entries: 7
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — npm run build; git diff --exit-code 8ea7111c -- CLAUDE.md bin content dist docs/config.md docs/ticket-format.md prompts scripts/measure-context-cost.mjs templates test tools — exit 0 — pass
- S2 — npm run pretest; node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs — exit 0, 5414 tests, 5412 pass, 0 fail, 2 skipped — pass
- lane-addendum-3-scenario-check — node scripts/check-scenario-tests.mjs --results <results file> — exit 1, 15 problems: E594/E595 done tickets name deleted tests — fail

