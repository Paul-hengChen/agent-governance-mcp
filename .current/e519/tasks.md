<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E519-01 [P0] qa-engineer: write E519 S1 and S3 as tests in test/e519-plan-once.test.mjs with a call-counting git runner (manifest cat-file reads on target = 2; ls-tree on exactly .current/history/ = 1 in S3; exact output lines); list red tests in qa_reports/expected-red_e519-plan-once.txt; S2 = existing suites | depends_on: none
- [ ] T-E519-02 [P0] sr-engineer: in conductorWaveDone (tools/conductor.ts) reuse the planAfterWave result from the integrator-open branch at the post-closeFinished step instead of recomputing (wave-closed start still computes once); npm run build (dist/tools/conductor.*); S1, S3 tests and the S2 command green (E519 S1-S3) | depends_on: T-E519-01
