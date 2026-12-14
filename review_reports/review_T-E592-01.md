# Review — T-E592-01

covers: T-E592-01, T-E592-02, T-E592-03, T-E592-04, T-E592-05, T-E592-06, T-E592-07, T-E592-08, T-E592-09, T-E592-10, T-E592-11, T-E592-12

## Round 1 — APPROVED — by code-reviewer

## Summary
E592 folds `LEASE_OVERRIDE_AUDIT_MISSING` into `FEATURE_LEASE_HELD` (R6/R18) and `SCOPE_DECISION_REQUIRED` into `CUT_APPROVAL_REQUIRED` (R7/R20): registry 32 -> 30, pipeline 17 -> 16, served text and docs rewritten, re-pinned tests and goldens; diff 9bd4eedb...HEAD, 74 files, 0 out of bounds (fanout check), re-baselines e425/e499/e591 sanctioned by S8-S10.

## AC Completeness
AC1 (S0, R20) — implemented — tools/handoff-orchestrator.ts CUT_APPROVAL_REQUIRED step: one rejection, hint = static cut hint + scope clause when both are missing
AC2 (S1, R6/R18) — implemented — tools/handoff-orchestrator.ts FEATURE_LEASE step: unaudited override falls to the FEATURE_LEASE_HELD branch, hint appends the `lease-override:` / pending_notes[0] clause (file mode only)
AC3 (S2) — implemented — classifyLeaseOverride kept (gates/lease-override.ts), audited branch unchanged
AC4 (S3) — implemented — scope-only missing gives CUT_APPROVAL_REQUIRED with the scope clause as hint
AC5 (S4) — implemented — hasScopeDecision reused (feature-split.md OR scope_decision: single-feature)
AC6 (S5) — implemented — scope part gated on hasDesignModeRequiringVisual().required
AC7 (S6) — implemented — gates/registry.ts (30 entries), UPDATE_STATE_GATE_PIPELINE (16 steps), tools/transitions.ts union, dist and content/*.md free of both codes
AC8 (S7) — implemented — npm run check:agent-map exits 0
S8-S10 re-baselines — implemented — only the pinned value changed in each (count 30, CONST08_LINES_BEFORE 12, CUT_LINE literal); titles unchanged

## Correctness
ok
optional — test/e453-served-text-v5.test.mjs (constitution-rationale.md branch) — the special case filtering CUT_APPROVAL_REQUIRED for constitution-rationale.md is unneeded (the rationale names "the cut-approval gate" unquoted); harmless, slightly loosens that file's code-set pin.

## Quality
optional — test/context-budget.test.mjs:1003-1004 — inline comments still read "9727 (E574 ...)" and "7815 (E574 ...)"; the asserted caps (9691 / 20177 / 7779) are correct and equal the measured sizes.
optional — gates/lease-override.ts:5 — the reworded comment line runs past the surrounding wrap width.

## Architecture
ok — gates/scope-decision.ts predicate reused as the ticket asks; scope check moves into the file-mode-only cut-approval step (SQLite/HTTP no longer checks scope, accepted in R7); out-of-scope codes DISPATCH_PIN_TIER_REJECTED, EXTERNAL_REFS_UNRESOLVED and the visual codes untouched.

## Security
ok

## Performance
ok — one fewer pipeline step; hasDesignModeRequiringVisual still runs only on the build-entry edge.

## Verdict
APPROVED — every scenario S0-S10 passes on the public interface, both codes are gone from registry, pipeline, dist and content, caps equal measured sizes, dist is in sync, and no finding blocks.
