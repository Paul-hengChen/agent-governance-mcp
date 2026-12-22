<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E641-01 [P1] qa-engineer: apply E641 per-file actions to e608, e611, e612 (keep S1/S4), e613 (keep S1/S3), e615 (keep S1/S6); drop orphans; node --test each | depends_on: none
- [x] T-E641-02 [P1] qa-engineer: apply E641 per-file actions to e616 (keep S1/S3), e618, feature-rollup, feature-split-lifecycle, gates-expected-red; drop orphans; node --test each | depends_on: none
- [x] T-E641-03 [P1] qa-engineer: apply E641 per-file actions to handoff-migration (keep real-chain tests), hop-count-transitions, p0-onboarding-lite-default, phase-0-5-sop, pixel-perfect-design-coverage; drop orphans; node --test each | depends_on: none
- [x] T-E641-04 [P1] qa-engineer: apply E641 per-file actions to pixel-perfect-visual-compare + qa-visual-skill-split (merge AC-3/AC-4 unique assertions into qa-visual-skill-split AC-1; keep :104 and :80), qa-flow (S6), qa-review-scoped-append, release-staging (>= 40 tests, S5); drop orphans; node --test each | depends_on: none
- [x] T-E641-05 [P1] qa-engineer: apply E641 per-file actions to repro-first-gate, reviewer-completed-tasks-gate, skill-evolution-v3.11, stale-dispatch-detection, subagent-templates; drop orphans; node --test each | depends_on: none
- [x] T-E641-06 [P1] qa-engineer: apply E641 per-file actions to success-metrics (drop copied migration chain, S3), visual-round-transitions (S6), widget-shape-spec, writestate-options-object; drop orphans; node --test each; then run command scenarios S2-S6 across all owned files | depends_on: T-E641-01, T-E641-02, T-E641-03, T-E641-04, T-E641-05
- [x] T-E641-07 [P2] sr-engineer: confirm nothing to build (test-only ticket), run npm test (S1) | depends_on: T-E641-01, T-E641-02, T-E641-03, T-E641-04, T-E641-05, T-E641-06
