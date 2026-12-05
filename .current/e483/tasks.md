<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E483-01 [P0] qa-engineer: write E483 S1–S3 as tests in test/e483-*.test.mjs with fixtures under test/fixtures/e483/** (real junit reporter run; S3 runs scripts/check-scenario-tests.mjs on a done-ticket fixture naming the quoted test) | depends_on: none
- [ ] T-E483-02 [P0] sr-engineer: in scripts/scenario-results-node.mjs readResults, after the single decode of testcase and testsuite name attributes turn each &quot; back into " (ruling R1); E483 tests green, e427 tests unchanged and green | depends_on: T-E483-01
