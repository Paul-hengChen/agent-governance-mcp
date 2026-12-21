# Review — T-E630-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-21T04:27:41.366Z — PASS — by code-reviewer

suite-result: 5270/5272 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

E630 APPROVED. The hook records only on SubagentStop and sums the transcript's message.usage once per message.id; PostToolUse writes nothing; the root agent-*.jsonl fallback is deleted; the guides, coord-06, the agent map and E628 S1/S2 follow; the S10 pins are re-baselined (bundle cap stays 20052). Negative control (dedupe removed) double-counts, so the S1 test catches it. Fanout check: 0 out of bounds. check-scenario-tests: ok. Recommended: first-wins per id relies on R26's identical-usage lines (S8 verifies). Optional: point the S1–S4 Verification lines at the test titles. S8 is device-or-person, pending human. Report: review_reports/review_T-E630-01.md.

## Expected-Red Diff

- manifest entries: 9
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/usage-accounting.test.mjs — E630 S1: a finished subagent's transcript is summed once per reply (full suite) — ok; negative control without dedupe double-counts — pass
- S2 — test/usage-accounting.test.mjs — E630 S2: PostToolUse writes nothing (full suite) — ok — pass
- S3 — test/usage-accounting.test.mjs — E630 S3: no usable transcript means no line (full suite) — ok — pass
- S4 — test/usage-accounting.test.mjs — E630 S4: the opt-in still holds (full suite) — ok — pass
- S5 — ticket S5 grep command line — exit 0 — pass
- S6 — ticket S6 grep command line — exit 0 — pass
- S7 — ticket S7 command line incl. npm run check:agent-map — exit 0; cited line 169 holds appendUsageRecord — pass
- S8 — not run: device-or-person (real background dispatch, hand-summed transcript) — awaiting human verification — manual
- S9 — ticket S9 grep command line — exit 0 — pass
- S10 — npm run build && node --test e618-coordinator-post-split, skill-manifest, context-budget — exit 0, 87/87 pass — pass

