# Review — T-E735-01

covers: T-E735-01, T-E735-02, T-E735-03, T-E735-04, T-E735-05, T-E735-06, T-E735-07

## Summary
The `question` line of the conductor's event file gets `asked`, `manifest`, `ticket` and `topic`, the `list` line gets `rulings` and `checks`, and the two documents and the architecture map follow; scope is ticket E735, S1 to S9.

## AC Completeness
S1 — implemented — `tools/conductor.ts:442`, `tools/conductor.ts:452`, `tools/conductor.ts:469`; test S1 of `test/e735-event-fields.test.mjs`
S2 — implemented — `tools/conductor.ts:452-467`; test S2
S3 — implemented — `tools/conductor.ts:456-465`; test S3
S4 — implemented — `tools/unattended.ts` (`waitingLines`, `list`), `tools/conductor.ts` (`conductorUnattended`); test S4
S5 — implemented — `docs/bridge-contract.md`, the rows of `question` and `list` and the notes below the table
S6 — implemented — `docs/unattended-mode.md`, *Asking and waiting*
S7 — implemented — `docs/agent-map.md:157`, `docs/agent-map.md:214`; both citations point at `loadLaunchState` and `planAfterWave`
S8 — implemented — `tools/conductor.ts:442-467`; test S8
S9 — implemented — `tools/unattended.ts` (`waitingLines`); test S9

## Correctness
optional — tools/conductor.ts:443 — a day that its month does not have, such as `2026-02-30`, passes the time check and is read as 2 March, so `asked` gives that date; `deadline` read such a time in the same way before this change, and the mailbox script writes the time itself.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is implemented and tested, each of 22 breaks of the built code in a scratch copy turned at least one test red, and no finding blocks it.
