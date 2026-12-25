<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E718-01 [P0] qa-engineer: write test/e718-launch-options.test.mjs for S1, S2, S3, S4 and S6 against the spec's Interfaces (a second test/e718-*.test.mjs file if it passes 300 lines), and list the red tests in qa_reports/expected-red_e718-launch-options.txt | depends_on: none
- [ ] T-E718-02 [P0] qa-engineer: write test/e718-deny-rules.test.mjs for S5 with the spec's exact title; in test/e701-launch-setting.test.mjs delete the S1 test and the helpers only it used, and let S2 expect a lane's settings; add the red tests to the expected-red file (S5, S9) | depends_on: none
- [ ] T-E718-03 [P0] qa-engineer: re-baseline test/e443b-window.test.mjs, test/e468-close-window.test.mjs, test/e466-rotation.test.mjs, test/e466-window-state.test.mjs and test/fixtures/e466/harness.mjs to the new command, no title changed; add the tests that turn red to the expected-red file (S10) | depends_on: none
- [ ] T-E718-04 [P0] sr-engineer: tools/config.ts, the launchOptions key, its types and resolveLaunchOptions, and dist/tools/config.* from npm run build (S1, S3) | depends_on: T-E718-01
- [ ] T-E718-05 [P0] sr-engineer: tools/lane-launch.ts, launchCommand with kind, options and the deny rules, the launcher's use of the key and its line for an unusable value, and dist/tools/lane-launch.* from npm run build (S1, S2, S3, S4, S5, S10) | depends_on: T-E718-02, T-E718-03, T-E718-04
- [ ] T-E718-06 [P0] sr-engineer: tools/conductor.ts, resolveConductorLaunchOptions and the two places that open a window, and dist/tools/conductor.* from npm run build (S1, S2, S3, S5, S6, S10) | depends_on: T-E718-05
- [ ] T-E718-07 [P1] sr-engineer: docs/config.md, the key's row and section, the windows' refusals and limits, and the conductor's section (S7); docs/tickets/E701.md, only the S1 Verification line (S9) | depends_on: T-E718-06
- [ ] T-E718-08 [P1] sr-engineer: docs/agent-map.md, last and after the code is final: the git line of §6 names the deny rules, every citation into the three changed modules points at the line it meant, npm run agent-map leaves no difference (S8) | depends_on: T-E718-07
