<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E694-01 [P0] qa-engineer: write S1–S8 of docs/tickets/E694.md as tests in `test/e694-*.test.mjs`, update the pinned message and title in `test/e299-check-bookkeeping.test.mjs:173-180` for S5, and list the expected reds in `qa_reports/expected-red_e694-agent-decider-rows.txt` | depends_on: none
- [ ] T-E694-02 [P0] sr-engineer: S1, S2, S3, S4, S6, S8 — add the decider `代理` and the shape check of its rows to `tools/fanout-manifest.ts`, each error naming the row and the part; build `dist/tools/fanout-manifest.*` | depends_on: T-E694-01
- [ ] T-E694-03 [P1] sr-engineer: S5 — add `代理` to the deciders of `scripts/check-bookkeeping.mjs` and name all three values in its message | depends_on: T-E694-01
- [ ] T-E694-04 [P1] sr-engineer: S7 — read `unattendedAfterMinutes` in `tools/config.ts` like `laneLaunchLimit` (positive integer, anything else absent); build `dist/tools/config.*` | depends_on: T-E694-01
