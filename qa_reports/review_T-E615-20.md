# Review — T-E615-20

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-19T09:38:10.727Z — FAIL — by code-reviewer

suite-result: 5237/5239 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Scenario defect. All E615 scenario tests (S1-S6, S8-S15) green; full suite 5237/5239 pass, 0 fail, 2 skipped, exit 0; fan-out check 0 out of bounds; implementation sound. But the lane addendum's `node scripts/check-scenario-tests.mjs --results <file>` exits 1: "E587 S2: test not found: test/e394-release-sop.test.mjs". Change 1 (R12) deletes test/e394-release-sop.test.mjs, which done ticket docs/tickets/E587.md:54 names as its S2 verification; fixing it needs an edit to E587.md (outside allowed paths; ticket files are kept as history) or another disposition of that test, and the ticket makes no provision. pm: decide the disposition (e.g. an Added-during-build re-baseline of E587's Verification line, human ruling if tickets-as-history applies). Recommended (non-blocking): tools/metrics.ts:104 `"version" in parsed` throws on a non-object JSON line, turning the old per-line skip into fail-open append; add an object guard. review_report: review_reports/review_T-E615-01.md

## Expected-Red Diff

- manifest entries: 111
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e615-remove-releases.test.mjs — S1 — release-engineer is gone from the served surface — ok 3557 — pass
- S2 — test/e615-remove-releases.test.mjs — S2 — An old handoff left at release-engineer can still move on, and nothing new reaches it — ok 3558 — pass
- S3 — test/e615-remove-releases.test.mjs — S3 — A former release closing state no longer frees the lease — ok 3559 — pass
- S4 — test/e615-remove-releases.test.mjs — S4 — The metrics record is written at the judge's PASS — ok 3560 — pass
- S5 — test/e615-remove-releases.test.mjs — S5 — Only doc-writer rows are exempt from the open-task check — ok 3561 — pass
- S6 — test/e615-remove-releases.test.mjs — S6 — The Constitution and the content no longer mention releasing — ok 3562 — pass
- S7 — node scripts/test-lock.mjs -- node --test test/*.test.mjs; then node scripts/check-scenario-tests.mjs --results <file> — suite exit 0 (5237/5239, 2 skipped); check-scenario-tests exit 1: E587 S2 test not found in deleted test/e394-release-sop.test.mjs — fail
- S8 — test/e605-qa-engineer-core.test.mjs — E605 S1 — ok 3517 — pass
- S9 — test/e607-pm-core.test.mjs — E607 S1 — ok 3531 — pass
- S10 — test/e413-pm-question-batch-inline.test.mjs — AC2/AC6: Question Batch Gate action text — ok 2333 — pass
- S11 — test/e426-ticket-scenarios-fixed.test.mjs — AC3: skill-pm carries C-PM2 ... 88 lines — ok 2497 — pass
- S12 — test/e438-origin-fenced-labels.test.mjs — AC-E438-1/2 site 33 — ok 2696 — pass
- S13 — test/e499-batch-rebaseline.test.mjs — S4 — The PM adds the scenario before the cut check — ok 3145 — pass
- S14 — test/e562-agent-map-index.test.mjs — S6: the spec-workshop, ticket-reviewer and pm SOPs — ok 3419 — pass
- S15 — test/e608-drop-design-link.test.mjs — S1 — The pm guide has no design-link column — ok 3538 — pass

## 2026-12-19T10:09:56.573Z — PASS — by code-reviewer

suite-result: 5237/5239 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter=./scripts/scenario-results-node.mjs test/*.test.mjs)

Round 2 APPROVED (review_reports/review_T-E615-01.md, covers T-E615-01..29). Since round 1 only docs/tickets/E587.md status line changed (ruling (d), T-E615-29); full suite 5237/5239 pass, 0 fail, 2 skipped, exit 0; check-scenario-tests --results exit 0 (428 named tests, 137 done tickets); S16 command exit 0; expected-red manifest 111 entries all green, no red off it. Recommended only: tools/metrics.ts:104 non-object line guard; fanout check --base integ/e601-e622 reports OUT docs/tickets/E615.md, the human-ruled amendment (manifest Decisions second 裁決 E615 row, points 2-4), flagged for the integrator.

## Expected-Red Diff

- manifest entries: 111
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e615-remove-releases.test.mjs — S1 — release-engineer is gone from the served surface (full suite) — ok — pass
- S2 — test test/e615-remove-releases.test.mjs — S2 — An old handoff left at release-engineer can still move on, and nothing new reaches it — ok — pass
- S3 — test test/e615-remove-releases.test.mjs — S3 — A former release closing state no longer frees the lease — ok — pass
- S4 — test test/e615-remove-releases.test.mjs — S4 — The metrics record is written at the judge's PASS — ok — pass
- S5 — test test/e615-remove-releases.test.mjs — S5 — Only doc-writer rows are exempt from the open-task check — ok — pass
- S6 — test test/e615-remove-releases.test.mjs — S6 — The Constitution and the content no longer mention releasing — ok — pass
- S7 — command: npm run pretest; test-lock node --test (tap + scenario-results reporters) test/*.test.mjs; check-scenario-tests --results — suite exit 0 (5237 pass, 0 fail, 2 skipped); checker exit 0, 428 named tests — pass
- S8 — test test/e605-qa-engineer-core.test.mjs — E605 S1 (full suite) — ok — pass
- S9 — test test/e607-pm-core.test.mjs — E607 S1 (full suite) — ok — pass
- S10 — test test/e413-pm-question-batch-inline.test.mjs — AC2/AC6 (full suite) — ok — pass
- S11 — test test/e426-ticket-scenarios-fixed.test.mjs — AC3 (full suite) — ok — pass
- S12 — test test/e438-origin-fenced-labels.test.mjs — AC-E438-1/2 site 33 (full suite) — ok — pass
- S13 — test test/e499-batch-rebaseline.test.mjs — S4 (full suite) — ok — pass
- S14 — test test/e562-agent-map-index.test.mjs — S6 (full suite) — ok — pass
- S15 — test test/e608-drop-design-link.test.mjs — S1 — The pm guide has no design-link column (full suite) — ok — pass
- S16 — command: git diff --quiet -I '^status: ' d909732e -- docs/tickets/E587.md && grep -qx '<status line>' docs/tickets/E587.md && test-lock check-scenario-tests --run — exit 0 / exit 0 / exit 0 (428 named tests in 137 done tickets passed) — pass

