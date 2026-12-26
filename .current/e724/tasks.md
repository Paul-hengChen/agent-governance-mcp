<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E724-01 [P0] qa-engineer: write test/e724-agc-conductor.test.mjs for E724 S1, S2, S3, S6 with the exact titles of the ticket's verification lines, and list the red ones in qa_reports/expected-red_e724-agc-conductor.txt (~150 lines, spec specs/e724-agc-conductor.md) | depends_on: none
- [ ] T-E724-02 [P0] sr-engineer: bin/agc-init.mjs: add the `conductor` subcommand (dynamic import of dist/tools/conductor.js) and a STR_USAGE_CONDUCTOR constant printed after the eject entry, all below line 3815 (S1, S2, S3, S5, S6; ~30 lines) | depends_on: T-E724-01
- [ ] T-E724-03 [P1] sr-engineer: docs/install.md: add the part about `agc conductor` below the SessionStart hook part, lines 1 to 389 unchanged; name docs/bridge-contract.md as a plain path, do not create it (S4, S5; ~12 lines) | depends_on: T-E724-02
