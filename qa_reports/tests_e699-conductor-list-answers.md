# Tests: e699-conductor-list-answers

Placement: the dispatch brief names the five new files (creation authorized); shared helpers are in `test/fixtures/e466/harness.mjs`.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e699-list.test.mjs` | E699-S1: list prints every unanswered ruling with its number, date and parts, the ones without a check first, and a simulated acceptance with its result, basis and output files |
| S2 | `test/e699-list.test.mjs` | E699-S2: a ruling that a human row ratified or overturned leaves the list on every run, and the unanswered one stays |
| S3 | `test/e699-list.test.mjs` | E699-S3: list reads the manifest in the primary checkout's working tree, whatever branch is checked out and wherever it runs |
| S4 | `test/e699-waiting.test.mjs` | E699-S4: the second section shows open questions, lanes that wait for their cut approval, the device-or-person scenarios nobody covered, and the questions an integrator left to the human |
| S5 | `test/e699-list.test.mjs` | E699-S5: the third section shows each item under 待人類決定 of the manifest's hand-over section |
| S6 | `test/e699-list.test.mjs` | E699-S6: cap counts the agent rulings since the last human answer and exits 1 from ten on, list warns, and both exit 2 without a manifest they can read |
| S7 | `test/e699-answer.test.mjs` | E699-S7: --ratify covers only the rulings that the last list without --ticket printed and that nobody answered since |
| S8 | `test/e699-answer.test.mjs` | E699-S8: answer stores each kind of reply word for word, tells the open integrator without carrying the reply, and refuses what it cannot record |
| S9 | `test/e699-answer.test.mjs` | E699-S9: without an open integrator answer and list say how to open one, with the wave the run opened last, or name wave-done at step wave-closed |
| S10 | `test/e699-take-answers.test.mjs` | E699-S10: take-answers appends each stored reply once as a human row with its number as source, and changes nothing else in the manifest |
| S11 | `test/e699-state-open.test.mjs` | E699-S11: open warns with the reason when unattendedAfterMinutes is set and no pull request merges by itself, and still opens the window |
| S12 | `test/e699-state-open.test.mjs` | E699-S12: state prints unattendedAfterMinutes from the primary checkout's config when it is set, and only its own line without the key |
| S13 | `test/e699-waiting.test.mjs` | E699-S13: list --ticket prints the question, then every ruling, simulated acceptance and reply on the ticket in order with its number and whole content |
| S14 | `test/e699-list.test.mjs` | E699-S14: an agent row that lacks a part keeps its number, is listed with its whole content and counts for cap |
| S15 | `test/e699-waiting.test.mjs` | E699-S15: an overturn after an acceptance opens the check again, and a later simulated acceptance that stands keeps it covered |

## Open Interface Details

- The six qa-engineer lines under `## Decisions made during the work` in `docs/tickets/E699.md`.
- `answer` prints the `recorded as reply` line first, then the line on the integrator; at `wave-closed` and with no open integrator nothing is mailed.
- `list --ticket` for a topic with no lane begins `<topic>（—）：—`.
- A usage error prints the usage line alone, exit 2.
- The appended row is written `| <date> | 人類 | <content> | reply #<n> |`, one space around each cell.
- S9 also covers no recorded run (highest launched wave, else 1) and a window check that throws; S8 a broken store line; S4 an unreadable launch record. The spec decides all of them.

## Red Reasons

- S1, S2, S3, S5, S6, S14, S4, S13, S15, S7, S8, S9, S10: `list`, `cap`, `answer` and `take-answers` do not exist; the conductor prints the usage line and exits 2.
- S11: `open` prints no warning. S12: `state` prints no `unattendedAfterMinutes` line.
- E490 S3, E488 S3 and S3 of `test/e466-window-state.test.mjs`: they look for `USAGE` of the shared harness in the conductor's output, and the harness holds the new line. In a scratch copy whose built conductor has only the new usage line, all 16 tests of these three files pass.

## Notes

- Only the first failing assertion of each new test has run. The fixtures were checked separately: the manifests validate, the ticket files parse without a problem, and the runs reach `done` at wave 3 and `wave-closed` at wave 1.
- `npm test` was not run in full here; every user of the shared harness was.
- All tests run without a person.
