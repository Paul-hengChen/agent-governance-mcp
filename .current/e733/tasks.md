<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E733-01 [P2] qa-engineer: tests for S1 (the list of the AC14 test in test/e427-ci-wiring.test.mjs becomes four steps, title kept), S2 to S5 and S9 in test/e733-check-dist.test.mjs, and the expected-red list | depends_on: none
- [x] T-E733-02 [P2] sr-engineer: scripts/check-dist.mjs and the check:dist entry of package.json (S2 to S6, S9) | depends_on: T-E733-01
- [x] T-E733-03 [P2] sr-engineer: the two CI steps in .github/workflows/ci.yml (S1) | depends_on: T-E733-02
- [x] T-E733-04 [P2] sr-engineer: the two lines of docs/agent-map.md and the two items of CONTRIBUTING.md (S7, S8) | depends_on: T-E733-03
- [x] T-E733-05 [P2] qa-engineer: the test for S12 in test/e733-check-dist.test.mjs (git cannot be run or refuses: exit 2, the reason on standard error, nothing on standard output), both states | depends_on: T-E733-04
