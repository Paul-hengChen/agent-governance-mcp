<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E631-01 [P0] qa-engineer: S7 — re-baseline test/fixtures/compose-golden/skill-coordinator-monolith.txt to the spec's blocks A and B and the teamwork bundle cap in test/context-budget.test.mjs to block K (20047), delete the two stale brake comments in test/usage-accounting.test.mjs (spec D4), write qa_reports/expected-red_e631-coordinator-token-reads.txt and the test report; no new test (S1–S7 are command scenarios) | depends_on: none
- [x] T-E631-02 [P0] sr-engineer: S1, S2 — write the spec's blocks A and B into content/coord-06-host-token.md (lines 3 and 7), verbatim, nothing else in the file | depends_on: T-E631-01
- [x] T-E631-03 [P1] sr-engineer: S3, S4, S5 — write the spec's blocks C to G into docs/install.md, docs/arming.md and docs/config.md, verbatim | depends_on: T-E631-01
- [x] T-E631-04 [P1] sr-engineer: S6, S7 — write the spec's blocks H to J into docs/agent-map.md, then run every scenario's command, npm run build and npm test with all edits in; no edits to qa-engineer's files | depends_on: T-E631-02, T-E631-03
