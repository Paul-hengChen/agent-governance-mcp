# Review — T-E507-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-06T05:34:46.589Z — FAIL — by code-reviewer

suite-result: 5299/5302 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED (test defect). Build is correct: S1-S6 met, only ETIMEDOUT reads unknown (HEAD rethrows EACCES), no save on unknown, launcher unchanged beyond the runner timeout, SOP sentence byte-matches, dist matches source, owned paths only, npm audit 0 high. Required: (1) add a test that check with an exists probe throwing a non-ETIMEDOUT error behaves as today (propagates, no unknown line, no step saved) — negative control: replacing the ETIMEDOUT guard with an unconditional return 'unknown' keeps S1-S6 green; (2) trim the 12-line header comment block of test/e507-iterm-timeout.test.mjs to <=7 lines (agc check comments warning). Ticket file is outside the lane's owned set: coordinator decides where the Added-during-build entry is recorded. Expected-red: S1, S2, S6 green; no off-manifest reds. Details: review_reports/review_T-E507-01.md.

## 2026-12-06T05:46:28.207Z — PASS — by code-reviewer

suite-result: 5300/5303 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED. Both round-1 findings are fixed. (1) S7 was appended under ## Added during build and conforms to docs/ticket-format.md (check-tickets ok, 7 scenarios). Its test (EACCES and no-code errors: the same error object propagates, no unknown line, state byte-identical) catches the round-1 catch-all mutant and a swallow mutant (each 6/7 in a scratch copy; unmodified 7/7). (2) The test header is trimmed to 5 lines; agc check reports no comment warning. No source, dist or SOP change since round 1. S1-S7 pass. Expected-red: S1, S2, S6 green; no reds off the manifest. npm audit --audit-level=high exit 0. Details: review_reports/review_T-E507-01.md (covers T-E507-01, T-E507-02).

