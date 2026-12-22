<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E633-01 [P1] qa-engineer: remove the assertions in test/e431-test-first-server-path.test.mjs, test/e462-stale-comments-wording.test.mjs and test/visual-gate-e2e.test.mjs that match comment text of tools/transitions.ts, keep the code checks of the same tests (S3); write qa_reports/no-new-test_e633-delete-comment-tools-transitions.txt | depends_on: none
- [x] T-E633-02 [P1] sr-engineer: delete every comment in tools/transitions.ts with the code unchanged; npm run build and commit dist/tools/transitions.* (S1, S2, S5, S6) | depends_on: T-E633-01
- [x] T-E633-03 [P1] sr-engineer: re-point the citations of tools/transitions.ts and of the usage hook's appendUsageRecord call in docs/agent-map.md to the edited files, per the spec's citation table (S4) | depends_on: T-E633-02
