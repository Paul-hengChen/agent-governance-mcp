<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E531-01 [P0] qa-engineer: in the 11 owned test files, delete the document-reading and real-tree-sweep assertions exactly as listed in specs/e531-doc-reads-migration-sweeps.md "Per-file changes" (keep every non-document assertion byte-unchanged, apply the 8 exact retitles, delete the e443a A1-3 baseline subtest); S1 and S2 commands of docs/tickets/E531.md exit 0 | depends_on: none
- [x] T-E531-02 [P1] sr-engineer: confirm there is nothing to build (no non-test file changes; no ticket Verification line changes per the spec's R14 section), then run S1 and S2 of docs/tickets/E531.md as validation, both exit 0 | depends_on: T-E531-01
