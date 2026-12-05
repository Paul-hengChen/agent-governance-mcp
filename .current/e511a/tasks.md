<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E511A-01 [P0] qa-engineer: E511a S1/S3 — in test/e474-question-relay.test.mjs and test/e476-origin-main-reads.test.mjs: delete served-file line-count asserts, replace fixed lines[n] indexes and frozen before-lines (SOP_LINE_10 in e476) with heading/text lookups that keep each rule check, rename tests whose titles name removed pins or line numbers, and update the matching Verification: test lines in docs/tickets/E474.md and docs/tickets/E476.md (nothing else in those files) | depends_on: none
- [ ] T-E511A-02 [P0] qa-engineer: E511a S1/S3 — same rewrite in test/e488-sop-reads.test.mjs and test/e490-wave-done-host.test.mjs (line-count asserts deleted, fixed lines[n] indexes and frozen before-lines such as LINE_10_HEAD (e488), LINE14_BEFORE / LINE17_BEFORE (e490) replaced by heading/text lookups keeping each rule check, renamed titles), and update the matching Verification: test lines in docs/tickets/E488.md and docs/tickets/E490.md (nothing else in those files) | depends_on: none
- [ ] T-E511A-03 [P0] qa-engineer: E511a S1/S3 — same rewrite in test/e493-launcher-precheck.test.mjs (line-count asserts deleted, fixed lines[n] indexes and the frozen LINE14_BEFORE replaced by heading/text lookups keeping each rule check, renamed titles), and update the matching Verification: test lines in docs/tickets/E493.md (nothing else in that file) | depends_on: none
- [ ] T-E511A-04 [P1] qa-engineer: E511a S1/S3 (R12) — remove the whole-file conductor SOP comparison from test/e466-prompt.test.mjs (:32 read, :160 assert; other assertions and test titles stay) and delete test/fixtures/e466/skill-conductor.expected.md (formerly cut as T-E511A-02) | depends_on: none
