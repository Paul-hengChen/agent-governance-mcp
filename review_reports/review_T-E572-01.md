# Review — T-E572-01

covers: T-E572-01, T-E572-02, T-E572-03

## Round 1 — APPROVED — by code-reviewer

## Summary
`fanout check` now lists, reads and parses a lane's own ticket files from the lane branch (`git ls-tree` + `git show`), and an own ticket file that does not parse gets an `OUT  <path>  <reason>` line. The change touches `tools/fanout-manifest.ts` and its `dist/` output, adds the new test file `test/e572-own-ticket-unparsed.test.mjs`, and edits the Verification lines of the ticket.

## AC Completeness
AC (Ticket: docs/tickets/E572.md) S1 — implemented — tools/fanout-manifest.ts:2276-2280, 2311 (unparsed path to `out` with `reason`; `禁止` suffix kept last)
AC S2 — implemented — tools/fanout-manifest.ts:2367-2400 (`ownTicketFiles` reads git only: `ls-tree` + `fileAt`)
AC S3 — implemented — tools/fanout-manifest.ts:2394-2398 (every parsing id kept, in `票` order)
Copy check.out-unparsed / check.out-unparsed-forbidden — implemented. The message comes from the shared `matchTicketId`, so it is byte-identical to the `lookupTicketFiles` message (tools/fanout-manifest.ts:1525-1532).

## Correctness
ok. The tests cover each scenario on the CLI, and every assertion is exact (`deepEqual` on the full OUT-line list, with the reason built from `parseTicketFile`). The named-test titles match the Verification lines exactly. Negative control: on a scratch copy of the base `66d6216c` dist, S1 and S2 are red and S3 is green, which matches the expected-red manifest. Coverage tooling is not wired into this suite, so line coverage was not measured.

## Quality
recommended — test/e572-own-ticket-unparsed.test.mjs:1-16 — `agc check — comments` flags a 16-line header (limit 7). Kept for this round because it is test-file prose that maps scenarios to the pinned strings, but most of it repeats the spec and could shrink to a few lines that point at `specs/e572-own-ticket-from-branch.md`.
optional — tools/fanout-manifest.ts:2062 — `(E572)` ticket tag in the CheckReport doc comment. It follows the neighbouring `(E500)`/`(E208)` convention, so it is not drift.

## Architecture
ok. `matchTicketId` removes the duplicated id-matching between `lookupTicketFiles` and the branch lookup. `check --cut`, `owners` and `waves` are unchanged. The ticket directory is still resolved from the working-tree config, as the spec's Out of Scope says.

## Security
ok. Git is called with argv arrays (no shell), and `-z` listing avoids path quoting and injection. A ticket dir outside the repo returns nothing.

## Performance
recommended — tools/fanout-manifest.ts:2388-2391 — one `git show` process per ticket file, run even for lanes with no `票` ids. Measured on this repo (114 ticket files), `fanout check … e572` takes 2.6 s against 0.33 s on base dist, and the cost grows with the ticket count. This is a one-shot CLI per lane and the spec prescribes `git show <branch>:<path>` per file, so it does not block. A single `git cat-file --batch` call, plus an early return when `ticketIds(lane.ticket)` is empty, would bring it back to the base speed.

## Verdict
APPROVED — S1–S3 are implemented and tested exactly, the scope check is clean, and the suite is green. No required finding.
