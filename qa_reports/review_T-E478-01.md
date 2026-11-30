# Judge report — T-E478-01

covers: T-E478-01, T-E478-02, T-E478-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e478-switch-role-install.txt (3 entries). Suite run: `node scripts/test-lock.mjs -- npm test`, exit 0, 5042/5045, 0 fail, 3 skips that were already there (e130 AC4/AC14 history-dependent, E417 F6 old git).
- test/e478-switch-role-install.test.mjs | S1: ... — scenario test, now green (built)
- test/e478-switch-role-install.test.mjs | S2: ... — scenario test, now green (built)
- test/e478-switch-role-install.test.mjs | S3: ... — scenario test, now green (built)
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e478-switch-role-install.test.mjs — S1: every role tw_switch_role serves (no config and host claude-code) holds no <agc install>; every site names this checkout — ok 3287 — pass
- S2 — test test/e478-switch-role-install.test.mjs — S2: tw_switch_role served from a temp copy of the build (standing in for a lane worktree) names that copy, never this checkout — ok 3288 — pass
- S3 — command `node scripts/test-lock.mjs -- npm test` (compose goldens, test/context-budget.test.mjs, test/e469-install-path.test.mjs unchanged in the diff and green) — exit 0, 5042/5045, 0 fail — pass
## 2026-11-30T04:14:22.780Z — FAIL — by code-reviewer

suite-result: 5042/5045 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED (covers T-E478-01..03). Rejected only for the ticket file. Required: docs/tickets/E478.md:8 `status: in progress` (bb3642b1) is not a valid ticket status (not started | done | stopped — <reason>). Because of it, check-tickets exits 1, `fanout check specs/fanout-conductor-s9.md e478 --base origin/main` exits 1 (it reports OUT docs/tickets/E478.md because the ticket no longer parses as bookkeeping), and gates/ac-execution.ts:311-313 rejects PASS. Fix: set the status line to a valid value (e.g. `not started`), then resume code-reviewer. Code and tests need no change. On their merits: S1/S2/S3 are built and green; a negative control with the fill removed turns S1 and S2 red; INSTALL_ROOT is still derived from CONTENT_DIR with the existsSync check; compose goldens, test/context-budget and test/e469 are unedited and green; T-E478-03 changes only expected values; every changed path is owned or lane bookkeeping; no absolute local path in the diff. Full report: review_reports/review_T-E478-01.md.


## Round 2 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e478-switch-role-install.txt (3 entries). No code or test changed since round 1's full run (`node scripts/test-lock.mjs -- npm test`, exit 0, 5042/5045, 0 fail, 3 pre-existing skips); targeted re-run on HEAD 428b8545, 103/103 pass.
- test/e478-switch-role-install.test.mjs | S1: ... — scenario test, green (built)
- test/e478-switch-role-install.test.mjs | S2: ... — scenario test, green (built)
- test/e478-switch-role-install.test.mjs | S3: ... — scenario test, green (built)
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e478-switch-role-install.test.mjs — S1: every role tw_switch_role serves (no config and host claude-code) holds no <agc install>; every site names this checkout — ok (targeted run 103/103) — pass
- S2 — test test/e478-switch-role-install.test.mjs — S2: tw_switch_role served from a temp copy of the build (standing in for a lane worktree) names that copy, never this checkout — ok (targeted run 103/103) — pass
- S3 — command `npm test` (via `node scripts/test-lock.mjs -- npm test`, round 1, code unchanged since; compose goldens, test/context-budget.test.mjs, test/e469-install-path.test.mjs unedited and re-run green on HEAD) — exit 0, 5042/5045, 0 fail — pass
## 2026-11-30T04:15:41.566Z — PASS — by code-reviewer

suite-result: 5042/5045 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED (covers T-E478-01..03). The round-1 blocker is fixed: docs/tickets/E478.md:8 now reads `status: not started` (ad640324), the only non-bookkeeping change since round 1. check-tickets exits 0 (3 scenarios, 0 problems); `fanout check specs/fanout-conductor-s9.md e478 --base origin/main` exits 0 (27 files, 0 out of bounds). No code or test changed since round 1's full suite (5042/5045, 0 fail, 3 pre-existing skips); targeted re-run on HEAD 428b8545 of e478, skill-manifest, e392, e469 and context-budget tests is 103/103. S1-S3 green; expected-red manifest fully green with no off-manifest reds. Full report: review_reports/review_T-E478-01.md.

