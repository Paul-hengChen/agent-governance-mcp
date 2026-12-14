# Review — T-E582-01

## Round 1 — APPROVED — by code-reviewer

## Summary
Test-only: adds `E582 S1 — two accepted tickets relaunch the lane once` to `test/e575-relaunch-accepted.test.mjs` (+56 lines). It also names that test on S1's `Verification:` line in `docs/tickets/E582.md` and adds the qa report and a zero-entry expected-red manifest. No launcher code changed. The test meets S1 and its assertions are byte-exact. The fixture has two AWAITING tickets and two `人類` `驗收` rows. The test asserts exit 0 with no stderr, the old window closed with `/exit` before the one new window opens (2 windows total), and exactly one write byte-equal to `expectedPrompt(f, "T1, T2", [rowLine(rowT1), rowLine(rowT2)])`. It also asserts `ACCEPTED(LANE, newWin.id, "T1, T2")` on stdout. Negative controls ran in a scratch copy outside the worktree and the real file was not edited. Three launcher mutants each turn the E582 test red (0/1 pass): (a) `acceptanceRows` keeps only the first row; (b) rows reversed (T2 before T1); (c) the accepted line names only `stopped[0]`.

Scope: `node scripts/fanout.mjs check specs/fanout-e580-e585.md e582 --base f7dfa2ea` reports 9 files, 0 out of bounds. The ticket-file edit is the `Verification:` line only, which ticket-file bookkeeping allows. The test reuses the file's existing helpers; its comment banner matches the file's other sections (5d: kept).

## AC Completeness
S1 — implemented — test/e575-relaunch-accepted.test.mjs:345 (the test). The behaviour is already in tools/lane-launch.ts:891-909 (`relaunch`) and :824 (`acceptanceRows`).

## Correctness
optional — test/e575-relaunch-accepted.test.mjs:356 — the fixture inserts the rows in ticket order, so the test cannot tell ticket order from manifest-table order. S1 only requires ticket order, so this is not a gap against the scenario.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1 is covered by a byte-exact test that turns red on first-row-only, reversed-order and first-ticket-only launchers, and the change stays inside the owned paths.
