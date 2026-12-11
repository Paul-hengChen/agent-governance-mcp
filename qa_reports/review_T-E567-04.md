# Review — T-E567-04

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-11T18:12:34.013Z — PASS — by code-reviewer

suite-result: 5345/5348 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED (covers T-E567-01..05). Round-1 findings resolved: step 7a counts its own earlier staged spec removal on a re-run (S10: stop 23 then re-run exits 0, one release commit deleting spec + report), and the SPEC_REQUIRE stop for the 7a-removed spec carries the ruling-(a) commit-a-change remedy (S11), which a committed edit clears (S12); e394 remedy string re-baselined (S13). Copy release.specRequire.removedSpec byte-matches the spec; classifySpecCheck/specRequireText unchanged; step7a source constraints hold. Scope clean (all E567-touched files in allowed paths or governance artifacts). S6 command exit 0; npm run check:agent-map exit 0. Non-blocking: recommended — step7a's doc comment now sits above stagedRemoval (scripts/release.mjs:419-424); optional — e567 test header long-block comment warning kept. Review report: review_reports/review_T-E567-01.md

## Expected-Red Diff

- manifest entries: 8
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e567-release-spec-removal.test.mjs — E567 S1 (full suite) — ok; release commit deletes spec + report — pass
- S2 — test test/e567-release-spec-removal.test.mjs — E567 S2 (full suite) — ok; no SPEC_UNCLASSIFIABLE, exit 0 — pass
- S3 — test test/e567-release-spec-removal.test.mjs — E567 S3 (full suite) — ok; -r2 spec deleted, version-named decoy kept — pass
- S4 — test test/e567-release-spec-removal.test.mjs — E567 S4 (full suite) — ok; dry-run plans spec removal in 7a, nothing changed — pass
- S5 — test test/e567-release-spec-removal.test.mjs — E567 S5 (full suite) — ok; untracked spec added by release commit, 8a-3 passes — pass
- S6 — command: node --test test/e567-release-spec-removal.test.mjs && node -e <docs/release-cd.md line 10 check> (verbatim from ticket) — exit 0 (11/11 tests pass; line-10 check exit 0) — pass
- S7 — test test/e567-release-spec-removal.test.mjs — E567 S7 (full suite) — ok; re-run exit 0, no second commit, both shapes — pass
- S8 — test test/e567-release-spec-removal.test.mjs — E567 S8 (full suite) — ok; exit 32 SPEC_REQUIRE, no commit — pass
- S9 — test test/e394-release-script.test.mjs — AC-R10 one exit code per manual-phase failure class (AC-S2) — ok — pass
- S10 — test test/e567-release-spec-removal.test.mjs — E567 S10 (full suite) — ok; stop 23 then re-run exit 0, one commit deletes spec + report — pass
- S11 — test test/e567-release-spec-removal.test.mjs — E567 S11 (full suite) — ok; both runs exit 32 with removedSpec remedy text, no amend, no commit — pass
- S12 — test test/e567-release-spec-removal.test.mjs — E567 S12 (full suite) — ok; committed edit then re-run exit 0, release commit deletes spec + report — pass
- S13 — test test/e394-release-script.test.mjs — AC-S6 REQUIRE remedy is stage-and-re-run, UNCLASSIFIABLE is the base string, and neither leaves a commit — ok — pass

