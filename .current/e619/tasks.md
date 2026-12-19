<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E619-01 [P0] qa-engineer: write test/e619-lite-post-split.test.mjs covering S1–S3 (raw lite SOP + served teamwork-lite prompt); list red tests in qa_reports/expected-red_e619-lite-post-split.txt | depends_on: none
- [ ] T-E619-02 [P0] qa-engineer: re-baselines per spec Test impact — delete e164-e167 AC6 Cut-Approval-Gate pin; e410 drop two lite rows, AC3 count 13→11; e437 delete site 11 test + lite assertion in three-paths test; context-budget AC2 lean cap to measured size (scratch copy, changes 1–5) with one E619 history line, listed expected-red | depends_on: T-E619-01
- [ ] T-E619-03 [P0] sr-engineer: content/skill-coordinator-lite.md Context changes 1–5 (≥ 2 source files, neutral config example, Ticket cuts go to /teamwork bullet, delete Subagent Reply Watermark Validation, ## Watermark with change 5 line) | depends_on: T-E619-02
