<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E620-01 [P0] qa-engineer: write S1–S7 of docs/tickets/E620.md as automated tests in a new test/e620-integrator-post-split.test.mjs (S3 composes the integrator prompt and reads the code-reviewer and qa-engineer cores); red before the build | depends_on: none
- [x] T-E620-02 [P0] qa-engineer: Stage 0 pins — delete test/e288-integrator-stage0.test.mjs; drop AC-E328-1/2 Stage 0 pins and re-pin the 5c-5 head (change 9) in e329; drop the three Stage 0 PM rows in e410; re-pin STAGE2_PREFIX to change 4's Stage 2 sentence in e423 and e443a | depends_on: T-E620-01
- [x] T-E620-03 [P0] qa-engineer: re-pin e285 ("(stages 1–3)", change 10), e486 (change 9), e178a (changes 3 and 13), e292 (change 3), e286 (change 13) | depends_on: T-E620-02
- [x] T-E620-04 [P0] qa-engineer: re-pin e447 (change 3), e416 (change 7), e549 with S3a (change 8), e482 STEP4_RULES and e499 INT_STEP4 (change 14); write qa_reports/expected-red_e620-integrator-post-split.txt | depends_on: T-E620-03
- [x] T-E620-05 [P0] sr-engineer: ticket changes 1–14 in content/skill-integrator.md, every site located by quoted text (spec Edit sites table) | depends_on: T-E620-04
- [x] T-E620-06 [P1] sr-engineer: change 15 in docs/lane-protocol.md (S8 command exits 0); CHANGELOG [Unreleased] entry; re-cite docs/agent-map.md integrator citations, npm run agent-map, npm run check:agent-map exit 0; npm run build; full suite green with no test edit (S9) | depends_on: T-E620-05
