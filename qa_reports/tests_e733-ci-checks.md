# Tests: e733-ci-checks

Ticket: `docs/tickets/E733.md`. Tasks: T-E733-01, T-E733-05.

Test file placement: named by the dispatch brief (Constitution §2, branch a): `test/e427-ci-wiring.test.mjs` changed, `test/e733-check-dist.test.mjs` new.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e427-ci-wiring.test.mjs` | `AC14 ci.yml keeps job test on [20, 22], runs Test with reporters before the package.json glob, then the Check ticket scenario tests step` (title unchanged; the list of steps is now four) |
| S2 | `test/e733-check-dist.test.mjs` | `S2 check:dist runs scripts/check-dist.mjs and pretest is unchanged` |
| S3 | `test/e733-check-dist.test.mjs` | `S3 a repository whose built output is the tracked one passes, from any working directory` |
| S4 | `test/e733-check-dist.test.mjs` | `S4 a built file that differs, is gone or is not tracked fails the check` |
| S5 | `test/e733-check-dist.test.mjs` | `S5 a tracked built file without a tracked source fails the check` |
| S9 | `test/e733-check-dist.test.mjs` | `S9 a file under dist/ that git ignores is not a fault` |
| S10 | `test/e733-check-dist.test.mjs` | `S10 each untracked file in a new folder under dist/ is named, also when git is set to hide untracked files` |
| S11 | `test/e733-check-dist.test.mjs` | `S11 a change outside dist/ is not a fault` |
| S12 | `test/e733-check-dist.test.mjs` | `S12 check:dist exits 2 and gives the reason when git cannot be run or refuses` |
| S6, S7, S8 | none | verified by `command`: the judge runs the command on each scenario's verification line |

S10 and S11 are new, appended under `## Added during build`; the ticket's Context decides both cases. S12 is the planner's, appended after the first code review.

## Open Interface Details

- Fault lines: standard error holds one line for each fault, exactly as in the spec's Copy / Strings table, with no indentation, no heading line and no blank line between them, then the `check:dist — FAILED…` line as the last. The order of the fault lines is free. Reason: the ticket asks for one line for each fault, then the closing line.
- On success standard output is the OK line alone and standard error is empty. Reason: the ticket names no other output.
- A changed built file that is staged and not committed is a fault of the kind "differs from the file git tracks". Reason: S4 compares with the last commit, and `git status --porcelain` prints it.
- A rename under `dist/` that is staged and not committed is two faults: the old path is "tracked and not on disk", the new path is "differs from the file git tracks" (as the staged change above). Reason: the ticket names each file on disk or gone, and has no fault of the kind "renamed". The last state of the S4 test holds it.
- S12: the test fixes the prefix `check:dist: could not run: `, the reason after it, exit code 2, an empty standard output and that the `check:dist — FAILED…` line is absent. It does not fix the rest of the message, which git and Node.js word. Reason: the paragraph under the spec's Copy / Strings table.
- The check works from any working directory. Reason: the ticket has it work on the repository it lies in.

## Red Reasons

T-E733-05: nothing is red. S12 and the staged-rename state of S4 describe what `scripts/check-dist.mjs` already does.

T-E733-01 (red at its commit, green since the build):

- S1: the CI workflow does not have the steps `Check built output` and `Check document tables` yet.
- S2: `package.json` has no `check:dist` script yet.
- S3, S4, S5, S9, S10, S11: `scripts/check-dist.mjs` does not exist yet, so the test cannot copy it into its repository (ENOENT).
