<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E734-01 [P0] qa-engineer: write the tests of the ticket checker (E734 S1, S2, S3, S4, S5) in test/e734-ticket-checker.test.mjs | depends_on: none
- [x] T-E734-02 [P0] qa-engineer: test of the served spec-workshop step 5 (E734 S8) in test/e734-spec-workshop-search.test.mjs; cap, title and message 17418 in test/context-budget.test.mjs (S9); new sentences in the run of test/e481-ticket-reviewer.test.mjs, title unchanged; expected-red list, with e516 S5 and e719 S12 on it | depends_on: T-E734-01
- [x] T-E734-03 [P0] sr-engineer: check-tickets reports a test scenario that has a document read (E734 S1, S3; S2, S4, S5 stay green) in tools/ticket-file.ts, build dist/tools/ticket-file.* | depends_on: T-E734-02
- [x] T-E734-04 [P1] sr-engineer: copy the ticket's blocks into docs/ticket-format.md (paragraph, section, changed words) and content/skill-spec-workshop.md step 5 (E734 S6, S7, S8, S9) | depends_on: T-E734-03
- [x] T-E734-05 [P2] sr-engineer: change the four handwritten lines of docs/agent-map.md (E734 S10) | depends_on: T-E734-04
