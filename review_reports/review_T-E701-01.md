# Review — T-E701-01

covers: T-E701-01, T-E701-02, T-E701-03, T-E701-04

## Summary
`launchCommand` starts Claude Code with `--settings` holding only `permissions.denyInsteadOfPrompting: true`; new tests for S1 and S2, three re-baselined test files, the `laneLaunchLimit` section of `docs/config.md` and one rulings-index line.

## AC Completeness
S1 — implemented — tools/lane-launch.ts:682, reached by all three callers (tools/lane-launch.ts:1193, tools/conductor.ts:509, tools/conductor.ts:746); test/e701-launch-setting.test.mjs:69
S2 — implemented — tools/lane-launch.ts:682 (`shellQuote` around the JSON); test/e701-launch-setting.test.mjs:83
S3 — implemented — docs/config.md:389-395 and the last line of docs/agent-map.md; both texts equal the spec's Copy / Strings entries byte for byte
S4 — implemented — test/e443b-window.test.mjs:30, test/e468-close-window.test.mjs:126 and :146, test/fixtures/e466/harness.mjs:276; no title and no kind of assertion changed

## Correctness
optional — test/e468-close-window.test.mjs:126 — the assertion message still says "launchCommand unchanged" although the expected command changed here; it only shows when the assertion fails.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1 to S4 are met, the tests fail on each of five wrong commands tried in a scratch clone (value `false`, a second key, unquoted JSON, no setting, unquoted worktree), and no finding blocks. Not exercised: a real Claude Code window with the new command; that Claude Code refuses the call rests on the trial recorded in the ticket. The writers and the judge ran on the same model tier (opus), so shared blind spots are possible. Line coverage was not measured; the one changed product line runs in S1 and S2.
