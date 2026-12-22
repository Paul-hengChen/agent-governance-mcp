# Review — T-E641-01

covers: T-E641-01, T-E641-02, T-E641-03, T-E641-04, T-E641-05, T-E641-06, T-E641-07

## Summary
E641 stale test cleanup, shard T4: deletes, merges and retitles tests in the 29 owned test files per the ticket's per-file action list (qa commit ce9df36c); no product code changed.

## AC Completeness
S1 — implemented — full suite exit 0, 5236 pass / 0 fail / 2 skipped
S2 — implemented — no count or schema-version literal pin left in the 29 owned files (grep exit 0)
S3 — implemented — test/success-metrics.test.mjs: E8-M1 copied chain and the registerMigration / _clearRegistryForTests / runMigrations imports gone; file passes on the real chain
S4 — implemented — e612 S1/S4, e613 S1/S3, e615 S1/S6, e616 S1/S3 titles present
S5 — implemented — test/release-staging.test.mjs 46 tests, 0 fail
S6 — implemented — no v3.15.0 AC-11/AC-12 or AC-9 tests in qa-flow / visual-round-transitions

## Correctness
ok — every listed action checked against the diff, including the 裁定 15 / 裁定 10 extras (qa-flow AC-12 normal; skill-evolution 25–31, 51–52, 58–59, 72; success-metrics no-visual-key and qa_rounds_total sub-assertions). pixel-perfect-visual-compare AC-3/AC-4 unique assertions (Read both, Region Diff, sub-section per surface id, review_round, widget shape → sr-engineer, check defect, design defect) are present in test/qa-visual-skill-split.test.mjs AC-1; the rest of AC-3/AC-4 was already there. Kept: qa-visual-skill-split AC-5 byte cap and AC-4 steps 1..8; pixel-perfect-visual-compare skill-reviewer-visual existsSync; visual-round-transitions old-cap and pm-rebudget tests; handoff-migration real-chain tests; release-staging other tests. No test outside the list was removed. Retitles beyond the list (pixel-perfect-visual-compare AC-1/AC-6, pixel-perfect-design-coverage AC-2, skill-evolution AC-10/11, repro-first-gate M1, success-metrics E8-M4/C2/C5/H1–H4, qa-flow AC-13, widget-shape AC-2, qa-visual-skill-split Step A.0) match what each body still asserts. No other ticket's Verification line names a deleted or retitled title; check-scenario-tests exit 0.

## Quality
optional — test/release-staging.test.mjs — `scopeDecisionWhyRecordsMiniChain` and `spawnSync` imports are unused; pre-existing at base 9b22a636, not orphaned by this change.
optional — test/success-metrics.test.mjs — `validateTransition` import unused; pre-existing at base, not orphaned by this change.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every ticket action is applied, nothing off the list is removed, the merged assertions and kept canonical tests are in place, and S1–S6 pass.
