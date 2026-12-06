<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E517-01 [P0] qa-engineer: write S1 (served coordinator SOP holds the coord.lease-batch-stop parenthesis exactly once, old `Blocked` counts as held) form absent) and the S3 structure check (title = assertion = measured teamwork cap, one E517 history line) as new tests in test/e517-*.test.mjs; write qa_reports/expected-red_e517-coord-batch-stop-lease.txt per the spec | depends_on: none
- [ ] T-E517-02 [P0] qa-engineer (S2, S3 baselines): on a scratch copy with the Copy string applied, npm run build + node scripts/capture-constitution-golden.mjs, copy back only test/fixtures/compose-golden/skill-coordinator-monolith.txt; set the teamwork bundle cap in test/context-budget.test.mjs (title :633, assertion :670) to the measured size (probe 20177) with one E517 history comment line; no other cap or golden changes | depends_on: T-E517-01
- [ ] T-E517-03 [P0] sr-engineer (S1, S2, S3): replace the parenthesis in line 11 of content/coord-03-core-fallback.md with coord.lease-batch-stop byte for byte (docs/tickets/E517.md Copy / Strings); npm run build; no test or golden edit; run the S3 verification command and the full suite (node scripts/test-lock.mjs -- npm test) | depends_on: T-E517-02
