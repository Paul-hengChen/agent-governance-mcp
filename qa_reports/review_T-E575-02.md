# Review — T-E575-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-13T13:24:53.266Z — PASS — by code-reviewer

suite-result: 5369/5372 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E575 S1-S6 hold. Acceptance branch in relaunch() (tools/lane-launch.ts:828-838) requires every stopped ticket to equal `stopped — awaiting manual verification` and a 人類 驗收 <id> row with `：` or space after the whole id; the `accepted` record marker makes probeFinished count only lane reports above the floor, so the old final report does not finish the relaunched lane. Every other stopped lane keeps refRelaunchStopped (reworded per e575.ref-stopped). Tests byte-compare the prompt, cover T1 vs T10, near-miss rows, mixed stops, and assert no window/state write on refusal. SOP paragraph at content/skill-integrator.md:169 and lane-protocol :69 match the spec Copy literals byte for byte. Constraints: only owned files changed; :165/:167 adjacent and unchanged, C-IN2 (old :188) byte-unchanged at :190; floors 177/290/1348; check:agent-map exit 0; agent map untouched; dist rebuild leaves tree clean. Recommended (non-blocking): add a multi-ticket accepted-lane test; E578 must re-point map citations shifted by this lane (content/skill-integrator.md:188 -> :190, tools/lane-launch.ts ranges). review_report: review_reports/review_T-E575-01.md

## Expected-Red Diff

- manifest entries: 7
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e575-relaunch-accepted.test.mjs — S1 — an accepted ticket's lane is relaunched (full suite) — ok 3604 — pass
- S2 — test/e575-relaunch-accepted.test.mjs — S2 — the acceptance prefix is a whole id followed by a colon or a space (full suite) — ok 3605 — pass
- S3 — test/e575-relaunch-accepted.test.mjs — S3 — no acceptance row, no relaunch (full suite) — ok 3606 — pass
- S4 — test/e575-relaunch-accepted.test.mjs — S4 — another stopped ticket keeps the refusal (full suite) — ok 3607 — pass
- S5 — test/e575-relaunch-accepted.test.mjs — S5 — the integrator SOP names the acceptance relaunch (full suite) — ok 3608 — pass
- S6 — grep -n '待人工驗收' docs/lane-protocol.md | grep -q -- '--relaunch' — exit 0 — pass

