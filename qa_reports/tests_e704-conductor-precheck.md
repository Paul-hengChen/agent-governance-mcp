# Test report: e704-conductor-precheck

Test-file placement: the dispatch brief names the new test file (creation pre-authorized) and the `USAGE` line of `test/fixtures/e466/harness.mjs`. No other test file is changed.

## Scenario → Test Map

- S1 → `test/e704-conductor-precheck.test.mjs` — S1: one run of precheck names every unmet condition with its fix, so that a person repairs them all before the next try
- S2 → `test/e704-conductor-precheck.test.mjs` — S2: precheck says ready, with the record's path from the repository root, exactly where open would open a window
- S3 → `test/e704-conductor-precheck.test.mjs` — S3: precheck opens no window, types into none and leaves the conductor's state file and mailbox as they were, whatever it finds
- S4 → `test/e704-conductor-precheck.test.mjs` — S4: without an origin, and with a fetch that fails, precheck gives that reason and the launcher's, and does not judge where the record is
- S5 → `test/e704-conductor-precheck.test.mjs` — S5: a record that stays in the primary checkout is not looked for on the target branch, and wrong arguments print the usage that names precheck and exit 2
- S7 → `test/e704-conductor-precheck.test.mjs` — S7: a record whose version in the checkout is not the one on the target branch is not ready, because the run reads the target branch
- S8 → `test/e704-conductor-precheck.test.mjs` — S8: a state file that does not parse, and a window check that fails, are reported beside the launcher's reason and hide no other check
- S9 → `test/e704-conductor-precheck.test.mjs` — S9: a record in another worktree is reported as outside the primary checkout, because the run would not read that copy
- S6 → no test: a `command` scenario, code-reviewer runs its command.

## Open Interface Details

- When a recorded window check throws, the reason carries the error's `message`, not its stack or class name — the spec says "error text".
- Lines go through the `out` and `err` of the command's dependencies: `not ready — …` to stderr, the ready line to stdout after the target line.
- A repeated `--record`, an empty value, a branch that starts with `-`, and `--wave` or `--manifest` beside `--record` print the usage only, as for `open`.
- S2 also covers `--target`, S3 a recorded run whose window is gone, S4 `prHost: "none"` with a remote, S7 a checkout that is behind the target branch: each is in the spec's *Design*.

## Red Reasons

- S1: precheck is not a command yet: the usage is printed and the exit code is 2, not 1.
- S2: precheck is not a command yet: exit 2 with the usage, not 0 with the ready line.
- S3: precheck is not a command yet: exit 2 with the usage, so the open window is not reported either.
- S4: precheck is not a command yet: exit 2 with the usage, no reason is printed.
- S5: precheck is not a command yet: the record in the primary checkout gets the usage, and the usage printed does not name precheck.
- S7: precheck is not a command yet: exit 2 with the usage, the versions are not compared.
- S8: precheck is not a command yet: exit 2 with the usage, neither failed check is reported.
- S9: precheck is not a command yet: exit 2 with the usage, the place of the record is not judged.
- Four existing tests (one each in `test/e466-window-state.test.mjs`, `test/e488-conductor-target.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e699-answer.test.mjs`): they compare the printed usage with the harness, which already names `precheck`.

## Check that the tests can go green

With a throwaway implementation in an `agc trial` scratch copy, all eight new tests and every test in the files that match e466, e488, e490, e493, e695 and e699 passed (95 of 95). The copy is removed.
