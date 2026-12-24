<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E701-01 [P0] qa-engineer: write test/e701-launch-setting.test.mjs for S1 and S2, and list its red tests in qa_reports/expected-red_e701-deny-permission-prompts.txt | depends_on: none
- [ ] T-E701-02 [P0] qa-engineer: put the new expected command into test/e443b-window.test.mjs, test/e468-close-window.test.mjs and test/fixtures/e466/harness.mjs, no title changed, and add the tests that turn red to the expected-red file (S4) | depends_on: none
- [ ] T-E701-03 [P0] sr-engineer: tools/lane-launch.ts, launchCommand adds --settings with the one key before -n, line count kept, and dist/tools/lane-launch.* from npm run build (S1, S2, S4) | depends_on: T-E701-01, T-E701-02
- [ ] T-E701-04 [P1] sr-engineer: docs/config.md, the laneLaunchLimit section, and docs/agent-map.md, the rulings index line for Q25, with the spec's exact texts (S3) | depends_on: T-E701-03
