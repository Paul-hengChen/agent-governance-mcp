# Review — T-E548-09

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-08T07:34:18.302Z — PASS — by code-reviewer

suite-result: 5249/5252 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED (Round 2, reopen). T-E548-09: step8aStage gives planStage the tracked changes minus ctx.removedReports, so 8a-1 never runs `git add --update` on a report folder whose only change is 7a's staged removal. The S1a (CI git) test runs real `git ls-files --error-unmatch` before each real `git add --update`. With the fix reverted in a scratch copy it fails with CI's exact message (exit 128, pathspec 'review_reports/' did not match); with the fix it passes. Judge probes under the CI-git model, all green: the S1 fixture, a report tree with another modified tracked archive file (D + M committed), and both folders removed from disk. KEEP UNCHANGED pins intact (planStage + exists filter, add forms, close-out argv, safeSegment, SOP). Dry-run S2/S3 green. fanout check: 25 files, 0 out of bounds. S5 exit 0. npm audit high exit 0. No absolute paths. Optional only: a pre-existing manual `git rm` of a whole STAGE_PATHS dir before prepare, folder left on disk, is outside this diff.

