# Judge report — T-E531-01

covers: T-E531-01, T-E531-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Expected-Red Diff: skipped (no manifest). qa recorded qa_reports/no-new-test_e531-doc-reads-migration-sweeps.txt; the full suite has zero reds (5351 pass, 0 fail, 3 pre-existing skips outside the lane's files).

## AC Execution Log
- S1 — command: node -e "…spawnSync(process.execPath,['scripts/check-doc-reads.mjs',...f]…" (ticket S1 Verification line, verbatim) — exit 0 — pass
- S2 — command: node -e "…spawnSync(process.execPath,['--test',...f]…" (ticket S2 Verification line, verbatim) — exit 0, tests 389, pass 389, fail 0, skipped 0 — pass
- S2 second half (kept assertions unchanged) — code review of `git diff 735d77ea..HEAD -- test/` — every removed line is inside a deleted test / subtest / helper / constant, a retitle, a comment or a spec-named list entry — pass
- full suite — npm test — exit 0, tests 5354, pass 5351, fail 0, skipped 3 — pass
## 2026-12-07T06:52:28.835Z — PASS — by code-reviewer

suite-result: 5351/5354 passed (server-recorded from qa_suite_result; command: npm test)

APPROVED. Diff bcdce2e1 deletes only assertions that read a tracked .md outside content/templates or run a checker/validate over the real tree (check-md-tables AC7/CQ-9, e299 REAL-CORPUS, e283 AC-E283-11, e235b specs sweep + count, e443a A1-3 baseline subtest, e431 doc mirror half, e433 AC10/AC13, e435 AC8 reads, e453 doc halves + AC7/AC8/AC21/AC22, e462 AC7 x3 + migration-guide list entries, e92 oracle + backlog entry). All non-document assertions byte-unchanged; 8 retitles match spec Copy verbatim; no dead bindings or COPY keys; only owned paths changed. S1 exit 0; S2 389/389; full npm test 5351/5354 pass, 0 fail, 3 pre-existing skips. Recommended (report-only): stale comments e431:884 banner 'doc mirror' and e453:2 header AC list (AC7/AC8/AC21/AC22) — e537 touches both files in wave 3.

