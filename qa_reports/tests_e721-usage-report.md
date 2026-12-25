# Tests of e721-usage-report

Placement: the dispatch brief named the three new test files and authorized their creation. No existing test covers the script.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/e721-sessions.test.mjs` | S1: a request on several lines is counted once, and only a request adds figures |
| S2 | `test/e721-sessions.test.mjs` | S2: a request that two records hold is counted once in the total |
| S3 | `test/e721-sessions.test.mjs` | S3: a session belongs to the report by its first directory, and is a lane inside the lanes root |
| S4 | `test/e721-sessions.test.mjs` | S4: the kind of a session that is no lane is the first agc prompt a person started in it |
| S5 | `test/e721-parts.test.mjs` | S5: subagents are counted under their session by type and model, apart from its own requests |
| S6 | `test/e721-parts.test.mjs` | S6: only a request at or after the start and before the end of the range counts |
| S7 | `test/e721-command.test.mjs` | S7: the text and the JSON form hold the same report, and no absolute path |
| S8 | `test/e721-command.test.mjs` | S8: a record that cannot be read does not stop the report, and wrong arguments do |
| S11 | `test/e721-parts.test.mjs` | S11: a request that compacts a conversation is a part of its own under its session |
| S9 | none | the ticket's command |
| S10 | none | the ticket's command |

## Open Interface Details

- `scripts/usage-report.mjs` exports two names for the tests, no more are needed:
  - `buildReport({ workspace, projectsDir, lanesRoot, since, until })` returns the report object of the ticket's JSON form, or a promise of it.
    `workspace` and `projectsDir` are absolute directories. `lanesRoot` may be left out and then has the command's default.
    `since` and `until` are time strings as on the command line and may be left out. Checking the arguments is the command's work.
  - `PROMPT_NAMES` is the array of the eleven prompt names.
- Importing the script starts nothing.
- `since`, `until`, `first` and `last` are in the form of `Date.prototype.toISOString`, as in the ticket's example, whatever offset the option had.
- `main`, `subagents` and `calls` are empty lists when they have no counted request.
- The order of rows inside `subagents`, `calls` and `totals` is free: the tests sort them. The order of `sessions` is tested.
- A subagent that uses two models is counted once in the row of each model.
- With exit 64 nothing is written to standard output, and the usage line may be broken into several lines.

## Red Reasons

- S1: module not found: `scripts/usage-report.mjs` does not exist yet.
- S2: module not found: `scripts/usage-report.mjs` does not exist yet.
- S3: module not found: `scripts/usage-report.mjs` does not exist yet.
- S4: module not found: `scripts/usage-report.mjs` does not exist yet.
- S5: module not found: `scripts/usage-report.mjs` does not exist yet.
- S6: module not found: `scripts/usage-report.mjs` does not exist yet.
- S7: node cannot start `scripts/usage-report.mjs`, which does not exist yet, so the first exit code is not 0.
- S8: node cannot start `scripts/usage-report.mjs`, which does not exist yet, so the first exit code is not 0.
- S11: module not found: `scripts/usage-report.mjs` does not exist yet.

## Notes

- S2 checks the total only: the ticket does not say under which session a request in two records stands.
- The default projects directory is not tested, because such a test could read the records of the machine it runs on.
- The command tests start the script with a temporary home directory, so a fault in the option handling cannot reach real records either.
- The tests were tried once against a disposable stand-in outside the repository: all nine passed, and each of 23 deliberate faults made at least one
  test fail. The stand-in is deleted.
- The tests run without a person.
