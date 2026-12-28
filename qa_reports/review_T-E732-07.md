# Review — T-E732-07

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

## 2026-12-28T10:59:38.124Z — FAIL — by code-reviewer

suite-result: 5538/5538 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs)

Round 2. The five findings of round 1 are closed: S22 to S26 each go red with their refusal taken out. The source did not change and is sound. Of 46 single changes to check-entry.mjs, release.mjs and release.yml in a scratch copy, 43 turned a test red and 3 did not: (1) required, test defect: the refusal of an unknown option, because S10 passes --nonsense as the last word and the refusal of a missing value answers in its place; (2) required, test defect: the check that the second id of a range has no letter (the ticket: when neither has a letter), because S15 tries a letter on the first id only; (3) recommended: context citations resolved from the current directory instead of the repository root, because S16 cites only a file that exists nowhere. The code does the right thing in all three. Pretest, the full suite, the scenario check, lane bounds, table check, citation check and the dependency audit pass. The new dry run has not run on a GitHub runner.

## Expected-Red Diff

- manifest entries: 20
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e405-release-workflow.test.mjs — AC-W3 — green in the full suite — pass
- S2 — test/e405-release-workflow.test.mjs — AC-W6 [E732 S2] — green in the full suite; red for 8 changes of the workflow — pass
- S3 — test/e732-prepare-no-push.test.mjs — S3 — green in the full suite — pass
- S4 — test/e732-prepare-no-push.test.mjs — S4 — green in the full suite — pass
- S5 — test/e732-prepare-no-push.test.mjs — S5 — green in the full suite — pass
- S6 — test/e732-prepare-no-push.test.mjs — S6 — green in the full suite — pass
- S7 — test/e732-check-entry.test.mjs — S7 — green in the full suite — pass
- S8 — test/e732-check-entry.test.mjs — S8 — green in the full suite — pass
- S9 — test/e732-check-entry.test.mjs — S9 — green in the full suite — pass
- S10 — test/e732-check-entry.test.mjs — S10 — green, but it stays green with the refusal of an unknown option taken out; the script itself exits 2 for --tickets none --nonsense x — fail
- S11 — the command of the ticket (five cmp) — exit 0 — pass
- S12 — the command of the ticket (sed and grep on CLAUDE.md) — exit 0 — pass
- S13 — test/e178a-integrator-role.test.mjs — AC16 — green in the full suite; 15 tracked paths — pass
- S14 — test/e732-prepare-no-push.test.mjs — S14 — green in the full suite — pass
- S15 — test/e732-check-entry.test.mjs — S15 — green in the full suite; the case of a letter on the second id has no scenario — pass
- S16 — test/e732-check-entry.test.mjs — S16 — green in the full suite — pass
- S17 — test/e732-check-entry.test.mjs — S17 — green in the full suite — pass
- S18 — test/e405-release-workflow.test.mjs — S18 — green in the full suite — pass
- S19 — test/e732-check-entry.test.mjs — S19 — green in the full suite — pass
- S20 — test/e732-check-entry.test.mjs — S20 — green in the full suite — pass
- S21 — test/e732-check-entry.test.mjs — S21 — green in the full suite — pass
- S22 — test/e732-check-entry.test.mjs — S22 — green; red with either check for a path outside taken out — pass
- S23 — test/e732-check-entry.test.mjs — S23 — green; red with the refusal taken out — pass
- S24 — test/e732-check-entry.test.mjs — S24 — green; red with the refusal taken out — pass
- S25 — test/e732-check-entry.test.mjs — S25 — green; red with exit 2 changed to 1 — pass
- S26 — test/e732-prepare-no-push.test.mjs — S26 — green; red with the refusal taken out — pass

## 2026-12-28T11:27:15.587Z — PASS — by code-reviewer

suite-result: 5541/5541 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs (tap and scenario reporters))

Round 3: approved. The three findings of round 2 are closed (S10 with a value for the unknown option, S27, S28), S29 is new, and no source file changed since round 2. 74 changes of the new code, one at a time in a scratch copy: 71 turn a test red; the 3 that stay green take no check out and are listed as recommended or optional in the review report. Pretest, npm audit (no high finding), check:md-tables, the lane ownership check (0 out of bounds), the citation check of the agent map and the scenario check exit 0. The new dry run has not run on a GitHub runner.

## Expected-Red Diff

- manifest entries: 20
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e405-release-workflow.test.mjs, AC-W3, in the full suite — passed — pass
- S2 — test/e405-release-workflow.test.mjs, AC-W6, in the full suite — passed — pass
- S3 — test/e732-prepare-no-push.test.mjs, S3, in the full suite — passed — pass
- S4 — test/e732-prepare-no-push.test.mjs, S4, in the full suite — passed — pass
- S5 — test/e732-prepare-no-push.test.mjs, S5, in the full suite — passed — pass
- S6 — test/e732-prepare-no-push.test.mjs, S6, in the full suite — passed — pass
- S7 — test/e732-check-entry.test.mjs, S7, in the full suite — passed — pass
- S8 — test/e732-check-entry.test.mjs, S8, in the full suite — passed — pass
- S9 — test/e732-check-entry.test.mjs, S9, in the full suite — passed — pass
- S10 — test/e732-check-entry.test.mjs, S10, in the full suite — passed — pass
- S11 — the command of the ticket: cmp of the five texts with the folder of the record — exit 0 — pass
- S12 — the command of the ticket: sed and grep on CLAUDE.md — exit 0 — pass
- S13 — test/e178a-integrator-role.test.mjs, AC16, in the full suite — passed — pass
- S14 — test/e732-prepare-no-push.test.mjs, S14, in the full suite — passed — pass
- S15 — test/e732-check-entry.test.mjs, S15, in the full suite — passed — pass
- S16 — test/e732-check-entry.test.mjs, S16, in the full suite — passed — pass
- S17 — test/e732-check-entry.test.mjs, S17, in the full suite — passed — pass
- S18 — test/e405-release-workflow.test.mjs, S18, in the full suite — passed — pass
- S19 — test/e732-check-entry.test.mjs, S19, in the full suite — passed — pass
- S20 — test/e732-check-entry.test.mjs, S20, in the full suite — passed — pass
- S21 — test/e732-check-entry.test.mjs, S21, in the full suite — passed — pass
- S22 — test/e732-check-entry.test.mjs, S22, in the full suite — passed — pass
- S23 — test/e732-check-entry.test.mjs, S23, in the full suite — passed — pass
- S24 — test/e732-check-entry.test.mjs, S24, in the full suite — passed — pass
- S25 — test/e732-check-entry.test.mjs, S25, in the full suite — passed — pass
- S26 — test/e732-prepare-no-push.test.mjs, S26, in the full suite — passed — pass
- S27 — test/e732-check-entry.test.mjs, S27, in the full suite — passed — pass
- S28 — test/e732-check-entry.test.mjs, S28, in the full suite — passed — pass
- S29 — test/e732-check-entry.test.mjs, S29, in the full suite — passed — pass

