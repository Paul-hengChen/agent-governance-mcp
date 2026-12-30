<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E749-01 [P0] qa-engineer: write S1-S5 and S7 of docs/tickets/E749.md in the new test/e749-prompt-argument.test.mjs (S1, S2, S3, S7 red; S4, S5 green) | depends_on: none
- [ ] T-E749-02 [P0] qa-engineer: test/e705-role-check-and-start.test.mjs stops asking for the two phrases (title stays); test/context-budget.test.mjs spec-workshop cap, title and message to 17254 (S8); expected-red list per the spec | depends_on: T-E749-01
- [ ] T-E749-03 [P0] sr-engineer: index.ts + dist/index.* - a file, or a relative path that names nothing, is not taken for the workspace path (S1-S3; S4, S5 stay) | depends_on: T-E749-02
- [ ] T-E749-04 [P1] sr-engineer: remove the last paragraph of content/skill-spec-workshop.md with the empty line before it; change the sentence of docs/install.md (S6, S7, S8) | depends_on: T-E749-02
- [ ] T-E749-05 [P2] sr-engineer: docs/bridge-contract.md - the kind of a list line in the table of types and the new paragraph behind the one on checks (S10, S11) | depends_on: T-E749-02
- [ ] T-E749-06 [P2] sr-engineer: correct the four moved citations of docs/agent-map.md, after the code and the SOP are final (S9) | depends_on: T-E749-03, T-E749-04
