<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E480-01 [P0] qa-engineer: write E480 S1, S2, S3, S5 tests in test/e480-*.test.mjs (composed spec-workshop prompt, placement contract, six numbered steps, served-text scan of the new sentences) + qa_reports/expected-red_e480-spec-workshop-sourcing.txt | depends_on: none
- [x] T-E480-02 [P0] qa-engineer: S4 re-pins with history comments — context-budget AC21 cap 1663→1946, e428 BASE[SW_FILE].sha → 918c33cb…f600, e445 BASE_SOP short-form line → sw.short, e462 FROZEN_SW_SOP step 2/4/5 + short-form lines (specs/e480-spec-workshop-sourcing.md) | depends_on: none
- [x] T-E480-03 [P0] sr-engineer: S1 — insert sw.s1.source (after "The human may answer by number.") and sw.s1.scope (after the reopen sentence) into step 4 of content/skill-spec-workshop.md in place | depends_on: T-E480-01, T-E480-02
- [x] T-E480-04 [P0] sr-engineer: S2 + S3 — append sw.s2.callers and sw.s2.run after step 2's lookup sentence; replace the short form's first sentence with sw.short (content/skill-spec-workshop.md) | depends_on: T-E480-01, T-E480-02
- [x] T-E480-05 [P0] sr-engineer: S5 — insert sw.s5.checkers into step 5 of content/skill-spec-workshop.md directly before its closing accept-all sentence | depends_on: T-E480-01, T-E480-02
- [x] T-E480-06 [P1] sr-engineer: S4 — full suite node scripts/test-lock.mjs -- npm test green; nothing outside E480 allowed files changed; any red outside the four re-pinned readers means change the wording, not the test | depends_on: T-E480-03, T-E480-04, T-E480-05
- [x] T-E481-01 [P0] qa-engineer: S1–S7 tests in test/e481-*.test.mjs (served SOP via switchRole + composed prompts, S6 placement contract, served-text scan, S7 docs located by content) + qa_reports/expected-red_e480-e481-ticket-reviewer.txt (specs/e480-e481-ticket-reviewer.md) | depends_on: none
- [x] T-E481-02 [P0] qa-engineer: S7 re-pins (prompt count + enum) with history comments: test/e178a-integrator-role.test.mjs AC3/AC5, test/e423-spec-workshop.test.mjs AC1, test/e466-prompt.test.mjs S1, test/e392-subagent-templates.test.mjs AC4, test/e453-served-text-v5.test.mjs AC27 | depends_on: none
- [x] T-E481-03 [P0] qa-engineer: S7 re-pins (templates + skill files): test/e434-reviewer-visual.test.mjs AC1 (13 templates), test/skill-frontmatter.test.mjs (15 skill files), test/subagent-templates.test.mjs EXPECTED_ROLES + ROLE_TO_SKILL (+ optional test/e478-* ROLES entry) | depends_on: none
- [x] T-E481-04 [P0] qa-engineer: S7 re-pins (spec-workshop SOP bytes): test/context-budget.test.mjs AC21 cap 1946->2122, test/e428-tracker-mirror.test.mjs BASE[SW_FILE].sha -> c56929550497864bd43d2ba789585e0307dab06405a29bce4ec0b19d2114d2d8, test/e462-stale-comments-wording.test.mjs FROZEN_SW_SOP step 5 | depends_on: none
- [x] T-E481-05 [P0] sr-engineer: S4 + S5 — write content/skill-ticket-reviewer.md byte for byte from the spec Copy | depends_on: T-E481-01
- [x] T-E481-06 [P0] sr-engineer: S1 + S2 — prompts/ticket-reviewer.ts, PROMPT_REGISTRY append after conductor, ticket-reviewer in both tw_switch_role enums (tools/registry.ts:586, :1056), ROLE_SKILL_MAP entry + comment (tools/role.ts, no spec-workshop/integrator string); npm run build | depends_on: T-E481-01, T-E481-02, T-E481-05
- [x] T-E481-07 [P1] sr-engineer: S3 — templates/claude-code-agents/ticket-reviewer.md byte for byte from the spec Copy | depends_on: T-E481-01, T-E481-03
- [x] T-E481-08 [P0] sr-engineer: S6 — insert the four S6 sentences into content/skill-spec-workshop.md step 5 per the placement contract (before the Figma sentence; short form byte-identical) | depends_on: T-E481-01, T-E481-04
- [x] T-E481-09 [P1] sr-engineer: S7 — apply the doc edits table: CLAUDE.md (250 lines, no line moves), README.md, CONTRIBUTING.md, docs/architecture.md, docs/install.md | depends_on: T-E481-01, T-E481-02
- [x] T-E481-10 [P1] sr-engineer: S7 last bullet + whole-cut check — node scripts/test-lock.mjs -- npm test green; no file outside the spec's Allowed files changed; a red outside the 11 reader tests means change the wording, not the test | depends_on: T-E481-05, T-E481-06, T-E481-07, T-E481-08, T-E481-09
