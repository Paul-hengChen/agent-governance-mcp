<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E504-01 [P0] qa-engineer: write E504 scenarios S1–S6 (docs/tickets/E504.md) as tests in test/e504-*.test.mjs (S6 may be the ticket's grep command) | depends_on: none
- [ ] T-E504-02 [P0] sr-engineer: add the letters-hyphen-digits alternative to TICKET_ID_RE in tools/lane-paths.ts (keep AC6 linear time), add the ABC-123 example to docs/install.md:224, npm run build and commit dist/tools/lane-paths.* until T-E504-01 tests and test/drift-archived-tasks.test.mjs pass | depends_on: T-E504-01
