<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E646-01 [P0] qa-engineer: test/check-no-comments.test.mjs — tests for finding comments, parts, the scope walk, --same-code and exit 2 (S1, S2, S3, S5, S10, S11, S12) in scratch directories and repositories | depends_on: none
- [ ] T-E646-02 [P0] qa-engineer: test/check-no-comments.test.mjs — tests for --cites and --ratchet (S4, S4a, S4b, S6, S13, S14) in scratch repositories | depends_on: T-E646-01
- [ ] T-E646-03 [P0] qa-engineer: test/e558-wiring.test.mjs — a new S7 test pins the new pretest value, the E558 S8 test keeps its title; expected-red list of all new tests; test names filled into the Verification lines of docs/tickets/E646.md | depends_on: T-E646-02
- [ ] T-E646-04 [P0] sr-engineer: scripts/check-no-comments.mjs without comments — arguments, exit codes, comment finder, parts, scope walk, --same-code (S8) | depends_on: T-E646-03
- [ ] T-E646-05 [P0] sr-engineer: scripts/check-no-comments.mjs — --cites and --ratchet | depends_on: T-E646-04
- [ ] T-E646-06 [P1] sr-engineer: ratchet in package.json pretest, docs/agent-map.md npm lifecycle entry, full suite green (S9, S15) | depends_on: T-E646-05
