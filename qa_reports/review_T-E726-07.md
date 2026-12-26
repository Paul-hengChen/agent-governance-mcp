# Review — T-E726-07

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-26T21:28:53.282Z — FAIL — by code-reviewer

suite-result: 5472/5472 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario reporters) test/*.test.mjs)

Whole diff against 94055644 reviewed with the tests. Code and documents: no defect found. Tried in temporary repositories with a stand-in window: 25 rounds of four starts at the same moment opened one window each time; 40 rounds of a start against an open --record left one consistent run each time; links, a detached HEAD, an open merge, a held lock, broken notes, a window that does not close, and copies of all 67 records of this repository gave the answers the ticket asks for. Of 24 broken variants of the build, 13 turn a test red and 11 do not. Of those 11, six break something that the ticket, the spec or existing code decides: the joining of a reason's lines (tools/conductor.ts:886), ls-remote's exit code 2 against 128 (tools/conductor.ts:729), --no-autostash (tools/conductor.ts:770), the last catch of start (tools/conductor.ts:883), the second look at the state file before the note is claimed (tools/conductor.ts:865), and an earlier start's window that cannot be asked (tools/conductor.ts:719). Four of the six let a start pass or a window open that must not. Test defect, details and recipes in review_reports/review_T-E726-01.md. Line coverage of tools/conductor.ts 97.7 %, of tools/conductor-events.ts 100 %. The ticket checked as if done passes check-scenario-tests (20 named tests).

## Expected-Red Diff

- manifest entries: 25
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e726-conductor-start.test.mjs, S1, in the full suite — green — pass
- S2 — test/e726-conductor-start.test.mjs, S2, in the full suite — green — pass
- S3 — test/e726-conductor-start.test.mjs, S3, in the full suite — green — pass
- S4 — test/e726-conductor-start.test.mjs, S4, in the full suite — green; a run that opens before the note is claimed is not tested — pass
- S5 — test/e726-conductor-start.test.mjs, S5, in the full suite — green; a window that cannot be asked is not tested — pass
- S6 — test/e726-conductor-start.test.mjs, S6, in the full suite — green; ls-remote exit 128 is not tested — pass
- S7 — test/e726-conductor-start.test.mjs, S7, in the full suite — green — pass
- S8 — test/e726-conductor-start.test.mjs, S8, in the full suite — green; merge.autoStash is not tested — pass
- S9 — test/e726-conductor-start.test.mjs, S9, in the full suite — green — pass
- S10 — test/e726-conductor-start.test.mjs, S10, in the full suite — green — pass
- S11 — test/e726-conductor-start-events.test.mjs, S11, in the full suite — green — pass
- S12 — test/e726-conductor-start.test.mjs, S12, in the full suite — green; an error outside the window driver is not tested — pass
- S13 — the ticket's command, as written — exit 0 — pass
- S14 — the ticket's command, as written — exit 0 — pass
- S15 — the ticket's command, as written — exit 0 — pass
- S16 — the ticket's command, as written, on the committed tree — exit 0 — pass
- S17 — test/e726-conductor-start.test.mjs, S17, in the full suite — green — pass
- S18 — test/e726-conductor-start.test.mjs, S18, in the full suite — green — pass
- S19 — test/e726-conductor-start.test.mjs, S19, in the full suite — green — pass
- S20 — test/e726-conductor-start.test.mjs, S20, in the full suite — green; an error of several lines is not tested — pass
- S21 — test/e726-conductor-start.test.mjs, S21, in the full suite — green — pass
- S22 — test/e726-conductor-start.test.mjs, S22, in the full suite — green — pass
- S23 — test/e726-conductor-start.test.mjs, S23, in the full suite — green — pass
- S24 — test/e726-conductor-start.test.mjs, S24, in the full suite — green — pass

## 2026-12-26T22:04:55.724Z — PASS — by code-reviewer

suite-result: 5476/5476 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario reporters) test/*.test.mjs)

Second round. Since round 1 only tests, added scenarios S25 to S28, the spec's list and the test report changed; no source, build output or document of the command. The six cases of round 1 are each held now: each broken variant was built again in a scratch copy and turned exactly one test red (S20, S6, S25, S26, S27, S28), and the unchanged copy was green. No earlier line of the ticket and no earlier test title changed. The whole diff against 94055644 was judged again: no defect found. Thirteen more variants: eleven turn a test red; two do not and are recommended findings, since the ticket does not decide them (a run recorded by another command while a start waits for its session, tools/conductor.ts:824; an open --record that cannot ask for the start's window, tools/conductor.ts:584). The full suite ran on commit 85b8c2b0 with a clean tree; the build changed no file; the scenario checker exits 0, also with this ticket taken as done (24 named tests). Line coverage from the conductor's test files: tools/conductor.ts 95.9 %, tools/conductor-events.ts 100 %. npm audit: no high or critical finding. Details in review_reports/review_T-E726-01.md.

## Expected-Red Diff

- manifest entries: 25
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e726-conductor-start.test.mjs, S1, in the full suite — green — pass
- S2 — test/e726-conductor-start.test.mjs, S2, in the full suite — green — pass
- S3 — test/e726-conductor-start.test.mjs, S3, in the full suite — green — pass
- S4 — test/e726-conductor-start.test.mjs, S4, in the full suite — green — pass
- S5 — test/e726-conductor-start.test.mjs, S5, in the full suite — green — pass
- S6 — test/e726-conductor-start.test.mjs, S6, in the full suite — green; red when every ls-remote failure counts as a deleted branch — pass
- S7 — test/e726-conductor-start.test.mjs, S7, in the full suite — green — pass
- S8 — test/e726-conductor-start.test.mjs, S8, in the full suite — green — pass
- S9 — test/e726-conductor-start.test.mjs, S9, in the full suite — green — pass
- S10 — test/e726-conductor-start.test.mjs, S10, in the full suite — green — pass
- S11 — test/e726-conductor-start-events.test.mjs, S11, in the full suite — green — pass
- S12 — test/e726-conductor-start.test.mjs, S12, in the full suite — green — pass
- S13 — the ticket's command, as written — exit 0 — pass
- S14 — the ticket's command, as written — exit 0 — pass
- S15 — the ticket's command, as written — exit 0 — pass
- S16 — the ticket's command, as written, on the committed tree — exit 0 — pass
- S17 — test/e726-conductor-start.test.mjs, S17, in the full suite — green — pass
- S18 — test/e726-conductor-start.test.mjs, S18, in the full suite — green — pass
- S19 — test/e726-conductor-start.test.mjs, S19, in the full suite — green — pass
- S20 — test/e726-conductor-start.test.mjs, S20, in the full suite — green; red when the lines of a reason are not joined — pass
- S21 — test/e726-conductor-start.test.mjs, S21, in the full suite — green — pass
- S22 — test/e726-conductor-start.test.mjs, S22, in the full suite — green — pass
- S23 — test/e726-conductor-start.test.mjs, S23, in the full suite — green — pass
- S24 — test/e726-conductor-start.test.mjs, S24, in the full suite — green — pass
- S25 — test/e726-conductor-start.test.mjs, S25, in the full suite — green; red without --no-autostash — pass
- S26 — test/e726-conductor-start.test.mjs, S26, in the full suite — green; red when the last catch throws on — pass
- S27 — test/e726-conductor-start.test.mjs, S27, in the full suite — green; red without the second look at the state file — pass
- S28 — test/e726-conductor-start.test.mjs, S28, in the full suite — green; red when a window that cannot be asked counts as gone — pass

