# Review — T-E491-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-03T08:59:39.980Z — PASS — by code-reviewer

suite-result: 5157/5159 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E491 APPROVED. sop.target-line, every sop.target-rule span and const.pull are byte-identical to docs/tickets/E491.md. There are 15 in-place SOP edits; the file stays 269 lines, the pull --ff-only count stays 4, and the Stage 6 heading and the "6. Bookkeeping, main, teardown" label are unchanged. S1: the target line occurs once, right after the branch-naming sentence, and step 6 still ends with its wave and dependency sentences. The two R37 re-pins were checked by script: e494 BEFORE_PREFIX equals the old value with only "local `main` is pulled" -> "local `<target>` is pulled"; e495 BEFORE_STEP6 equals the old value with only " " + sop.target-line inserted after the branch-naming sentence; each adds one history comment and changes no assertion. Re-pins 1-8 change only the main -> <target> tokens (or the const.pull span, or the e428 sha). The 11 goldens gain exactly " or the fan-out's target branch" and no absolute path. The four caps rise by +8/+7/+8/+7, each with a history line. Negative control: S1-S5 fail on the pre-implementation tree b4e94b60; S6 is an adequate shape guard. Expected-Red Diff: all 31 manifest entries green, 0 reds off the manifest. Content portability is clean, and every changed path is in the allowed paths or lane bookkeeping. Review report: review_reports/review_T-E491-03.md.

