<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E700-01 [P0] qa-engineer: write test/e700-sop.test.mjs for the SOP and constitution scenarios S1, S10, S13, S18, S23, S24, S25, S26, S27, S30 | depends_on: none
- [x] T-E700-02 [P0] qa-engineer: re-baseline the literals in test/e425, e447, e474, e552-rules-text and the three caps in test/context-budget.test.mjs to the spec's exact texts | depends_on: none
- [x] T-E700-03 [P0] qa-engineer: capture the five composed goldens in test/fixtures/compose-golden/** from a trial copy with the spec's const-08 text (S13) | depends_on: none
- [x] T-E700-04 [P0] sr-engineer: content/skill-integrator.md, the spec's exact texts (S1, S10, S18, S23, S24, S25, S26, S30) | depends_on: T-E700-01, T-E700-02
- [x] T-E700-05 [P0] sr-engineer: content/skill-conductor.md, the spec's exact texts (S27, S30) | depends_on: T-E700-01
- [x] T-E700-06 [P0] sr-engineer: content/const-08-chain-31-mid.md, the spec's exact texts (S13) | depends_on: T-E700-01, T-E700-02, T-E700-03
- [x] T-E700-07 [P0] sr-engineer: docs/unattended-mode.md, When the mode is on, the three additions to An agent ruling, and The integrator from Asking and waiting to After close (S2, S3, S4, S5, S28) | depends_on: none
- [x] T-E700-08 [P0] sr-engineer: docs/unattended-mode.md, The integrator from Committing a ruling to With local knowledge files (S19, S20) | depends_on: T-E700-07
- [x] T-E700-09 [P0] sr-engineer: docs/unattended-mode.md, The integrator from Questions left to the human to A new session (S6, S7, S8, S9, S11, S21, S22, S29) | depends_on: T-E700-08
- [x] T-E700-10 [P0] sr-engineer: docs/unattended-mode.md, The conductor and What the human should know (S16, S29, S32) | depends_on: T-E700-09
- [x] T-E700-11 [P0] sr-engineer: docs/lane-protocol.md and docs/lane-protocol-addendum.md (S12) | depends_on: none
- [x] T-E700-12 [P0] sr-engineer: docs/config.md, the unattendedAfterMinutes entry and the bullet on dependencies under merged (S14) | depends_on: none
- [x] T-E700-13 [P0] sr-engineer: docs/agent-map.md with every moved citation re-pointed, and the layout line in CLAUDE.md, done last (S15, S31) | depends_on: T-E700-04, T-E700-05, T-E700-06, T-E700-10, T-E700-11, T-E700-12
