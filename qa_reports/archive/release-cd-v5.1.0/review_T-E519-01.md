# Judge report — T-E519-01

covers: T-E519-01, T-E519-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e519-plan-once.txt` (2 entries). Full suite actual reds: none (5345 tests, 5342 pass, 0 fail, 3 skipped, the same 3 skipped as the lane-base PM probe).
- `test/e519-plan-once.test.mjs | S1: ...`: on manifest, now green. Built by T-E519-02 (plan reused, 2 manifest reads).
- `test/e519-plan-once.test.mjs | S3: ...`: on manifest, now green. Built by T-E519-02 (1 `.current/history/` root listing, 2 manifest reads).
- Reds off the manifest: none.
- Negative control: in a scratch copy of HEAD with the lane-base `dist/tools/conductor.js` (21999284), both entries are red. S1 reported "got 3" manifest reads and S3 "got 2" root listings, which confirms each test fails without the change.

## AC Execution Log
- S1 — node --test test/e519-plan-once.test.mjs (test "S1: the last wave computes the plan once — ...") — ok, exit 0 — pass
- S2 — npm run build && node --test test/e515-handover.test.mjs test/e466-wave-done.test.mjs test/e485-skip-done-waves.test.mjs test/e490-wave-done-host.test.mjs test/e466-rotation.test.mjs — 22/22 pass, exit 0 — pass
- S3 — node --test test/e519-plan-once.test.mjs (test "S3: every later wave skipped lists the finish records once — ...") — ok, exit 0 — pass

Other runs:
- `npm run build` leaves no diff in `dist/`, so dist matches the ts.
- `node --test test/e234-hygiene-scan.test.mjs`: 20/20 pass.
- Full suite `node scripts/test-lock.mjs -- npm test`: exit 0, 5342/5345 pass, 0 fail, 3 skipped.
## 2026-12-06T15:55:54.246Z — PASS — by code-reviewer

suite-result: 5342/5345 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. conductorWaveDone reuses the integrator-open planAfterWave (firstPlan) after closeFinished; wave-closed start still computes once; no manifestIn text passed (R10); order unchanged. S1/S3 green (2 manifest reads; 1 .current/history/ root listing), red on base dist (negative control: 3 / 2). S2 command 22/22. dist rebuilt clean. Hygiene scan 20/20. One optional finding: test header comment 13 lines (agc check advisory), kept with reason.

