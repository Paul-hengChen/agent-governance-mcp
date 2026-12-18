<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E602-01 [P0] qa-engineer: write E602 scenarios S1–S7 as tests in test/e602-role-guides.test.mjs (fixtures under test/fixtures/e602/**), both render paths per scenario; re-baseline test/skill-manifest.test.mjs (~:407), test/e469-install-path.test.mjs rawComposed, test/e478-switch-role-install.test.mjs rawSop, test/skill-frontmatter.test.mjs:139 for registered roles; record qa_reports/expected-red_e602-role-guides.txt | depends_on: none
- [ ] T-E602-02 [P0] sr-engineer: tools/config.ts keeps roleGuides (object of strings, else absent); tools/skill-frontmatter.ts parses role-guide fields metadata.recommended_model (tier or the existing invalid-value stderr line), name, compatibility (non-empty strings); covers S2, S3, S6 | depends_on: T-E602-01
- [ ] T-E602-03 [P0] sr-engineer: new prompts/role-guide.ts — registry {sr-engineer: step 4} + one shared role-SOP composer (path safety with realpath on both sides, unreadable/old-format warnings, core heading block, role guide block, host-load line, model hint); wire into prompts/build.ts buildPromptForRole and tools/role.ts switchRole; registered roles ignore .current/skill-<role>.md; covers S1–S7 | depends_on: T-E602-02
- [ ] T-E602-04 [P1] sr-engineer: docs/config.md roleGuides key-table row + section (R23, R27, R29, R30 as user facts); CLAUDE.md layout line for prompts/role-guide.ts; shared generated files: npm run agent-map + fix moved citations in docs/agent-map.md + npm run check:agent-map, npm run build (dist/ committed); full suite node scripts/test-lock.mjs -- npm test; covers S8 | depends_on: T-E602-03
