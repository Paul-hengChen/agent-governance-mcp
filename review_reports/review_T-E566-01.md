# Review — T-E566-01

covers: T-E566-01, T-E566-02, T-E566-03, T-E566-04, T-E566-05

## Round 1 — APPROVED — by code-reviewer

## Summary
The comment-discipline bullet (content/const-15-core-tail.md:33) and the comment-scan summary advice (tools/comment-scan.ts:58, plus the rebuilt dist/tools/comment-scan.*) now name "a tracked file under docs/" in place of a tracked spec. The change swaps two 26-character phrases, so the served text is the same length. It also repins e258a, adds the e566 S4 test and edits 11 compose goldens. Diff 6b50f8c4...HEAD: 23 files, fan-out check 0 out of bounds.

## AC Completeness
S1 — implemented — content/const-15-core-tail.md:33; test/e258a-comment-rule.test.mjs:59-71 checks the source bullet and the full and lite composed constitutions, and asserts "spec/design file" is absent.
S2 — implemented — `node --test test/context-budget.test.mjs` passes, and the test file is unchanged in the diff. Both phrases are 26 characters and the line wrap is unchanged.
S3 — implemented — `node --test test/compose-equivalence.test.mjs` passes. Each of the 11 goldens changes exactly one word-diff hunk, "spec/design" to "under docs/", and nothing else.
S4 — implemented — tools/comment-scan.ts:58; test/e566-comment-scan-advice.test.mjs drives the public API (analyzeText → findingsForFile → formatFindings) with an over-long block and asserts the advice includes the new phrase and does not include "tracked spec".

## Correctness
ok

## Quality
optional — test/e258a-comment-rule.test.mjs:58 — the E566 provenance comment above the test is borderline under Comment discipline. It is kept because it is one line and states WHY (specs are deleted at finish).
recommended — — — process note, not a code defect. sr-engineer ran `node scripts/capture-constitution-golden.mjs` (allowed by the spec). It rewrote 4 build-full-* goldens with the worktree's absolute path in place of the `<AGC_INSTALL_ROOT>` placeholder, and sr discarded that output with `git checkout -- test/fixtures/compose-golden/`, a command Constitution §6 forbids. Nothing was lost: HEAD's test/ is byte-identical to qa's fb6ac13f (`git diff --stat fb6ac13f HEAD -- test/` is empty), and the committed goldens hold the placeholder. The capture script's handling of the placeholder may deserve its own backlog look. That is out of scope here.
optional — docs/tickets/E566.md — qa did not rewrite the `Verification:` lines to name the tests. The scenario-to-test map is in qa_reports/tests_e566-e566-comment-rule.md, and lane bookkeeping allows this.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S4 are met, both Copy strings match the spec verbatim, the served length is unchanged, and no finding blocks.
