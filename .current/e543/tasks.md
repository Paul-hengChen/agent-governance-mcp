<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E543-01 [P0] qa-engineer (S1, S2, S3): write the three scenarios as new tests in test/e543-*.test.mjs against the served teamwork and pm prompts; write qa_reports/expected-red_e543-coord-lease-pm-path-rule.txt | depends_on: none
- [ ] T-E543-02 [P0] qa-engineer (re-baselines): NEW_PAREN in test/e517-coord-batch-stop-lease.test.mjs and PM_CUT_BEFORE in test/e499-batch-rebaseline.test.mjs per spec Copy / Strings; regenerate test/fixtures/compose-golden/skill-coordinator-monolith.txt on a scratch copy (copy back only that file); teamwork bundle cap (probe 20223) and skill-pm cap (probe 5289) in test/context-budget.test.mjs at measured size, one E543 history line each | depends_on: T-E543-01
- [ ] T-E543-03 [P0] sr-engineer (S1, S2): insert coord.lease-release-close byte for byte into line 11 of content/coord-03-core-fallback.md (after the batch-stop exception's closing paren); npm run build; no test or golden edit | depends_on: T-E543-02
- [ ] T-E543-04 [P0] sr-engineer (S3): insert pm.cut-path-root byte for byte into line 35 of content/skill-pm.md (before the closing paren of the span parenthesis); no test edit; run the full suite | depends_on: T-E543-03
