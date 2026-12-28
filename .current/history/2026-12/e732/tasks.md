<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E732-01 [P0] qa-engineer: E732 re-pin the workflow tests (S1, S2) in test/e405-release-workflow.test.mjs and the tracked skill paths (S13) in test/e178a-integrator-role.test.mjs; keep the titles AC-W3 and AC16 | depends_on: none
- [x] T-E732-02 [P0] qa-engineer: E732 tests of prepare --no-push (S3, S4, S5, S6, S14) in a new test/e732-*.test.mjs | depends_on: none
- [x] T-E732-03 [P0] qa-engineer: E732 tests of check-entry.mjs (S7, S8, S9, S10, S15, S16, S17) in a new test/e732-*.test.mjs | depends_on: none
- [x] T-E732-04 [P1] sr-engineer: E732 release.mjs takes --no-push for prepare | depends_on: T-E732-02
- [x] T-E732-05 [P1] sr-engineer: E732 the dry run of .github/workflows/release.yml rehearses the release | depends_on: T-E732-01, T-E732-04
- [x] T-E732-06 [P1] sr-engineer: E732 new script .claude/skills/agc-release-engineer/scripts/check-entry.mjs | depends_on: T-E732-03
- [x] T-E732-07 [P2] sr-engineer: E732 copy SKILL.md, references/manual-fallback.md and references/release-cd.md of the release skill from the record's folder with cp | depends_on: T-E732-01
- [x] T-E732-08 [P2] sr-engineer: E732 copy references/preparing-a-release.md and references/release-gate-spec.md with cp and add the section Releasing to CLAUDE.md | depends_on: T-E732-07
