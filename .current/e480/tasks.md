<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E480-01 [P0] qa-engineer: write E480 S1, S2, S3, S5 tests in test/e480-*.test.mjs (composed spec-workshop prompt, placement contract, six numbered steps, served-text scan of the new sentences) + qa_reports/expected-red_e480-spec-workshop-sourcing.txt | depends_on: none
- [x] T-E480-02 [P0] qa-engineer: S4 re-pins with history comments — context-budget AC21 cap 1663→1946, e428 BASE[SW_FILE].sha → 918c33cb…f600, e445 BASE_SOP short-form line → sw.short, e462 FROZEN_SW_SOP step 2/4/5 + short-form lines (specs/e480-spec-workshop-sourcing.md) | depends_on: none
- [x] T-E480-03 [P0] sr-engineer: S1 — insert sw.s1.source (after "The human may answer by number.") and sw.s1.scope (after the reopen sentence) into step 4 of content/skill-spec-workshop.md in place | depends_on: T-E480-01, T-E480-02
- [x] T-E480-04 [P0] sr-engineer: S2 + S3 — append sw.s2.callers and sw.s2.run after step 2's lookup sentence; replace the short form's first sentence with sw.short (content/skill-spec-workshop.md) | depends_on: T-E480-01, T-E480-02
- [x] T-E480-05 [P0] sr-engineer: S5 — insert sw.s5.checkers into step 5 of content/skill-spec-workshop.md directly before its closing accept-all sentence | depends_on: T-E480-01, T-E480-02
- [x] T-E480-06 [P1] sr-engineer: S4 — full suite node scripts/test-lock.mjs -- npm test green; nothing outside E480 allowed files changed; any red outside the four re-pinned readers means change the wording, not the test | depends_on: T-E480-03, T-E480-04, T-E480-05
