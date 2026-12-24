<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E702-01 [P0] qa-engineer: write test/e702-coordinator-sop.test.mjs for S1, S2 and S3 on the served coordinator SOP and constitution | depends_on: none
- [x] T-E702-02 [P0] qa-engineer: write test/e702-reviewer-and-adapters.test.mjs for S4 on the served code-reviewer SOP and S5 on a new workspace | depends_on: none
- [x] T-E702-03 [P0] qa-engineer: move the pins in test/context-budget, e393, e425, e433 and e453 as the patch does | depends_on: none
- [x] T-E702-04 [P0] qa-engineer: move the pins in test/e556, skill-manifest and subagent-templates as the patch does; make test/fixtures/e606/expected-core.md and compose-golden/skill-coordinator-monolith.txt from a trial copy with the spec's texts | depends_on: none
- [x] T-E702-05 [P0] qa-engineer: capture the four build-lite snapshots and hook-lite in test/fixtures/compose-golden from a trial copy with the spec's texts | depends_on: none
- [x] T-E702-06 [P0] qa-engineer: capture the four build-full snapshots and hook-full in test/fixtures/compose-golden the same way; then write qa_reports/expected-red_e702-review-independence.txt | depends_on: T-E702-01, T-E702-02, T-E702-03, T-E702-04, T-E702-05
- [x] T-E702-07 [P0] sr-engineer: apply spec block texts-1 to content/coord-02, coord-03, coord-04, coord-05 and const-05 (S1, S2, S3, and the row of S4) | depends_on: T-E702-06
- [x] T-E702-08 [P0] sr-engineer: apply spec block texts-2 to content/skill-code-reviewer.md, templates/agent-adapters/codex.md and antigravity.md, AGENTS.md and .antigravityrules (S4, S5, S6) | depends_on: T-E702-06
- [x] T-E702-09 [P0] sr-engineer: apply spec block texts-3 to README.md, docs/architecture.md, docs/install.md and docs/unattended-mode.md (S6) | depends_on: T-E702-06
