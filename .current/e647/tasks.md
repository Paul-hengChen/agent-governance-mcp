<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E647-01 [P0] qa-engineer: test/e513-trial.test.mjs, test/error-code-contract.test.mjs and test/e408-core-task-alias-tail.test.mjs lose the parts that read deleted comments; the Verification lines of docs/tickets/E513.md S8 and docs/tickets/E606.md S9 follow (S5, S6) | depends_on: none
- [ ] T-E647-02 [P0] qa-engineer: test/e558-wiring.test.mjs and test/e427-ci-wiring.test.mjs pin the full check in pretest and the last CI step, the ratchet tests go from test/check-no-comments.test.mjs; the Verification lines of docs/tickets/E646.md S6, S7, S14 follow and S8 of docs/tickets/E647.md names its test; expected-red list (S8, S9) | depends_on: T-E647-01
- [ ] T-E647-03 [P0] sr-engineer: run the uncommitted deletion script over every source file, prove the code unchanged, rebuild dist/, the three test files of T-E647-01 green on the result (S1, S2, S4, S5, S6); script output, not counted (R28) | depends_on: T-E647-02
- [ ] T-E647-04 [P0] sr-engineer: docs/agent-map.md and docs/dependency-advisories.md cite the new line numbers, the 17 comment-line citations and the four places --cites does not settle by reading; docs/gate-retro-procedure.md gives the grep command (S3, S7) | depends_on: T-E647-03
- [ ] T-E647-05 [P0] sr-engineer: check:no-comments in package.json, pretest and .github/workflows/ci.yml, the ratchet mode deleted from scripts/check-no-comments.mjs, docs/agent-map.md entries and CLAUDE.md, S3 again, full suite green (S3, S8, S9, S10, S11, S12, S13) | depends_on: T-E647-04
