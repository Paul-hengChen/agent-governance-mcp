<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E527-01 [P0] qa-engineer: delete the document-reading assertions from the 11 owned test files per specs/e527-doc-reads-lane-b.md (per-file list; keep non-document assertions byte-unchanged incl. the [S2-literal] ones; exact retitles for e329 AC-E334-3/AC-E327-2, e349 AC-E349-2, e351 AC-E352-1/AC-E351-1/AC-E351-5, e355 AC-E355-4, e430 AC2, e499 S2, e508 S9); S1 + S2 commands exit 0 | depends_on: none
- [ ] T-E527-02 [P0] sr-engineer: edit docs/tickets/E471.md:67 and E479.md:57 and E499.md:81 (automated test + removed-by-E527 sentence) and E499.md:88 (S2 new title) per spec R14 section; run S1, S2, S3 commands, all exit 0 | depends_on: T-E527-01
