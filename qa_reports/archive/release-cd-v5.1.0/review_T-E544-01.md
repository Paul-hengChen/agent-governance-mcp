# Judge report — T-E544-01

covers: T-E544-01, T-E544-02, T-E544-03

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e544-port-db-missing-value.txt (6 entries). Full suite on HEAD (`node scripts/test-lock.mjs -- npm test`): exit 0, 5246 tests, 5243 pass, 0 fail, 3 skipped (the same 3 skips as the base probe in the spec). Actual reds on HEAD: none.
- test/e544-port-db-missing-value.test.mjs | S1 — --port with no value stops the server — scenario test, now green — built
- test/e544-port-db-missing-value.test.mjs | S2 — --db with no value stops the server — scenario test, now green — built
- test/e544-port-db-missing-value.test.mjs | S5 — --db with no value stops the server without --port too — scenario test, now green — built
- test/e544-port-db-missing-value.test.mjs | S6 run 1 — `--db --port 3000` names --db and creates no file named --port — scenario test, now green — built
- test/e544-port-db-missing-value.test.mjs | S6 run 2 — `--port --db x.db` names --port — scenario test, now green — built
- test/e544-port-db-missing-value.test.mjs | S6 — A flag in the value's place counts as no value — parent of the two runs, now green — built
- Reds off the manifest: none.
- Negative control: the test file run against the base dist/index.js (scratch copy outside the worktree) fails exactly the 6 manifest entries and passes S3 and S4.

## AC Execution Log
- S1 — test test/e544-port-db-missing-value.test.mjs — S1 — --port with no value stops the server — ok — pass
- S2 — test test/e544-port-db-missing-value.test.mjs — S2 — --db with no value stops the server — ok — pass
- S5 — test test/e544-port-db-missing-value.test.mjs — S5 — --db with no value stops the server without --port too — ok — pass
- S6 — test test/e544-port-db-missing-value.test.mjs — S6 — A flag in the value's place counts as no value (both runs ok) — ok — pass
- S3 — test test/e544-port-db-missing-value.test.mjs — S3 — Valid values still start HTTP mode (better-sqlite3 loaded, not skipped) — ok — pass
- S4 — test test/e544-port-db-missing-value.test.mjs — S4 — No --port still starts stdio mode — ok — pass

Command: `node --test test/e544-port-db-missing-value.test.mjs` — exit 0, 8 tests, 8 pass, 0 fail, 0 skipped.
Other checks: `npm run build` exit 0 with no dist diff; `node scripts/fanout.mjs check specs/fanout-doc-audit.md e544 --base 8936553e` exit 0, 10 files changed, 0 out of bounds.
## 2026-12-07T11:09:50.599Z — PASS — by code-reviewer

suite-result: 5243/5246 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. All six scenarios (S1, S2, S5, S6, S3, S4) implemented in index.ts readFlagValue and covered by test/e544-port-db-missing-value.test.mjs (8/8 green). Negative control on base dist fails exactly the 6 expected-red manifest entries; on HEAD every manifest entry is green, no reds off the manifest. npm run build leaves no dist diff; fanout check exit 0, 0 out of bounds. Full suite 5243/5246 pass, 0 fail, 3 skipped (pre-existing). No findings.

