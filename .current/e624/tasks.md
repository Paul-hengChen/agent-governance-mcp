<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E624-01 [P0] qa-engineer: run the S1-S7 verification commands of docs/tickets/E624.md against the unchanged docs; record each command and its pre-change result in qa_reports/no-new-test_e624-user-guides.txt (no test file, test/** forbidden) | depends_on: none
- [x] T-E624-02 [P0] sr-engineer: docs/config.md .current/skill-<role>.md section drops the five core-SOP roles from the override list, the who-reads sentence excepts them, pm/QA use cases point to roleGuides or are dropped (S1); the override caveat example names a file still read (S2); headings unchanged | depends_on: T-E624-01
- [x] T-E624-03 [P1] sr-engineer: docs/config.md one meaning of role guide - definitions list gets a Role guide item naming roleGuides and a Role SOP/Core SOP item for agc's per-role text; body text (lines ~6, 9, 149, 159, 470, 478, 530, 567, 599) uses role SOP for agc's text; headings unchanged (S3) | depends_on: T-E624-02
- [x] T-E624-04 [P1] sr-engineer: docs/config.md key table gains an architectureMap row (string path; read by the spec-workshop, ticket-reviewer and pm prompts and tw_switch_role for pm and ticket-reviewer) with the header's cell count; check-md-tables passes (S4) | depends_on: T-E624-03
- [x] T-E624-05 [P1] sr-engineer: docs/arming.md token-budget paragraph says the coordinator stops at 80% of tokenBudgetPerFeature (S5); docs/http-mode.md share-state bullet says committing .current/<lane>/ needs agc init --artifacts=repo (S6); docs/install.md hook-misconfigured bullet names AGC_SERVER_ROOT, TEAMWORK_SERVER_ROOT and SDD_SERVER_ROOT (S7); matcher lines untouched (E628) | depends_on: T-E624-01
