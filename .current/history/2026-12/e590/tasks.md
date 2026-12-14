<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E590-01 [P0] qa-engineer: write test/e590-evidence-second-ticket.test.mjs covering E590 S1–S5 (scratch lane workspaces + PASS reports; S2 roll-up render; S5 worktree on feat/e578-e579-x), list S6 command scenario, write qa_reports/expected-red_e590-evidence-second-ticket.txt | depends_on: none
- [x] T-E590-02 [P0] sr-engineer: tools/lane-status.ts — add the evidence-token derivation (spec token rule) and use it in checkLaneEvidence for inScope, ticketToken and filter text; voided-ledger fallback keeps the leading id (S1–S4) | depends_on: T-E590-01
- [x] T-E590-03 [P1] sr-engineer: keep featureTicketToken/laneIdFromBranch untouched (S5); npm run build and commit regenerated dist/tools/lane-status.{js,js.map,d.ts,d.ts.map} (S6) | depends_on: T-E590-02
