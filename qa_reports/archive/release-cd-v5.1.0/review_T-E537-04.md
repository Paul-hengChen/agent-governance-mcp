# Review — T-E537-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-07T08:07:37.577Z — FAIL — by code-reviewer

suite-result: 5232/5235 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

CHANGES_REQUESTED (round 1). S1/S2 clean: MIGRATION_HINT removed, other rejection text byte-identical, dist/tools/transitions.* matches fresh build, S2+S3 ticket commands exit 0, suite 5232/5235 pass 0 fail, all 29 expected-red green, scope in allowed paths. F1 (required, implementation, T-E537-04): docs/dependency-advisories.md:273-277 newly writes out 23 GHSA ids never in the record (hono gqvv/g6gw/crvj/hxh3/5r4p/4m76/h7mg/46wx/4h7h/3gg2, @hono/node-server rmxm/jpvv, fast-uri hrr3/w74x/xhq7/wjr9/333x, ip-address rpw4/2vr4/j6r3/h3mg/rxp7, qs 6pq8) with 'Decision: none taken'. scripts/release.mjs classifyAdvisories counts any whole-token id as recorded, so a later promotion to HIGH no longer stops the release with ADVISORY_UNDISPOSED; ticket ruling requires a decision + trigger for every id in the file. Fix: keep only the earlier record's ids written out in the below-gate table; describe the rest by package/count without spelling ids (or decide each). S4 pending human acceptance. Full report: review_reports/review_T-E537-01.md (covers T-E537-01..04).

## 2026-12-07T08:15:50.796Z — PASS — by code-reviewer

suite-result: 5232/5235 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED. F1 (T-E537-04) is resolved by 3286f292, which changes only docs/dependency-advisories.md. The GHSA id set equals fd387d58's: 33 before and after, none added, none missing. The "further findings" counts match a fresh npm audit. The reworded re-review trigger matches classifyAdvisories/stepAudit in scripts/release.mjs. The ticket's S2 and S3 commands, run verbatim, exit 0. The round-1 findings on T-E537-01..03 still hold: none of their files changed since 0b810143. All 29 expected-red manifest entries are green, with no reds off the manifest. Recommended (pre-existing, report-only): nothing automated runs a plain npm audit --audit-level=high for the recorded below-gate ids. S4 (device-or-person) is pending human acceptance on the pull request.

