<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E642-01 [P1] qa-engineer: test/e462-stale-comments-wording.test.mjs part 1 — delete the four AC1 tests with GONE and the visual-cap, mapping, touched-files and chain_path constants; drop the ternary assertion and fix that AC2 title; node --test the file (spec: Current locations) | depends_on: none
- [ ] T-E642-02 [P1] qa-engineer: test/e462-stale-comments-wording.test.mjs part 2 — delete the AC4 gate-count test, the AC6 freeze with FROZEN_SW_SOP, both AC9 tests with their helpers, and the orphans and header wording; node --test the file | depends_on: T-E642-01
- [ ] T-E642-03 [P1] qa-engineer: apply the ticket's list to test/e431-test-first-server-path, test/visual-gate-e2e and test/context-budget (.test.mjs), drop orphans; write qa_reports/no-new-test_e642-stale-test-cleanup-test.txt; run S1, S2, S3, S5 | depends_on: T-E642-02
- [ ] T-E642-04 [P2] sr-engineer: confirm nothing to build (test-only ticket); run npm test (S4) and node scripts/check-scenario-tests.mjs --results <file> per docs/lane-protocol-addendum.md §3, expect exit 0 | depends_on: T-E642-03
