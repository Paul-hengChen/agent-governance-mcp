# Review — T-E617-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-19T13:27:33.911Z — PASS — by code-reviewer

suite-result: 5243/5245 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results-node reporters) test/*.test.mjs)

APPROVED. The hook fills <agc install> in the constitution and coordinator text through fillInstallRoot (an import failure returns ""). hook-full.txt is re-baselined with one <AGC_INSTALL_ROOT>. The six - Watermark: lines are byte-equal to the ticket's change-3 text. Scope is inside the ticket's allowed paths plus lane artifacts. One optional finding: the long test header is kept per the repo convention. Review report: review_reports/review_T-E617-01.md

## Expected-Red Diff

- manifest entries: 5
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e617-hook-install-root.test.mjs — E617 S1 (full suite run) — ok 3564 — pass
- S2 — test test/compose-equivalence.test.mjs — hook-full and hook-lite tests (full suite run) — ok 215; e573 S1/S2 capture tests ok — pass
- S3 — test test/e617-hook-install-root.test.mjs — E617 S3 (full suite run) — ok 3565 — pass
- S4 — ticket S4 grep command on CLAUDE.md, AGENTS.md, .antigravityrules — exit 0 — pass
- S5 — node scripts/test-lock.mjs -- node --test tap+scenario reporters; check-scenario-tests --results — 5243/5245 pass, 0 fail, 2 skipped, exit 0; checker exit 0 — pass

