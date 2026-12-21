<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E635-01 [P1] qa-engineer: E635 — apply the ticket's Per-file test actions (delete the reverse tests and their orphaned imports/helpers/comments in test/lane-migrate.test.mjs, e125a, e125c, e123b9; rewrite CALLERS1 and the e123b9 Round 2 title; fix the lane-paths.test.mjs:132 comment; delete test/fixtures/e125c-frozen/tasks-index-receipt.json and its FROZEN entry); write S1/S2/S4/S5 as verification commands, record expected reds (S1/S2 until the code goes) | depends_on: none
- [ ] T-E635-02 [P1] sr-engineer: E635 — delete migrateLaneToFlat, migrateLaneToFlatLocked, migratePrimaryReverse, migrateFeatReverse and every helper/type/constant/import only they use (keep MARKER_LANE_RE); drop the reverse alternative from TASKS_LEDGER_ABSENT; delete the reverse comments (trim the lane-migrate.ts header to the forward direction) in lane-migrate.ts, tasks-lane-migrate.ts, lane-paths.ts, config.ts; stop docs/schema-versions.md and docs/lane-protocol-addendum.md describing a reverse migration; npm run build and commit dist (S1–S5 green) | depends_on: T-E635-01
