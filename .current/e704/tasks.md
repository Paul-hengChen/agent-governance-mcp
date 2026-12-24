<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E704-01 [P0] qa-engineer: write test/e704-conductor-precheck.test.mjs for S1 to S5 and S7 to S9 (spec Design, Tests), move the usage line in test/fixtures/e466/harness.mjs, write qa_reports/expected-red_e704-conductor-precheck.txt | depends_on: none
- [x] T-E704-02 [P0] sr-engineer: precheck in tools/conductor.ts (arguments, usage line, the six checks in order without early return, the texts of the spec), openWith unchanged; dist/tools/conductor.* (S1, S2, S3, S4, S5, S7, S8, S9) | depends_on: T-E704-01
- [x] T-E704-03 [P1] sr-engineer: the paragraph on precheck in docs/config.md and the three citations of tools/conductor.ts in docs/agent-map.md re-pointed by content; S6 command and check:agent-map exit 0 (S6) | depends_on: T-E704-02
