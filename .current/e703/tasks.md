<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E703-01 [P0] qa-engineer: write test/e703-constitution-every-session.test.mjs for S1 to S5 (spec Design, Tests) | depends_on: none
- [x] T-E703-02 [P0] qa-engineer: remove or turn round the checks of the omission in test/context-budget.test.mjs, test/prompt-state-footer.test.mjs and test/e137-render-sanitise.test.mjs; write qa_reports/expected-red_e703-constitution-every-session.txt (S1, S2, S3) | depends_on: T-E703-01
- [x] T-E703-03 [P0] sr-engineer: index.ts keeps no memory, reads no marker and stops passing omitConstitution; bin/agent-governance-context.mjs writes no marker; the .gitignore entry goes; dist/** (S1, S2, S3) | depends_on: T-E703-02
- [x] T-E703-04 [P0] sr-engineer: prompts/build.ts drops omitConstitution and the omission text and exports one function that composes the constitution; tools/role.ts returns it in the field constitution before sop, with the new instruction; dist/** (S1, S4) | depends_on: T-E703-03
- [x] T-E703-05 [P0] sr-engineer: tools/registry.ts gets an optional _meta, set for tw_switch_role to anthropic/maxResultSizeChars 200000, and the new tool description; then index.ts passes _meta on in the list of tools; dist/** (S5) | depends_on: T-E703-04
- [x] T-E703-06 [P1] sr-engineer: docs/architecture.md, docs/config.md, CLAUDE.md (same line count) and docs/agent-map.md with all moved citations re-pointed; S6 command and check:agent-map exit 0 (S6) | depends_on: T-E703-05
