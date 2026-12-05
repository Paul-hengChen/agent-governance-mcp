<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E511B-01 [P0] qa-engineer (S1): test/e410-task-alias-content-tail.test.mjs — delete the 'each edited file keeps its line count' test (all seven files, R6); turn the 15 fixed ROWS line numbers into a whole-file search (new span present, old span absent from the file, the new span's line has no Task alias) | depends_on: none
- [x] T-E511B-02 [P0] qa-engineer (S1, S3): delete the served-file line-count pins in test/e443a-integrator-sop.test.mjs (:90), test/e466-integrator-sop.test.mjs (:35, :57), test/e472-integrator-merge.test.mjs (:40, :129; rename the :121 'keeps 269 lines' test), test/e473-close-before-finish.test.mjs (:51, :84); update a docs/tickets/E466|E472|E473.md Verification: test line only if it names a renamed title (none at cut) | depends_on: none
- [x] T-E511B-03 [P1] sr-engineer (S1, S3): confirm nothing to build (test-only ticket); after the coordinator's commit run the S1 and S3 verification commands and record both exit codes | depends_on: T-E511B-01, T-E511B-02
- [x] T-E511B-04 [P1] code-reviewer (S1, S2, S3): judge; reverse check each rewritten assertion (delete its rule sentence in a scratch copy of the served file, run the test, list assertion / deleted sentence / failing test under '## Reverse check' in review_reports/review_T-E511B-*.md); run S1-S3 verbatim; PASS + tw_complete_task | depends_on: T-E511B-03
