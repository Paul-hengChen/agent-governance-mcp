<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E487-01 [P0] qa-engineer: write test/e487-manifest-target.test.mjs for S1 (parser), S4 (check default base from target line, check.base-target) and S5 (handoff default target from target line, handoff.target-line); red on the base, listed in qa_reports/expected-red_e487-manifest-target.txt | depends_on: none
- [ ] T-E487-02 [P0] qa-engineer: write test/e487-launcher-target.test.mjs for S2 (wave-2 lanes start from target dev in a dev-only primary; lowest wave from base:), red on the base and appended to the expected-red manifest; record the S3 command and the S6 base run green | depends_on: T-E487-01
- [ ] T-E487-03 [P0] sr-engineer: parser - target header regex and optional Manifest.target in the first-match header loop of tools/fanout-manifest.ts (S1); npm run build (dist/tools/fanout-manifest.*); commit; S1 tests green | depends_on: T-E487-02
- [ ] T-E487-04 [P0] sr-engineer: launcher - startRefFor in tools/lane-launch.ts returns m.target ?? "main" for later waves (S2, S3); npm run build (dist/tools/lane-launch.*); commit; S2 test and node --test test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs green | depends_on: T-E487-03
- [ ] T-E487-05 [P1] sr-engineer: check - default base precedence --base, target: line, recorded 目標分支, main in tools/fanout-manifest.ts runCheck; new base source with the check.base-target message, other messages byte-identical (S4); npm run build; commit; S4 tests, e390 and e177a green | depends_on: T-E487-04
- [ ] T-E487-06 [P1] sr-engineer: handoff - default target precedence --target, target: line, (--check) recorded 目標分支, main in tools/fanout-handoff.ts runHandoff; new target source with the handoff.target-line message (S5); npm run build (dist/tools/fanout-handoff.*); commit; full suite green on a clean tree (S6) | depends_on: T-E487-05
