<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E547-01 [P0] qa-engineer: S1, S2, S3, S3a, S4 tests (e213, e351, e385, e130 rewrites + test/e547-finish-deletes-reports.test.mjs) and qa_reports/expected-red_e547-finish-deletes-reports.txt | depends_on: none
- [x] T-E547-02 [P0] sr-engineer: S1, S6 — SHIPPED_EVIDENCE_DIRS = ["specs"]; no qa_reports/review_reports harvest or harvest line (bin/agc-init.mjs) | depends_on: T-E547-01, T-E547-05
- [x] T-E547-03 [P0] sr-engineer: S2, S3, S3a, S6 — git rm tracked first-level ticket-token reports on --base in the lane-close commit or a commit of its own; assertPrimaryWritable covers them; empty set no-op (bin/agc-init.mjs) | depends_on: T-E547-02
- [x] T-E547-04 [P1] sr-engineer: S4, S5, S6 — check warnings, usage --shipped, coord-03:17, docs/lane-protocol.md:44,48, docs/install.md finish steps; full suite last | depends_on: T-E547-03, T-E547-05
- [x] T-E547-05 [P0] qa-engineer: S5 — on a scratch copy apply e547.coord03-17, regenerate golden (copy back monolith only), set teamwork cap to measured with E547 re-baseline line; both expected-red | depends_on: T-E547-01
