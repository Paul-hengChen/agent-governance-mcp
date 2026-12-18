<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E603-01 [P0] qa-engineer: write E603 S1, S2, S3, S5 as tests in test/e603-sr-engineer-core.test.mjs; write S7 fixture test/fixtures/e603/role-guide-body.txt (removed text :6-8, :18-28, :34-38 verbatim, one blank line between blocks, with the three change-9 rewrites); re-baseline Test-impact tests (context-budget SR_RULE_MARKERS + stripped-shorter, e20-e21 SR-E21-3, e434 AC4/AC9, e393 AC-B/AC-C, e438 sites incl. 41 + architect line, e439 sites 9/10, phase-0-5-sop, e557 security line, e426 FROZEN.SR_ESCALATION); record qa_reports/expected-red_e603-sr-engineer-core.txt | depends_on: none
- [ ] T-E603-02 [P0] sr-engineer: cut content/skill-sr-engineer.md to its core (drop ## Persona, 3a items 4-5 and following bullets, steps 5/6 and 7a; new step 5 Role guide checks line) and apply revision changes 1-8 verbatim; front matter recommended_model: opus kept; covers S1, S5 | depends_on: T-E603-01
- [ ] T-E603-03 [P0] sr-engineer: create .claude/skills/agc-sr-engineer/SKILL.md (front matter name: agc-sr-engineer + description naming it this repo's sr-engineer role guide for roleGuides; body = removed text with change-9 rewrites, equal to the fixture); add roleGuides {"sr-engineer": ".claude/skills/agc-sr-engineer/SKILL.md"} to .current/.config.json; covers S2, S6, S7 | depends_on: T-E603-02
- [ ] T-E603-04 [P1] sr-engineer: reword content/skill-architect.md:24 and delete the parenthesis on content/skill-code-reviewer.md:29 (R34, R35); fix sr-engineer citations in docs/agent-map.md per the ticket (:125,128,131,136,139,140,141,160) and pass npm run check:agent-map; npm run build leaves dist/ unchanged; full suite node scripts/test-lock.mjs -- npm test; covers S3, S4 | depends_on: T-E603-03
