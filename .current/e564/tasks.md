<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E564-01 [P0] qa-engineer: write test/e564-finish-deletes-specs.test.mjs for S1, S2, S3, S3a, S4 and start qa_reports/expected-red_e564-finish-deletes-specs.txt | depends_on: none
- [x] T-E564-02 [P0] qa-engineer: write test/e564-shipped-specs-not-copied.test.mjs for S5, S6, S7; re-baseline test/e213-shipped-ignored-shape.test.mjs, test/e447-mode-off.test.mjs | depends_on: none
- [x] T-E564-03 [P0] qa-engineer: re-baseline test/e547-finish-deletes-reports.test.mjs, test/e447-lane-seed-finish.test.mjs, test/e351-lane-protocol-gaps.test.mjs, test/e205-primary-side-effects.test.mjs (test/e385-worktree-evidence.test.mjs only if red); finish the expected-red manifest | depends_on: T-E564-01, T-E564-02
- [x] T-E564-04 [P0] sr-engineer: bin/agc-init.mjs — plan the lane's own added specs from base-sha (first-parent, non-merge, first level, no fanout-*, present on --base), join them to the E547 removal (precondition, lane-close commit, own commit, restore), print the spec line or the unknown-fork-point line (S1, S2, S3, S3a, S4) | depends_on: T-E564-03
- [x] T-E564-05 [P0] sr-engineer: bin/agc-init.mjs — drop the --shipped specs/archive/<t>/ harvest (SHIPPED_EVIDENCE_DIRS, isFinishOwnPath archive clause); planKnowledgeHarvest --shipped skips unseeded first-level specs except specs/fanout-*.md (S5, S6) | depends_on: T-E564-04
- [x] T-E564-06 [P1] sr-engineer: usage text (--shipped paragraph, knowledge lines) and finish-harvests-specs comments in bin/agc-init.mjs; docs/install.md, docs/lane-protocol.md (keep >= 177 lines), docs/config.md (S7); npm run check:agent-map exit 0 | depends_on: T-E564-05
- [ ] T-E565-01 [P0] qa-engineer: write test/e565-abandon-deletes.test.mjs for S1, S2, S2a, S5, S7 and start qa_reports/expected-red_e564-e565-abandon.txt | depends_on: none
- [ ] T-E565-02 [P0] qa-engineer: write test/e565-abandon-no-copies.test.mjs for S3, S4, S6 (usage text) | depends_on: none
- [ ] T-E565-03 [P0] qa-engineer: re-baseline test/e180-abandoned-harvest.test.mjs, test/e217-abandoned-specs-harvest.test.mjs, test/agc-feature-lifecycle.test.mjs (AC22-AC25) | depends_on: T-E565-01, T-E565-02
- [ ] T-E565-04 [P0] qa-engineer: re-baseline test/e213-shipped-ignored-shape.test.mjs (AC14-AC16), test/e335-symlinked-pending-harvest.test.mjs, test/e351-lane-protocol-gaps.test.mjs, test/e447-lane-seed-finish.test.mjs (AC8), test/e205-primary-side-effects.test.mjs (only if red); finish the expected-red manifest | depends_on: T-E565-03
- [ ] T-E565-05 [P0] sr-engineer: bin/agc-init.mjs — --abandoned deletes the tracked ticket-named reports and the lane's added specs (reused E564 helper, branch head, base-sha) with git rm in one commit "chore(lane): abandon <t> — reports and specs removed"; no move; removal lines, unknown-fork-point line, committed line, untracked-report hint (S1, S2, S2a, S5, S7) | depends_on: T-E565-04
- [ ] T-E565-06 [P0] sr-engineer: bin/agc-init.mjs — drop every --abandoned copy into primary (ABANDON_HARVEST_DIRS, the abandon and generic ignored-evidence harvests and their now-unused helpers, isFinishOwnPath abandoned clause); planKnowledgeHarvest --abandoned copies no specs/ file (S3, S4); file stays >= 4841 lines | depends_on: T-E565-05
- [ ] T-E565-07 [P1] sr-engineer: --abandoned usage paragraph and knowledge lines, abandon move/copy comments in bin/agc-init.mjs; docs/install.md (--abandoned steps, rough edge, knowledge line; >= 379 lines), docs/lane-protocol.md:44 (>= 177 lines) (S6); npm run check:agent-map exit 0 | depends_on: T-E565-06
