# Review — T-E724-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-26T19:27:57.030Z — FAIL — by code-reviewer

suite-result: 5439/5439 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

CHANGES_REQUESTED, one required finding, a test defect. test/e724-agc-conductor.test.mjs:78-79 asserts "an empty argument is not dropped" with `precheck --record ""`; the script answers that and `precheck --record` with the same usage line and exit 2, so the assertion holds also when the empty argument is dropped (shown in a scratch copy: all four tests stayed green). `state ""` tells the two apart (usage and exit 2, against exit 0 for `state`); with it the built code is green and the broken variant is red. The implementation and the install guide meet S1 to S6 and need no change; eight other broken variants each turned a test red. Build without a dist/ difference, dependency audit at level high exit 0, lane scope check 0 out of bounds.

## Expected-Red Diff

- manifest entries: 4
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e724-agc-conductor.test.mjs — S1, in the full suite — green; its empty-argument assertion is loose (the required finding) — pass
- S2 — test/e724-agc-conductor.test.mjs — S2, in the full suite — green — pass
- S3 — test/e724-agc-conductor.test.mjs — S3, in the full suite — green — pass
- S4 — the ticket's S4 command — exit 0 — pass
- S5 — the ticket's S5 command, on the committed branch — exit 0 — pass
- S6 — test/e724-agc-conductor.test.mjs — S6, in the full suite — green — pass

## 2026-12-26T19:47:34.218Z — PASS — by code-reviewer

suite-result: 5439/5439 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Round 2: S1 to S6 are implemented and held by a test or a command. The finding of round 1 is closed: with empty arguments dropped in a scratch copy, the S1 test now fails. Twelve broken variants of the subcommand were tried in scratch copies; eleven turn a test red, the one that trims arguments stays green (optional finding, the code does not trim). The scenario-test checker exits 0; it reads only tickets that are done, so the four tests of E724 were read from the results file by hand: all four passed. Dependency audit at level high: exit 0. Line coverage not measured (the tests run the file in child processes).

## Expected-Red Diff

- manifest entries: 4
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e724-agc-conductor.test.mjs, test S1, in the full suite — ok — pass
- S2 — test/e724-agc-conductor.test.mjs, test S2, in the full suite — ok — pass
- S3 — test/e724-agc-conductor.test.mjs, test S3, in the full suite — ok — pass
- S4 — the S4 command of the ticket — exit 0 — pass
- S5 — the S5 command of the ticket, after the commit, against the merge base with origin/main — exit 0 — pass
- S6 — test/e724-agc-conductor.test.mjs, test S6, in the full suite — ok — pass

