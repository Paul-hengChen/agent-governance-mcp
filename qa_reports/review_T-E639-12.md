# Review — T-E639-12

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-21T11:08:10.151Z — FAIL — by code-reviewer

suite-result: 5251/5253 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Round 1 CHANGES_REQUESTED (scenario defect). All per-file actions in the ticket match the diff; canonical tests kept; disclosed extras (title/header trims, unused-name removals, e428 AC12 rewrite, kept e434 post-rejection visual_round check) accepted; S1-S7 all pass; suite exit 0, 5251/5253, 0 fail, 2 skipped. Blocking: node scripts/check-scenario-tests.mjs --results <file> exits 1 with 2 problems: docs/tickets/E612.md:195 (S8) and docs/tickets/E615.md:248 (S11) name, as Verification: test, the e426 AC3 title ending 'the file has 88 lines', which the ticket's e426 action renamed (test/e426-ticket-scenarios-fixed.test.mjs:119). The checker requires those Verification lines updated in the same change, but neither file is in E639's allowed paths. pm: amend the cut (add the two ticket files to allowed paths with an action to update or retire those two Verification lines), then qa-engineer applies it. Optional: two added comments restate code (e434:596, e428:481); e432 HB unused (pre-existing). Report: review_reports/review_T-E639-05.md.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- S1 — npm run pretest; node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs — exit 0; 5251/5253 pass, 0 fail, 2 skipped — pass
- S2 — ! grep -nE count/version literal pattern over the 28 listed owned files — exit 0, no hit — pass
- S3 — ! grep -nE BASE_SHA|END_SHA|LANE_END_SHA|doc-file mapping test/e433 test/e434 — exit 0, no hit — pass
- S4 — ! grep -nF old qa_review match && grep -q never in && node --test test/e43-test-file-ask-at-dispatch.test.mjs — exit 0; 11/11 pass — pass
- S5 — test -f new e360/e412 names && ! test -e old names — exit 0 — pass
- S6 — grep -cE AC3|AC7|boundary titles = 5 && ! grep AC1|AC2|AC8 in test/e419 — exit 0 — pass
- S7 — grep -q ^test("AC-B11: test/e393-builder-judge-core.test.mjs — exit 0 — pass

## 2026-12-22T02:45:17.884Z — PASS — by code-reviewer

suite-result: 5251/5253 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Round 2 PASS at 8c36b8c1 (lane contains origin/main via d532c945). The round-1 scenario defect is resolved: E612 S8 and E615 S11 name the current e426 AC3 title (67275261, R19-R21), one line each. check-scenario-tests --results exit 0 (488 named tests in 154 done tickets); check-tickets exit 0 on E612, E615, E639; fanout check e639 exit 0, 0 out of bounds; pretest exit 0; npm audit --audit-level=high exit 0. The 2 skips are the e130 history-dependent tests. check:md-tables exits 1 only on docs/discussions/2026-12-16-role-guide-pm.md, identical to origin/main. No required finding. Review: review_reports/review_T-E639-05.md.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- S1 — npm run pretest, then the npm test suite under scripts/test-lock.mjs with the tap and scenario-results reporters — exit 0; 5251 of 5253 passed, 0 failed, 2 skipped — pass
- S2 — the ticket's S2 grep for count and version literals over the 28 listed files — exit 0, nothing found — pass
- S3 — the ticket's S3 grep for fixed-commit constants and the mapping in e433 and e434 — exit 0, nothing found — pass
- S4 — the ticket's S4 greps and node --test test/e43-test-file-ask-at-dispatch.test.mjs — exit 0 — pass
- S5 — the ticket's S5 test -f / ! test -e chain on the e360 and e412 names — exit 0 — pass
- S6 — the ticket's S6 title count on test/e419-retired-write-mechanisms.test.mjs — exit 0; 5 kept, AC1/AC2/AC8 gone — pass
- S7 — the ticket's S7 grep for the AC-B11 title in test/e393-builder-judge-core.test.mjs — exit 0 — pass

