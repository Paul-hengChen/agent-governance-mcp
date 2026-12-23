<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E696-01 [P0] qa-engineer: S1, S2, S3 and S8 as tests of release.mjs start and prepare in test/e696-release-unchecked.test.mjs; start qa_reports/expected-red_e696-release-stops-unchecked.txt | depends_on: none
- [x] T-E696-02 [P0] qa-engineer: S4, S5 and S9 as tests of the named-test check in test/e696-check-unchecked.test.mjs; finish the expected-red list | depends_on: T-E696-01
- [x] T-E696-03 [P0] sr-engineer: release.mjs start and prepare stop with DONE_MARK on an unchecked ticket (S1, S2, S3, S8) | depends_on: T-E696-02
- [x] T-E696-04 [P0] sr-engineer: scripts/check-scenario-tests.mjs reads unchecked tickets, and docs/ticket-format.md says so (S4, S5, S6, S9) | depends_on: T-E696-03
- [x] T-E696-05 [P1] sr-engineer: the release manual SKILL.md and references/release-cd.md name the stop (S7) | depends_on: T-E696-04
