# Judge report — T-E496-01

covers: T-E496-01, T-E496-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e486-e496-checks-wait.txt` (6 entries). Suite run: `node scripts/test-lock.mjs -- npm test` on the clean committed tree 9cec3ba1 (code at 126ee7a1). Result: 5160 tests, 5158 pass, 0 fail, 2 skipped, exit 0.
- All 6 manifest entries are now green:
  - e496 S1 is a scenario test, green because the content edit is built.
  - e428 AC6 and AC12 are green because the re-pinned `IN_FILE` sha now matches the edited SOP. The AC6 title shows in TAP with `\#\#` escaping and reads `ok`.
  - e472 S1, S2 and `S1, S2 in-place` are green because the re-pinned `NEW_STEP3` now matches line 211.
- No actual red is off the manifest: the suite has 0 failures.

## AC Execution Log
- S1 — test test/e496-checks-wait.test.mjs — S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause, the rest of the step is byte-identical to before, and the SOP keeps 269 lines (inside full suite) — ok — pass
- S2 — node scripts/test-lock.mjs -- npm test (clean committed tree 9cec3ba1) — exit 0; tests 5160, pass 5158, fail 0, skipped 2 — pass

Negative control: I made a `git archive` copy of HEAD outside the worktree and ran S1 plus the two re-pinned files on it. With the limit absent, misplaced, changed by one character, or with another word of the step changed, 6 of 17 tests failed. With the file restored, 17 of 17 passed.
## 2026-12-03T09:55:58.794Z — PASS — by code-reviewer

suite-result: 5158/5160 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E496 APPROVED. I checked by script that sop.wait-limit, read from the ticket's blockquote, is byte-identical to the inserted text and to the test's WAIT_LIMIT. HEAD's content/skill-integrator.md equals the base file (56d7112b, the same bytes as dabe8d01) with that text inserted right after the wait clause on line 211. Nothing else changed (numstat 1 1, 269 lines, wait clause once). The inserted text has no path, bare ticket id or main. Re-pins: e472 NEW_STEP3 equals the old value with only the Copy text inserted after the wait clause, and it equals the current line 211. The e428 IN_FILE sha changed only in its literal and passes at HEAD, where the file is exactly base plus the Copy text. Each re-pin adds one history comment and changes no assertion. No file under test/e486-*, e494-*, e495-* or e491-* changed; R37 re-pins: none. The ticket's S1 Verification line names the real file and title (no " or &). Negative control: on a git archive copy outside the worktree, the limit absent, misplaced or drifted, or another word of the step changed, each turned 6 of 17 tests red; restored, all 17 passed. Expected-Red Diff: all 6 manifest entries green, 0 reds off the manifest. e234 hygiene scan 20/20; no absolute path in the evidence. Every changed path is in the allowed paths or is lane bookkeeping. Review report: review_reports/review_T-E496-01.md.

