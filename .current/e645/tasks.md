<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E645-01 [P1] qa-engineer: run the S1–S4 verification commands of docs/tickets/E645.md on the unchanged documents and record each command with its result in qa_reports/no-new-test_e645-install-config-docs-describe.txt (all four are red before the change); no test file | depends_on: none
- [ ] T-E645-02 [P1] sr-engineer: docs/install.md:161, docs/config.md:242 and CONTRIBUTING.md:48 take the spec's Copy / Strings texts verbatim, one line for one line, nothing else in the three files changes (S1–S4) | depends_on: T-E645-01
