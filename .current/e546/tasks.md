<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E546-01 [P0] qa-engineer: S1, S2 — record the ticket's two verification commands as the acceptance checks in qa_reports/expected-red_e546-md-tables-main.txt (both exit 1 on base); no test file (command-verified scenarios) | depends_on: none
- [ ] T-E546-02 [P0] sr-engineer: S1, S2 — docs/ticket-format.md:341-342 move only the line break so no line starts with `| --run)` (command text unchanged); specs/e532-docs-install-arming-http.md:35 K10 row escape each `|` inside the backticked regex as `\|` (meaning unchanged); no other lines | depends_on: T-E546-01
