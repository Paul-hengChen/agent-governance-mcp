<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E723-01 [P0] qa-engineer: tests for the switch, the start of a run and a second open of the same run (ticket S1, S2, S16) in test/e723-conductor-events.test.mjs | depends_on: none
- [ ] T-E723-02 [P0] qa-engineer: tests for check, questions, the list and the machine paths (ticket S3, S4, S8, S9) in test/e723-conductor-events.test.mjs | depends_on: T-E723-01
- [ ] T-E723-03 [P0] qa-engineer: tests for the waves of a run, problem lines, refusals and a line that cannot be written (ticket S5, S6, S7, S10) in test/e723-conductor-events.test.mjs | depends_on: T-E723-02
- [ ] T-E723-04 [P0] qa-engineer: test for writers at the same moment in test/e723-events-concurrency.test.mjs, in a repository it makes in a temporary directory, never this machine's .git/agc-conductor*; write the expected-red list (ticket S11) | depends_on: T-E723-03
- [ ] T-E723-05 [P0] sr-engineer: parse the conductorEvents key in tools/config.ts, only true counts, with its dist output (ticket S1) | depends_on: T-E723-04
- [ ] T-E723-06 [P0] sr-engineer: new tools/conductor-events.ts with dist output: the switch, the two files, one whole numbered line under a lock, the path marks, the not-written line (ticket S1, S9, S10, S11) | depends_on: T-E723-05
- [ ] T-E723-07 [P0] sr-engineer: in tools/conductor.ts with dist output, the lines of a run: its start, the integrator, a closed wave, the fresh conductor, the reminder, its end (ticket S2, S5, S16) | depends_on: T-E723-06
- [ ] T-E723-08 [P0] sr-engineer: in tools/conductor.ts with dist output, the lines of check, questions, the list, problems and refusals (ticket S3, S4, S6, S7, S8) | depends_on: T-E723-07
- [ ] T-E723-09 [P1] sr-engineer: new docs/bridge-contract.md, its part about the event file (ticket S13) | depends_on: T-E723-08
- [ ] T-E723-10 [P1] sr-engineer: docs/config.md: the conductorEvents row and part, the conductor part's new heading and its three links, all below line 22 (ticket S12) | depends_on: T-E723-09
- [ ] T-E723-11 [P1] sr-engineer: the tracker sentence in docs/ticket-format.md, the source layout line in docs/architecture.md and the link in README.md (ticket S14) | depends_on: T-E723-09
- [ ] T-E723-12 [P1] sr-engineer: docs/agent-map.md: the event file in Artifact genealogy and every line citation the change moved, last build task (ticket S15) | depends_on: T-E723-10, T-E723-11
