<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E639-01 [P1] qa-engineer: apply E639 per-file actions to e295 … e392 group (17 files, incl. git mv e360 -> e360-reviewer-visual-review-task-ids), drop orphans, node --test each | depends_on: none
- [ ] T-E639-02 [P1] qa-engineer: apply E639 per-file actions to e393 … e43 group (10 files, incl. git mv e412 -> e412-reviewer-visual-template, e43 rewrite S4), drop orphans, node --test each | depends_on: none
- [ ] T-E639-03 [P1] qa-engineer: apply E639 per-file actions to e428, e432, e433, e434 (large helper/constant removals), node --test each; run command scenarios S2–S7 across all owned files | depends_on: T-E639-01, T-E639-02
- [ ] T-E639-04 [P2] sr-engineer: confirm nothing to build (test-only ticket), run npm test (S1) | depends_on: T-E639-01, T-E639-02, T-E639-03
