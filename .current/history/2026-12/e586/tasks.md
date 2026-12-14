<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E586-01 [P0] qa-engineer: test/e299-check-bookkeeping.test.mjs — delete the six QUEUE-* tests and the queue fixture, re-baseline EXIT-0-CLEAN and EXIT-2 (S9), add the S3 test; remove queue fixtures from test/e158-range-subject.test.mjs (:120,:127) and test/e549-cite-prs-remove-reports.test.mjs (:34,:37,:44); delete E104(ii) in test/agc-adapters.test.mjs, reword its block comment, keep E104(i) (S5); fill S3's verification line; write qa_reports/expected-red_e586-bulk-delete.txt. See specs/e586-bulk-delete.md | depends_on: none
- [x] T-E586-02 [P0] sr-engineer: one git rm of every still-tracked file listed by `git ls-tree -r --name-only daa628f2 -- specs research` (502; never the folders), the eight R9 docs and root NEW-TICKETS.md (S1, S2, S7, S8; R8 task_size exemption). See specs/e586-bulk-delete.md | depends_on: T-E586-01
- [x] T-E586-03 [P0] sr-engineer: remove check (3) from scripts/check-bookkeeping.mjs (comment, QUEUE_REL_PATH, QUEUE_ID_RE, checkQueue, main read/call, queue count in OK line per T-E586-01 tests); delete docs/lane-protocol-addendum.md §4 NEW-TICKETS line + emptied §4 heading and the §5 retired-file line, later sections keep numbers (S3, S4, S6). See specs/e586-bulk-delete.md | depends_on: T-E586-01
