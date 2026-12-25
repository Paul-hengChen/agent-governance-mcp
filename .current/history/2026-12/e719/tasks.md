<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E719-01 [P2] qa-engineer: tests for the status watch, scenarios S1–S5 and S14 (test/e719-status-watch.test.mjs) | depends_on: none
- [x] T-E719-02 [P2] qa-engineer: change or delete the older status watch tests that no longer hold (test/e178b-lane-watch.test.mjs, test/e223-watch-rearm-gone.test.mjs) | depends_on: T-E719-01
- [x] T-E719-03 [P2] qa-engineer: tests for the mailbox watch, scenarios S6–S8 (test/e719-mailbox-watch.test.mjs) | depends_on: none
- [x] T-E719-04 [P2] qa-engineer: tests for the two SOP texts, scenarios S9 and S10 (test/e719-sop-texts.test.mjs), and the golden test/fixtures/compose-golden/skill-coordinator-monolith.txt captured from the ticket's literal wording on a scratch copy | depends_on: none
- [x] T-E719-05 [P2] qa-engineer: context budget in characters, scenario S12 (test/context-budget.test.mjs, S5 of test/e516-spec-workshop-git-grant.test.mjs, S3 of test/e517-coord-batch-stop-lease.test.mjs, new test/e719-context-budget.test.mjs) | depends_on: T-E719-04
- [x] T-E719-06 [P2] sr-engineer: the status watch prints a lane in three cases only and lists every lane at expiry, usage text, rebuilt output; builds S1–S5 and S14 (tools/lane-status.ts, dist/tools/lane-status.*) | depends_on: T-E719-01, T-E719-02
- [x] T-E719-07 [P2] sr-engineer: the mailbox watch holds back acks that answer no proposal; builds S6–S8 (scripts/mailbox-watch.mjs) | depends_on: T-E719-03
- [x] T-E719-08 [P2] sr-engineer: the ticket's texts 3 a–3 g copied literally, line counts of the SOP and the lane rules unchanged; builds S9–S13 (content/skill-integrator.md, content/coord-01-core-head.md, docs/lane-protocol.md) | depends_on: T-E719-04, T-E719-05
