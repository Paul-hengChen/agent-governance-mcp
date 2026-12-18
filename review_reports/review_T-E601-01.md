# Review — T-E601-01

covers: T-E601-01, T-E601-02, T-E601-03, T-E601-04, T-E601-05, T-E601-06, T-E601-07, T-E601-08, T-E601-09, T-E601-10, T-E601-11, T-E601-12, T-E601-13, T-E601-14

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Returns the 35 files E594/E595 changed to `8ea7111c` and deletes the 17 files they added (58 files vs `origin/main`, incl. lane bookkeeping); diff scope `origin/main...HEAD`.

## AC Completeness
AC S1 — implemented — `npm run build` then `git diff --exit-code 8ea7111c -- CLAUDE.md bin content dist docs/config.md docs/ticket-format.md prompts scripts/measure-context-cost.mjs templates test tools` exit 0; `git log 8ea7111c..origin/main` on those paths lists only E594/E595 commits (17cbf8c0, 4746fe68, 56ceb642, 916b57c4); no `{{STACK:`, `stack-manifest`, `defaultStack` or `stack-default` left in sources, docs, templates or tests.
AC S2 — implemented — full suite 5412/5414 passed, 0 failed, 2 skipped, exit 0; all seven expected-red manifest tests now green.

## Correctness
required — docs/tickets/E594.md, docs/tickets/E595.md — the lane-protocol-addendum §3 PASS precondition `node scripts/check-scenario-tests.mjs --results <file>` exits 1 with 15 problems: the done tickets E594 (S1–S8, S10) and E595 (S1–S5, S7) name tests in `test/e594-stack-pack.test.mjs` and `test/e595-ticket-stack-field.test.mjs`, which this ticket deletes. The fix lies in the E594/E595 ticket files (e.g. a `status: stopped — <reason>` line, as the four abandoned tickets use, which the checker skips per docs/ticket-format.md), but the ticket's allowed paths exclude them and its Context keeps those governance records out of scope. Scenario defect: the cut must decide how E594/E595 stop naming deleted tests and add those paths; the implementation and tests themselves need no change.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — S1 and S2 hold, but the deletion leaves CI's done-ticket scenario check red and the fix lies outside this ticket's allowed paths, so pm must amend the cut.
