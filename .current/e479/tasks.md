<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E479-01 [P0] qa-engineer: rewrite test/e471-ticket-bookkeeping.test.mjs for docs/tickets/E479.md S1-S4 (Decisions section in bounds added/edited; Decisions + ## Context edit OUT; printed ticket-file line names five parts; lane-protocol §3 bullet names five parts + 越界), keeping E471 S1-S6 coverage; no new test file, no fixture change | depends_on: none
- [ ] T-E479-02 [P0] sr-engineer: tools/fanout-manifest.ts check — strip ## Decisions made during the work (heading to next ## heading) in ticketWithoutBookkeeping like ## Open question; ticketBookkeepingLine prints spec Copy/Strings check.ticketBookkeeping; implicit lane bookkeeping line unchanged; npm run build for dist/tools/fanout-manifest.* | depends_on: T-E479-01
- [ ] T-E479-03 [P1] sr-engineer: docs/lane-protocol.md §3 own-ticket-file bullet replaced by spec Copy/Strings lp.ownTicketFile (five parts); no other line of the file changes | depends_on: T-E479-01
