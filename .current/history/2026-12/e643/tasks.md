<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E643-01 [P0] qa-engineer: write S1/S2 into test/e258a-comment-rule.test.mjs against the spec's exact texts; re-baseline the 11 compose goldens, test/fixtures/e606/expected-core.md and the four zero-headroom caps in test/context-budget.test.mjs (:215, :649, :708, :1058) for S3; write qa_reports/expected-red_e643-constitution-6-code-carries.txt | depends_on: none
- [x] T-E643-02 [P0] sr-engineer: S1 — replace the Comment discipline bullet in content/const-15-core-tail.md with the spec's const6.comment-discipline text, verbatim | depends_on: T-E643-01
- [x] T-E643-03 [P0] sr-engineer: S2 — replace step 5d in content/skill-code-reviewer.md with the spec's reviewer.5d text, verbatim; file must stay ≤ 16466 bytes (size-neutral), else stop and report | depends_on: T-E643-01
- [x] T-E643-04 [P1] sr-engineer: S3 — npm run build and npm test green with both edits in (goldens, expected-core.md and caps match); no edits to qa's tests | depends_on: T-E643-02, T-E643-03
