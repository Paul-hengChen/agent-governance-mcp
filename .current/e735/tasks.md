<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E735-01 [P0] qa-engineer: write the tests of the question line (scenarios S1, S2, S3) in test/e735-event-fields.test.mjs, spec specs/e735-event-fields.md | depends_on: none
- [ ] T-E735-02 [P0] qa-engineer: write the test of the list line (S4) in test/e735-event-fields.test.mjs, add the new fields to the whole-line expectations of test/e723-conductor-events.test.mjs (titles unchanged), write the expected-red list | depends_on: T-E735-01
- [ ] T-E735-03 [P1] sr-engineer: declare the four question fields and the two list fields in the line types of tools/conductor-events.ts, optional until T-E735-05 writes them; build and commit dist/tools/conductor-events.* | depends_on: T-E735-02
- [ ] T-E735-04 [P1] sr-engineer: list in tools/unattended.ts hands the ruling numbers and the waiting checks to its caller, printed text unchanged (S4); build and commit dist/tools/unattended.* | depends_on: T-E735-03
- [ ] T-E735-05 [P1] sr-engineer: in tools/conductor.ts, check reads the subject words into the question line and the list line carries rulings and checks (S1, S2, S3, S4), and makes rulings and checks of the list line required in tools/conductor-events.ts (rebuild its dist); build and commit dist/tools/conductor.* | depends_on: T-E735-04
- [ ] T-E735-06 [P2] sr-engineer: the question and list rows and notes of docs/bridge-contract.md and the subject rule in Asking and waiting of docs/unattended-mode.md (S5, S6) | depends_on: T-E735-05
- [ ] T-E735-07 [P2] sr-engineer: correct the line numbers of the citations in docs/agent-map.md that the change moved, none added or removed (S7) | depends_on: T-E735-06
