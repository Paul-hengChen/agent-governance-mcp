<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E731-01 [P1] qa-engineer: write the tests for scenarios S1, S2, S3 of docs/tickets/E731.md in test/e731-tool-error-text.test.mjs against the built server over stdio | depends_on: none
- [ ] T-E731-02 [P1] sr-engineer: in index.ts answer a thrown Error with its message alone, write tool name and stack to standard error, add no line above line 97; build and commit dist/index.* | depends_on: T-E731-01
- [ ] T-E731-03 [P2] sr-engineer: append the guide sentence (scenario S4) to the rejection paragraph of docs/architecture.md, adding no line | depends_on: T-E731-02
