# Test report: e704-conductor-precheck

Test-file placement: the dispatch brief names the new test file (creation pre-authorized) and the `USAGE` line of `test/fixtures/e466/harness.mjs`. No other test file is changed. After review round 1 only the S9 test of that file is changed.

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
- S9 names the copy by its path from the root of the primary checkout, in both places: `../second/…` beside it and `.claude/worktrees/second/…` below it.

## After review round 1

The S9 test covered only a worktree beside the primary checkout. It now makes the same assertions for a worktree beside it and one below its folder (`.claude/worktrees/second`), each with and without `"knowledge": "local"` and each started in the primary checkout and in the worktree. The record is unchanged and already on the target branch. Expected every time: exactly one `not ready — ` line, the `recordNotInPrimary` text with the record's key, so no report about the target branch, nothing that says ready, and exit 1.

It also guards the other side: with such a worktree present, the record in the primary checkout is ready when the command starts in the worktree, and a record of the primary checkout in `.claude/worktrees/`, the folder that holds the worktree, is ready too.

The title is unchanged, so the ticket's `Verification:` line stays.

## Red Reasons

- S9: a record in a worktree below the primary checkout's folder is judged by its path. Without `"knowledge": "local"` it is reported as not on the target branch; with it, precheck says ready and exits 0.
- The twelve tests that were red before the build are green, except S9 with its new cases, and are off the list.

## Check that the test is red for the defect only

Tried in `agc trial` scratch copies, which are removed:

- no fix: S9 fails at the worktree below the primary checkout, without `"knowledge": "local"`; the cases beside it pass first.
- no fix, only the `"knowledge": "local"` half: S9 fails at the same place, with the ready line.
- a throwaway fix that asks which working tree holds the file: all eight tests pass.
- a throwaway wrong fix that refuses every path below `.claude/worktrees/`: S9 fails at the record of the primary checkout in that folder.
