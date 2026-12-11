<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E566-01 [P0] E566 comment rule (S1-S4): qa-engineer repins test/e258a-comment-rule.test.mjs:58-61 to "a tracked file under docs/" and adds test/e566-*.test.mjs for S4 (expected-red manifest); sr-engineer replaces "a tracked spec/design file" with "a tracked file under docs/" at content/const-15-core-tail.md:33 (26 chars, no rewrap), rewords tools/comment-scan.ts:58 advice to "a tracked file under docs/ or the commit message", runs npm run build && node scripts/capture-constitution-golden.mjs; only dist/tools/comment-scan.* may change in dist/; context-budget + compose-equivalence green unchanged. Spec: specs/e566-e566-comment-rule.md | depends_on: none
