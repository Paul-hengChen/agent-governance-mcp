# Review — T-E628-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-20T15:13:41.412Z — PASS — by code-reviewer

suite-result: 5266/5268 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

E628 APPROVED. The hook accepts tool_name Agent or Task (bin/agent-governance-usage-hook.mjs:109; 173 lines, unchanged; :166 still appendUsageRecord). The guides register matcher Agent|Task, name Agent first, and make the result sentences tool-neutral. S1-S3 tests assert on the lane usage.jsonl and are non-vacuous. The S4 command exits 0. No dist/ diff; only allowed paths are touched. Recommended (out of scope): the older t-hook-noop-* tests assert the flat .current/usage.jsonl and pass vacuously, so they need a backlog ticket. check-md-tables fails identically on base 0e906f6c (docs/discussions/2026-12-16-role-guide-pm.md), so it predates this branch and is not part of the node --test suite result. The review is in review_reports/review_T-E628-01.md (covers T-E628-01..03).

## Expected-Red Diff

- manifest entries: 0
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/usage-accounting.test.mjs — E628 S1: a dispatch reported as Agent is recorded (full suite) — ok 4865 — pass
- S2 — test test/usage-accounting.test.mjs — E628 S2: Task is still recorded (full suite) — ok 4866 — pass
- S3 — test test/usage-accounting.test.mjs — E628 S3: any other tool stays a no-op (full suite) — ok 4867 — pass
- S4 — ticket S4 grep command against docs/install.md, docs/arming.md, docs/config.md at HEAD — exit 0 — pass
- S5 — not run: device-or-person, needs a real Claude Code dispatch with the hook registered — awaiting a person — manual

