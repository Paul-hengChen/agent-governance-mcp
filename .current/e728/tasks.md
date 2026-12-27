<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E728-01 [P0] qa-engineer: tests of the choice, the switch, the launcher's refusal and the host-check paths (S1–S6, S9, S18, S19) in test/e728-window-choice.test.mjs | depends_on: none
- [x] T-E728-02 [P0] qa-engineer: tests of the host drivers, the conductor's reasons and fixes, and a window of the other kind (S7, S8, S12) in test/e728-window-drivers.test.mjs | depends_on: none
- [x] T-E728-03 [P0] qa-engineer: shared stand-ins take the four facts with the old member kept; the tests that go through them follow (test/fixtures/e443b/harness.mjs, test/fixtures/e466/harness.mjs, e443b-window, e443b-scheduling, e550, e552) | depends_on: none
- [x] T-E728-04 [P0] qa-engineer: the other stand-ins and pinned sentences with the old member kept (e466-rotation, e493, e577, e704, e714); the retitled S17 test of e714 (S10, S11) | depends_on: T-E728-03
- [x] T-E728-05 [P0] sr-engineer: tools/lane-launch.ts (+ dist) — the launcher chooses the kind of window, refuses with its reason, reads Linux's managed settings file and holds the chosen driver | depends_on: T-E728-01, T-E728-02, T-E728-04
- [x] T-E728-06 [P0] sr-engineer: tools/conductor.ts (+ dist) — the conductor holds the driver of the choice and adds each reason's fix | depends_on: T-E728-05
- [x] T-E728-07 [P1] sr-engineer: content/server-introduction.md, README.md, docs/config.md (S10, S13, S14) | depends_on: T-E728-06
- [x] T-E728-08 [P1] sr-engineer: docs/bridge-contract.md and the S17 verification line of docs/tickets/E714.md (S11, S15) | depends_on: T-E728-07
- [x] T-E728-09 [P1] sr-engineer: docs/agent-map.md line citations, last build task; the S17 command runs after commit | depends_on: T-E728-08
- [x] T-E728-10 [P1] qa-engineer: remove the old iTerm2-installed member from the stand-ins, after the build, reached by sr-engineer's return (counts toward sr_return cap) | depends_on: T-E728-09
