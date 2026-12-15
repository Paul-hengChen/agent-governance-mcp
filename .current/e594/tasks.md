<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E594-01 [P0] qa-engineer: freeze today's served sr-engineer/qa-engineer/code-reviewer SOP text (both paths, install root as <agc install>, no state block) as fixtures in test/fixtures/e594/, write S1 and S8 tests in test/e594-stack-pack.test.mjs | depends_on: none
- [ ] T-E594-02 [P0] qa-engineer: pack fixtures per spec Interface Contracts and the S2, S3, S4, S5, S6, S7, S10 tests through buildPromptForRole and switchRole (test/e594-*.test.mjs, test/fixtures/e594/*) | depends_on: T-E594-01
- [ ] T-E594-03 [P0] qa-engineer: add the stack-expansion step to the served-text recomputations in test/skill-manifest.test.mjs, test/e469-install-path.test.mjs, test/e478-switch-role-install.test.mjs | depends_on: T-E594-01
- [ ] T-E594-04 [P0] qa-engineer: re-baseline test/e499-batch-rebaseline.test.mjs (line 72), test/e118-reviewer-ac-completeness.test.mjs and test/e557-short-review-report.test.mjs (code-reviewer byte caps) to what the change produces; write qa_reports/expected-red_e594-stack-pack-slots.txt and qa_reports/tests_e594-stack-pack-slots.md | depends_on: T-E594-02, T-E594-03
- [ ] T-E594-05 [P0] sr-engineer: prompts/stack-manifest.ts (slot registry, neutral sentences, pack parser, name check, expander, warning; fs-free) and defaultStack in tools/config.ts (S3, S4, S7, S10) | depends_on: T-E594-04
- [ ] T-E594-06 [P0] sr-engineer: place the ten {{STACK:<slot>}} tokens in content/skill-sr-engineer.md, skill-qa-engineer.md, skill-code-reviewer.md and write content/stack-default.md with today's text (S1, S6) | depends_on: T-E594-05
- [ ] T-E594-07 [P0] sr-engineer: wire stack expansion and the warning into prompts/build.ts buildPromptForRole and tools/role.ts switchRole; npm run build (dist/prompts/*, dist/tools/*) (S1, S2, S4, S5, S8) | depends_on: T-E594-06
- [ ] T-E594-08 [P1] sr-engineer: docs/config.md key row + defaultStack section (incl. whole-file skill override takes no pack), CLAUDE.md layout lines, scripts/measure-context-cost.mjs expands with the default pack, npm run agent-map; check:md-tables and check:agent-map exit 0 (S9) | depends_on: T-E594-07
