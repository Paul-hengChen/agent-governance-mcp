# Judge report — T-E511B-04

covers: T-E511B-01, T-E511B-02, T-E511B-03, T-E511B-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest `qa_reports/expected-red_e511b-integrator-sop-pins-1.txt` holds no entries (one `#` line: test-only rewrite, base suite green). Full suite `node --test test/*.test.mjs`: 5176 tests, 5173 pass, 0 fail, 3 skipped. Actual reds: none. Differences vs manifest: none.

## AC Execution Log
- S1 — Verification command from `docs/tickets/E511b.md` S1, run verbatim on committed HEAD — exit 0 (14 tests, 14 pass, 0 fail) — pass
- S2 — grep -l '^## Reverse check' review_reports/review_T-E511B-*.md — exit 0 (prints review_reports/review_T-E511B-04.md; nine reverse-check rows, each mutation made the named test fail) — pass
- S3 — Verification command from `docs/tickets/E511b.md` S3, run verbatim — exit 0 (`check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`) — pass

Negative control for S1: the `origin/main` versions of the five test files under the same S1 trial edits give 10 pass, 5 fail.
## 2026-12-05T16:15:55.941Z — PASS — by code-reviewer

suite-result: 5173/5176 passed (server-recorded from qa_suite_result; command: node --test test/*.test.mjs)

E511b APPROVED. All ticket table rows and Context bullets met in the five owned test files; nothing outside allowed paths; no done-ticket edit needed (renamed e472 title is not named on any Verification line; E466 S8 / E473 S1-S4 titles unchanged). S1 verbatim exit 0 (14/14); negative control on origin/main test files under the same trial edits: 5 fail. S2: nine reverse-check rows, every mutation fails its named test. S3 verbatim exit 0 (145 named tests in 30 done tickets). Full suite 5173 pass / 0 fail / 3 skipped of 5176. Recommended: e410 whole-file search is weaker where a new span occurs on two lines (ticket-prescribed). Optional: e443a STAGE2_PREFIX whole-line compare and e410 AC5 const-05 index remain (out of this ticket's table / R1).

