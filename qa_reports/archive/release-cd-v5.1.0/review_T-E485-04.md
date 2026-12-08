# Judge report — T-E485-04 (feature e487-skip-done-waves)

covers: T-E485-01, T-E485-02, T-E485-03, T-E485-04

## Round 1 — APPROVED — by code-reviewer

Full suite, run once on the clean committed tree at 013756be: `node scripts/test-lock.mjs -- npm test`. It exited 0 with tests 5115, pass 5113, fail 0, cancelled 0, skipped 2, in about 575 s. No rerun was needed.

Targeted run: `node --test test/e485-*.test.mjs test/lane-paths.test.mjs test/e488-*.test.mjs test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e476-origin-main-reads.test.mjs test/e234-hygiene-scan.test.mjs`. Result: 106/106 pass, 0 fail.

Negative control: a copy of the tree outside the worktree, with the base `dist/tools/conductor.js` from `a030a0a5` swapped in. `test/e485-skip-done-waves.test.mjs` then gives S1, S2, S3 and S6 fail, and S4 pass (a guard). Three mutations of the HEAD build were each caught:
- working-tree record read: S2, S3 and S4 fail;
- no bucket filter: S2 fails;
- lane-id-only names: S2, S3 and S6 fail.

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e487-skip-done-waves.txt` (5 entries). Actual reds in the full suite: none.
- test/e485-skip-done-waves.test.mjs | E485 S1: scenario test, now green (built by T-E485-03).
- test/e485-skip-done-waves.test.mjs | E485 S2: scenario test, now green (built by T-E485-03).
- test/e485-skip-done-waves.test.mjs | E485 S3: scenario test, now green (built by T-E485-03).
- test/e485-skip-done-waves.test.mjs | E485 S6: scenario test, now green (built by T-E485-03).
- test/lane-paths.test.mjs | CALLERS2 (allow-list): interim red between the T-E485-02 entry and the T-E485-03 import, now green.
- Reds off the manifest: none.

## AC Execution Log
- S1 — test test/e485-skip-done-waves.test.mjs (E485 S1) — exit 0 — pass
- S2 — test test/e485-skip-done-waves.test.mjs (E485 S2) — exit 0 — pass
- S3 — test test/e485-skip-done-waves.test.mjs (E485 S3) — exit 0 — pass
- S4 — test test/e485-skip-done-waves.test.mjs (E485 S4) — exit 0 — pass
- S5 — node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e476-origin-main-reads.test.mjs — exit 0, 9/9 — pass
- S6 — test test/e485-skip-done-waves.test.mjs (E485 S6) — exit 0 — pass
- S7 — node --test test/lane-paths.test.mjs — exit 0, 60/60 — pass
## 2026-12-02T15:34:56.597Z — PASS — by code-reviewer

suite-result: 5113/5115 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED (round 1). S1-S7 all pass. S1/S2/S3/S4/S6 are named tests in test/e485-skip-done-waves.test.mjs. S5 command 9/9; S7 lane-paths 60/60. Negative control on the base dist: S1/S2/S3/S6 red, S4 green (guard), matching the manifest. Mutations caught: working-tree record read (S2/S3/S4 red), no HISTORY_BUCKET_RE filter (S2 red), lane-id-only names (S2/S3/S6 red). Copy verbatim: out.skipped, out.closed-manifest (only when a later wave exists), out.all-done still last. The closed test reuses isManifestClosed by import. The manifest is read via readConductorFile and the records via listConductorDir, both with the run. Record names mirror the launcher (lane id + resolveLaneName of the branch minus feat/); tools/lane-launch.ts untouched. Exactly one CALLERS2 line added; no resolveLanePaths/resolveCurrentLane text in conductor.ts; fixtures e466/e443b untouched; allowed paths respected. Optional: exported nextWave now has no caller (kept; listed in the e466 architecture spec). Recommended, kept: test header long-block advisory, matching the lane's sibling headers. Full suite on clean tree 013756be: 5113/5115, 0 fail, 2 skipped, single run. Review: review_reports/review_T-E485-04.md.

