<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E717-01 [P0] qa-engineer: apply E717-tests.diff once with patch, commit test/e717-adapter-guide-path.test.mjs (S12), and write qa_reports/expected-red_e717-user-guides.txt with its one test; the test report maps S1–S11 and S13–S23 to their commands | depends_on: none
- [x] T-E717-02 [P0] sr-engineer: apply E717.diff whole and once with patch; check and commit docs/install.md, docs/http-mode.md, docs/arming.md, CHANGELOG.md and templates/agent-adapters/claude.md; correct the eject table's sentence on the kept exclude rules and record it in the ticket file (spec Design, Two corrections); the commands of S1–S11 exit 0 and the S12 test passes | depends_on: T-E717-01
- [x] T-E717-03 [P0] sr-engineer: check and commit docs/config.md, docs/lane-protocol.md and docs/agent-map.md, already patched with T-E717-02; bring the map's line numbers up to date, the one the checker cannot parse included (spec Design, Two corrections); the commands of S13–S22 exit 0 | depends_on: T-E717-02
- [x] T-E717-04 [P0] sr-engineer: delete the folder docs/discussions/2026-12-25-doc-check-and-readme-highlights/ (13 files, outside the task size by R13) as the last build commit, keep the record beside it; the command of S23 exits 0 | depends_on: T-E717-03
