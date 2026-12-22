# Review — T-E642-01

covers: T-E642-01, T-E642-02, T-E642-03, T-E642-04

## Summary
Test-only: 14 tests and 9 further assertions on the ticket's list are deleted from four test files, with their helpers, constants, imports and stale comment wording; no product code changes (diff `463161f7...8c3016de`).

## AC Completeness
The spec has no AC ids; its acceptance criteria are the ticket's scenarios.
S1 — implemented — no hit in the four files; on the base copy the same command hits e431 and e462
S2 — implemented — no `AC-6` or `AC-7 (E591)` title left; the kept old-caller test is at test/visual-gate-e2e.test.mjs:98
S3 — implemented — the four files pass when run on their own
S4 — implemented — full suite clean, no test failed or skipped
S5 — implemented — no hit; kept checks at test/e462-stale-comments-wording.test.mjs:144 and test/e431-test-first-server-path.test.mjs:829; on the base copy the same command fails

## Correctness
ok

Checked in both directions:
- Every row of *Per-file test actions* is done. Titles compared before and after: e462 loses 8 tests, visual-gate-e2e 6, e431 and context-budget none; each deleted test is on the list.
- Assertions deleted inside kept tests: e431 7 (782-783, 820, the loop at 821-824, 838-839, 841-850), e462 1 (the ternary, 370), context-budget 1 (224). All are on the list, and `documentedInProse` (base e431:836) stays as the recorded decision says.
- The facts removed here keep their canonical test: gate count and removed codes in test/error-code-contract.test.mjs, pipeline order in test/e35-pipeline-order.test.mjs, schema versions in test/schema-versions.test.mjs. The ignored visual slot and the PM reset of `review_round` stay covered in test/e591-retire-visual-round.test.mjs and test/qa-flow.test.mjs.
- The retitled tests still check their titles. In a scratch copy, each of these edits turned the named test red: `next_resume_of` no longer read from `parsed` (e462 "AC2 both consumers read parsed.resume_of"), hop cap 15 (e431 "AC17 (E612)"), `documentedInProse` false for SR_RETURN_CAP_EXCEEDED (e431 "AC17 (E612)"), the S6 sentence of content/const-12-chain-r10-s4.md reworded (context-budget "AC-P2-6").
- No name is left unused or undefined by the deletions: the TypeScript check with `--noUnusedLocals` reports the same two older hits before and after.

## Quality
optional — test/e462-stale-comments-wording.test.mjs:6 — the header still uses `AC1 ...` as its example title, and no AC1 test is left.

Comment check: `agc check` reports 7 added comment lines (test/context-budget.test.mjs:822, 826, 1213; test/e462-stale-comments-wording.test.mjs:2, 52; test/visual-gate-e2e.test.mjs:2, 4). Not sent back: each is an older comment with words removed and nothing new stated, and the ticket (R9) or the spec's orphan rows order that removal. The comments that remain in `test/` are outside this ticket.

## Architecture
ok — no architecture spec; the lane scope check reports 11 changed files, 0 out of bounds, and the ticket file changes only in the two sections a lane may edit.

## Security
ok

## Performance
ok

Coverage: no product line is new or changed, so there is no line coverage to measure. All chain roles are pinned to the same tier, so shared blind spots are possible.

## Verdict
APPROVED — every listed deletion is made, nothing beyond the list is lost, and the full suite is clean.
