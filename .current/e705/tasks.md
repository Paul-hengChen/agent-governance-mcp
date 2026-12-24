<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E705-01 [P0] qa-engineer: write test/e705-role-check-and-start.test.mjs for S1, S2 (prompt render and tw_switch_role) and S3 (prompt render), fill in the Verification lines of docs/tickets/E705.md, and write qa_reports/expected-red_e705-role-check-and-start.txt | depends_on: none
- [x] T-E705-02 [P0] qa-engineer: move the pins in test/context-budget.test.mjs, test/e481-ticket-reviewer.test.mjs, test/e559-premise-check.test.mjs and test/e622-ticket-reviewer-docs.test.mjs as the spec's table says, three test titles included (S1, S2) | depends_on: T-E705-01
- [x] T-E705-03 [P0] qa-engineer: change the one Verification line that names a renamed test title in each of docs/tickets/E481.md, docs/tickets/E559.md and docs/tickets/E622.md, nothing else there (S2) | depends_on: T-E705-02
- [x] T-E705-04 [P0] sr-engineer: paste Texts 1, 2 and 3 of the spec into content/skill-spec-workshop.md and content/skill-ticket-reviewer.md until the expected-red tests pass (S1, S2, S3) | depends_on: T-E705-03
- [x] T-E705-05 [P1] sr-engineer: apply Text 4 of the spec to docs/agent-map.md, compare every moved citation with the SOP, run the command of S4 and npm run check:agent-map to exit 0 (S4) | depends_on: T-E705-04
