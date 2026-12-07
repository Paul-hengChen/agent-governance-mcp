<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E520-01 [P0] qa-engineer: delete the README assertions of R13/R17 in test/subagent-templates.test.mjs, test/e433-test-first-rules.test.mjs, test/e434-reviewer-visual.test.mjs, test/e481-ticket-reviewer.test.mjs (spec constraint 1), drop README from their titles, update docs/tickets/E481.md:133 to the renamed e481 S7 title (R18), write qa_reports/expected-red_e520-readme.txt stating "no expected red"; suite green (S6, S7, S8) | depends_on: none
- [x] T-E520-02 [P0] sr-engineer: README.md part 1 — replace the old top (status line, intro, comparison, history sentences, old How it works) with the opening (first 30 lines), the idea-to-merge flow diagram, the five key points (R20 + R7) and the server-enforcement section (spec constraints 3, 4; S1, S2) | depends_on: T-E520-01
- [x] T-E520-03 [P0] sr-engineer: README.md part 2 — replace the rest with the where-it-runs table (R11), install and setup (install line keeps #v5.0.0, one token-budget line linking docs/install.md, no hook blocks, no SessionStart), roles and models, Limits (R12) and links (spec constraints 3, 4; S1, S2, S3, S4) | depends_on: T-E520-02
- [x] T-E520-04 [P0] sr-engineer: move the PostToolUse section word for word to the end of docs/install.md after a --- line, heading raised to ## (R14, R22); git rm research/agent-governance-mcp-introduction-zh.md (R8); run S2-S6 commands, node scripts/check-scenario-tests.mjs --run and the full suite green (S4, S5, S7) | depends_on: T-E520-03
- [x] T-E520-05 [P0] sr-engineer: README.md only — delete the doc-writer/release-engineer sentence after the build chain and their roles-table row (human ruling 2026-12-07, spec Amendment 1); nothing else; S2-S8 rerun green | depends_on: T-E520-04 (note: APPROVED; evidence review_reports/review_T-E520-05.md @ a40f296b)
