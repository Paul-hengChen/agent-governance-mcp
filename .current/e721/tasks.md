<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E721-01 [P2] qa-engineer: tests of S1–S4 (requests, sessions, kinds) in test/e721-sessions.test.mjs; choose the names of the exported functions; start the red-test list qa_reports/expected-red_e721-usage-report.txt | depends_on: none
- [x] T-E721-02 [P2] qa-engineer: tests of S5, S6 and S11 (subagents, time range, model calls) in test/e721-parts.test.mjs; add them to the red-test list | depends_on: T-E721-01
- [x] T-E721-03 [P2] qa-engineer: tests of S7 and S8 (the command, both output forms, exit codes) in test/e721-command.test.mjs; finish the red-test list | depends_on: T-E721-02
- [x] T-E721-04 [P2] sr-engineer: scripts/usage-report.mjs — reading of session records, the choice and kind of sessions, the report of the main sessions; tests of S1–S4 pass | depends_on: T-E721-03
- [x] T-E721-05 [P2] sr-engineer: scripts/usage-report.mjs — subagents, model calls, the time range and the totals; tests of S5, S6 and S11 pass | depends_on: T-E721-04
- [x] T-E721-06 [P2] sr-engineer: scripts/usage-report.mjs — the command with its options, exit codes, text form and JSON form; tests of S7 and S8 pass | depends_on: T-E721-05
- [x] T-E721-07 [P2] sr-engineer: docs/install.md — the section "Usage report (Claude Code only)" after the last one; commands of S9 and S10 exit 0 | depends_on: T-E721-06
