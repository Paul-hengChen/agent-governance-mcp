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

