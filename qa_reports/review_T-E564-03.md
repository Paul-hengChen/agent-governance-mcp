# Review — T-E564-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-11T16:18:51.581Z — PASS — by code-reviewer

suite-result: 5339/5342 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E564 APPROVED: finish --shipped removes the specs the lane's own first-parent non-merge commits added after base-sha (first level, no fanout-*, present on --base) in the report-removal commit, through assertPrimaryWritable, own-commit and rollback paths; no specs/archive harvest; knowledge mode skips unseeded first-level specs; usage + 3 docs updated. All S1-S7 pass; 15/15 manifest entries green; no red off manifest. Findings optional only (unknown-line wording when git log fails; rebase/ff lanes outside protocol; pre-existing comment-length warnings kept). Report: review_reports/review_T-E564-01.md

## Expected-Red Diff

- manifest entries: 15
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e564-finish-deletes-specs.test.mjs S1 (full suite) — ok; spec removed in lane-close commit, line printed — pass
- S2 — test/e564-finish-deletes-specs.test.mjs S2 (full suite) — ok; changed spec and fanout-e108.md kept — pass
- S3 — test/e564-finish-deletes-specs.test.mjs S3 (full suite) — ok; no file-name match, no spec line — pass
- S3a — test/e564-finish-deletes-specs.test.mjs S3a (full suite) — ok; merged-in release spec kept — pass
- S4 — test/e564-finish-deletes-specs.test.mjs S4 (full suite) — ok; nothing removed, one unknown line — pass
- S5 — test/e564-shipped-specs-not-copied.test.mjs S5 (full suite) — ok; no specs/archive/e12/ — pass
- S6 — test/e564-shipped-specs-not-copied.test.mjs S6 (full suite) — ok; seeded changed copied back, lane-created not — pass
- S7 — test S7 (usage) + node s7docs.mjs <worktree>: qa sentence rules over docs/install.md, docs/config.md, docs/lane-protocol.md — test ok; docs exit 0 (positive 1/1/2, un-negated specs/archive 0); base docs exit 1 — pass

