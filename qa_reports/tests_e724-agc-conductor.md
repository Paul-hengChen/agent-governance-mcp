# Test report — e724-agc-conductor

Test-file placement: the dispatch brief names `test/e724-agc-conductor.test.mjs` and pre-authorizes its creation.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e724-agc-conductor.test.mjs` | S1: agc conductor prints what the conductor's script prints for the same arguments and exits with its code |
| S2 | `test/e724-agc-conductor.test.mjs` | S2: agc conductor reads no argument itself, so the script's own usage answers an empty or unknown command line |
| S3 | `test/e724-agc-conductor.test.mjs` | S3: the usage of agc has one conductor entry, and an unknown subcommand still exits 2 |
| S6 | `test/e724-agc-conductor.test.mjs` | S6: agc conductor prints one line and exits 1 when the conductor's code cannot be loaded |

No test, the judge runs the ticket's command: S4 (install guide), S5 (the lines the architecture map cites). Both need the
committed change.

## Open Interface Details

- The usage entry and the load error are asserted word for word, as the *Copy / Strings* table of the spec gives them.
- S1 also passes a record name with spaces, quotes and shell characters, a name of 5000 characters and an empty argument,
  and calls from a subdirectory: "unchanged" and "in the folder it was called in" are in the ticket's Context. The empty
  argument is `state ""`: the script answers it with its usage line and exit 2, and `state` with exit 0. The test also
  checks that these two answers differ, so a dropped argument always shows.
- S2 and S1 compare with the output of `scripts/conductor.mjs` itself, not with a copy of its usage line, because another
  ticket adds a command to that line.
- S3 reads the usage from stderr, where `agc` prints it today, and allows entries after the conductor entry.
- S6 breaks the conductor code of a scratch copy of the install in two ways: a file that throws an error of two lines (only
  the first may be printed) and a file that is not there. Before that, the intact copy has to answer with exit 0.

## Red Reasons

- S1: `agc conductor state` prints the usage of `agc` and exits 2; the subcommand is not built.
- S2: `agc conductor` prints the usage of `agc`, not the script's usage line.
- S3: the usage of `agc` has no conductor entry.
- S6: the intact scratch install already exits 2, because the subcommand is not built.

The four tests were run once against a throwaway scratch copy with a minimal `conductor` subcommand: all four were green, so
they can be met as written. The copy was deleted.

Full suite after the commit of the tests: 5439 tests, 5435 pass, 4 fail, 0 skipped; the four failures are the four tests above.

## Fix after code review round 1

The review found that the S1 check "an empty argument is not dropped" could not fail: it used `precheck --record ""`, which
the script answers like `precheck --record`. The check now uses `state ""`. The test name is unchanged, so its entry in
`qa_reports/expected-red_e724-agc-conductor.txt` and the ticket's verification line stay as they are.

Runs of the four tests in scratch copies made by `agc trial`:

| test file | `agc conductor` in the copy | result |
|---|---|---|
| fixed (`05220571`) | as built | 4 pass |
| fixed (`05220571`) | drops empty arguments (`process.argv.slice(3).filter(Boolean)`) | 3 pass, S1 fails with "an empty argument is not dropped" |
| before the fix (`4836f1b5`) | drops empty arguments | 4 pass, which is the defect |

The code as built needs no change: sr-engineer only confirms that there is nothing to build.

Full suite at `a0a5df54`, no untracked files: exit 0, 5439 tests, 5439 pass, 0 fail, 0 skipped.

## CI Runnability

Headless; the repositories and the scratch install are temporary folders, removed after the run. The child processes get no
`GIT_*` variable, so no test reads or writes the conductor state of the checkout it runs in.
