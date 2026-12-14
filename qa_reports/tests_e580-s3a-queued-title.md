# Test report — e580-s3a-queued-title (T-E580-01)

Ticket: `docs/tickets/E580.md` (S1, S2). Spec: `specs/e580-s3a-queued-title.md`.

## What changed

- `test/e552-resume-ruled-ticket.test.mjs`: the S3a `test(...)` title is now
  `S3a: a resume while another launcher run of the same manifest is live is queued for that run — no window opened or closed, nothing typed`.
  The three-line comment above it (beginning `// The title is kept verbatim:`) is deleted; one blank line remains
  between the `const QUEUED = ...` block and the `test(` line. Test body and assertions unchanged.
- `docs/tickets/E552.md` line 94 (S3a Verification line) is now
  `- Verification: test test/e552-resume-ruled-ticket.test.mjs — <that same title>`. No other line changed.

## Test-file placement

Dispatch brief `Test-file placement` line: edit the existing file `test/e552-resume-ruled-ticket.test.mjs` only
(Constitution §2 *Conditional test writing*, existing-file branch). No new test file.

## Scenario → Test Map

| scenario | verification | kind |
|---|---|---|
| E580 S1 | `command` (node -e title check, in the ticket) | command — no test written; the judge runs it |
| E580 S2 | `command` (node -e Verification-line check, in the ticket) | command — no test written; the judge runs it |

Both E580 scenarios are `command` verifications, so per SOP step 4b they get no test. The renamed S3a test is
E552's existing test; only its title moved.

## Commands run

| command | result |
|---|---|
| E580 S1 Verification command (verbatim from the ticket) | exit 0 |
| E580 S2 Verification command (verbatim from the ticket) | exit 0 |
| `node --test test/e552-resume-ruled-ticket.test.mjs` | 16 tests, 16 pass, 0 fail, exit 0 |

## Red Reasons

None. No production code change is expected for this feature (title rename plus matching ticket Verification
line), so there are no red tests and no expected-red manifest (`qa_reports/expected-red_e580-s3a-queued-title.txt`
is intentionally not written). sr-engineer has nothing to build.
No-new-test record (SOP step 6): `qa_reports/no-new-test_e580-s3a-queued-title.txt`, one line per scenario (S1, S2).

## Open Interface Details

None. The title string is fixed by the spec's Copy / Strings table.

## CI Runnability

`node --test` runs headlessly; no human interaction.
