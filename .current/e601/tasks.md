<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E601-01 [P0] qa-engineer: restore test/e118-reviewer-ac-completeness.test.mjs, test/e422-ticket-file.test.mjs, test/e499-batch-rebaseline.test.mjs, test/e557-short-review-report.test.mjs to 8ea7111c; write qa_reports/expected-red_e601-remove-stack-packs.txt (7 expected-red tests in the spec) (S2) | depends_on: none
- [ ] T-E601-02 [P0] qa-engineer: restore test/skill-manifest.test.mjs, test/e469-install-path.test.mjs, test/e478-switch-role-install.test.mjs to 8ea7111c (drops the E594 fixture import) (S1, S2) | depends_on: none
- [ ] T-E601-03 [P0] qa-engineer: delete test/e594-stack-pack.test.mjs and test/e595-ticket-stack-field.test.mjs (S1) | depends_on: none
- [ ] T-E601-04 [P0] qa-engineer: delete test/fixtures/e594/baseline-code-reviewer.txt, baseline-qa-engineer.txt, baseline-sr-engineer.txt, root-x.md (S1) | depends_on: T-E601-02, T-E601-03
- [ ] T-E601-05 [P0] qa-engineer: delete test/fixtures/e594/stack-all-slots.md, stack-default-override.md, stack-no-coverage.md, stack-no-references.md, stack-pack.mjs (directory gone) (S1) | depends_on: T-E601-02, T-E601-03
- [ ] T-E601-06 [P0] sr-engineer: restore prompts/build.ts to 8ea7111c; npm run build regenerates dist/prompts/build.{js,js.map,d.ts,d.ts.map} (S1) | depends_on: T-E601-05
- [ ] T-E601-07 [P0] sr-engineer: restore tools/role.ts to 8ea7111c; build regenerates dist/tools/role.{js,js.map,d.ts.map} (S1) | depends_on: T-E601-05
- [ ] T-E601-08 [P0] sr-engineer: delete prompts/stack-manifest.ts and dist/prompts/stack-manifest.{js,js.map,d.ts,d.ts.map} (S1) | depends_on: T-E601-06, T-E601-07, T-E601-12
- [ ] T-E601-09 [P0] sr-engineer: restore content/skill-sr-engineer.md, content/skill-qa-engineer.md, content/skill-code-reviewer.md to 8ea7111c; delete content/stack-default.md (S1) | depends_on: T-E601-05
- [ ] T-E601-10 [P0] sr-engineer: restore tools/config.ts to 8ea7111c; build regenerates dist/tools/config.{js,js.map,d.ts,d.ts.map} (S1) | depends_on: T-E601-05
- [ ] T-E601-11 [P0] sr-engineer: restore tools/ticket-file.ts to 8ea7111c; build regenerates dist/tools/ticket-file.{js,js.map,d.ts,d.ts.map} (S1) | depends_on: T-E601-05
- [ ] T-E601-12 [P0] sr-engineer: restore CLAUDE.md, docs/config.md, docs/ticket-format.md, templates/ticket.md, scripts/measure-context-cost.mjs to 8ea7111c (S1) | depends_on: T-E601-05
- [ ] T-E601-13 [P0] sr-engineer: restore bin/agc-init.mjs to 8ea7111c (S1) | depends_on: T-E601-05
- [ ] T-E601-14 [P0] sr-engineer: final npm run build; confirm S1 (git diff --exit-code 8ea7111c -- CLAUDE.md bin content dist docs/config.md docs/ticket-format.md prompts scripts/measure-context-cost.mjs templates test tools exits 0) and S2 (node scripts/test-lock.mjs -- npm test passes); no file edits (S1, S2) | depends_on: T-E601-06..T-E601-13
