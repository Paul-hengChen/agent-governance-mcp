<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E698-01 [P0] qa-engineer: S1, S2, S3 in test/e698-agent-ruling.test.mjs and S8 in test/e698-stop-reason.test.mjs; start qa_reports/expected-red_e698-launcher-agent-ruling.txt | depends_on: none
- [ ] T-E698-02 [P0] qa-engineer: S13, S15, S18 in test/e698-used-ruling.test.mjs; only the usage-line constant in test/e465-config, test/e550-relaunch-after-sendback and test/e552-resume-ruled-ticket (titles unchanged); reds added to the expected-red file | depends_on: none
- [ ] T-E698-03 [P0] qa-engineer: S4, S5, S6, S16, S17 in test/e698-awaiting-person.test.mjs; reds added to the expected-red file | depends_on: none
- [ ] T-E698-04 [P0] qa-engineer: S7, S11 in test/e698-reread-manifest.test.mjs; reds added to the expected-red file | depends_on: none
- [ ] T-E698-05 [P0] qa-engineer: S9, S10 in test/e698-start-commit.test.mjs; reds added to the expected-red file | depends_on: none
- [ ] T-E698-06 [P0] qa-engineer: S12, S19 in test/e698-target-change.test.mjs and S14 in test/e698-landed-dependency.test.mjs; reds added to the expected-red file | depends_on: none
- [ ] T-E698-07 [P0] sr-engineer: S8 — tools/ticket-file.ts takes the rest of an unquoted "status: stopped …" line as it stands; build dist/tools/ticket-file.* | depends_on: T-E698-01
- [ ] T-E698-08 [P0] sr-engineer: S1, S2, S3, S13, S15, S18 — in tools/lane-launch.ts which rows rule, the used rows on the lane's record, --source and the agent-ruling prompt; build dist/tools/lane-launch.* | depends_on: T-E698-01, T-E698-02
- [ ] T-E698-09 [P0] sr-engineer: S4, S5, S6, S16, S17 — in tools/lane-launch.ts close, send back and finish a lane that awaits a person; build dist/tools/lane-launch.* | depends_on: T-E698-03, T-E698-08
- [ ] T-E698-10 [P0] sr-engineer: S7 — in tools/lane-launch.ts read the manifest again before each queued request, with running lanes independent of the new text; build dist/tools/lane-launch.* | depends_on: T-E698-04, T-E698-09
- [ ] T-E698-11 [P0] sr-engineer: S9, S10, S11 — in tools/lane-launch.ts check a lane again right before it opens and choose its start commit; build dist/tools/lane-launch.* | depends_on: T-E698-05, T-E698-10
- [ ] T-E698-12 [P0] sr-engineer: S12, S14, S19 — in tools/lane-launch.ts the target branch's changes the primary checkout lacks, and dependencies whose work has not landed; build dist/tools/lane-launch.* | depends_on: T-E698-06, T-E698-11
- [ ] T-E698-13 [P0] qa-engineer: S20 in test/e698-start-commit.test.mjs and S23 in test/e698-reread-manifest.test.mjs; both green from the start, so in the test report and not in the expected-red file | depends_on: none
- [ ] T-E698-14 [P0] qa-engineer: S21, S22 and an S14 subtest for a squash onto a target that had moved (all green from the start), and S24 (red, added to the expected-red file), in test/e698-landed-dependency.test.mjs | depends_on: none
- [ ] T-E698-15 [P0] sr-engineer: S24 — in tools/lane-launch.ts a start ref that is only on origin is read there, and one that names no commit does not count as landed, with dist; S20, S21, S22, S23 confirmed on the build | depends_on: T-E698-12, T-E698-13, T-E698-14
