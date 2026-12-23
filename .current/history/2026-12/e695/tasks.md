<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E695-01 [P0] qa-engineer: S1, S2, S3, S4, S5 as launcher tests in test/e695-launcher.test.mjs, listed in the expected-red file | depends_on: none
- [x] T-E695-02 [P0] qa-engineer: S6, S7, S8, S9, S12, S13 as conductor tests in test/e695-conductor.test.mjs, with a helper in test/fixtures/e466/harness.mjs that writes launch records and worktree tickets | depends_on: none
- [x] T-E695-03 [P0] qa-engineer: S10 as an SOP test in test/e695-sop.test.mjs; launch records in the fixtures of test/e466-wave-done, test/e488-read-location and test/e515-state-fields; the last-wave text in test/e506-integrator-rotation; titles unchanged | depends_on: T-E695-02
- [x] T-E695-04 [P0] sr-engineer: S1, S2, S3, S4, S5 — in tools/lane-launch.ts the exported held-lane function, the launcher's wave choice, held lines and later-wave text, with dist/tools/lane-launch.* | depends_on: T-E695-01
- [x] T-E695-05 [P0] sr-engineer: S6, S7, S8, S9, S12, S13 — in tools/conductor.ts the next wave, the no-wave-can-open line and the refusal of an unreadable launch record, with dist/tools/conductor.* | depends_on: T-E695-02, T-E695-03, T-E695-04
- [x] T-E695-06 [P1] sr-engineer: S10, S11 — the conductor SOP text in content/skill-conductor.md and the architecture map docs/agent-map.md, texts in the spec's Copy / Strings | depends_on: T-E695-03, T-E695-05
