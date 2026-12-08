# Review — T-E493-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-02T19:46:29.873Z — PASS — by code-reviewer

suite-result: 5118/5120 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E493 APPROVED. S1-S6 met: conductorOpen runs launcherChecks(primary) after the state read and the already-open refusal, before the target line, fetch, mailbox, window and state write; one `conductor: refused — the lane launcher would refuse: <reason>` line per reason, fix appended only for tier and iTerm2, exit 1. Tier predicate restated equals lane-launch.ts:266 over the same loadConfig(primary); host via hostRefusals with laneWorktrees []. Copy verbatim; SOP line 14 = old text + space + sop.precheck, 41 lines, fixture byte-identical. tools/lane-launch.ts, tools/config.ts and forbidden tests unchanged; harness stub keeps other conductor tests green. Negative control: base build fails S1-S5; refusal branch disabled fails S1-S3; fix append dropped fails S1-S3. Full suite run 1 at e062e425: 5118/5120 pass, 0 fail, 2 skipped, exit 0, ~1607 s, no rerun needed. Targeted 59/59; S6 command 17/17. Two recommended (untested target/fetch ordering, untested one-line host wiring) and one optional finding, none blocking. review_report: review_reports/review_T-E493-04.md

