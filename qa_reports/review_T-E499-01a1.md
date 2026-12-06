# Judge report — T-E499-01a1 (batched round, feature e499-batch-rebaseline)

covers: T-E499-01a1, T-E499-01a2, T-E499-01b, T-E499-02a, T-E499-02b

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest `qa_reports/expected-red_e499-batch-rebaseline.txt`: 20 entries. Suite run `node scripts/test-lock.mjs -- npm test`: 5302 tests, 5299 pass, 0 fail, 3 skipped.
- All 20 manifest entries: scenario or re-pin tests, now green (text built in ecb0e4b7). Each was found as `ok` in the suite log (TAP escapes `#` as `\#` in the e425 AC6 and e428 AC5 titles; both `ok`).
- Actual reds off the manifest: none (0 fail).

## AC Execution Log
- S1 — test test/e499-batch-rebaseline.test.mjs — S1 — The ticket format states the re-baseline exception: … — ok (full suite and targeted run) — pass
- S2 — test test/e499-batch-rebaseline.test.mjs — S2 — The lane protocol states it for batch lanes: … — ok — pass
- S3 — test test/e499-batch-rebaseline.test.mjs — S3 — The integrator notes the test in the scope cut instead of sending it back: … — ok — pass
- S4 — test test/e499-batch-rebaseline.test.mjs — S4 — The PM adds the scenario before the cut check: … — ok — pass
- S5 — test test/e499-batch-rebaseline.test.mjs — S5 — The code reviewer checks the three conditions: … — ok — pass
- S6 — test test/e499-batch-rebaseline.test.mjs — S6 — The Manifest tier condition matches the tool: … — ok — pass
- S7 — node --test test/e425-stop-ticket-batch.test.mjs test/e428-tracker-mirror.test.mjs test/e482-integrator-test-impact.test.mjs test/e118-reviewer-ac-completeness.test.mjs test/context-budget.test.mjs test/compose-equivalence.test.mjs test/e497-raw-text-tests.test.mjs — exit 0, 108/108 pass — pass
- S8 — node --test test/e422-ticket-format-doc.test.mjs test/e455-ticket-checker-strict.test.mjs — exit 0, 50/50 pass — pass

Extra checks: test/e516-spec-workshop-git-grant.test.mjs (outside the owned set, untouched since 2a6431aa) 5/5 ok; test/e269 budget-title sync ok; full suite exit 0.
