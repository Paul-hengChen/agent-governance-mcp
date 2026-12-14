<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E593-01 [P0] qa-engineer: write test/e593-*.test.mjs for S1 (fenced `Red-test manifest:` line names both qa_reports files + delete-only) and S2 (post-fence sentence: ONLY when + qa-engineer); record qa_reports/expected-red_e593-red-test-manifest-brief.txt (S1, S2 red; plus golden byte test only if red) | depends_on: none
- [x] T-E593-02 [P0] sr-engineer: add the `Red-test manifest:` line inside the coord-02 Dispatch Brief Template fence after `Test-file placement:` and the target-conditional sentence after the fence (no backticked gate code); edits content/coord-02-host-dispatch.md only — test files stay qa-engineer's (S1, S2) | depends_on: T-E593-01
- [x] T-E593-03 [P0] qa-engineer: after T-E593-02 (sr-engineer return), regenerate test/fixtures/compose-golden/skill-coordinator-monolith.txt via scripts/capture-constitution-golden.mjs and re-baseline the teamwork bundle cap in test/context-budget.test.mjs to exactly the measured size (title = assertion, one new re-baseline comment line, E517 line untouched) — S3, S4 | depends_on: T-E593-02
