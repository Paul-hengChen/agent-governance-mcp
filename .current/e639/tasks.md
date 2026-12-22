<!-- schema_version: 2 -->
# Tasks

## Active

- [-] T-E639-01 [P1] qa-engineer: apply E639 per-file actions to e295 … e392 group (17 files, incl. git mv e360 -> e360-reviewer-visual-review-task-ids), drop orphans, node --test each | depends_on: none (voided: exceeds task_size (17 files); re-cut into T-E639-05..08 per integrator pre-review)
- [-] T-E639-02 [P1] qa-engineer: apply E639 per-file actions to e393 … e43 group (10 files, incl. git mv e412 -> e412-reviewer-visual-template, e43 rewrite S4), drop orphans, node --test each | depends_on: none (voided: exceeds task_size (10 files); re-cut into T-E639-08..10 per integrator pre-review)
- [-] T-E639-03 [P1] qa-engineer: apply E639 per-file actions to e428, e432, e433, e434 (large helper/constant removals), node --test each; run command scenarios S2–S7 across all owned files | depends_on: T-E639-01, T-E639-02 (voided: depends_on names voided T-E639-01/02; re-added unchanged in scope as T-E639-11 depending on T-E639-05..10)
- [-] T-E639-04 [P2] sr-engineer: confirm nothing to build (test-only ticket), run npm test (S1) | depends_on: T-E639-01, T-E639-02, T-E639-03 (voided: depends_on names voided tasks; re-added as T-E639-12 depending on every qa task)
- [ ] T-E639-05 [P1] qa-engineer: apply E639 per-file actions to e295, e296, e297, e308, e316; drop orphans; node --test each | depends_on: none
- [ ] T-E639-06 [P1] qa-engineer: apply E639 per-file actions to e32-e33, e322, e329, e337, e340; drop orphans; node --test each | depends_on: none
- [ ] T-E639-07 [P1] qa-engineer: apply E639 per-file actions to e35, e355, e360 (git mv -> e360-reviewer-visual-review-task-ids), e38, e380; drop orphans; node --test each | depends_on: none
- [ ] T-E639-08 [P1] qa-engineer: apply E639 per-file actions to e391, e392, e393, e408, e409; drop orphans; node --test each | depends_on: none
- [ ] T-E639-09 [P1] qa-engineer: apply E639 per-file actions to e412 (git mv -> e412-reviewer-visual-template), e413, e419, e422, e423; drop orphans; node --test each | depends_on: none
- [ ] T-E639-10 [P1] qa-engineer: apply E639 per-file actions to e426, e43 (rewrite, S4); drop orphans; node --test each | depends_on: none
- [ ] T-E639-11 [P1] qa-engineer: apply E639 per-file actions to e428, e432, e433, e434 (large helper/constant removals), node --test each; run command scenarios S2–S7 across all owned files | depends_on: T-E639-05, T-E639-06, T-E639-07, T-E639-08, T-E639-09, T-E639-10
- [ ] T-E639-12 [P2] sr-engineer: confirm nothing to build (test-only ticket), run npm test (S1) | depends_on: T-E639-05, T-E639-06, T-E639-07, T-E639-08, T-E639-09, T-E639-10, T-E639-11
- [ ] T-E639-13 [P0] pm: change the `Verification: test` lines of docs/tickets/E612.md (S8) and docs/tickets/E615.md (S11) to the current e426 AC3 title (R19–R21); no other line of either file changes | depends_on: T-E639-10
