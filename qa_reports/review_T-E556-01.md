# Judge report — e556-judge-report-fields

covers: T-E556-01, T-E556-02, T-E556-03, T-E556-04, T-E556-05, T-E556-06, T-E556-07, T-E556-08, T-E556-09, T-E556-10, T-E556-11, T-E556-12, T-E556-13, T-E556-14, T-E556-15, T-E556-16, T-E556-17

Note: the MCP server serving this session runs from the main checkout (pre-E556 dist), whose qa_suite_result is strict
{passed, total, command} and which strips unknown keys, so exit_code, failed, expected_red_diff and ac_execution_log
cannot be passed through it. The feature is stamped evidence_schema 3, so these sections are hand-written as the
pin-3 rules allow (ticket R97). Field values the PASS would carry under pin 4:
qa_suite_result {passed: 5298, total: 5301, failed: 0, exit_code: 0, command: "node scripts/test-lock.mjs -- npm test"};
expected_red_diff {manifest_entries: 40, still_red: [], red_off_manifest: []}.

## Expected-Red Diff

- manifest entries: 40
- still red: 0
- red off manifest: 0

Full suite at 39c696fe (node scripts/test-lock.mjs -- npm test): 5298/5301 passed, 0 failed, 3 skipped, exit 0.
All 40 manifest entries are green (scenario tests and moved pins, now built). No red anywhere, so no actual red
off the manifest. The 3 skips are pre-existing environment skips (history-dependent e130 ACs; git < 2.44 lazy fetch).

## AC Execution Log

- S1 — test test/e556-fields-schema.test.mjs — S1 (both tests) ok — pass
- S2 — test test/e556-judge-report-record.test.mjs — S2 ok — pass
- S3 — test test/e556-judge-report-record.test.mjs — S3 ok — pass
- S4 — test test/e556-fields-schema.test.mjs — S4 ok — pass
- S5 — test test/e556-pin4-rules.test.mjs — S5 ok — pass
- S6 — test test/e556-judge-report-record.test.mjs — S6 ok — pass
- S7 — test test/e556-pin4-rules.test.mjs — S7 ok — pass
- S8 — test test/e556-pin4-rules.test.mjs — S8 ok — pass
- S9 — test test/e556-pin4-rules.test.mjs — S9 ok — pass
- S10 — test test/e556-pin4-rules.test.mjs — S10 ok — pass
- S11 — test test/e556-pin4-rules.test.mjs — S11 ok — pass
- S12 — test test/e556-judge-report-record.test.mjs — S12 ok — pass
- S12a — test test/e556-judge-report-record.test.mjs — S12a ok — pass
- S13 — test test/e556-judge-report-record.test.mjs — S13 ok — pass
- S14 — test test/e556-judge-report-record.test.mjs — S14 ok — pass
- S15 — test test/e556-judge-report-record.test.mjs — S15 ok — pass
- S16 — test test/e556-judge-report-record.test.mjs — S16 ok — pass
- S17 — test test/e556-fields-schema.test.mjs — S17 ok (better-sqlite3 present, not skipped) — pass
- S18 — test test/e556-fields-schema.test.mjs — S18 ok — pass
- S19 — node --test test/e35-pipeline-order.test.mjs test/error-code-contract.test.mjs — 35/35, exit 0; gates 34 and steps 17 at base and HEAD — pass
- S20 — node scripts/smoke-qa-flow.mjs — 12/12 smoke tests passed, exit 0 — pass
- S21 — node scripts/test-lock.mjs -- npm test — 5298/5301 passed, 0 failed, 3 skipped, exit 0 — pass
- S22 — test test/e459-pass-evidence-rule.test.mjs — AC12 ok; hint equals gates/registry.ts MISSING_EVIDENCE hintStatic — pass
## 2026-12-10T10:10:18.255Z — PASS — by code-reviewer

suite-result: 5298/5301 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E556 APPROVED. S1-S22 incl. S12a each covered by a named test or command, all pass; full suite 5298/5301 passed, 0 failed, 3 pre-existing skips, exit 0; all 40 expected-red manifest entries green, 0 reds off the manifest. S19 35/35 (34 gates, 17 steps at base and HEAD); S20 12/12; npm audit high exit 0. S22 re-baseline valid (test file only, same verbatim-constant assertion, value equals the new registry hint). No required finding; sr flag (4) covers:-line rendering is the same judge-authored trust class as free-text qa_review, not introduced here. The serving MCP server predates E556, so exit_code/failed/expected_red_diff/ac_execution_log could not be passed; the feature is pin 3, so the sections are hand-written above (pin-3 rule, R97). Review: review_reports/review_T-E556-01.md.

