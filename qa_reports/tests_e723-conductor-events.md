# Test report — e723-conductor-events

Test-file placement: the dispatch brief names both test files and pre-authorizes their creation.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e723-conductor-events.test.mjs` | S1: without conductorEvents true no command writes, creates or renames an event file, and every command prints and exits as before |
| S2 | `test/e723-conductor-events.test.mjs` | S2: a run that begins moves the earlier event file to the one kept name and starts a new file with run-started and integrator-opened |
| S3 | `test/e723-conductor-events.test.mjs` | S3: every check writes a sign of life, and a question's whole text is written once, however often check prints it |
| S4 | `test/e723-conductor-events.test.mjs` | S4: a mail whose subject holds timed is a question with a deadline of its time plus unattendedAfterMinutes, and every other question is the human's only |
| S5 | `test/e723-conductor-events.test.mjs` | S5: the waves of a run, its hand-over and its end are written in the order they happen, and a run that ends while lanes wait is the human's |
| S6 | `test/e723-conductor-events.test.mjs` | S6: each thing that goes wrong is one problem line that holds the line the command printed |
| S7 | `test/e723-conductor-events.test.mjs` | S7: a refused state, open, close, wake, wave-done or check is one problem line, and precheck and the unattended commands write none |
| S8 | `test/e723-conductor-events.test.mjs` | S8: the whole list that the script printed is one line, the human's when something waits and progress when nothing does |
| S9 | `test/e723-conductor-events.test.mjs` | S9: every text has the primary checkout's path as <primary> and the home directory as ~ |
| S10 | `test/e723-conductor-events.test.mjs` | S10: an event that cannot be written is a stderr line and changes no command's output, exit code or effect |
| S11 | `test/e723-events-concurrency.test.mjs` | S11: commands that write at the same moment never tear a line and never repeat a seq |
| S16 | `test/e723-conductor-events.test.mjs` | S16: only an open --record that begins a run starts a new event file; a second one of the same run, and open --manifest, go on in the same file |

No test, the judge runs the ticket's command: S12, S13, S14 and S15 (documents). S15 needs the committed change.

The ticket's `Verification:` lines already name these files and titles, so the ticket file is unchanged.

## Open Interface Details

Nothing was left open: the file's fields, their types and order come from *Data Structures* and *Interface Contracts* of
the architecture spec. What the tests take from there and not from a scenario's wording:

- Every line is compared as a whole object, so a missing field, a `null` in place of an absent field and an extra field all
  fail.
- S1 also runs the same commands with the key `true` and expects the file there. Without that part the test would pass
  before anything is built. It also leaves both files of an earlier run in place while the key is `false`.
- S3: the indentation and the inner empty line of a question stay; a mail without `seq:` is named by its place in the
  mailbox, as the printed line names it; a `check` whose window question times out is a sign of life too.
- S4: `untimed` is not the word `timed`; a timed question whose `time:` cannot be read keeps its kind and has no `deadline`.
- S6: `alive` stands before `integrator-gone` and names the step that `check` read.
- S7: a stderr line that is no refusal stays out of the `refused` text; a refused `open --record` renames nothing.
- S9: the home directory is above the checkout and is reached through a link, so the order of the two marks and both
  spellings count; a folder whose name only starts with the checkout's name is not the checkout.
- S11: `seq` follows the order of the lines, and no lock file is left.

## Red Reasons

All twelve are red because no command writes an event file yet.

- S1: with the key `true` the file is missing; the part about the other values already passes.
- S2: the earlier file is not renamed.
- S3, S4, S5, S6, S8, S9: no event file is there after the first command that should write one.
- S7: no event file is there after the first `check`; the part about the silent commands already passes.
- S10: no command prints a line that starts with `conductor: event not written — `.
- S11: the git directory of the test's repository holds no event file after the 60 checks.
- S16: the file still holds the lines of the earlier run.

## How the tests were checked

The tests were run against a throwaway scratch copy outside the repository with a minimal stand-in for the feature: all
twelve were green, so they can be met together as written. The stand-in was then broken in ten ways, one at a time, and the
expected test turned red each time: no lock (S11), home directory marked before the checkout (S9), a folder with the same
beginning marked as the checkout (S9), a question written at every check (S3), every `open --record` begins a run (S16),
another record does not begin one (S16), a finished run goes on (S16), other stderr lines kept in a refusal (S6, S7, S8,
S16), any truthy value switches the file on (S1), refused unattended commands write a line (S7). The copy was deleted; none
of it is handed over.

Full suite on the committed tests with a clean tree: 5447 tests, 5435 passed, 12 failed; the 12 are exactly the entries of
`qa_reports/expected-red_e723-conductor-events.txt`. The build has no error and no `dist/` file changed.

## CI Runnability

Headless. S1 to S10 and S16 use the stand-in windows of `test/fixtures/e466/harness.mjs`; no test opens a real window. The
repositories are temporary folders, removed after the run. S11 starts real processes of `scripts/conductor.mjs check` in a
repository of its own under the temporary directory; they get no `GIT_*` variable, and the test checks that each of them
read that repository's mailbox path, so none reads or writes the conductor files of the checkout it runs in.
