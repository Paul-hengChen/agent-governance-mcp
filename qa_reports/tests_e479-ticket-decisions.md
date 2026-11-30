# Tests — e479-ticket-decisions (T-E479-01)

Test file (rewritten in place, per brief `Test-file placement`; no new test file, no fixture touched):
`test/e471-ticket-bookkeeping.test.mjs`. Placement branch: existing file covers the scope (step 4a, modify).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| E479 S1 | test/e471-ticket-bookkeeping.test.mjs | E479 S1 — the Decisions section of the own ticket file is in bounds |
| E479 S2 | test/e471-ticket-bookkeeping.test.mjs | E479 S2 — a Decisions edit plus any other line of the own ticket file is out of bounds |
| E479 S3 | test/e471-ticket-bookkeeping.test.mjs | E479 S3 — check prints the ticket-file bookkeeping line naming ## Decisions made during the work with the other four parts |
| E479 S4 | test/e471-ticket-bookkeeping.test.mjs | E479 S4 — docs/lane-protocol.md §3 own-ticket-file bullet names five parts incl. ## Decisions made during the work and keeps 越界 |

Subtests:
- S1: (a) section added between `## Context` and `## Scenarios`; (b) base has the section, branch edits an item and adds one; (c) base has it, branch removes it; (d) section added at end of file (no next `## ` heading); (e) added together with the other four parts.
- S2: (a) Decisions edit + one `## Context` line → OUT; (b) Decisions added + a Then line in `## Scenarios` directly after it → OUT (section ends at the next `## ` heading).
- S3: line after the byte-identical `implicit lane bookkeeping:` line equals Copy / Strings `check.ticketBookkeeping` exactly; printed once.
- S4: exactly one own-ticket-file bullet in §3; names all five parts, says `五個部分` (not `四個部分`), keeps the `……仍算越界。` sentence; byte-equal to Copy / Strings `lp.ownTicketFile`.

E471 S1–S6 coverage kept; top-level E471 test titles unchanged (docs/tickets/E471.md Verification lines name them).
Changed for E479: `TICKET_LINE` now names five parts (E471 S1, S2, S5 compare against it); the E471 S3 subtest
"## Decisions made during the work added → OUT" is removed (superseded by E479 S1/S2). E471 S6 still asserts the
four original parts and `越界` — true of the five-part bullet as well.

Ticket file: the four `Verification: automated test` lines in docs/tickets/E479.md replaced by the test names above (implicit bookkeeping; no other line changed).

## Open Interface Details

- Test titles prefixed `E479 ` to keep them distinct from the E471 `S1`–`S6` titles in the same file.
- S1 also covers removal and end-of-file placement: spec Scope 1 says "adding, changing or removing it is in bounds" and "through ... the next `## ` heading, or end of file".
- S4 asserts byte-equality with `lp.ownTicketFile`, beyond the part list, since the spec gives the exact text.

## Red Reasons

Run on the un-built code (`node --test test/e471-ticket-bookkeeping.test.mjs`): 12 pass, 13 fail (counting subtests).

- E471 S1 > status: line and Verification: lines changed … — red: printed ticket-file line still names four parts (TICKET_LINE now five).
- E471 S2 > scenario appended under an ## Added during build heading the base already has — red: same printed-line mismatch.
- E471 S5 — red: same printed-line mismatch.
- E479 S1 (all 5 subtests) — red: `check` exits 1 with the ticket file OUT; the Decisions section is not bookkeeping yet.
- E479 S3 — red: printed line lacks `## Decisions made during the work`.
- E479 S4 — red: §3 bullet still says 四個部分 and lacks `## Decisions made during the work`.
- E479 S2 — GREEN already (both subtests): today any ticket edit outside four parts is OUT. Kept as the regression guard that the build does not widen the boundary beyond the Decisions section.
- E471 S3, S4, S6 — green, unchanged behaviour.

No compile/load errors, so no `qa_reports/expected-red_e479-ticket-decisions.txt` (per brief; feature mode).

CI runnability: headless, temp git repos under os.tmpdir(); no human interaction.
