<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E644-01 [P1] qa-engineer: write docs/tickets/E644.md S1–S4 and S7–S11 as tests in test/e258b-comment-scan.test.mjs, restate its kept tests over flagged lines, delete the ones that pin the old rules, move test/e566-comment-scan-advice.test.mjs to the new summary text; record qa_reports/expected-red_e644-agc-check-comment-scan.txt | depends_on: none
- [x] T-E644-02 [P1] qa-engineer: restate the e259 language tests (test/e259-lib.mjs, brace, hash) over flagged lines, drop the doc-tag count tests, delete test/e259-comment-scan-limits.test.mjs; add the reds to the same expected-red manifest | depends_on: none
- [x] T-E644-03 [P1] sr-engineer: in tools/comment-scan.ts flag every added comment line outside the exemptions, remove the ratio and block rules and the module's own comments; npm run build and commit dist/tools/comment-scan.* (S1–S11) | depends_on: T-E644-01, T-E644-02
