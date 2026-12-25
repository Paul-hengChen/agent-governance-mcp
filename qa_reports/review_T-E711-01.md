# Review — T-E711-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-25T11:08:05.472Z — FAIL — by code-reviewer

suite-result: 5365/5365 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Two required findings, one cause. (1) Test defect: the build departs from the approved patch when the primary checkout's .current/ cannot be listed, and no test covers it; with the patch's own function put back, all 70 tests of the four related files stay green although agc feature start then exits 1. (2) Implementation defect: the bare catch in overrideNames hides every listing error. With .current/ in mode 0311 the primary checkout reads its override, the lane does not get it, exit code 0, no message. This contradicts S1 and the reporting half of S6. Everything else is sound: the other fault runs turned the expected tests red, S7 included. Details in review_reports/review_T-E711-01.md.

## Expected-Red Diff

- manifest entries: 8
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/lane-override-copy.test.mjs S1 in the full suite; fault run without exemptions.json — green; the fault turns it red. The unlistable-folder case is logged under S6 — pass
- S2 — test/lane-override-copy.test.mjs S2 in the full suite; fault run without the output line — green; the fault turns it red — pass
- S3 — test/lane-override-copy.test.mjs S3 in the full suite; fault run without skill-coordinator.md — green; the fault turns it red — pass
- S4 — both S4 tests of test/lane-override-copy.test.mjs in the full suite; fault run without the ignore check — green; the fault turns the untracked-file test red — pass
- S5 — test/lane-override-copy.test.mjs S5 in the full suite; fault run that copies everything — green; the fault turns it red — pass
- S6 — named S6 test in the full suite; agc feature start with .current/ in mode 0311 and an override file — named test green; in the probe the override is missing in the lane, exit 0, no warning — fail
- S7 — E711 S7, AC22, AC3 and AC5 in the full suite; five fault runs on the help texts and the note — green; each fault turns the expected test red — pass

## 2026-12-25T11:32:10.860Z — PASS — by code-reviewer

suite-result: 5367/5367 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Second review. Both required findings of the first review are closed: the build tries each candidate name instead of listing .current/, and S8 and S9 each have a test that turns red on the fault it guards. Suite run on the clean tree at 55bac510, whose code and tests equal 52747924. check-scenario-tests exits 0 with E711 counted as done; dist/ is unchanged after the build; npm audit --audit-level=high, the fan-out scope check and agc check exit 0. One recommended note (an agc install whose content/ cannot be listed ends the start with exit code 1 after the worktree exists; tried) and one optional note (a .current/ that cannot be searched gives no copy and no warning; tried). Details in review_reports/review_T-E711-01.md.

## Expected-Red Diff

- manifest entries: 1
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/lane-override-copy.test.mjs S1 in the full suite; fault runs without exemptions.json and without the names of content/ — green; each fault turns it red — pass
- S2 — test/lane-override-copy.test.mjs S2 in the full suite; fault run without the output line — green; the fault turns it red — pass
- S3 — test/lane-override-copy.test.mjs S3 in the full suite; fault run without skill-coordinator.md — green; the fault turns it red — pass
- S4 — both S4 tests of test/lane-override-copy.test.mjs in the full suite; fault run without the ignore check — green; the fault turns the untracked-file test red — pass
- S5 — test/lane-override-copy.test.mjs S5 in the full suite; fault run that copies two extra names — green; the fault turns it red — pass
- S6 — test/lane-override-copy.test.mjs S6 in the full suite; fault run without the warning; agc feature start with an unreadable override file — green; the fault turns it red; the probe exits 0 and warns with the file name — pass
- S7 — E711 S7, AC22, AC3 and AC5 in the full suite; fault runs of the first review, texts and tests unchanged since — green; each fault turned the expected test red — pass
- S8 — test/lane-override-copy.test.mjs S8 in the full suite, not skipped; fault run with a listing whose error is swallowed — green; the fault turns it red — pass
- S9 — test/lane-override-copy.test.mjs S9 in the full suite; fault run with a listing that throws — green; the fault turns it red — pass

