# Judge report — T-E547-01

covers: T-E547-01, T-E547-02, T-E547-03, T-E547-04, T-E547-05

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e547-finish-deletes-reports.txt (19 entries). Suite run: `node scripts/test-lock.mjs -- npm test` -> 5268 tests, 5265 pass, 0 fail, 3 skipped, exit 0.
- Every one of the 19 manifest entries (e547 S1/S2/S2-untracked/S3a/S4; e213 AC6/AC8/AC10/AC12/AC17a; e351 AC-E351-5; e385 AC-E385-1/3/4; e130 AC6; skill-manifest t-golden-byte-identity; context-budget AC8/AC-P2-7 teamwork cap; e516 S5; e517 S3) is now green: a scenario or re-pinned test, built.
- Actual reds not on the manifest: none.

## AC Execution Log
- S1 — test test/e547-finish-deletes-reports.test.mjs — S1: git-ignored reports are not copied to the primary checkout; specs/ still is — ok (full suite exit 0; file 19/19 incl. e180) — pass
- S2 — test test/e547-finish-deletes-reports.test.mjs — S2: tracked reports named with the ticket id are removed in the lane-close commit on main; E120 and review_merge reports stay — ok — pass
- S3 — test test/e547-finish-deletes-reports.test.mjs — S3: no report named with the ticket id — exit 0, worktree removed, nothing removed — ok — pass
- S3a — test test/e547-finish-deletes-reports.test.mjs — S3a: a re-run after an earlier run committed the lane close removes a still-tracked report in a commit of its own — ok — pass
- S4 — test test/e547-finish-deletes-reports.test.mjs — S4: coord-03 and both agc check symlink warnings no longer say finish copies the reports; the no-symlink rule stays — ok — pass
- S5 — node --test test/context-budget.test.mjs — exit 0, 55/55 pass (cap 20198, down from 20223) — pass
- S6 — npm test (run as node scripts/test-lock.mjs -- npm test) — exit 0, 5268 tests, 5265 pass, 0 fail, 3 skipped — pass
- extra — npm audit --audit-level=high — exit 0 (1 low, 6 moderate; none high) — pass

Note: when the suite started, the tree had no changes except this role's own claim write to .current/e547/handoff.md and dispatch.jsonl (governance state). No source or test file was dirty.
## 2026-12-08T05:19:10.437Z — PASS — by code-reviewer

suite-result: 5265/5268 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E547 APPROVED. S1-S4 tested end-to-end via the real CLI (temp repos); S5 node --test test/context-budget.test.mjs exit 0 (55/55, cap 20223->20198, bundle shrank); S6 full suite exit 0 (5268/5265 pass, 0 fail, 3 skipped); npm audit --audit-level=high exit 0. Expected-red: all 19 manifest entries green, no off-manifest reds. --abandoned unchanged (shared ticketTokenRe, same regex); review_merge-* never selected (S2); no-symlink rule kept. Disclosed decisions accepted: lane-protocol.md:47 narrowed to specs/ (ticket Context directive; would otherwise be false); --literal-pathspecs on the lane-close commit (literal rels, same behaviour). Recommended only: blank line before the ticketTokenRe comment (new long-block advisory at agc-init.mjs:2838).

