<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E569-01 [P0] qa-engineer: record no new test for E569 (S1 device-or-person, S2 command run by code-reviewer; test/** forbidden) in qa_reports/no-new-test_e569-agent-map-deletions.txt | depends_on: none
- [ ] T-E569-02 [P0] sr-engineer: rewrite the Deleted clauses at docs/agent-map.md lines 130, 139, 140, 143 per spec Mechanism A (144 unchanged) | depends_on: T-E569-01
- [ ] T-E569-03 [P0] sr-engineer: re-point the shifted citations in docs/agent-map.md per spec Mechanism B; npm run check:agent-map exit 0 and file <= 102400 bytes (S2) | depends_on: T-E569-02
