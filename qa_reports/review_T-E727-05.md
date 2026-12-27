# Review — T-E727-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-27T17:35:44.039Z — FAIL — by code-reviewer

suite-result: 5502/5502 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Two required findings, both test defects; no defect was found in the driver. (1) No test types a text that is the name of a tmux key: with -l taken out of send-keys every test stays green, while on real tmux Enter, Up, C-c and Space arrive as keys. (2) No test covers /bin/sh as the last shell, an account that cannot be read, or a caller without HOME: taking each fallback out leaves every test green; replacing os.userInfo makes them testable. Of 43 wrong variants of the built driver 35 turned a test red; the 8 others are one harmless variant (undefined variables kept), the five of the two required findings, and two recommended additions (an id with something before agc-, the exit status of the answers for gone). The citation check of docs/agent-map.md reports lines 184 and 185 only, which the integrator corrects after the merge.

## Expected-Red Diff

- manifest entries: 28
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — full suite, named test — green — pass
- S2 — full suite, named test — green — pass
- S3 — full suite, named test — green — pass
- S4 — full suite, named test — green — pass
- S5 — full suite, named test — green — pass
- S6 — full suite, named test — green — pass
- S7 — full suite, named test — green — pass
- S8 — full suite, named test — green — pass
- S9 — full suite, named test — green — pass
- S10 — full suite, named test — green — pass
- S11 — full suite, named test — green — pass
- S12 — full suite, named test — green — pass
- S13 — full suite, named test — green — pass
- S14 — the command of the ticket — exit 0; 17 tests fail for want of tmux, 0 skipped, 0 todo — pass
- S15 — the command of the ticket — exit 0 — pass
- S16 — the command of the ticket — exit 0 — pass
- S17 — full suite, named test — green — pass
- S18 — full suite, named test — green — pass
- S19 — full suite, named test — green — pass
- S20 — full suite, named test — green — pass
- S21 — full suite, named test — green — pass
- S22 — full suite, named test — green — pass
- S23 — full suite, named test — green — pass
- S24 — full suite, named test — green — pass
- S25 — full suite, named test — green — pass
- S26 — full suite, named test — green — pass
- S27 — full suite, named test — green — pass
- S28 — full suite, named test — green — pass
- S29 — full suite, named test — green — pass
- S30 — full suite, named test — green — pass
- S31 — full suite, named test — green — pass

