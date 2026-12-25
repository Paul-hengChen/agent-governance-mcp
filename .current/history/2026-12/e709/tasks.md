<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E709-01 [P0] qa-engineer: write test/e709-short-form-waves.test.mjs for S1–S4 of the ticket (spec Design / Tests); S2 is green before the change and is not on the expected-red list | depends_on: none
- [x] T-E709-02 [P0] qa-engineer: move the pins in test/e423-spec-workshop.test.mjs, test/e480-spec-workshop-sourcing.test.mjs and test/e481-ticket-reviewer.test.mjs and the size limit 3936 to 4118 in test/context-budget.test.mjs (S1, S3, S4), then write qa_reports/expected-red_e709-short-form-waves.txt from a run; it includes S5 of test/e516-spec-workshop-git-grant.test.mjs, which is not edited | depends_on: T-E709-01
- [x] T-E709-03 [P0] sr-engineer: put blocks 1–4 of the spec's Copy / Strings into content/skill-spec-workshop.md, character for character (S1, S3, S4) | depends_on: T-E709-02
- [x] T-E709-04 [P0] sr-engineer: docs/ticket-format.md and README.md get the spec's texts (S5), and three lines of docs/agent-map.md say the same with the quoted words (S6), no line added or removed; the commands of S5 and S6 exit 0 | depends_on: T-E709-03
