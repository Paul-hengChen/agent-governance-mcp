<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E735-01 [P0] qa-engineer: write the tests of the question line (scenarios S1, S2, S3) in test/e735-event-fields.test.mjs, spec specs/e735-event-fields.md | depends_on: none
- [x] T-E735-02 [P0] qa-engineer: write the test of the list line (S4) in test/e735-event-fields.test.mjs, add the new fields to the whole-line expectations of test/e723-conductor-events.test.mjs (titles unchanged), write the expected-red list | depends_on: T-E735-01
- [x] T-E735-03 [P1] sr-engineer: declare the four question fields and the two list fields in the line types of tools/conductor-events.ts, optional until T-E735-05 writes them; build and commit dist/tools/conductor-events.* | depends_on: T-E735-02
- [x] T-E735-04 [P1] sr-engineer: list in tools/unattended.ts hands the ruling numbers and the waiting checks to its caller, printed text unchanged (S4); build and commit dist/tools/unattended.* | depends_on: T-E735-03
- [x] T-E735-05 [P1] sr-engineer: in tools/conductor.ts, check reads the subject words into the question line and the list line carries rulings and checks (S1, S2, S3, S4), and makes rulings and checks of the list line required in tools/conductor-events.ts (rebuild its dist); build and commit dist/tools/conductor.* | depends_on: T-E735-04
- [x] T-E735-06 [P2] sr-engineer: the question and list rows and notes of docs/bridge-contract.md and the subject rule in Asking and waiting of docs/unattended-mode.md (S5, S6) | depends_on: T-E735-05
- [x] T-E735-07 [P2] sr-engineer: correct the line numbers of the citations in docs/agent-map.md that the change moved, none added or removed (S7) | depends_on: T-E735-06
- [x] T-E736-01 [P0] qa-engineer: write the tests of the stored choices and the row mark (scenarios S1, S2, S3, S5, S6, S7) in test/e736-reply.test.mjs, spec specs/e735-e736-reply-command.md | depends_on: none
- [x] T-E736-02 [P0] qa-engineer: write the tests of the switch and the refusals of a choice (S8, S9, S10, S11, S12) in test/e736-reply.test.mjs | depends_on: T-E736-01
- [x] T-E736-03 [P0] qa-engineer: write the tests of the command line, the paths, the manifest choice and no open integrator (S13, S14, S20, S21), add scenario S22 (mail to the integrator fails after the reply is stored) under Added during build in docs/tickets/E736.md and write its test, all in test/e736-reply.test.mjs | depends_on: T-E736-02
- [x] T-E736-04 [P0] qa-engineer: write the test of the event line (S4) in test/e736-reply-events.test.mjs, add the reply part to the usage line in test/fixtures/e466/harness.mjs (turns one usage test red in each of test/e466-window-state, e488-conductor-target, e490-wave-done-host, e699-answer, e704-conductor-precheck, e726-conductor-start .test.mjs), write qa_reports/expected-red_e736-reply-command.txt | depends_on: T-E736-03
- [x] T-E736-05 [P1] sr-engineer: add the config key conductorAnswers in tools/config.ts (S8); build and commit dist/tools/config.* | depends_on: T-E736-04
- [x] T-E736-06 [P1] sr-engineer: add the reply line type of the event file in tools/conductor-events.ts (S4); build and commit dist/tools/conductor-events.* | depends_on: T-E736-05
- [x] T-E736-07 [P1] sr-engineer: in tools/unattended.ts, the fields outside, mail and by of a stored reply and the cell 出處 of a reply from outside, read in both forms so it moves once (S3); build and commit dist/tools/unattended.* | depends_on: T-E736-06
- [x] T-E736-08 [P1] sr-engineer: in tools/unattended.ts, the rows of the five choices and their refusals, checked and stored under the lock of the reply store (S1-S7, S9-S12, S14, S20, S21); build and commit dist/tools/unattended.* | depends_on: T-E736-07
- [x] T-E736-09 [P1] sr-engineer: in tools/conductor.ts, the command reply with its usage line and argument forms, the switch, the event line and the marked paths (S1-S14, S20-S22); build and commit dist/tools/conductor.* | depends_on: T-E736-08
- [x] T-E736-10 [P2] sr-engineer: docs/bridge-contract.md (answering part, table of types, other places) and docs/config.md (row and part of conductorAnswers) (S15, S16, S17) | depends_on: T-E736-09
- [x] T-E736-11 [P2] sr-engineer: docs/unattended-mode.md (fourth way, rule for the integrator, which command stores a reply, where commands read) and docs/architecture.md source layout (S18, S19) | depends_on: T-E736-10
- [x] T-E736-12 [P2] sr-engineer: docs/agent-map.md, the unattended paragraph, the event-file line and the line numbers of moved citations, none added or removed (S19) | depends_on: T-E736-11
- [x] T-E737-01 [P0] qa-engineer: write the tests of telling the conductor, starting a fresh one and telling nobody (scenarios S1, S2, S3) in test/e737-reply-tells-conductor.test.mjs, spec specs/e735-e737-reply-tells-conductor.md | depends_on: none
- [x] T-E737-02 [P0] qa-engineer: write the tests of the failed cases and of two replies close together (S4, S5) in test/e737-reply-tells-conductor.test.mjs, write qa_reports/expected-red_e735-e737-reply-tells-conductor.txt | depends_on: T-E737-01
- [x] T-E737-03 [P1] sr-engineer: add the conductor-told line type of the event file in tools/conductor-events.ts (S1); build and commit dist/tools/conductor-events.* | depends_on: T-E737-02
- [x] T-E737-04 [P1] sr-engineer: in tools/conductor.ts, at step done for the recorded run's manifest, reply tells the run's conductor window or starts a fresh conductor and records it, under the note of an open (S1-S5); build and commit dist/tools/conductor.* | depends_on: T-E737-03
- [x] T-E737-05 [P2] sr-engineer: add the part "When the script tells you of replies" to The conductor in docs/unattended-mode.md (S6) | depends_on: T-E737-04
- [x] T-E737-06 [P2] sr-engineer: docs/bridge-contract.md (what follows a reply after the last wave, table of types) and the two sentences of docs/config.md on a window you open yourself (S7, S8) | depends_on: T-E737-05
- [x] T-E737-07 [P2] sr-engineer: docs/agent-map.md, the conductor's line, the line on the deny rules and the line numbers of moved citations, none added or removed (S8) | depends_on: T-E737-06
