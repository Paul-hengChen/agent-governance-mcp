<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E706-01 [P0] qa-engineer: write test/e706-named-merge.test.mjs for S1, S2, S3, S4 and S6, fill in their Verification lines in docs/tickets/E706.md, and write qa_reports/expected-red_e706-named-merge.txt | depends_on: none
- [x] T-E706-02 [P0] qa-engineer: move the four size limits in test/context-budget.test.mjs, the byte limit in test/e556-fields-schema.test.mjs and the copy in test/fixtures/e606/expected-core.md as the spec's table says (S1, S2, S4) | depends_on: T-E706-01
- [x] T-E706-03 [P0] qa-engineer: capture test/fixtures/compose-golden/** again in a scratch copy with Text 1 of the spec applied (one generated set, ten files) and copy the files back (S1, S2) | depends_on: T-E706-02
- [x] T-E706-04 [P0] sr-engineer: paste Text 1 into content/const-15-core-tail.md and Text 2 into content/skill-code-reviewer.md until the expected-red tests pass (S1, S2, S3, S4) | depends_on: T-E706-03
- [x] T-E706-05 [P1] sr-engineer: apply Texts 3, 4 and 5 of the spec to docs/ticket-format.md, docs/lane-protocol.md and docs/agent-map.md, compare each moved citation with its line, run the command of S5 to exit 0 (S5, S6) | depends_on: T-E706-04
- [x] T-E706-06 [P1] sr-engineer: replace the fourth point (allowed paths) of the section "A ticket that merges" in docs/ticket-format.md with the corrected one of Text 3 in the spec, so that the section equals Text 3 byte for byte; the command of S5 exits 0 (S5) | depends_on: T-E706-05
