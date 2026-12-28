# Review — T-E732-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-28T10:33:08.266Z — FAIL — by code-reviewer

suite-result: 5533/5533 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs (tap and scenario-results reporters))

Test defect; the implementation needs no change. S1 to S21 hold and every scenario test was seen red with its line taken out. No scenario and no test covers: (1) a context citation that leaves the repository (../file); (2) --tickets or --file given twice; (3) an option followed by a value that begins with --; (4) check-entry.mjs run outside a git repository, exit 2; (5) --no-push given twice. With each check taken out, all tests of its file stay green. Also run: check-entry.mjs passes the real 6.4.0 entry on the commit before that tag; fan-out check 0 out of bounds; check:md-tables, map citations and npm audit (no high or critical) exit 0. The new dry run has not run on a GitHub runner.

## Expected-Red Diff

- manifest entries: 20
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e405-release-workflow.test.mjs — AC-W3 [E614 re-pin] step names and order — passed — pass
- S2 — test/e405-release-workflow.test.mjs — AC-W6 [E732 S2] — passed; red without --no-push, a condition or an env -u name — pass
- S3 — test/e732-prepare-no-push.test.mjs — S3 — passed; red with a push or no commit — pass
- S4 — test/e732-prepare-no-push.test.mjs — S4 — passed; red with the citation check skipped — pass
- S5 — test/e732-prepare-no-push.test.mjs — S5 — passed — pass
- S6 — test/e732-prepare-no-push.test.mjs — S6 — passed; red with either refusal out — pass
- S7 — test/e732-check-entry.test.mjs — S7 — passed — pass
- S8 — test/e732-check-entry.test.mjs — S8 — passed; red with a fault left out — pass
- S9 — test/e732-check-entry.test.mjs — S9 — passed; red with --also ignored — pass
- S10 — test/e732-check-entry.test.mjs — S10 — passed; red with a refusal out — pass
- S11 — the ticket's command: cmp of the five texts — exit 0 — pass
- S12 — the ticket's command: sed and grep on CLAUDE.md — exit 0 — pass
- S13 — test/e178a-integrator-role.test.mjs — AC16 — passed — pass
- S14 — test/e732-prepare-no-push.test.mjs — S14 — passed; red with a push — pass
- S15 — test/e732-check-entry.test.mjs — S15 — passed; red with the range rule changed — pass
- S16 — test/e732-check-entry.test.mjs — S16 — passed; red with the root, tag or exists rule changed — pass
- S17 — test/e732-check-entry.test.mjs — S17 — passed; red with the value check out — pass
- S18 — test/e405-release-workflow.test.mjs — S18 — passed; red with another description — pass
- S19 — test/e732-check-entry.test.mjs — S19 — passed; red with the word boundaries out — pass
- S20 — test/e732-check-entry.test.mjs — S20 — passed; red with a pattern match, renames or one --also — pass
- S21 — test/e732-check-entry.test.mjs — S21 — passed; red with the blank or missing check out — pass

