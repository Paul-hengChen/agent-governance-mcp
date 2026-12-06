# Judge report — T-E9901-01 (e9901-scratch-wave1)

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e9901-scratch-wave1.txt (1 entry).
- test/e9901-scratch.test.mjs | S1 — The wave-1 scratch file holds its one line: scenario test, now green (built by ac045cb7).
- Actual reds off the manifest: 79 leaf failures in the full suite. All 79 carry `Could not locate the bindings file` (better-sqlite3). I checked this by parsing each leaf `not ok` diagnostic block in the TAP output: 79 of 79 match, 0 other errors. `node -e 'require("better-sqlite3")(":memory:")'` in the lane fails the same way (node v22.23.0; node_modules is a symlink to the primary's tree, which has no native build for this ABI). Disposition: environmental, not a regression. The diff touches no TS, no SQLite code and no test those failures belong to.

## AC Execution Log
- S1 — node --test test/e9901-scratch.test.mjs test/release-staging.test.mjs (test `S1 — The wave-1 scratch file holds its one line`) — exit 0, 86/86 pass — pass
- S2 — node --test test/e9901-scratch.test.mjs test/release-staging.test.mjs (test `Partition (E66, T-E66-02): every top-level repo directory is classified in exactly one of FEATURE_DIRS / NON_SOURCE_DIRS`) — exit 0, 86/86 pass — pass

Full suite: `node scripts/test-lock.mjs -- npm test` gave 5262 pass / 79 fail / 3 skipped of 5344 (exit 1; all 79 fails are the environmental better-sqlite3 failures dispositioned above).
Negative controls (in a clone outside the worktree): S1 with the trailing newline removed fails (0/1); S2 with the `scratch-s9/` entry removed fails with `uncovered: ["scratch-s9/"]` (0/1).
## 2026-12-06T13:38:42.598Z — PASS — by code-reviewer

suite-result: 5262/5344 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1 (scratch-s9/e9901.md == "E9901 wave 1\n", strict-equality test) and S2 (one-entry NON_SOURCE_DIRS re-baseline in test/release-staging.test.mjs) are both met; negative controls confirm both tests are load-bearing. All three re-baseline conditions hold (only the test file changes; assertion unchanged; expected value = one more entry); no stop condition applies. fanout check e9901 --base 087c1a32: 0 out of bounds. Full suite 5262/5344 pass, 79 fail, 3 skip: all 79 leaf failures carry better-sqlite3 'Could not locate the bindings file' (environmental: node_modules symlink, no native build for node v22.23.0). Recommended (non-blocking): the ticket's Verification lines are still 'automated test'; ticket-format.md:127 says to replace them with the named tests.

