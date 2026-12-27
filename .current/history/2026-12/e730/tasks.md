<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E730-01 [P0] qa-engineer (ticket E730, S1 test and S2): remove the agc-design-extract entry from the path list of AC16 in test/e178a-integrator-role.test.mjs (title unchanged, no new test); delete test/fixtures/e611/design-extract-body.txt and test/fixtures/e613/research-body.txt (remove the file, then git add its path); list AC16 in qa_reports/expected-red_e730-skills-cleanup.txt | depends_on: none
- [x] T-E730-02 [P0] sr-engineer (ticket E730, S1 and S3): delete .claude/skills/agc-design-extract/SKILL.md (remove the file, then git add its path; no git rm); cp docs/discussions/2026-12-27-project-skills-cleanup/agc-research.md over .claude/skills/agc-research/SKILL.md | depends_on: T-E730-01
- [x] T-E730-03 [P2] sr-engineer (ticket E730, S4-S8): correct the five sentences (one stands in two places) in the code-reviewer, sr-engineer, pm and qa-engineer role guides under .claude/skills/, replacing only the words the ticket's table names | depends_on: T-E730-01
