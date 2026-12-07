<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E524-01 [P0] qa-engineer: delete the docs/config.md reads in the eleven owned test files per specs/e524-doc-reads-config.md Survey (whole tests, half-tests of A2-24 / E490 S8 / AC11 with their titles dropping the document name, only-used constants/helpers; delete test/e512-config-key-cleanup.test.mjs); S1 + S2 green; write qa_reports/expected-red_e524-doc-reads-config.txt (S3 command red until T-E524-02) | depends_on: none
- [x] T-E524-02 [P0] sr-engineer: rewrite docs/tickets/E465.md:79 and docs/tickets/E498.md:85 to `- Verification: automated test` + blank line + `Its named test was removed by E524 because it read a document.` after the scenario bullets; docs/tickets/E490.md:129 names qa's new E490 S8 title verbatim; no other ticket text changes; S3 green | depends_on: T-E524-01
