# Review — T-E497-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-03T11:02:26.908Z — PASS — by code-reviewer

suite-result: 5161/5163 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E497 APPROVED. I checked by script that sop.sw, sop.int and sop.tr, read from the ticket's blockquotes, are byte-identical to the inserted text and to the tests' constants. Each sits at its anchor: sop.sw plus a space right before 'Keep this survey short', and step 2 still ends with its lookup, callers and ready-diff sentences; a space plus sop.int right after the grep sentence; a space plus sop.tr at the end of check 3. Every other line of the three files is byte-identical to 521b4567 (numstat 1 1 each; 44/269/41 lines). The three sentences contain no path, bare ticket id or main. Re-pins: the AC21 cap moves 2122 to 2172, and I measured 2122 at base and 2172 at HEAD. I recomputed the e428 SW and IN shas with the test's revert functions: old at base, new at HEAD. e462 FROZEN_SW_SOP, e481 SOP_COPY, e481 S4.checks[2] and e482 STEP1_LINE each differ from the old value by exactly the Copy. Each re-pin has one history comment, and no assertion changed. No file under test/e486-*, e494-*, e495-*, e491-*, e496-* or e492-* changed; R37 re-pins: none. The ticket's S1-S3 Verification lines name the real file and titles (no quote or ampersand). Negative control: on a git archive copy outside the worktree, ten mutations (removed, misplaced, duplicated, one word changed, extra line, double space) each turned their scenario test red; restored, 110 of 110 passed. Expected-Red Diff: all 9 manifest entries green, 0 reds off the manifest. e234 hygiene scan 20/20; no absolute path in the evidence. Every changed path is in the allowed paths or is lane bookkeeping. Review report: review_reports/review_T-E497-01.md.

