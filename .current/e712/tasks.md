<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E712-01 [P0] qa-engineer: apply the tests patch whole (spec Design, The ready patches), then check and commit test/release-staging.test.mjs and test/e394-release-script.test.mjs (S11, S12); write qa_reports/expected-red_e712-contributor-docs.txt from a run | depends_on: none
- [ ] T-E712-02 [P0] qa-engineer: check and commit the five copies of the skill texts under test/fixtures/ (e603, e607, e609, e611, e613), already patched with T-E712-01 (S7, S8, S10) | depends_on: T-E712-01
- [ ] T-E712-03 [P0] sr-engineer: apply the build patch whole (spec Design, The ready patches), then check and commit CLAUDE.md and CONTRIBUTING.md; the commands of S1, S2, S3 and S4 exit 0 | depends_on: T-E712-02
- [ ] T-E712-04 [P0] sr-engineer: check and commit SKILL.md, references/release-cd.md and scripts/release.mjs of .claude/skills/agc-release-engineer/, already patched with T-E712-03; the commands of S5 and S6 exit 0 and the test of S11 is green | depends_on: T-E712-03
- [ ] T-E712-05 [P0] sr-engineer: check and commit the SKILL.md of agc-architect, agc-design-extract, agc-pm, agc-research and agc-sr-engineer under .claude/skills/, already patched with T-E712-03; the commands of S7, S8 and S10 exit 0 | depends_on: T-E712-04
- [ ] T-E712-06 [P0] sr-engineer: delete the five files of multi-agent-scripts/ and pnpm-lock.yaml by hand and commit (R13: outside the task size limit, checked by command); the command of S9 exits 0 and the test of S12 is green | depends_on: T-E712-05
