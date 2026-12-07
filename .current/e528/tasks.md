<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E528-01 [P0] qa-engineer: delete the document-reading assertions from the 8 owned test files per specs/e528-doc-reads-tickets.md (per-file list; delete test/e427-ticket-format-doc.test.mjs whole; keep non-document assertions byte-unchanged; exact retitles for e425 AC5/AC10, e428 AC4/AC5(format text)/AC12, e513 S12, e513-trial S8); S1 + S2 commands exit 0 | depends_on: none
- [ ] T-E528-02 [P0] sr-engineer: edit docs/tickets/E513.md lines 139 (S8 new title), 161 (S11: automated test + removed-by-E528 sentence), 168 (S12 new title) per the spec's R14 section; run S1, S2, S3 commands, all exit 0 | depends_on: T-E528-01
