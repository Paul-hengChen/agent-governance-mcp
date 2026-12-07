<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E536-01 [P0] qa-engineer: run E536 S1–S3 ticket Verification commands verbatim (red at base), record them in qa_reports/expected-red_e536-docs-lane-ticket-format.txt and map S1–S4 in qa_reports/tests_e536-docs-lane-ticket-format.md; no new test file reads a document; S4 device-or-person, no automated test | depends_on: none
- [x] T-E536-02 [P0] sr-engineer: rewrite docs/lane-protocol.md to the current tool — §1–§7 kept, 批次 lane under §3, no history/ticket-id history, no dist/ test/ node bin/agc-init.mjs npm run 7a (E536 S1, S4) | depends_on: T-E536-01
- [x] T-E536-03 [P0] sr-engineer: rewrite docs/lane-protocol-addendum.md — every heading §n of a generic section, no history or old pass counts, each repo fact verified against current code (E536 S3, S4) | depends_on: T-E536-01
- [x] T-E536-04 [P0] sr-engineer: docs/ticket-format.md — add the no-document-read rule naming node scripts/check-doc-reads.mjs, full check-scenario-tests.mjs usage incl. --run, current tool only; example ticket still passes check-tickets (E536 S2, S4) | depends_on: T-E536-01
