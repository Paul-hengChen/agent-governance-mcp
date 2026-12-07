<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E534-01 [P0] qa-engineer: run the ticket's S1 and S2 commands on the unchanged CLAUDE.md / CONTRIBUTING.md; record the commands and expected status (S1 green, S2 red) in qa_reports/; no new test file (R11) | depends_on: none
- [x] T-E534-02 [P0] sr-engineer: rewrite CLAUDE.md outside the agc-adapter block (block byte-identical, R19) to describe only the current tool, fixing every CLAUDE.md item of the ticket's known-error list; S1 and the CLAUDE.md half of S2 green | depends_on: T-E534-01
- [x] T-E534-03 [P0] sr-engineer: rewrite CONTRIBUTING.md to describe only the current tool, fixing every CONTRIBUTING.md item of the ticket's known-error list; S2 green | depends_on: T-E534-01
