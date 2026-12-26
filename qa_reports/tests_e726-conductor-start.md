# Test report — e726-conductor-start

Test-file placement: the dispatch brief names both new test files and the fixture `test/fixtures/e466/harness.mjs`, and
pre-authorizes them.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e726-conductor-start.test.mjs` | S1: start opens one conductor window as the hand-over does, gives it the record's path as its first message and reports the window once the session is up |
| S2 | `test/e726-conductor-start.test.mjs` | S2: open --record of the started record takes the start's window and label, removes the note, and the first hand-over closes that window by script |
| S3 | `test/e726-conductor-start.test.mjs` | S3: a run that a person starts takes over no conductor window of the run before it and none of a start whose window is gone, so its first hand-over reminds the person to close their own window |
| S4 | `test/e726-conductor-start.test.mjs` | S4: start is refused at every step of a run that has not ended, and then touches neither a window nor the checkout |
| S5 | `test/e726-conductor-start.test.mjs` | S5: a second start is refused while the first one's conductor window exists and no run has opened, and two starts at the same moment open one window |
| S6 | `test/e726-conductor-start.test.mjs` | S6: start fetches, then refuses while the manifest of the run before is not closed on that run's target branch, and passes once it is closed there, is gone, or its branch is gone from origin |
| S7 | `test/e726-conductor-start.test.mjs` | S7: start is refused for a record without a wave table, without a row decided by human, with every ticket done or with a ticket that has no file, and precheck reads none of this |
| S8 | `test/e726-conductor-start.test.mjs` | S8: on the target branch start fast-forwards the checkout before it looks for the record, refuses when git cannot fast-forward, and moves nothing on another branch |
| S9 | `test/e726-conductor-start.test.mjs` | S9: start takes only a path of letters, digits, dot, underscore, hyphen and slash and a label of that kind, and answers anything else with one line and exit 2 before it does anything |
| S10 | `test/e726-conductor-start.test.mjs` | S10: a start whose session does not come up, or that a run overtook while it waited, closes its window and reports not ready, and leaves no note behind |
| S11 | `test/e726-conductor-start-events.test.mjs` | S11: a start that passed begins the run's event file with who started which record, and the conductor's open adds to it without starting it again |
| S12 | `test/e726-conductor-start.test.mjs` | S12: every line start prints has the primary checkout's path as <primary> and the home directory as ~ |
| S17 | `test/e726-conductor-start.test.mjs` | S17: a closed manifest does not let a start pass while a lane of that run keeps its worktree with a stopped ticket, whether unattended mode is on or not |
| S18 | `test/e726-conductor-start.test.mjs` | S18: start refuses the record of the recorded run that has ended, which the conductor it opens would not open again |
| S19 | `test/e726-conductor-start.test.mjs` | S19: an open --record of the recorded run's own record, while that run has not ended, continues it and keeps its conductor window and label |
| S20 | `test/e726-conductor-start.test.mjs` | S20: a start whose window cannot be opened reports not ready and leaves no note behind |
| S21 | `test/e726-conductor-start.test.mjs` | S21: with local knowledge files start reads the manifest, the record and the tickets in the primary checkout and does not fetch the branch of the run before |
| S22 | `test/e726-conductor-start.test.mjs` | S22: start is refused, with precheck's sentence, for a record that is not on the target branch, differs from it or lies in another worktree |
| S23 | `test/e726-conductor-start.test.mjs` | S23: a start that was stopped half-way keeps the next one refused for five minutes and no longer |
| S24 | `test/e726-conductor-start.test.mjs` | S24: start is refused with precheck's sentence for each condition of a hand start that is not met, all of them at once, and reads the pull-request host only after its fetch |
| S25 | `test/e726-conductor-start.test.mjs` | S25: with git's merge.autoStash on, a start that git refuses to fast-forward changes nothing in the checkout and leaves no stash behind |
| S26 | `test/e726-conductor-start.test.mjs` | S26: an error that start does not expect is one not-ready line with its paths marked and exit 1, and no exception leaves the command |
| S27 | `test/e726-conductor-start.test.mjs` | S27: a run that is recorded after the checks and before the start writes its note refuses the start, which then opens no window |
| S28 | `test/e726-conductor-start.test.mjs` | S28: a second start is refused while nobody can tell whether the first one's conductor window still exists |

No test, the judge runs the ticket's command: S13, S14, S15 and S16 (documents). S16 needs the committed change.

S23 and S24 are new under `## Added during build`: rows of the ticket's table of reasons that no scenario checked (the five
minutes of a note without a window; the pull-request host and the launcher's conditions, all reasons at once, and the
host's setting read after the fetch). The `Verification:` lines of the ticket already name the files and titles.

The fixture: `test/fixtures/e466/harness.mjs` holds the new usage line and the helpers that both files share (a repository
with a record that can be started, a second clone that moves origin, a recorded run, a start, a hook that runs while a
start waits for its session). No helper that was there changed.

## After the first review

The review found six decided cases that no test held (`review_reports/review_T-E726-01.md`, *Correctness*). No existing
scenario and no existing test title changed.

| finding | where it is tested now | broken variant that turns it red, and only it |
|---|---|---|
| an error of several lines prints several lines | S20, one more driver; every refused start of the file is now checked for a line break in a printed line | the lines of a reason are not joined |
| origin fails with 128 for the fetch of the other branch and for `git ls-remote` | S6, one more case | every failure of `git ls-remote` is taken for a deleted branch |
| `merge.autoStash` is on | S25, new | the merge runs without `--no-autostash` |
| an error of something other than the window driver | S26, new | the last catch throws the error on |
| a run is recorded between the checks and the note | S27, new | no second look at the state file when the note is claimed |
| the earlier start's window cannot be asked | S28, new | that failure is taken for a window that is gone |

**Never red:** S25, S26, S27 and S28 are new and were green on their first run, and so were the added cases of S6 and S20: the
build already does what they ask. `qa_reports/expected-red_e726-conductor-start.txt` lists tests that are red at their commit,
so it gets no entry for them and keeps its 25 entries of the first pass, all of them green now.

Each variant was made in a scratch copy of the working tree outside the repository, one at a time, by changing the one named
place in the copy's compiled script; both test files of the ticket then ran there. The unchanged copy was green (24 tests).
The copies were removed. To break the code, the named lines of `tools/conductor.ts` were read after the tests were written and
green, and before that the tables of reasons in `docs/bridge-contract.md`; nothing else that the ticket added was read.

Full suite on the committed tests with a clean tree: 5476 tests, 5476 passed, none failed or skipped, exit 0; four more
than in the first pass, the four new scenarios. The build changed no `dist/` file.

## Open Interface Details

Decided here, because a test needs one answer:

- **The note's keys** in `agc-conductor-start.json`: `record`, `target`, `by` and `windowId`. `by` is left out when no label
  was given. `windowId` is absent or `null` until the session is up. `windowId` is the word of the state file. The key of
  the time is not pinned.
- **The clock of the note**: the time in the note and its age come from the injected `now` of `ConductorDeps` (S23 sets the
  injected `clock` to the same time, so that one works too). The system clock does not.
- **The sentence without a window** is `an earlier start is not finished — record <record>`.
- **No new dependency**: the tests build their dependencies with the fixture's `makeDeps` as it is. They call only
  `runConductorCli`, `CONDUCTOR_USAGE` and `resolveConductorPrHost`, which are there. No new export is assumed.
- **An empty value**: `--record ""` gets the sentence about the path and `--by ""` the one about the label (the ticket gives a
  length of 1 as the least). A flag with no value at all gets the usage line.
- **The state file**: `startedBy` is absent, not `null`, when nobody is named, and every later command of the run keeps it.
- **stderr of a start that is not ready** holds only `not ready — …` lines. The order of several reasons is not pinned.
- **stdout of a start that is not ready** may hold the target line; outside a git repository it is empty.
- **After a refused fast-forward** the tests want one line for it and leave open whether the record's reasons follow.
- **When the fetch of the target branch fails** the manifest of the run before is not judged: that copy can be old.
- **An error of the window driver** keeps its message in the one `not ready — …` line, with its paths marked (S12, S20).
- **A window that cannot be asked** (S28) is told as `conductor window <id>: <the driver's error>`, the form that `precheck` uses for
  the integrator's window and that `docs/bridge-contract.md` lists.
- **An unexpected error** (S26): the line must hold the error's text with its paths marked; words around it are not pinned.

Seen, and not pinned:

- S8 says "a commit that the target branch does not have"; its Given has the checkout behind as well, so the test uses
  branches that have both moved. A checkout that is only ahead is no refusal of git (`already up to date`), and by the
  Context the start then goes on to the record.
- A repository without any origin: `precheck` skips the fetch there and `start` may print the failed fetch beside the
  sentence about the host. S24 uses the config value `none` with an origin that answers.
- S5 runs a second process while the first one stands between its last git call before the note and the note. A lock that
  is held during a git call would keep that process waiting for ten seconds and turn the test red.

## Red Reasons

Of the first pass; after the first review no test of the ticket is red.

- S9 and the five existing tests of the manifest: the script's usage line does not name `start` yet.
- S3: an `open --record` that begins a run still records window 77 of the run before.
- S1, S2, S4, S5, S6, S7, S8, S10, S12, S17, S18, S19, S20, S21, S22, S23, S24: `start` is no command yet, so it prints the
  usage line and exits 2.
- S11: `start` is no command yet, so no event file begins with it.

## How the tests were checked

The tests ran against a throwaway scratch copy outside the repository with a minimal stand-in for the command. All 20 were
green together, and so were the other conductor test files (142 tests), so the scenarios can be met as written. The
stand-in was then broken in 39 ways, one at a time, and the expected test turned red each time. Among them: no second look
at the note when it is claimed (S5), the manifest read before the fetch or on the wrong branch (S6), a deleted branch taken
as a reason (S6), a reset in place of the fast-forward (S8), a path that is not marked (S12), an approval row in another
table (S7), the window named before the session is up (S10), a label kept from a window that is gone (S3, S11), a second
`run-started` (S11), the config read before the form of the path is checked (S9), the host read before the fetch (S24). The
copy was deleted; none of it is handed over.

Full suite on the committed tests with a clean tree: 5472 tests, 5447 passed, 25 failed; the 25 are exactly the entries of
`qa_reports/expected-red_e726-conductor-start.txt`: the 20 new tests and the 5 existing ones that the new usage line turns
red. The build has no error and no `dist/` file changed.

## CI Runnability

Headless. Every window is a stand-in and every repository is a temporary folder that is removed after the run. The second
process of S5 runs in such a folder, gets no `GIT_*` variable and has a stand-in window too, so no test reads or writes the
conductor files of the checkout it runs in.
