# Review — T-E616-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-19T10:55:06.921Z — FAIL — by code-reviewer

suite-result: 5231/5233 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Round 1 CHANGES_REQUESTED. Implementation, tests and R4 notice are sound: S1-S3 implemented and tested on the public interface; fan-out check 0 out of bounds; sr-engineer edited no test; R4 notice complete in CHANGELOG.md and docs/install.md Upgrading to 6.0.0; hint byte-identical to spec Copy. Required (scenario/cut defect, route pm): the lane PASS sequence (docs/lane-protocol-addendum.md section 3) fails at `node scripts/check-scenario-tests.mjs --results <file>` exit 1 - `E615 S5: test not found: test/e615-remove-releases.test.mjs - S5 - Only doc-writer rows are exempt from the open-task check`. qa-engineer rightly renamed that test (its old title is now false), but done ticket docs/tickets/E615.md:170,175 still names the old title and is outside E616's allowed paths. Fix: pm amends E616 to own docs/tickets/E615.md (S5 heading and Verification line only; precedent E615 editing E587.md), then qa-engineer updates the line; no code change needed. Ruling on the CHANGELOG question: E615's unreleased line 'only doc-writer rows stay exempt' is not a defect (per-ticket stacked snapshots, like the superseded prompt counts; E616 entry above states the final behaviour) - optional fold at release. Report: review_reports/review_T-E616-01.md.

## Expected-Red Diff

- manifest entries: 27
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e616-remove-doc-writer.test.mjs - S1 - doc-writer is gone from the served surface (full suite) — ok — pass
- S2 — test test/e616-remove-doc-writer.test.mjs - S2 - An open doc-writer row blocks the judge's PASS (full suite) — ok — pass
- S3 — test test/e616-remove-doc-writer.test.mjs - S3 - The content no longer names the role (full suite) — ok — pass
- S4 — node scripts/test-lock.mjs -- node --test with both reporters test/*.test.mjs — exit 0, 5233 tests, 5231 pass, 0 fail, 2 skipped — pass
- lane-check — node scripts/check-scenario-tests.mjs --results <file> (lane-protocol-addendum section 3) — exit 1: E615 S5 Verification names renamed test — fail

## 2026-12-19T12:09:41.835Z — PASS — by code-reviewer

suite-result: 5231/5233 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

Round 2 APPROVED. Round-1 blocker (E615 S5 Verification line naming a renamed test) fixed by T-E616-12 within ruling 裁決 E616 option (a): E615.md changed by exactly its S5 heading and Verification line. check-scenario-tests --results exit 0 (442 named tests, 138 done tickets). Recommended only: E615 S5 Then prose still says 'release-engineer row only' — left as the ruling ordered. Scope: fanout check OUT lines are the merged integ manifest commit and the ruling-ordered allowed-paths line in E616.md. Review report review_reports/review_T-E616-01.md (covers T-E616-01..12).

## Expected-Red Diff

- manifest entries: 27
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e616-remove-doc-writer.test.mjs — S1 — doc-writer is gone from the served surface — ok in full suite run — pass
- S2 — test/e616-remove-doc-writer.test.mjs — S2 — An open doc-writer row blocks the judge's PASS — ok in full suite run — pass
- S3 — test/e616-remove-doc-writer.test.mjs — S3 — The content no longer names the role — ok in full suite run — pass
- S4 — node scripts/test-lock.mjs -- node --test test/*.test.mjs (tap + scenario-results reporters); check-scenario-tests --results — exit 0, 5231/5233 pass, 0 fail, 2 skipped; checker exit 0 — pass

