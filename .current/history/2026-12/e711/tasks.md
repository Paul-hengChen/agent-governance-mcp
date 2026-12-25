<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E711-01 [P0] qa-engineer: apply E711-tests.diff once (S1–S7; test/agc-adapters.test.mjs, test/e444-claude-local-adapter.test.mjs, new test/lane-override-copy.test.mjs), write qa_reports/expected-red_e711-lane-override-copy.txt from a run (S4 and S5 are green before the change and not on it), and fill in the ticket's Verification lines | depends_on: none
- [x] T-E711-02 [P0] sr-engineer: apply E711.diff once to bin/agc-init.mjs: a new lane gets the override files and exemptions.json (S1–S6), and three messages are corrected (S7); every test on the expected-red list turns green | depends_on: T-E711-01
