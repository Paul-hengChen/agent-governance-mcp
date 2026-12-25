<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E720-01 [P0] qa-engineer: write test/e720-reviewer-reading.test.mjs for S1 on both ways the SOP is served; put the same sentences into the line-16 element of SOP_COPY in test/e481-ticket-reviewer.test.mjs, no title and no other line changed; list both red tests in qa_reports/expected-red_e720-reviewer-reading.txt | depends_on: none
- [x] T-E720-02 [P0] sr-engineer: content/skill-ticket-reviewer.md, the spec's sop.reviewer-reading text copied literally to the start of line 16 and followed by one space, no line added or moved (47 lines before and after); both expected-red tests green, the S2 command exits 0, no dist/ difference after npm run build (S1, S2) | depends_on: T-E720-01
