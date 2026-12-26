# Review — T-E723-01

covers: T-E723-01, T-E723-02, T-E723-03, T-E723-04, T-E723-05, T-E723-06, T-E723-07, T-E723-08, T-E723-09, T-E723-10, T-E723-11, T-E723-12

## Summary
With `conductorEvents` set to `true`, the conductor's script writes each of its notices as one numbered line of an event file in the git common directory; scope is the tests, the config key, the new module `tools/conductor-events.ts`, the write points in `tools/conductor.ts`, and six documents (base `a5c55fa7`).

## AC Completeness
S1 — implemented — `tools/conductor-events.ts:115`, `tools/conductor.ts:1116`
S2 — implemented — `tools/conductor.ts:559`, `tools/conductor-events.ts:120`
S3 — implemented — `tools/conductor.ts:915`, `tools/conductor.ts:931`
S4 — implemented — `tools/conductor.ts:374`, `tools/conductor.ts:379`
S5 — implemented — `tools/conductor.ts:771`, `tools/conductor.ts:796`, `tools/conductor.ts:878`, `tools/conductor.ts:897`
S6 — implemented — `tools/conductor.ts:644`, `tools/conductor.ts:750`, `tools/conductor.ts:763`, `tools/conductor.ts:854`, `tools/conductor.ts:893`, `tools/conductor.ts:942`
S7 — implemented — `tools/conductor.ts:1072`, `tools/conductor.ts:1116`
S8 — implemented — `tools/conductor.ts:985`
S9 — implemented — `tools/conductor-events.ts:65`
S10 — implemented — `tools/conductor-events.ts:124`
S11 — implemented — `tools/conductor-events.ts:119`
S12 — implemented — `docs/config.md:63`, `docs/config.md:548`, `docs/config.md:626`
S13 — implemented — `docs/bridge-contract.md:7`
S14 — implemented — `docs/ticket-format.md:197`, `docs/architecture.md:452`, `README.md:278`
S15 — implemented — `docs/agent-map.md:140`; every moved citation was compared with the line it named at the base
S16 — implemented — `tools/conductor.ts:513`

## Correctness
recommended — `test/e723-conductor-events.test.mjs:417` — no test puts a path into a field other than `text`. With the marks limited to `text`, all twelve tests stay green, although `docs/bridge-contract.md:25` promises them "in every line" and a reason in `waiting` can quote a path. The ticket asks for `text` only, and the code is right: a `run-ended` line with both paths in a reason came out marked.

## Quality
recommended — `docs/config.md:628` — the sentence names `state` and `open` as the commands that read `unattendedAfterMinutes`. With `conductorEvents` on, `check` reads it too, for a question's `deadline`; the sentence is not wrong, but no longer complete.
optional — `docs/bridge-contract.md:22` — an answer by a pull request to the target branch exists only in unattended mode; the sentence reads as if it always did.

## Architecture
optional — `tools/conductor-events.ts:115` — `check`, `close` and `wake` now load the config and so can bring an old config file up to the present schema version, which they did not do before. Accepted: the ticket has the key read as `unattendedAfterMinutes` is, `docs/config.md` states that the conductor upgrades the file, and a conductor runs `state`, which upgrades it, before any of the three.

## Security
ok

## Performance
ok

## Verdict
APPROVED — all sixteen scenarios are implemented, each automated one has a test that turns red when its outcome is broken, and no finding blocks it.
