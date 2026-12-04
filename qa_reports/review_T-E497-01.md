# Judge report — T-E497-01

covers: T-E497-01, T-E497-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e486-e497-raw-text-tests.txt` (9 entries). Suite run: `node scripts/test-lock.mjs -- npm test` on the clean committed tree 1873782c (code at ac8b5509). Result: 5163 tests, 5161 pass, 0 fail, 2 skipped, exit 0.
- All 9 manifest entries are now green:
  - e497 S1, S2 and S3 are scenario tests, green because the three content edits are built.
  - e428 AC1, AC6 and AC12 are green because the re-pinned `SW_FILE` and `IN_FILE` shas now match the edited SOPs. The AC1 and AC6 titles show in TAP with `\#\#` escaping and read `ok`.
  - e462 AC6 is green because `FROZEN_SW_SOP` step 2 now matches.
  - e481 S4 is green because `SOP_COPY` and `S4.checks[2]` check 3 now match.
  - e482 S1 is green because `STEP1_LINE` now matches.
- No actual red is off the manifest: the suite has 0 failures.

## AC Execution Log
- S1 — test test/e497-raw-text-tests.test.mjs — S1 — spec-workshop step 2 holds sop.sw once, right before the survey sentence, and still ends with its three prior sentences (inside full suite) — ok — pass
- S2 — test test/e497-raw-text-tests.test.mjs — S2 — integrator Stage 1 step 1 holds sop.int once, right after the grep sentence, and the SOP keeps 269 lines (inside full suite) — ok — pass
- S3 — test test/e497-raw-text-tests.test.mjs — S3 — ticket-reviewer check 3 ends with sop.tr (inside full suite) — ok — pass
- S4 — npm test, run as node scripts/test-lock.mjs -- npm test (clean committed tree 1873782c) — exit 0; tests 5163, pass 5161, fail 0, skipped 2 — pass

Negative control: I made a `git archive` copy of HEAD outside the worktree and ran ten mutations of the three Copy sentences: removed, misplaced, duplicated, one word changed, an extra line, and a double space. Each mutation turned its scenario test red, and 2–6 of the 110 tests in the e497 file and the five re-pinned files failed each time. With the files restored, 110 of 110 passed.
## 2026-12-03T11:02:26.908Z — PASS — by code-reviewer

suite-result: 5161/5163 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E497 APPROVED. I checked by script that sop.sw, sop.int and sop.tr, read from the ticket's blockquotes, are byte-identical to the inserted text and to the tests' constants. Each sits at its anchor: sop.sw plus a space right before 'Keep this survey short', and step 2 still ends with its lookup, callers and ready-diff sentences; a space plus sop.int right after the grep sentence; a space plus sop.tr at the end of check 3. Every other line of the three files is byte-identical to 521b4567 (numstat 1 1 each; 44/269/41 lines). The three sentences contain no path, bare ticket id or main. Re-pins: the AC21 cap moves 2122 to 2172, and I measured 2122 at base and 2172 at HEAD. I recomputed the e428 SW and IN shas with the test's revert functions: old at base, new at HEAD. e462 FROZEN_SW_SOP, e481 SOP_COPY, e481 S4.checks[2] and e482 STEP1_LINE each differ from the old value by exactly the Copy. Each re-pin has one history comment, and no assertion changed. No file under test/e486-*, e494-*, e495-*, e491-*, e496-* or e492-* changed; R37 re-pins: none. The ticket's S1-S3 Verification lines name the real file and titles (no quote or ampersand). Negative control: on a git archive copy outside the worktree, ten mutations (removed, misplaced, duplicated, one word changed, extra line, double space) each turned their scenario test red; restored, 110 of 110 passed. Expected-Red Diff: all 9 manifest entries green, 0 reds off the manifest. e234 hygiene scan 20/20; no absolute path in the evidence. Every changed path is in the allowed paths or is lane bookkeeping. Review report: review_reports/review_T-E497-01.md.

