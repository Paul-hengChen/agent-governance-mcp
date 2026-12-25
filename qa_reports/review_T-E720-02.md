# Review — T-E720-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-25T19:10:12.833Z — PASS — by code-reviewer

suite-result: 5399/5399 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Both scenarios are met. Line 16 of the ticket reviewer's SOP equals the ticket's text, one space and the old line; no other line of the file changed. The S1 test reads both ways the SOP is served and compares the whole paragraph; with the changed line removed in a scratch copy, it and the older byte-for-byte test fail. The verification line of S1 names the right file and the full test title. The one map citation listed for a check by hand (docs/agent-map.md:157) still points at the challenge list and the close reply. The scope check reports 0 files out of bounds. With the ticket set to done, the scenario checker exits 0 and looks up one more named test than before. One optional finding: a sentence in the test report about the verification line is out of date.

## Expected-Red Diff

- manifest entries: 2
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e720-reviewer-reading.test.mjs — S1: The served SOP tells the reviewer how much of a file to open (in the full suite) — passed; fails in a scratch copy without the changed line — pass
- S2 — node scripts/check-no-comments.mjs --cites "$(git merge-base HEAD origin/main)" docs/agent-map.md — exit 0; one citation read by hand (docs/agent-map.md:157), it still points at what it means — pass

