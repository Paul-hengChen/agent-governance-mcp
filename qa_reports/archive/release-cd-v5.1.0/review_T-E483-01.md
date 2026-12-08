# Judge report — T-E483-01

covers: T-E483-01, T-E483-02

## Round 1 — PASS — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e483-quoted-test-names.txt (2 entries). Full suite `node scripts/test-lock.mjs -- npm test`: 5177/5180 pass, 0 fail, 3 skipped, exit 0 — zero actual reds.
- test/e483-quoted-test-names.test.mjs | S1 a name with a double quote reads back as written: calls tw_switch_role("ticket-reviewer"), suite "q", suite "q" > inner "y" — scenario test, now green — built (T-E483-02 testName()).
- test/e483-quoted-test-names.test.mjs | S3 the CI check finds a done ticket's quoted test name calls tw_switch_role("ticket-reviewer") passed and exits 0 — scenario test, now green — built (same root cause).
- No actual red off the manifest.

## AC Execution Log
- S1 — node --test test/e483-quoted-test-names.test.mjs (S1 a name with a double quote reads back as written: calls tw_switch_role("ticket-reviewer"), suite "q", suite "q" > inner "y") — ok, exit 0 — pass
- S2 — node --test test/e483-quoted-test-names.test.mjs (S2 the other escaped characters still read back as written, decoded exactly once) — ok, exit 0 — pass
- S3 — node --test test/e483-quoted-test-names.test.mjs (S3 the CI check finds a done ticket's quoted test name calls tw_switch_role("ticket-reviewer") passed and exits 0) — ok, exit 0 — pass

Targeted run (Node v22.23.0): e483 + both e427 suites, 17/17 pass. Full suite exit 0 (run twice, both exit 0). `npm run build` (pretest) left no diff in dist/.
## 2026-12-05T17:01:42.087Z — PASS — by code-reviewer

suite-result: 5177/5180 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. Tests: one per scenario S1-S3, exact titles asserted, real Node junit reporter with scripts/scenario-results-node.mjs; S2's `plain &amp; literal` guards double decode; S3 runs scripts/check-scenario-tests.mjs end to end (exit 0 + ok line). Fix: testName() turns &quot; back into " only for testcase and nested testsuite name attributes (scripts/scenario-results-node.mjs:93-95, :107, :112); single decode otherwise unchanged; matches R1. Expected-red manifest: S1, S3 now green; no reds off manifest. e427 tests unchanged and green. dist/ clean after build. Optional: rewrite ticket Verification lines to `test ...` form in a later ticket.

