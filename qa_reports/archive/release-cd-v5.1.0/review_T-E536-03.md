# Review — T-E536-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-07T07:50:59.901Z — FAIL — by code-reviewer

suite-result: 5231/5234 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED, routed to sr-engineer (implementation defect, T-E536-03). One required finding. docs/lane-protocol-addendum.md:33 (§5) ends "所以本 repo 的記帳只有這一步檢查". That is false: scripts/release.mjs:599 runs scripts/check-bookkeeping.mjs in prepare step 7c (it stops with BOOKKEEPING_CHECK when the check fails), as content/skill-release-engineer.md step 12 and ruling R20 state. Fix: drop that clause. State the true reason instead, e.g. that the PR CI (.github/workflows/ci.yml) does not run the check and that its next run is release prepare 7c (scripts/release.mjs). Name ci.yml rather than "CI", because the Release workflow does run it. Everything else holds. S1, S2 and S3 run verbatim and each exits 0. The known errors are gone, and the only E-ids left are format examples. Every other kept fact was checked against the code and is true: receipt hash, ls-files examples, the e130 SHA guard, the flake list tests, the ci.yml triggers, `fanout.mjs check --base` with a three-dot diff, `tasks_role: index`, the `--run` description, and the `check-doc-reads` exit codes. §1–§7, `### 批次 lane` and 待人工驗收 are intact, the content/tools/scripts citations resolve, and *Batch summary* and *Tracker mirror* are unchanged. Both added rule lines are faithful: the stand-in temp file is stated verbatim in R11, and "test files only" follows from R11/R13, the checker's input and R18's command checks. Only allowed files changed, no test file was touched, and no absolute paths or internal URLs were added. The qa work (T-E536-01) is sound. Optional: one overlong rewrapped line in the ticket-format --run paragraph. Review: review_reports/review_T-E536-01.md (covers T-E536-01..04).

## 2026-12-07T08:01:31.837Z — PASS — by code-reviewer

suite-result: 5231/5234 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED. The round-1 required finding is resolved by 73141f08. docs/lane-protocol-addendum.md §5 now says that .github/workflows/ci.yml does not run check-bookkeeping.mjs and that its next run is release prepare step 7c. That matches scripts/release.mjs step7c (lines 588-603, in the prepare list at 1614), which throws BOOKKEEPING_CHECK on a non-zero exit, and ci.yml has no bookkeeping reference. 73141f08 touches only the two allowed docs (+5/-4). The ticket-format rewrap is wording-identical: I compared the whole file before and after with whitespace collapsed, and it matched byte for byte. S1, S2 (example: 4 scenarios, 0 problems) and S3 were run verbatim from the worktree root, and each exits 0. S4 is device-or-person and is listed for manual verification. Expected-red: all 3 manifest entries are green, with no reds off the manifest. Round-1 findings on the rest of d79f7275...HEAD still hold. Review: review_reports/review_T-E536-01.md (covers T-E536-01..04).

