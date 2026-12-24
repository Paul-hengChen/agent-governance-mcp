# Review — T-E707-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-24T15:45:51.861Z — PASS — by code-reviewer

suite-result: 5328/5328 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs (tap and scenario-results reporters))

S1 to S3 hold. The three lines match the spec byte for byte in the template and in this repository's block, in the stated order, directly after the constitution line; nothing else in either file changed. Both scenario tests fail in a scratch copy without the conductor line. Scope check: 0 files out of bounds. Build, comment check and agent-map check exit 0; dependency audit at level high exits 0. The scenario-test check on the suite's results exits 0. No findings.

## Expected-Red Diff

- manifest entries: 2
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e707-stage-prompts-in-project-file.test.mjs, S1 — A new project gets the lines (full suite run) — ok, suite exit 0 — pass
- S2 — test/e707-stage-prompts-in-project-file.test.mjs, S2 — An existing project gets them by running agc init again (full suite run) — ok, suite exit 0 — pass
- S3 — the Verification command of S3 in docs/tickets/E707.md — exit 0 — pass

