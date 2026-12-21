<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E629-01 [P0] qa-engineer: S1–S4 command-verified, no new test; record qa_reports/no-new-test_e629-agent-map-citations.txt with the four ticket commands and expected-red set (S1, S2, S3 red; S4 green) | depends_on: none
- [x] T-E629-02 [P0] sr-engineer: re-point every drifted citation in docs/agent-map.md per spec Edit scope 1–2 (base e82d03c0 text -> current line), delete the R15 release-spec Rulings index line, run npm run agent-map; S1–S4 exit 0, no dist/ diff | depends_on: T-E629-01
