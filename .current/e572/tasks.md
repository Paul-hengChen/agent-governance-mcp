<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E572-01 [P0] qa-engineer: tests for docs/tickets/E572.md S1, S2, S3 in test/e572-own-ticket-unparsed.test.mjs (two-ticket lane; unparsed second file OUT line with parse reason; branch copy decides over working tree, both directions; both files parse → exit 0 and both in the ticket bookkeeping line); write qa_reports/expected-red_e572-own-ticket-from-branch.txt | depends_on: none
- [x] T-E572-02 [P0] sr-engineer: S2, S3 — ownTicketFiles lists, reads (git show branch:path) and parses the lane's own ticket files from the lane branch, matching ids as lookupTicketFiles does; no working-tree ticket read in check; tools/fanout-manifest.ts stays >= 2871 lines; npm run build (tools/fanout-manifest.ts, dist/tools/fanout-manifest.*) | depends_on: T-E572-01
- [x] T-E572-03 [P0] sr-engineer: S1 — an unparsed own ticket file changed on the branch is out of bounds; its OUT line carries, two spaces after the path, the lookupTicketFiles parse message (spec Copy / Strings check.out-unparsed); exit codes and other lines unchanged; npm run build, npm run check:agent-map exit 0, full suite green (tools/fanout-manifest.ts, dist/tools/fanout-manifest.*) | depends_on: T-E572-02
