# Review — T-E628-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-20T16:47:24.726Z — PASS — by code-reviewer

suite-result: 5267/5269 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

E628 S6/S7 round APPROVED: hook writes no line when resolved usage has no field above 0 (exit 0); S6 tests sound on the public interface (3 Agent cases + changed no-usage test); guides carry the background-dispatch line; line 166 unchanged, no dist/ diff, fan-out check 0 out of bounds; S4 and S7 commands exit 0; S5 device-or-person, left for a person. Review: review_reports/review_T-E628-04.md (covers T-E628-04..06).

## Expected-Red Diff

- manifest entries: 2
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/usage-accounting.test.mjs — E628 S1: a dispatch reported as Agent is recorded — ok (full suite exit 0) — pass
- S2 — test test/usage-accounting.test.mjs — E628 S2: Task is still recorded — ok (full suite exit 0) — pass
- S3 — test test/usage-accounting.test.mjs — E628 S3: any other tool stays a no-op — ok (full suite exit 0) — pass
- S4 — ticket S4 command (grep matcher Agent|Task in install.md, arming.md count 0, config.md bullet names Agent) — exit 0 — pass
- S5 — not run: device-or-person (real Claude Code background Agent dispatch) — left for a person; ticket goes to stopped — awaiting manual verification — manual
- S6 — test test/usage-accounting.test.mjs — E628 S6: no usage found means no line (+ t-hook-no-usage-anywhere-all-zeros) — ok (full suite exit 0) — pass
- S7 — ticket S7 command (for f in install/arming/config: grep -q 'runs the subagent in the background') — exit 0 — pass

