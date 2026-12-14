<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E592-01 [P0] qa-engineer: new test/e592-fold-lease-scope-codes.test.mjs covering S0–S6; write qa_reports/expected-red_e592-fold-lease-scope-codes.txt | depends_on: none
- [ ] T-E592-02 [P0] qa-engineer: behaviour tests move to the folded rejections (S0–S5): feature-lease, qa-flow, e431, visual-evidence-gate, cut-approval-gate | depends_on: T-E592-01
- [ ] T-E592-03 [P1] qa-engineer: count/sequence pins part A (S6): e26, e308, e35, e419, e424 | depends_on: T-E592-01
- [ ] T-E592-04 [P1] qa-engineer: count/whole-compare pins part B (S6): e432, e433, e434, e448, e462 | depends_on: T-E592-01
- [ ] T-E592-05 [P1] qa-engineer: contract/served-code-set pins + re-baselines (S6, S8, S9): e509, error-code-contract, e453, e591 (32->30), e499 (13->12) | depends_on: T-E592-01
- [ ] T-E592-06 [P0] sr-engineer: gates/registry.ts (drop 2 entries, union members, mapping rows), gates/lease-override.ts + scope-decision.ts + cut-approval.ts comments, tools/transitions.ts union (S1, S2, S6) | depends_on: T-E592-02, T-E592-03, T-E592-04, T-E592-05
- [ ] T-E592-07 [P0] sr-engineer: tools/handoff-orchestrator.ts (unaudited override -> FEATURE_LEASE_HELD with note hint; remove step 2; cut-approval step checks design-armed scope decision, one rejection naming both), tools/registry.ts descriptions, tools/handoff-types.ts comment, npm run build -> dist (S0–S6) | depends_on: T-E592-06
- [ ] T-E592-08 [P0] sr-engineer: served text — const-08 (fold scope bullet into Cut-Approval, keep constitution-rationale.md pointer, Lease ELSE clause, resume line), skill-pm Scope Decision row, constitution-rationale paragraph (S6, S9, S10) | depends_on: T-E592-07
- [ ] T-E592-09 [P1] sr-engineer: docs — npm run agent-map + hand edits/citations in docs/agent-map.md, docs/architecture.md, README.md, CLAUDE.md, CONTRIBUTING.md (16-step, 30 entries); npm run check:agent-map exit 0 (S7) | depends_on: T-E592-08
- [ ] T-E592-10 [P1] qa-engineer (sr return): regenerate goldens part A via scripts/capture-constitution-golden.mjs — constitution-monolith, hook-full, build-full-design, build-full-design-fd (S6) | depends_on: T-E592-08
- [ ] T-E592-11 [P1] qa-engineer (sr return): goldens part B from the same capture run — build-full-nondesign, build-full-nondesign-fd (S6) | depends_on: T-E592-10
- [ ] T-E592-12 [P1] qa-engineer (sr return): test/context-budget.test.mjs sentinel replacement + exact cap re-baselines (e516 S5 / e517 S3 rule, new E592 history line); test/e425-stop-ticket-batch.test.mjs frozen CUT_LINE (S6, S10) | depends_on: T-E592-08
