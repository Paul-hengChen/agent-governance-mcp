# Review — T-E695-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-23T06:29:41.595Z — FAIL — by code-reviewer

suite-result: 5100/5100 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Test defect; the implementation is correct in every case tried and no code change is asked. Append scenarios and tests for: (1) a dependency that is merged but whose ticket still reads stopped — awaiting manual verification does not hold its dependent, in the launcher and in the conductor; (2) under waveDoneAt pr-open a stopped lane whose worktree exists still holds its dependents in the conductor; (3) a lane with a launch record (window gone) whose dependency is stopped and unmerged is not held: the launcher resumes it; (4) a lane whose launch record is running and whose ticket still reads stopped is not stopped for the conductor. Each fact was removed in a scratch copy and the 60 test files that use either program stayed as green as the control, while the behaviour changed. Report: review_reports/review_T-E695-01.md.

## Expected-Red Diff

- manifest entries: 12
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e695-launcher.test.mjs S1, in the full suite — ok — pass
- S2 — test/e695-launcher.test.mjs S2, in the full suite — ok — pass
- S3 — test/e695-launcher.test.mjs S3, in the full suite — ok — pass
- S4 — test/e695-launcher.test.mjs S4, in the full suite — ok — pass
- S5 — test/e695-launcher.test.mjs S5, in the full suite — ok — pass
- S6 — test/e695-conductor.test.mjs S6, in the full suite — ok — pass
- S7 — test/e695-conductor.test.mjs S7, in the full suite — ok — pass
- S8 — test/e695-conductor.test.mjs S8, in the full suite — ok — pass
- S9 — test/e695-conductor.test.mjs S9, in the full suite — ok — pass
- S10 — test/e695-sop.test.mjs S10, in the full suite — ok — pass
- S11 — grep 'A later wave starts' docs/agent-map.md | grep -q 'held' — exit 0 — pass
- S12 — test/e695-conductor.test.mjs S12, in the full suite — ok — pass
- S13 — test/e695-conductor.test.mjs S13, in the full suite — ok — pass
- S14 — test/e695-conductor.test.mjs S14, in the full suite — ok — pass
- S15 — test/e695-launcher.test.mjs S15, in the full suite — ok — pass
- S16 — test/e695-launcher.test.mjs S16, in the full suite — ok — pass
- S17 — test/e695-conductor.test.mjs S17, in the full suite — ok — pass

## 2026-12-23T06:58:19.804Z — PASS — by code-reviewer

suite-result: 5119/5119 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Round 2: the four required findings of round 1 are closed; each fault, inserted again on its own, turns a test red. S18-S36 follow from the ticket, its decisions or the spec and add no new behaviour. No source, build output, SOP or map line changed since round 1. Report: review_reports/review_T-E695-01.md.

## Expected-Red Diff

- manifest entries: 12
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e695-launcher.test.mjs S1, in the full suite — ok — pass
- S2 — test/e695-launcher.test.mjs S2, in the full suite — ok — pass
- S3 — test/e695-launcher.test.mjs S3, in the full suite — ok — pass
- S4 — test/e695-launcher.test.mjs S4, in the full suite — ok — pass
- S5 — test/e695-launcher.test.mjs S5, in the full suite — ok — pass
- S6 — test/e695-conductor.test.mjs S6, in the full suite — ok — pass
- S7 — test/e695-conductor.test.mjs S7, in the full suite — ok — pass
- S8 — test/e695-conductor.test.mjs S8, in the full suite — ok — pass
- S9 — test/e695-conductor.test.mjs S9, in the full suite — ok — pass
- S10 — test/e695-sop.test.mjs S10, in the full suite — ok — pass
- S11 — grep 'A later wave starts' docs/agent-map.md | grep -q 'held' — exit 0 — pass
- S12 — test/e695-conductor.test.mjs S12, in the full suite — ok — pass
- S13 — test/e695-conductor.test.mjs S13, in the full suite — ok — pass
- S14 — test/e695-conductor.test.mjs S14, in the full suite — ok — pass
- S15 — test/e695-launcher.test.mjs S15, in the full suite — ok — pass
- S16 — test/e695-launcher.test.mjs S16, in the full suite — ok — pass
- S17 — test/e695-conductor.test.mjs S17, in the full suite — ok — pass
- S18 — test/e695-launcher.test.mjs S18, in the full suite — ok — pass
- S19 — test/e695-launcher.test.mjs S19, in the full suite — ok — pass
- S20 — test/e695-conductor.test.mjs S20, in the full suite — ok — pass
- S21 — test/e695-conductor.test.mjs S21, in the full suite — ok — pass
- S22 — test/e695-conductor.test.mjs S22, in the full suite — ok — pass
- S23 — test/e695-launcher.test.mjs S23, in the full suite — ok — pass
- S24 — test/e695-launcher.test.mjs S24, in the full suite — ok — pass
- S25 — test/e695-conductor.test.mjs S25, in the full suite — ok — pass
- S26 — test/e695-conductor.test.mjs S26, in the full suite — ok — pass
- S27 — test/e695-conductor.test.mjs S27, in the full suite — ok — pass
- S28 — test/e695-conductor.test.mjs S28, in the full suite — ok — pass
- S29 — test/e695-conductor.test.mjs S29, in the full suite — ok — pass
- S30 — test/e695-conductor.test.mjs S30, in the full suite — ok — pass
- S31 — test/e695-conductor.test.mjs S31, in the full suite — ok — pass
- S32 — test/e695-conductor.test.mjs S32, in the full suite — ok — pass
- S33 — test/e695-conductor.test.mjs S33, in the full suite — ok — pass
- S34 — test/e695-conductor.test.mjs S34, in the full suite — ok — pass
- S35 — test/e695-launcher.test.mjs S35, in the full suite — ok — pass
- S36 — test/e695-launcher.test.mjs S36, in the full suite — ok — pass

