# Test report: e735-e737-reply-tells-conductor

Test-file placement: the dispatch brief names the new file and pre-authorizes it. No other test file changed: no test under `test/e736-*` records a run at step `done`.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e737-reply-tells-conductor.test.mjs` | S1: after the last wave a stored reply types one fixed line into the run's conductor window, with nothing of the reply in it |
| S2 | `test/e737-reply-tells-conductor.test.mjs` | S2: with no conductor window that exists, a stored reply starts one conductor with the fixed line and records its window |
| S3 | `test/e737-reply-tells-conductor.test.mjs` | S3: reply tells a conductor only for the recorded run's manifest at step done, and answer never does |
| S4 | `test/e737-reply-tells-conductor.test.mjs` | S4: when no conductor can be told the reply stays stored, reply exits 0, and one problem line says that a person has to open a conductor |
| S5 | `test/e737-reply-tells-conductor.test.mjs` | S5: while one reply starts a conductor a second reply starts none, and a start that was stopped half-way stops counting after five minutes |
| S6 | none: `command` scenario, the judge runs the command of the ticket | — |
| S7 | none: `command` scenario, the judge runs the command of the ticket | — |
| S8 | none: `command` scenario, the judge runs the command of the ticket | — |
| S9 | `test/e737-reply-tells-conductor.test.mjs` | S9: when the note or the state file cannot be written the reply stays stored with exit 0, and one line without a path of the machine says why |
| S10 | `test/e737-reply-tells-conductor.test.mjs` | S10: a reply whose start outlived its note removes only its own note, never that of the reply that took over |

The `Verification:` lines of the ticket carry these titles already.

The parts of the tests that need the new behaviour have never run green, because nothing builds it yet. The fixtures were checked with commands that exist, in temporary repositories: the hand-over with the config of the tests, a `start` whose session is held back, never becomes ready or takes no text, a window driver that opens no window, a manifest named with `//`, and a state file that cannot be written.

Cases beyond the wording of a scenario, each decided by the Context of the ticket or by the blueprint, and held in the test of its scenario:

- S1: the state file also names an integrator's window and an earlier conductor's window that still exist; neither gets text.
- S2: another run is, one at a time, another record, another manifest, another target, a step other than `done` (with and without a manifest), and no state file. The same run that opened an integrator and is done again (another wave and another report floor) gets the window and keeps its new fields.
- S3: also step `integrator-open` with the integrator's window gone; and, as the counterpart, the recorded run's manifest at step `done`, which is told.
- S4: the question whether the window exists also fails with a timeout; the driver that opens no window both throws and gives no window. The paths stand in the driver's own text, whose second line is not printed.
- S5: two replies where the first has looked for the conductor's window before the second starts one: with the second start ended, the first types its line into the new window; with it under way, the first prints that a conductor is being opened. A note that does not parse, holds no readable time or lies more than five minutes ahead does not count.
- S10: also with a first session that never comes up.

## Open Interface Details

None decided here: the ticket and the blueprint give every name, form and order.

## Red Reasons

- `test/e737-reply-tells-conductor.test.mjs` | S1: after the last wave a stored reply types one fixed line into the run's conductor window, with nothing of the reply in it: at step done reply still prints the line of answer; no line is typed into the conductor's window
- `test/e737-reply-tells-conductor.test.mjs` | S2: with no conductor window that exists, a stored reply starts one conductor with the fixed line and records its window: at step done reply still prints the line of answer; no conductor is started
- `test/e737-reply-tells-conductor.test.mjs` | S3: reply tells a conductor only for the recorded run's manifest at step done, and answer never does: only its last case is red: the recorded run's manifest at step done, where nobody is told yet; every case where nobody may be told passes already
- `test/e737-reply-tells-conductor.test.mjs` | S4: when no conductor can be told the reply stays stored, reply exits 0, and one problem line says that a person has to open a conductor: at step done reply still prints the line of answer and tries to tell nobody, so no failure is reported
- `test/e737-reply-tells-conductor.test.mjs` | S5: while one reply starts a conductor a second reply starts none, and a start that was stopped half-way stops counting after five minutes: reply starts no conductor, so it ends before a session is started
- `test/e737-reply-tells-conductor.test.mjs` | S9: when the note or the state file cannot be written the reply stays stored with exit 0, and one line without a path of the machine says why: reply writes no note and no state file yet, so no failure is reported
- `test/e737-reply-tells-conductor.test.mjs` | S10: a reply whose start outlived its note removes only its own note, never that of the reply that took over: reply starts no conductor, so it ends before a session is started
