<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E518-01 [P0] qa-engineer: write test/e518-branch-read.test.mjs — S1, S2, S3, S4, S8 (docs/tickets/E518.md) over the e443b stand-ins with a real temp git primary; fixtures under test/fixtures/e518/; record qa_reports/expected-red_e518-close-stopped-lane.txt | depends_on: none
- [ ] T-E518-02 [P0] qa-engineer: write test/e518-unreadable-local.test.mjs — S5 (three keep cases, kept line, exit 0) and S6 (knowledge local reads primary checkout); add to the expected-red list | depends_on: T-E518-01
- [ ] T-E518-03 [P0] sr-engineer: implement the integration-branch second read in the --close-finished pass (spec decisions 1-5, 7): local then origin/<name>, ticket matched by id, close only when all read done, else print `kept <lane> — ticket stopped`; covers S1, S2, S3, S4, S5, S8; rebuild dist/ | depends_on: T-E518-01, T-E518-02
- [ ] T-E518-04 [P1] sr-engineer: implement the knowledge-local branch of the second read (spec decision 6) for S6, rebuild dist/, and run the S7 command green (existing launcher and conductor suites) | depends_on: T-E518-03
