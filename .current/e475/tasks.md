<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E475-01 [P0] qa-engineer: write E475 S1 (fresh --artifacts=repo init, commit, real-server tw_get_state then tw_detect_drift/tw_get_next_task -> git status --porcelain empty; also tw_get_state-only) and S2 (re-run init on an initialised workspace -> tasks.md and .current/ byte-identical) as tests in test/e475-init-clean.test.mjs; list the S1 red test in qa_reports/expected-red_e475-init-clean.txt | depends_on: none (note: PASS — review_reports/review_T-E475-01.md)
- [x] T-E475-02 [P0] sr-engineer: bin/agc-init.mjs writes the post-migration _primary trio (v2 index tasks.md, .current/_primary/tasks.md, .current/tasks-index-receipt.json) on a fresh scaffold when .current/_primary/tasks.md is not git-ignored, per specs/e475-init-clean.md Implementation notes, until the E475 tests pass | depends_on: T-E475-01 (note: PASS — review_reports/review_T-E475-01.md (covers))
