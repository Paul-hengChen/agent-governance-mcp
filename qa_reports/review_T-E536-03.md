# Review — T-E536-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-07T07:50:59.901Z — FAIL — by code-reviewer

suite-result: 5231/5234 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED, routed to sr-engineer (implementation defect, T-E536-03). One required finding. docs/lane-protocol-addendum.md:33 (§5) ends "所以本 repo 的記帳只有這一步檢查". That is false: scripts/release.mjs:599 runs scripts/check-bookkeeping.mjs in prepare step 7c (it stops with BOOKKEEPING_CHECK when the check fails), as content/skill-release-engineer.md step 12 and ruling R20 state. Fix: drop that clause. State the true reason instead, e.g. that the PR CI (.github/workflows/ci.yml) does not run the check and that its next run is release prepare 7c (scripts/release.mjs). Name ci.yml rather than "CI", because the Release workflow does run it. Everything else holds. S1, S2 and S3 run verbatim and each exits 0. The known errors are gone, and the only E-ids left are format examples. Every other kept fact was checked against the code and is true: receipt hash, ls-files examples, the e130 SHA guard, the flake list tests, the ci.yml triggers, `fanout.mjs check --base` with a three-dot diff, `tasks_role: index`, the `--run` description, and the `check-doc-reads` exit codes. §1–§7, `### 批次 lane` and 待人工驗收 are intact, the content/tools/scripts citations resolve, and *Batch summary* and *Tracker mirror* are unchanged. Both added rule lines are faithful: the stand-in temp file is stated verbatim in R11, and "test files only" follows from R11/R13, the checker's input and R18's command checks. Only allowed files changed, no test file was touched, and no absolute paths or internal URLs were added. The qa work (T-E536-01) is sound. Optional: one overlong rewrapped line in the ticket-format --run paragraph. Review: review_reports/review_T-E536-01.md (covers T-E536-01..04).

