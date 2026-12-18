# Review — T-E608-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-18T22:14:20.074Z — PASS — by code-reviewer

suite-result: 5443/5445 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

E608 APPROVED: pm core loses the design-link rule and header cell (89 lines, byte-equal to the E607 core fixture); CUT_HEADER drops design-link in source and dist; old six-column header rejected with CUT_HEADER_DIFFERS. Tests cover S1/S2 on the public interface; re-baselined cut fixtures in the allowed paths. check-scenario-tests exit 0. Report: review_reports/review_T-E608-01.md (covers all four ids).

## Expected-Red Diff

- manifest entries: 39
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e608-drop-design-link.test.mjs — S1 — The pm guide has no design-link column (full suite) — ok — pass
- S2 — test/e608-drop-design-link.test.mjs — S2 — The cut checker takes only the five-column header (full suite) — ok — pass
- S3 — node scripts/test-lock.mjs -- node --test test/*.test.mjs; node scripts/check-scenario-tests.mjs --results <file> — 5443/5445 pass, 2 skipped, 0 fail, exit 0; checker exit 0 — pass

