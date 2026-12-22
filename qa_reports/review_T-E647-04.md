# Review — T-E647-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-22T08:51:51.043Z — FAIL — by code-reviewer

suite-result: 5143/5143 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results-node.mjs reporters) test/*.test.mjs)

Round 1, CHANGES_REQUESTED. Every scenario S1-S13 passes and the scripted deletion is sound. One kind of required finding, in the tests: the diff adds five comment lines in three test files, which constitution §6 does not allow and agc check lists. T-E647-01: test/e408-core-task-alias-tail.test.mjs:5, test/e513-trial.test.mjs:241-242. T-E647-02: test/e558-wiring.test.mjs:4-5. They are to be deleted, not reworded. T-E647-03, T-E647-04 and T-E647-05 have no required finding. Details: review_reports/review_T-E647-01.md.

## Expected-Red Diff

- manifest entries: 2
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — the ticket's command: check-no-comments.mjs on every listed file, then npm run check:no-comments — exit 0 — pass
- S2 — the ticket's command: check-no-comments.mjs --same-code against the merge-base — exit 0 — pass
- S3 — the ticket's command: --cites on both documents, check:agent-map, the two greps — exit 0; package.json:25 listed to check by hand, and it is the pretest line — pass
- S4 — the ticket's command: npm run build && git diff --quiet -- dist/ — exit 0 — pass
- S5 — the ticket's command: greps on test/e513-trial.test.mjs and docs/tickets/E513.md — exit 0 — pass
- S6 — the ticket's command: greps on the two test files and docs/tickets/E606.md — exit 0; the new E606 S9 command exits 0 too — pass
- S7 — the ticket's command: greps on docs/gate-retro-procedure.md — exit 0 — pass
- S8 — test/e558-wiring.test.mjs — E647 S8, in the full suite — passed; fails in scratch copies without the package script or with a step added after it — pass
- S9 — the ticket's command: check-no-comments.mjs --ratchet, then the grep for ratchet — exit 0; the script itself exits 2 with the usage text — pass
- S10 — the ticket's command: greps on docs/agent-map.md against ci.yml and package.json — exit 0 — pass
- S11 — the ticket's command: agc trial with // see E700 appended to tools/sync.ts — exit 0; the check exits 1 and names tools/sync.ts:78 — pass
- S12 — the ticket's command: greps on CLAUDE.md — exit 0 — pass
- S13 — npm test in its two parts (addendum §3): npm run pretest, then the suite under test-lock.mjs with both reporters — exit 0 and exit 0; 5143 of 5143 passed — pass

## 2026-12-22T08:59:29.776Z — PASS — by code-reviewer

suite-result: 5143/5143 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results-node.mjs reporters) test/*.test.mjs)

Round 2, APPROVED. The round 1 finding is closed: 9fa44d52 deletes the reworded comment lines in test/e408-core-task-alias-tail.test.mjs, test/e513-trial.test.mjs and test/e558-wiring.test.mjs with the blocks they stood in, and nothing else outside the lane's records changed since 57788e8f. The TypeScript parser and agc check find no comment that the branch adds. Every scenario command and the suite ran again on 6306306c; check-scenario-tests.mjs --results exits 0. Round 1's reading of the deletion and of the citations is carried over, since those files did not change. Details: review_reports/review_T-E647-01.md.

## Expected-Red Diff

- manifest entries: 2
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — the ticket's command: check-no-comments.mjs on every listed file, then npm run check:no-comments — exit 0 — pass
- S2 — the ticket's command: check-no-comments.mjs --same-code against the merge-base — exit 0 — pass
- S3 — the ticket's command: --cites on both documents, check:agent-map, the two greps — exit 0; package.json:25 listed to check by hand, and it is the pretest line — pass
- S4 — the ticket's command: npm run build && git diff --quiet -- dist/ — exit 0 — pass
- S5 — the ticket's command: greps on test/e513-trial.test.mjs and docs/tickets/E513.md — exit 0 — pass
- S6 — the ticket's command: greps on the two test files and docs/tickets/E606.md — exit 0; the new E606 S9 command exits 0 too — pass
- S7 — the ticket's command: greps on docs/gate-retro-procedure.md — exit 0 — pass
- S8 — test/e558-wiring.test.mjs — E647 S8, in the full suite — passed — pass
- S9 — the ticket's command: check-no-comments.mjs --ratchet, then the grep for ratchet — exit 0; the script prints wrong arguments and the usage text — pass
- S10 — the ticket's command: greps on docs/agent-map.md against ci.yml and package.json — exit 0 — pass
- S11 — the ticket's command: agc trial with // see E700 appended to tools/sync.ts — exit 0; the check names tools/sync.ts:78 — pass
- S12 — the ticket's command: greps on CLAUDE.md — exit 0 — pass
- S13 — npm test in its two parts (addendum §3): npm run pretest, then the suite under test-lock.mjs with both reporters — exit 0 and exit 0; 5143 of 5143 passed — pass

