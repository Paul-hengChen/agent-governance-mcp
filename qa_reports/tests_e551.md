# Tests — e551 (check:bookkeeping reads a base docs/backlog.md over 1 MiB)

Spec: the E551 row in docs/backlog.md (mini-chain, no ticket file). Placement: dispatch brief `Test-file placement` line — added to the existing test/e299-check-bookkeeping.test.mjs only.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e299-check-bookkeeping.test.mjs | E551-S1: with a base docs/backlog.md over 1 MiB, a row added below the base's maximum id is still a violation naming the id, the maximum and the base sha |
| S2 | test/e299-check-bookkeeping.test.mjs | E551-S2: with a base docs/backlog.md over 1 MiB, a row added above the base's maximum id is accepted and the id order is checked, not skipped |

## Open Interface Details

- Padding: ~1.7 MB of prose lines after the ticket table (`E551_PAD`, 24000 lines), no ticket rows, so only file size changes. Each test asserts the fixture base exceeds 1 MiB so the precondition cannot silently drift.
- S1 passes `--base main` (the brief's "even with --base passed"); S2 uses the default lookup (`main` resolves). Both base-resolution paths feed the same read, so together they cover both.
- "No skip" is asserted as: neither stdout nor stderr contains `id ordering not checked`. Violation text reuses the ID-MONO-LOWER pattern (line 4, E9, E10, 7-hex base sha).
- No behaviour or message changes are pinned beyond those existing contracts.

## Red Reasons

- E551-S1: red — exit 0 with the note "id ordering not checked: no base commit found" instead of exit 1; `git show` output exceeds execFileSync's default 1 MiB maxBuffer, the read throws, checkIds() skips.
- E551-S2: red — exit 0 but stdout carries the same skip note (same cause).

## Run

`node --test test/e299-check-bookkeeping.test.mjs`: 28 tests, 26 pass, 2 fail (exactly E551-S1, E551-S2). The other 26 are unchanged. Full suite not run (brief: e299 file only). No build needed: the test copies scripts/check-bookkeeping.mjs source, not dist. Headless, no human interaction.
