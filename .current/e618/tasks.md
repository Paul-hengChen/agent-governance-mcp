<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E618-01 [P0] qa-engineer: write test/e618-coordinator-post-split.test.mjs covering E618 S1–S6 against the composed coordinator guide (S1 for host claude-code and a host without subagents; S6 incl. served <agc install> fill); list red tests in qa_reports/expected-red_e618-coordinator-post-split.txt | depends_on: none
- [ ] T-E618-02 [P0] qa-engineer: re-pin existing tests to E618's new text (part 1) — feature-scope-gate AC4 (ticket file), e604-core-sop-wins S1 brief line (change 7), e438 site 6 (**Feature lease**), e517 + e543 lease-paragraph finder (**Feature lease**) | depends_on: T-E618-01
- [ ] T-E618-03 [P0] sr-engineer: E618 coord-01 changes 1, 2, 5; coord-02 change 7; coord-06 change 13; coord-07 changes 6, 12 (content/coord-01-core-head.md, coord-02-host-dispatch.md, coord-06-host-token.md, coord-07-core-sop.md) | depends_on: T-E618-02, T-E618-05, T-E618-07
- [ ] T-E618-04 [P0] sr-engineer: E618 coord-03 changes 3, 4, 8, 9, 10, 11, 16 (content/coord-03-core-fallback.md) | depends_on: T-E618-02, T-E618-05, T-E618-07
- [ ] T-E618-05 [P0] qa-engineer: re-pin existing tests to E618's new text (part 2) — e425 Feature-lease gate row in ESC_ROWS, e350 drop roll-up count (writer-action stays), e447 C_CO3K (agc's docs/config.md), e549 section body (kept sentence + change 16) | depends_on: T-E618-01
- [ ] T-E618-06 [P1] sr-engineer: E618 docs changes 14 and 15 — docs/gate-retro-procedure.md version sentence, docs/architecture.md routing diagram, docs/config.md prHost/prAutoMerge/AGC_AUTO_ROUTE, docs/lane-protocol-addendum.md drops feature-rollup.mjs, docs/agent-map.md roll-up line; then npm run check:agent-map | depends_on: T-E618-02, T-E618-05, T-E618-07
- [ ] T-E618-07 [P1] qa-engineer: re-baselines from the ticket's content text applied in a scratch copy (agc trial) — re-freeze the coord-01 sha in test/e428-tracker-mirror.test.mjs (one re-pin comment), regenerate test/fixtures/compose-golden/skill-coordinator-monolith.txt via scripts/capture-constitution-golden.mjs (other goldens byte-identical), move test/context-budget.test.mjs AC8 teamwork bundle cap to the measured size with one E618 history line | depends_on: T-E618-01
