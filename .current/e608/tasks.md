<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E608-01 [P0] qa-engineer: write E608 S1/S2 tests (test/e608-drop-design-link.test.mjs) + expected-red manifest; move Test-impact Cut-table tests to the five-column header; re-pin cut-approval-gate C3; update Cut-Approval row and header in test/fixtures/e607/expected-core.md | depends_on: none
- [ ] T-E608-02 [P0] sr-engineer: drop the design-link rule passage and sixth header cell from content/skill-pm.md (line count unchanged); drop "design-link" from CUT_HEADER in tools/fanout-manifest.ts; npm run build; lower the pm cap in test/context-budget.test.mjs to the measured size; full suite green (S3) | depends_on: T-E608-01
