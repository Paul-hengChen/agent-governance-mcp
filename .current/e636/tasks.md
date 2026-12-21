<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E636-01 [P1] qa-engineer: apply docs/tickets/E636.md per-file test actions (e259 AC1 onto langForPath; delete e258b AC8, e422 TICKET_STATUSES assertion, e422-ticket-format-doc AC8, e424 AC11 + section comment; drop unused imports) | depends_on: none
- [ ] T-E636-02 [P1] sr-engineer: delete isScannablePath (tools/comment-scan.ts) and TICKET_STATUSES (tools/ticket-file.ts) with their doc comments; npm run build; commit dist/tools outputs | depends_on: T-E636-01
