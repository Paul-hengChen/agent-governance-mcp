# Review — T-E567-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-11T17:42:32.432Z — FAIL — by code-reviewer

suite-result: 5342/5345 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

CHANGES_REQUESTED. (1) required: on the S1 shape, a prepare that stops after 7a and is re-run (the documented remedy) now stops SPEC_UNCLASSIFIABLE with exit 33. Run 1 staged the spec removal, so on run 2 ls-files no longer lists it, ctx.removedSpec is null and specExists is false. Reproduced with the e567 harness: run 1 BOOKKEEPING_CHECK 23, then run 2 exit 33. At base 0f61ccdb the same runs give 23 then 0. No scenario covers it; this extends existing stop-and-re-run behaviour. (2) required, scenario defect: the SPEC_REQUIRE remedy 'stage the missing files and re-run' cannot succeed on the S8 shape. A plain re-run gives 33 (base 32). Restoring the spec, staging an edit and re-running gives 32 (base 0), because 7a deletes the staged edit and 8a-3 filters the removal out. pm decides how REQUIRE's remedy works once 7a deletes the spec. (3) recommended: S7's 8a-3 skip on ctx.commitMade drops the re-run's re-classification for any HEAD with a release subject. It is defensible but is a behaviour choice; pm should confirm it alongside (1) and (2). S1-S9 tests pass. S6 command exit 0. Scope clean. check:agent-map 0, check-tickets 0.

## Expected-Red Diff

- manifest entries: 6
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test test/e567-release-spec-removal.test.mjs — E567 S1 — pass in full suite and file run — pass
- S2 — test test/e567-release-spec-removal.test.mjs — E567 S2 — pass — pass
- S3 — test test/e567-release-spec-removal.test.mjs — E567 S3 — pass — pass
- S4 — test test/e567-release-spec-removal.test.mjs — E567 S4 — pass — pass
- S5 — test test/e567-release-spec-removal.test.mjs — E567 S5 — pass — pass
- S6 — ticket S6 Verification command verbatim (node --test e567 file && node -e line-10 check) — exit 0; 8/8 pass; line 10 is the prepare row naming own spec — pass
- S7 — test test/e567-release-spec-removal.test.mjs — E567 S7 — pass; but stop-then-re-run regression found (see qa_review) — pass
- S8 — test test/e567-release-spec-removal.test.mjs — E567 S8 — pass; REQUIRE remedy unreachable (see qa_review) — pass
- S9 — test test/e394-release-script.test.mjs — AC-R10 one exit code per manual-phase failure class (AC-S2) — pass; fixture-only re-baseline, assertions unchanged — pass

