# Review — T-E508-01a

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-06T07:34:32.662Z — PASS — by code-reviewer

suite-result: 5331/5334 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E508 APPROVED. Every scenario from S1 to S14 has a test that fails on a wrong build. Negative controls on base dist: S1, S3, S4, S5 and S10 go red. Dropping the floor guard turns S2 red. The old floor rule turns S1, S3 and S5 red. S8 is byte-identical to the pre-change baseline, and S11's old record loads. The next-ticket line matches Copy / Strings verbatim. The window closes before the next one opens, so no two sessions share a worktree. The S9 texts are verbatim, and the e466, e499, e491, e430, e425 and e443b boundaries are green. Every changed path is in the owned set. No `any`, no absolute paths or host URLs. Expected-red: all 9 entries green, no reds off the manifest. One recommended finding: add a test for the not-closed retry. Review in review_reports/review_T-E508-01a.md (covers all 5 ids).

