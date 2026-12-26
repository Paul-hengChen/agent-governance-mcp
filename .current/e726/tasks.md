<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E726-01 [P0] qa-engineer: E726 — new usage line and shared start helpers in test/fixtures/e466/harness.mjs; tests S1, S9 in test/e726-conductor-start.test.mjs | depends_on: none
- [ ] T-E726-02 [P0] qa-engineer: E726 — tests S2, S3, S19 (open --record with a start's note, hand start, second open) in test/e726-conductor-start.test.mjs | depends_on: T-E726-01
- [ ] T-E726-03 [P0] qa-engineer: E726 — tests S4, S5, S10, S20 (run under way, earlier start, window or session that fails) in test/e726-conductor-start.test.mjs | depends_on: T-E726-02
- [ ] T-E726-04 [P0] qa-engineer: E726 — tests S6, S17, S18, S21 (run before, same record, local knowledge files) in test/e726-conductor-start.test.mjs | depends_on: T-E726-03
- [ ] T-E726-05 [P0] qa-engineer: E726 — tests S7, S8, S12, S22 (record checks, fast-forward, machine paths) in test/e726-conductor-start.test.mjs | depends_on: T-E726-04
- [ ] T-E726-06 [P0] qa-engineer: E726 — test S11 in test/e726-conductor-start-events.test.mjs and the expected-red list with the five existing test files | depends_on: T-E726-05
- [ ] T-E726-07 [P0] sr-engineer: E726 — tools/conductor-events.ts: run-started takes window and label, export the path marker; rebuild dist (S11, S12) | depends_on: T-E726-06
- [ ] T-E726-08 [P0] sr-engineer: E726 — tools/conductor.ts: start note and startedBy; open --record takes a start over, sets window fields anew or continues; rebuild dist (S2, S3, S19) | depends_on: T-E726-07
- [ ] T-E726-09 [P0] sr-engineer: E726 — tools/conductor.ts: start command, usage line, path and label forms, marked output, fetch and first table of reasons; rebuild dist (S4, S6, S9, S12, S17, S18, S21) | depends_on: T-E726-08
- [ ] T-E726-10 [P0] sr-engineer: E726 — tools/conductor.ts: fast-forward and the reasons about the record; rebuild dist (S7, S8, S21, S22) | depends_on: T-E726-09
- [ ] T-E726-11 [P0] sr-engineer: E726 — tools/conductor.ts: claim the note, open the window, start the session, handle failed or overtaken start, first event, report; rebuild dist (S1, S5, S10, S11, S20) | depends_on: T-E726-10
- [ ] T-E726-12 [P1] sr-engineer: E726 — docs/bridge-contract.md: Starting a run, Before the first start, and the event-file part (S13, S14) | depends_on: T-E726-11
- [ ] T-E726-13 [P1] sr-engineer: E726 — docs/config.md: the conductor's part (with check reading unattendedAfterMinutes) and the part about windows (S15) | depends_on: T-E726-12
- [ ] T-E726-14 [P1] sr-engineer: E726 — docs/agent-map.md: the conductor's second entry and every moved citation, last build task (S16) | depends_on: T-E726-13
