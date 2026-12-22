<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E637-01 [P1] qa-engineer: run the S1–S3 verification commands of docs/tickets/E637.md on the unchanged documents and record each command with its result in qa_reports/no-new-test_e637-ticket-format-scenario-never.txt (S1 is red before the change; S2 and S3 pass before it and must pass again after it); no test file | depends_on: none
- [ ] T-E637-02 [P1] sr-engineer: docs/ticket-format.md takes the spec's tf.state-change-only subsection word for word directly before "### Filling in the test name later", and docs/agent-map.md:117 cites docs/ticket-format.md:276-278 instead of :268-270, both in the same commit (S1, S2); npm test exits 0 (S3) | depends_on: T-E637-01
