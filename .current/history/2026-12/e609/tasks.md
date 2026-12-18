<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E609-01 [P0] qa-engineer: S1, S2, S3 tests in test/e609-architect-core.test.mjs; fixtures test/fixtures/e609/architect-body.txt, qa-guide-tail.txt (S5 command), removed/deleted-text fixture (changes 2, 3), expected 46-line core; expected-red manifest qa_reports/expected-red_e609-architect-core.txt | depends_on: none
- [x] T-E609-02 [P0] qa-engineer: re-pin architect text per ticket Test impact — test/phase-0-5-sop.test.mjs, test/e438-origin-fenced-labels.test.mjs, test/e439-rationale-fenced-stories.test.mjs, test/e603-*.test.mjs (S3 architect half deleted), test/fixtures/e605/role-guide-body.txt (blank line + six change-7 sub-bullets appended) | depends_on: none
- [x] T-E609-03 [P0] qa-engineer: add architect to registered-role sets in test/skill-manifest.test.mjs, test/e469-install-path.test.mjs (rawComposed), test/e478-switch-role-install.test.mjs (rawSop); test/e178a-integrator-role.test.mjs AC16 expected value per ticket S6 (title unchanged) | depends_on: none
- [x] T-E609-04 [P0] sr-engineer: cut content/skill-architect.md per changes 2-6, 10-12 (46 lines); register architect with load step 2 in prompts/role-guide.ts; npm run build (dist/prompts/*); no test file | depends_on: T-E609-01, T-E609-02, T-E609-03
- [x] T-E609-05 [P1] sr-engineer: write .claude/skills/agc-architect/SKILL.md (change 7); append six Visual Harness sub-bullets with W8e line to .claude/skills/agc-qa-engineer/SKILL.md; add architect roleGuides entry in .current/.config.json; S5 command exits 0; no test file | depends_on: T-E609-04
- [x] T-E609-06 [P1] sr-engineer: docs per change 8 (docs/config.md role lists + override list, docs/install.md); docs/agent-map.md per change 9 by hand; npm run check:agent-map; full suite green (S4); no test file | depends_on: T-E609-05
