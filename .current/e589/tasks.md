<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E589-01 [P1] qa-engineer: E589 S1, S2 are command verifications — record "no new test" and the scenario list (S1, S2 with their ticket verification commands), and write qa_reports/expected-red_e589-map-resume-relaunch.txt stating there is no expected red | depends_on: none
- [ ] T-E589-02 [P1] sr-engineer: edit only docs/agent-map.md line 216 — add the send-back-after-final-report --relaunch case to the Resume: clause citing content/skill-integrator.md:165 and replace "either request" to cover all three cases; map stays 263 lines, npm run check:agent-map exits 0 (E589 S1, S2) | depends_on: T-E589-01
