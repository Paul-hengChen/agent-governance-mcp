# Judge report — T-E473-01 (e472-close-before-finish)

covers: T-E473-01, T-E473-02, T-E473-03, T-E473-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest qa_reports/expected-red_e472-close-before-finish.txt (4 entries) vs actual reds of `node scripts/test-lock.mjs -- npm test` (0 fail):
- test/e473-close-before-finish.test.mjs | S1 — The integrator SOP closes windows before finishing: … — scenario test, now green — built (a02e0cda; test fixed at 32ff8179)
- test/e473-close-before-finish.test.mjs | S2 — Finish warns about a window not recorded closed: … — scenario test, now green — built (a02e0cda)
- test/e428-tracker-mirror.test.mjs | AC6: integrator `## Tracker items` (C-IN1) … — re-pin reader, now green — insert landed (a02e0cda)
- test/e428-tracker-mirror.test.mjs | AC12: every added or changed line in the four files … — re-pin reader, now green — insert landed (a02e0cda)
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e473-close-before-finish.test.mjs — S1 — The integrator SOP closes windows before finishing: Stage 6 step 1 runs the launcher's close-only run before agc feature finish, and finishes a lane reported not closed only after the human closed it — ok (suite #3295) — pass
- S2 — test test/e473-close-before-finish.test.mjs — S2 — Finish warns about a window not recorded closed: the warning names lane and window id, once per window, before the worktree is removed — ok (suite #3296) — pass
- S3 — test test/e473-close-before-finish.test.mjs — S3 — No warning when the window is recorded closed or never opened: windowClosed true, no entry for the lane, or no record file — ok (suite #3297) — pass
- S4 — test test/e473-close-before-finish.test.mjs — S4 — No warning when the launcher's record says the window is gone, or the record cannot be read: finish otherwise runs as it does without a record — ok (suite #3298) — pass
- Full suite — node scripts/test-lock.mjs -- npm test — exit 0; tests 5063, pass 5060, fail 0, skipped 3 — pass
- Negative controls — scratch copy outside the worktree: call removed → S2 red; `window-gone` skip removed → S2, S4 red — pass
