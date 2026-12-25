# Tests — e711-lane-override-copy

Placement: the dispatch brief authorized the new file `test/lane-override-copy.test.mjs` and named the two existing files. The ready tests patch was applied once, with no change to its text. The implementation patch was not opened.

## Scenario → Test Map

| scenario | file | test | now |
|---|---|---|---|
| S1 | `test/lane-override-copy.test.mjs` | S1: with local artifacts a new lane reads the primary checkout's override files and exemptions | red |
| S2 | `test/lane-override-copy.test.mjs` | S2: one line names the copied files and says that they are a snapshot | red |
| S3 | `test/lane-override-copy.test.mjs` | S3: an SOP that the server puts together from parts is copied too, although content/ has no file of its name | red |
| S4 | `test/lane-override-copy.test.mjs` | S4: a file that git tracks keeps the version of the lane's checkout | green |
| S4 | `test/lane-override-copy.test.mjs` | S4: a file that git neither tracks nor ignores is not copied | green |
| S5 | `test/lane-override-copy.test.mjs` | S5: no other file of .current/ reaches the lane | green |
| S6 | `test/lane-override-copy.test.mjs` | S6: a file that cannot be copied is named in a warning, and the lane is still created | red |
| S7 | `test/agc-adapters.test.mjs` | E711 S7: the help names both cases that pick CLAUDE.local.md and says whose docs/install.md it means | red |
| S7 | `test/agc-adapters.test.mjs` | AC22: top-level usage text lists eject | red |
| S7 | `test/e444-claude-local-adapter.test.mjs` | AC3: repo-mode / untracked / absent / non-git / ask -> block in CLAUDE.md as before, no local file or rule | red |
| S7 | `test/e444-claude-local-adapter.test.mjs` | AC5: --adapter=shared appends + suggests once; a re-run updates in place without the suggestion | red |

The ticket's `Verification:` lines hold one test each; the other tests of S4 and S7 are named in the ticket under *Decisions made during the work*.

S4 and S5 are green because only `.config.json` is copied today. They guard the change.

## Would each test fail if its scenario did not hold?

Tried in a scratch copy, with a stand-in copy step written from the ticket. The stand-in turned all seven tests of the new file green. Each fault below was then built into it:

| fault | tests that turn red |
|---|---|
| copies everything in `.current/` | S5, S6 |
| does not ask whether git ignores the file | S4 (neither tracked nor ignored) |
| overwrites the file of the checkout | both S4 tests |
| a failed copy gives no warning | S6 |
| leaves out `skill-coordinator.md` | S3 |
| leaves out `exemptions.json` | S1, S2, S6 |
| prints no line on the copied files | S2 |

The fault "overwrites" was tried without the ignore check: with it, a tracked file is never reached.

For S7, `--help` prints the same text for every subcommand, so the test on `agc init --help` checks each mention of `docs/install.md` in the help, the one under `eject` included. AC22 checks `docs/backlog.md`. AC3 and AC5 check the note in both ways in which `agc init` adds the block to a tracked `CLAUDE.md`.

## Open Interface Details

None of its own. The exact words that the tests ask for come from the ready tests patch.

## Red Reasons

- S1: the lane has no `.current/const-03-core-surgical.md`
- S2: no output line names the copied files
- S3: the lane has no `.current/skill-coordinator.md`
- S6: no warning names the file that could not be copied
- E711 S7: the help says "picked only on a first install" and leaves out `--knowledge=local`
- AC22: the help on `eject` names only design/ and specs/
- AC3, AC5: the note says "see docs/install.md" without "in agc's repository"

## Checks

- Full suite on the committed tests (`41880a0f`), `node scripts/test-lock.mjs -- npm test`: 5365 tests, 5357 pass, 8 fail, none skipped, exit code 1. The 8 are exactly the entries of the red-test list, as the spec predicted.
- The run includes `npm run build`, `check:agent-map` and `check:no-comments`; all three pass. `npm audit --audit-level=high` finds nothing high or critical.
- The suite runs headless.
- `node scripts/check-tickets.mjs docs/tickets/E711.md`: 7 scenarios, 0 problems.
