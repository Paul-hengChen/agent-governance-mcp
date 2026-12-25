# Review — T-E720-01

covers: T-E720-01, T-E720-02

## Summary
The ticket reviewer's SOP gains two sentences at the start of the paragraph that opens its checks: what is read in full, and how every other file is opened. Scope: one line of `content/skill-ticket-reviewer.md`, one new test file, one element of the older byte-for-byte copy of the SOP, and the lane's own records.

## AC Completeness
S1 — implemented — content/skill-ticket-reviewer.md:16; the line equals the ticket's fenced text, one space and the old line, compared by script; no other line of the file differs from the merge base.
S2 — implemented — docs/agent-map.md:157; the command exits 0 and names one citation to read by hand. That citation, lines 16 to 39 of the SOP, stands for the challenge list and the `close` reply. Line 16 still opens the checks and line 39 still holds the reply rule, so it points at what it means.

## Correctness
ok

## Quality
optional — qa_reports/tests_e720-reviewer-reading.md:14 — says that the verification line of S1 still reads `automated test`; a later commit of this lane put the test's name there, so the sentence is out of date. The line in the ticket names the right file and the full title.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — both scenarios are met, the tests fail without the new sentences and pass with them, and no finding blocks the change.
