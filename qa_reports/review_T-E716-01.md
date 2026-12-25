# Review — T-E716-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-25T11:45:25.511Z — FAIL — by code-reviewer

suite-result: 5357/5357 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

One blocking finding. README.md:154-155 says that agc can be tried without leaving a trace and names init --knowledge=local and eject. In a scratch repository the two commands leave seven rules in .git/info/exclude (specs, design, research, docs/tickets, docs/backlog.md, AGENTS.md, .antigravityrules); an AGENTS.md written afterwards is hidden from git, and the output of eject does not say so. docs/install.md:368 has the correct fact. One added sentence corrects it. The other claims that were checked against code, documents and git history hold; the change equals the approved patch; the licence text is complete; pretest, scenario check, audit and fan-out check exit 0.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- S1 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S2 — ticket command and stricter command of the no-new-test record, with bash — both exit 0; the text of the tenth paragraph has a wrong fact, see the review report — pass
- S3 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S4 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S5 — ticket command, with bash; the record gives no stricter one — exit 0 — pass
- S6 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass

## 2026-12-25T11:50:54.725Z — PASS — by code-reviewer

suite-result: 5357/5357 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Round 2: the finding of round 1 is closed. The added sentence at README.md:156 is true: in scratch repositories the exclude rules that --knowledge=local adds, and only these, stay after agc eject --yes. No other README sentence, no scenario and no Verification line changed; the ticket's new decision entry fits the ticket format. The six ticket commands, the five stricter ones, pretest, the scenario check, the audit, the table check and the fan-out check exit 0.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- S1 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S2 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S3 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S4 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass
- S5 — ticket command, with bash; the record gives no stricter one — exit 0 — pass
- S6 — ticket command and stricter command of the no-new-test record, with bash — both exit 0 — pass

