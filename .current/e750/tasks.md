<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E750-01 [P1] qa-engineer: new usage line in test/fixtures/e466/harness.mjs; tests for S1, S2, S7, S10, S11 in test/e750-*.test.mjs (which record is found and where it is read) | depends_on: none
- [ ] T-E750-02 [P1] qa-engineer: tests for S3, S4, S5, S6, S8, S9, S12, S13, S19 in test/e750-*.test.mjs (reasons, command line, what is left alone); list expected reds | depends_on: T-E750-01
- [ ] T-E750-03 [P1] sr-engineer: record-of --ticket <id> in tools/conductor.ts and dist/tools/conductor.* | depends_on: T-E750-02
- [ ] T-E750-04 [P1] sr-engineer: docs/bridge-contract.md part and Who may start, docs/ticket-format.md item title, docs/config.md sentence (S14, S15, S16, S17, S20) | depends_on: T-E750-03
- [ ] T-E750-05 [P2] sr-engineer: docs/agent-map.md conductor entry and moved line citations (S18), --cites check after the commit | depends_on: T-E750-04
