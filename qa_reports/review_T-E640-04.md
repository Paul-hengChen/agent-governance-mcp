# Review — T-E640-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-21T11:15:14.396Z — FAIL — by code-reviewer

suite-result: 5254/5256 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test --test-reporter=tap --test-reporter=./scripts/scenario-results-node.mjs test/*.test.mjs)

Test edits match docs/tickets/E640.md 逐檔動作 item by item; nothing outside the list removed beyond orphans; e557 16466 cap, e517 S3 bundle cap, e516/e517 context-budget comparisons and e466:118 untouched. qa interpretations verified sound: e445 both AC10 halves (the added-lines half diffs against BASE_SOP, which S4 removes), e492 kept swapE516Clause call (208-209 need the swapped line), e516 kept OLD_CLAUSE (OLD_ENDING uses it in S2). S2-S4 verbatim exit 0. Full suite exit 0 (5254/5256, 2 skipped). BLOCKING (required, scenario defect): lane-protocol addendum §3 scenario checker `node scripts/check-scenario-tests.mjs --results <file>` exits 1 with 19 'test not found' problems: done tickets' Verification lines name titles this diff renamed (E466 S1, E476 S3, E481 S1, E489 S5, E492 S4, E498 S1, E499 S4/S6, E516 S1, E517 S1, E550 S5, E552 S6, E592 S9, E607 S4, E615 S13) or deleted (E499 S2, E591 S1, E592 S6, E592 S8). Fixing them needs docs/tickets/{E466,E476,E481,E489,E492,E498,E499,E516,E517,E550,E552,E591,E592,E607,E615}.md in E640's allowed paths and a ruling on what the deleted-test scenarios' Verification lines become. Report: review_reports/review_T-E640-01.md.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- S1 — npm run pretest; test-lock node --test (tap + scenario-results reporters) test/*.test.mjs — exit 0, 5254/5256 pass, 0 fail, 2 skipped — pass
- S2 — ticket S2 ! grep -nE count/schema literal over 28 owned files (verbatim) — exit 0, no match — pass
- S3 — test "$(grep -cE '(PROMPT_REGISTRY|prompts)\.length, *[0-9]' test/e466-prompt.test.mjs)" = 1 — exit 0, one match at :118 — pass
- S4 — ! grep -n "BASE_SOP" test/e445-spec-workshop-questioning.test.mjs — exit 0, no match — pass
- addendum-3-scenario-checker — node scripts/check-scenario-tests.mjs --results <scenario-results file> — exit 1, 19 problems: done-ticket Verification lines name renamed/deleted E640 test titles — fail

## 2026-12-22T03:06:26.847Z — PASS — by code-reviewer

suite-result: 5254/5256 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results-node reporter) test/*.test.mjs)

Round 2 APPROVED. Test edits unchanged since round 1 and match the per-file list; 19 done-ticket Verification lines in 15 tickets follow R19–R21 (renamed -> new titles; deleted -> canonical test or command, no rm/rmdir; E607 S4 / E615 S13 only). check-scenario-tests exit 0 (485 named tests, 154 done tickets); check-tickets ok on 15 tickets + E640; S2–S4 exit 0. Recommended: drop the answered '## Open question' section from docs/tickets/E640.md at close. Report: review_reports/review_T-E640-01.md.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- S1 — npm run pretest; test-lock node --test with scenario-results reporter test/*.test.mjs; check-scenario-tests --results — suite exit 0, 5254/5256 pass, 0 fail, 2 skipped; check-scenario-tests exit 0 — pass
- S2 — ! grep -nE count/schema-literal pattern over the 28 owned non-canonical test files — exit 0, no match — pass
- S3 — test "$(grep -cE '(PROMPT_REGISTRY|prompts)\.length, *[0-9]' test/e466-prompt.test.mjs)" = 1 — exit 0 — pass
- S4 — ! grep -n BASE_SOP test/e445-spec-workshop-questioning.test.mjs — exit 0 — pass

