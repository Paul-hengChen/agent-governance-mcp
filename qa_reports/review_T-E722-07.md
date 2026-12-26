# Review — T-E722-07

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-26T06:48:08.650Z — FAIL — by code-reviewer

suite-result: 5434/5434 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Full suite green, six command scenarios exit 0, no implementation defect found. Rejected for two test defects in test/e722-launch-settings.test.mjs. (1) The limit of 64 characters for naming a left-out settings key, which the ticket's Context decides and docs/config.md promises, has no scenario and no test: with the limit removed from the built parser in a scratch copy all five tests of the file still pass. (2) S9 and S10 say that nothing is written to standard error, but their tests look only at lines that hold launchOptions: with an extra line on standard error for each window the conductor opens, in a scratch copy, both still pass. Recommended: the S7 test should set AGC_DEFAULT_SKILL itself in its second loop. Details: review_reports/review_T-E722-01.md.

## Expected-Red Diff

- manifest entries: 9
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e722-served-texts.test.mjs — E722 S1 — passed in the full suite; 13431 characters as served — pass
- S2 — test/e722-served-texts.test.mjs — E722 S2 — passed in the full suite — pass
- S3 — test/e722-served-texts.test.mjs — E722 S3 — passed in the full suite — pass
- S4 — the command of the ticket's S4 — exit 0 — pass
- S5 — the command of the ticket's S5 — exit 0; CLAUDE.md is 13601 bytes — pass
- S6 — test/e722-served-texts.test.mjs — E722 S6 — passed in the full suite — pass
- S7 — test/e722-served-texts.test.mjs — E722 S7 — passed in the full suite — pass
- S8 — the command of the ticket's S8 — exit 0 — pass
- S9 — test/e722-launch-settings.test.mjs — E722 S9; again in a scratch copy with the whole standard error compared — passed both times; the test as committed is loose on standard error — pass
- S10 — test/e722-launch-settings.test.mjs — E722 S10; again in a scratch copy with the whole standard error compared — passed both times; the test as committed is loose on standard error — pass
- S11 — test/e722-launch-settings.test.mjs — E722 S11 — passed in the full suite — pass
- S12 — test/e722-launch-settings.test.mjs — E722 S12 — passed in the full suite — pass
- S13 — test/e722-launch-settings.test.mjs — E722 S13 — passed in the full suite — pass
- S14 — the command of the ticket's S14 — exit 0 — pass
- S15 — the command of the ticket's S15 — exit 0 — pass
- S16 — test/e617-hook-install-root.test.mjs — E617 S3 — passed in the full suite — pass
- S17 — the command of the ticket's S17 — exit 0 — pass

