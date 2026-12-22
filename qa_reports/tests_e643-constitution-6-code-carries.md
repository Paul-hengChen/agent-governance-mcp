# Tests — e643-constitution-6-code-carries (T-E643-01)

Placement: the dispatch brief's `Test-file placement` line (existing file `test/e258a-comment-rule.test.mjs` for S1/S2; re-baselines in the compose goldens, `test/fixtures/e606/expected-core.md` and `test/context-budget.test.mjs` for S3).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e258a-comment-rule.test.mjs | S1 — The constitution says no comments > code carries no comments, names the three exceptions, and sends a WHY to a test or else the commit message |
| S2 | test/e258a-comment-rule.test.mjs | S2 — Code-reviewer sends added comments back > every comment a diff adds outside the exceptions is sent back, and a kept outside-facing API doc comment carries a recorded reason |
| S3 | command `npm test` (judge runs it) | re-baselined: 11 compose goldens, test/fixtures/e606/expected-core.md, context-budget caps :215 6241, :649 9589, :708 20017, :1058 7899 |

S1 replaces the old AC2 clause 1–5 tests; S2 replaces the old AC5 keep-or-trim test. AC1, AC3, AC4, the byte-exact `agc check — comments` prefix test, the ≤ 6 lines and control-character tests are kept unchanged.

## Open Interface Details

- S2 pins the whole step 5d line byte-for-byte (the spec gives the exact text), plus exactly one `5d.` line.
- S1 asserts the five old clauses are gone from the bullet and from the full and lite composes, so a half-applied edit stays red.
- The re-baselined caps carry their history in the assertion message, not in a new `// E643 re-baseline` comment line: the new §6 says new tests carry no comments. Test titles name the new caps so `test/e516-spec-workshop-git-grant.test.mjs` `capOf` (title cap = assertion cap) holds.
- Expected values were measured on a scratch copy of the worktree (outside the repo) with the spec's two exact texts applied, `tsc`, and `scripts/capture-constitution-golden.mjs`; `skill-coordinator-monolith.txt` did not move. `content/skill-code-reviewer.md` stays 16466 bytes there, and `test/e556-fields-schema.test.mjs` is not edited.
- On that scratch copy, e258a, context-budget, e606, e516, e517, e573, compose-equivalence, e556, e118 and e557 all pass.

## Red Reasons

- e258a S1, S2: content files still carry the old bullet and old step 5d.
- compose-equivalence (11): goldens hold the new bullet; content still composes the old one.
- context-budget (4): caps lowered to 6241 / 9589 / 20017 / 7899; content still measures 6277 / 9624 / 20052 / 7935.
- e516 S5, e517 S3 (not edited): compare those caps with today's measure.
- e573 S1 (not edited): a capture from today's content differs from the new goldens.
- e606 S1: expected-core.md holds the new step 5d; the content file does not yet.

Full suite at this commit: 5268 tests, 21 fail, all listed in `qa_reports/expected-red_e643-constitution-6-code-carries.txt`.
