# Judge report — T-E471-01

covers: T-E471-01, T-E471-02, T-E471-03

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest `qa_reports/expected-red_e469-ticket-bookkeeping.txt` has 4 entries. Actual reds in the full suite: none.
- test/e471-ticket-bookkeeping.test.mjs | S1 — scenario test, now green — built (T-E471-02)
- test/e471-ticket-bookkeeping.test.mjs | S2 — scenario test, now green — built (T-E471-02)
- test/e471-ticket-bookkeeping.test.mjs | S5 — scenario test, now green — check half built (T-E471-02); waves half was already green
- test/e471-ticket-bookkeeping.test.mjs | S6 — scenario test, now green — built (T-E471-03)
- No red is off the manifest. S3 and S4 were green before the change as guards. Negative control on 0aba5178 confirmed S1/S2/S5/S6 red and S3/S4 green.

## AC Execution Log
Command: `node scripts/test-lock.mjs -- npm test` (clean tree, HEAD after claim commit), exit 0, 5031 tests, 5028 pass, 0 fail, 3 skipped.
- S1 — test test/e471-ticket-bookkeeping.test.mjs — S1 — status and verification lines of the own ticket file are in bounds — ok — pass
- S2 — test test/e471-ticket-bookkeeping.test.mjs — S2 — an added ## Open question and scenarios appended under ## Added during build are in bounds — ok — pass
- S3 — test test/e471-ticket-bookkeeping.test.mjs — S3 — any other line of the own ticket file is out of bounds — ok — pass
- S4 — test test/e471-ticket-bookkeeping.test.mjs — S4 — a status: line change to a ticket file the lane's row does not name is out of bounds — ok — pass
- S5 — test test/e471-ticket-bookkeeping.test.mjs — S5 — a manifest whose 擁有 cells list no ticket file passes both waves and check on a status-only change — ok — pass
- S6 — test test/e471-ticket-bookkeeping.test.mjs — S6 — docs/lane-protocol.md §3 lists the own ticket file as lane bookkeeping and names the four parts — ok — pass
