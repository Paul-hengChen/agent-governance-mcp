<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E549-01 [P0] qa-engineer: S1, S2, S3, S3a — add test/e549-cite-prs-remove-reports.test.mjs; re-pin e299 CITE-*/EXIT-0-WITH-NOTES, e295 AC12, render-structure T-E8795-02 coord-03 pair, e438 row 9; write qa_reports/expected-red_e549-cite-prs-remove-reports.txt (spec Cut) | depends_on: none
- [x] T-E549-02 [P0] qa-engineer: S6 — re-capture skill-coordinator-monolith.txt from a scratch coord-03 carrying coord03.cite-pr; lower the teamwork bundle cap in test/context-budget.test.mjs to the measured size with one E549 re-baseline line (never higher) | depends_on: T-E549-01
- [x] T-E549-03 [P0] sr-engineer: S1, S2, S5 — remove check (2) (report-path citations) from scripts/check-bookkeeping.mjs; checks (1),(3),(4) and PREDICATE-PARITY helpers unchanged | depends_on: T-E549-01
- [x] T-E549-04 [P0] sr-engineer: S3, S3a, S6 — apply coord03.cite-pr to content/coord-03-core-fallback.md:65 (delete :66 rationale) and integrator.done-marks to content/skill-integrator.md:198, byte for byte per spec Copy / Strings | depends_on: T-E549-01, T-E549-02
- [x] T-E549-05 [P0] sr-engineer: S4, S5, S7 — one commit git-rm-ing every tracked qa_reports/ and review_reports/ file except first-level e549-token files; run S4 command, npm run -s check:bookkeeping, then node scripts/test-lock.mjs -- npm test | depends_on: T-E549-03, T-E549-04
