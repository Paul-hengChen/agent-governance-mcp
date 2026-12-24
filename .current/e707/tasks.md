<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E707-01 [P0] qa-engineer: write test/e707-stage-prompts-in-project-file.test.mjs for S1 and S2 (spec Design / Tests, exact lines in Copy / Strings), list the red tests in qa_reports/expected-red_e707-stage-prompts-in-project-file.txt, and fill in the ticket's Verification lines of S1 and S2 | depends_on: none
- [ ] T-E707-02 [P0] sr-engineer: add the three lines stage.plan, stage.run, stage.small (spec Copy / Strings, byte for byte) to templates/agent-adapters/claude.md and to the agc block of CLAUDE.md, directly after the constitution line; S1 and S2 green, the S3 command exits 0 | depends_on: T-E707-01
