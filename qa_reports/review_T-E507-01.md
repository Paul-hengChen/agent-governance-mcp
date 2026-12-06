# Judge report — T-E507-01

covers: T-E507-01, T-E507-02

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e507-iterm-timeout.txt (3 entries). Suite: `node scripts/test-lock.mjs -- npm test`, 5299/5302 pass, 0 fail, 3 skipped.
- test/e507-iterm-timeout.test.mjs | S1: … — scenario test, now green: built (constant exported, runner passes the timeout)
- test/e507-iterm-timeout.test.mjs | S2: … — scenario test, now green: built (`probeWindow` ETIMEDOUT → unknown)
- test/e507-iterm-timeout.test.mjs | S6: … — scenario test, now green: built (SOP sentence appended)
- Actual reds off the manifest: none. `test/session.test.mjs` "cleanupStaleSessions evicts old sessions and keeps fresh ones" passed in this full run (ok 4638), so it needs no disposition this round.

## AC Execution Log
- S1 — test test/e507-iterm-timeout.test.mjs "S1: the lane launcher exports the window-call timeout OSASCRIPT_TIMEOUT_MS = 30000 …" — ok 3492 — pass
- S2 — test test/e507-iterm-timeout.test.mjs "S2: check with an exists probe that throws ETIMEDOUT …" — ok 3493 — pass
- S3 — test test/e507-iterm-timeout.test.mjs "S3: check with an exists probe that returns false …" — ok 3494 — pass
- S4 — test test/e507-iterm-timeout.test.mjs "S4: check with an exists probe that returns true …" — ok 3495 — pass
- S5 — test test/e507-iterm-timeout.test.mjs "S5: a launcher poll whose exists probe throws ETIMEDOUT …" — ok 3496 — pass
- S6 — test test/e507-iterm-timeout.test.mjs "S6: the served conductor SOP's The integrator gone paragraph …" — ok 3497 — pass
- Ticket rule "only ETIMEDOUT reads unknown" (Context; no scenario test) — manual: HEAD `check` with an EACCES-coded probe error → threw EACCES (correct); catch-all mutation in a scratch copy → printed the unknown line, exit 0, and no e507 test would fail — untested (test defect, see review_reports/review_T-E507-01.md)
## 2026-12-06T05:34:46.589Z — FAIL — by code-reviewer

suite-result: 5299/5302 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED (test defect). Build is correct: S1-S6 met, only ETIMEDOUT reads unknown (HEAD rethrows EACCES), no save on unknown, launcher unchanged beyond the runner timeout, SOP sentence byte-matches, dist matches source, owned paths only, npm audit 0 high. Required: (1) add a test that check with an exists probe throwing a non-ETIMEDOUT error behaves as today (propagates, no unknown line, no step saved) — negative control: replacing the ETIMEDOUT guard with an unconditional return 'unknown' keeps S1-S6 green; (2) trim the 12-line header comment block of test/e507-iterm-timeout.test.mjs to <=7 lines (agc check comments warning). Ticket file is outside the lane's owned set: coordinator decides where the Added-during-build entry is recorded. Expected-red: S1, S2, S6 green; no off-manifest reds. Details: review_reports/review_T-E507-01.md.


## Round 2 — APPROVED — by code-reviewer

covers: T-E507-01, T-E507-02

## Expected-Red Diff
Manifest: qa_reports/expected-red_e507-iterm-timeout.txt (3 entries; the line added in round 2 is a `#` comment). Suite: `node scripts/test-lock.mjs -- npm test`, 5300/5303 pass, 0 fail, 3 skipped.
- test/e507-iterm-timeout.test.mjs | S1: … — scenario test, still green: built
- test/e507-iterm-timeout.test.mjs | S2: … — scenario test, still green: built
- test/e507-iterm-timeout.test.mjs | S6: … — scenario test, still green: built
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e507-iterm-timeout.test.mjs "S1: the lane launcher exports the window-call timeout OSASCRIPT_TIMEOUT_MS = 30000 …" — ok 3492 — pass
- S2 — test test/e507-iterm-timeout.test.mjs "S2: check with an exists probe that throws ETIMEDOUT …" — ok 3493 — pass
- S3 — test test/e507-iterm-timeout.test.mjs "S3: check with an exists probe that returns false …" — ok 3494 — pass
- S4 — test test/e507-iterm-timeout.test.mjs "S4: check with an exists probe that returns true …" — ok 3495 — pass
- S5 — test test/e507-iterm-timeout.test.mjs "S5: a launcher poll whose exists probe throws ETIMEDOUT …" — ok 3496 — pass
- S6 — test test/e507-iterm-timeout.test.mjs "S6: the served conductor SOP's The integrator gone paragraph …" — ok 3497 — pass
- S7 — test test/e507-iterm-timeout.test.mjs "S7: check with an exists probe that throws a non-timeout error lets the error propagate …" — ok 3498 — pass
  Negative control (a scratch copy outside the worktree): catch-all mutant → S7 not ok (6/7); swallow mutant (`throw e` deleted) → S7 not ok (6/7); unmodified → 7/7.
## 2026-12-06T05:46:28.207Z — PASS — by code-reviewer

suite-result: 5300/5303 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED. Both round-1 findings are fixed. (1) S7 was appended under ## Added during build and conforms to docs/ticket-format.md (check-tickets ok, 7 scenarios). Its test (EACCES and no-code errors: the same error object propagates, no unknown line, state byte-identical) catches the round-1 catch-all mutant and a swallow mutant (each 6/7 in a scratch copy; unmodified 7/7). (2) The test header is trimmed to 5 lines; agc check reports no comment warning. No source, dist or SOP change since round 1. S1-S7 pass. Expected-red: S1, S2, S6 green; no reds off the manifest. npm audit --audit-level=high exit 0. Details: review_reports/review_T-E507-01.md (covers T-E507-01, T-E507-02).

