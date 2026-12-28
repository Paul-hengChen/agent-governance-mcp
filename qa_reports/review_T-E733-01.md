# Review — T-E733-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-28T10:44:50.112Z — FAIL — by code-reviewer

suite-result: 5524/5524 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs (tap and scenario-results reporters))

S1 to S11 are met; 18 broken variants of the script, the CI file and package.json turned the matching test red. One required finding: the could-not-run outcome of scripts/check-dist.mjs (lines 48-53: message plus exit 2) is in no scenario and in no Copy / Strings row, and two variants that break it (exit 0, no message) left every test green. Recommended: state whether that message is one line (it is two when git refuses); a staged rename holds --no-renames, which no test does.

## Expected-Red Diff

- manifest entries: 8
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e427-ci-wiring.test.mjs AC14 in the full suite — green; red without the built-output step and without a step's condition — pass
- S2 — test/e733-check-dist.test.mjs S2 in the full suite — green; red on another script path and on a changed pretest — pass
- S3 — test/e733-check-dist.test.mjs S3 in the full suite — green; red on a wrong count and on the caller's working directory — pass
- S4 — test/e733-check-dist.test.mjs S4 in the full suite — green; red without the status check, a fault kind, the closing line or exit 1 — pass
- S5 — test/e733-check-dist.test.mjs S5 in the full suite — green; red without the source check and when a source on disk is enough — pass
- S6 — npm run build && npm run check:dist — OK (404 file(s)), exit 0, dist/ unchanged — pass
- S7 — the ticket's command for S7 — exit 0; both lines equal the ticket's text — pass
- S8 — the ticket's command for S8 — exit 0; both items equal the ticket's text — pass
- S9 — test/e733-check-dist.test.mjs S9 in the full suite — green; red when ignored files are listed — pass
- S10 — test/e733-check-dist.test.mjs S10 in the full suite — green; red without --untracked-files=all and with normal — pass
- S11 — test/e733-check-dist.test.mjs S11 in the full suite — green; red without the limit to dist — pass

## 2026-12-28T11:11:41.757Z — PASS — by code-reviewer

suite-result: 5525/5525 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs (tap and scenario-results reporters))

Round 2, whole diff: S1 to S12 are met. The required finding of round 1 is closed: the could-not-run outcome has a string row, scenario S12 and a test that went red on seven broken variants of it. The S4 test now holds --no-renames. No source changed since round 1. Two optional notes stand: the undefined.ts lookup for a file with none of the four endings, and two fault lines for a built file removed from the index alone.

## Expected-Red Diff

- manifest entries: 8
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e427-ci-wiring.test.mjs AC14 in the full suite — green; red in round 1 without the built-output step and without a step's condition — pass
- S2 — test/e733-check-dist.test.mjs S2 in the full suite — green; red in round 1 on another script path and on a changed pretest — pass
- S3 — test/e733-check-dist.test.mjs S3 in the full suite — green; red in round 1 on a wrong count and on the caller's working directory — pass
- S4 — test/e733-check-dist.test.mjs S4 in the full suite — green; red without the status check, a fault kind, exit 1 or --no-renames — pass
- S5 — test/e733-check-dist.test.mjs S5 in the full suite — green; red in round 1 without the source check — pass
- S6 — npm run build && npm run check:dist — exit 0, OK (404 file(s)), dist/ unchanged — pass
- S7 — the ticket's command for S7 — exit 0 — pass
- S8 — the ticket's command for S8 — exit 0 — pass
- S9 — test/e733-check-dist.test.mjs S9 in the full suite — green; red in round 1 when ignored files are listed — pass
- S10 — test/e733-check-dist.test.mjs S10 in the full suite — green; red in round 1 without --untracked-files=all — pass
- S11 — test/e733-check-dist.test.mjs S11 in the full suite — green; red in round 1 without the limit to dist — pass
- S12 — test/e733-check-dist.test.mjs S12 in the full suite — green; red on exit 0, exit 1, no message, no or cut reason, standard output, the closing line — pass

