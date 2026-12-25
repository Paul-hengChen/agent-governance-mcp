# Tests — e711-lane-override-copy

Placement: the dispatch brief authorized the new file `test/lane-override-copy.test.mjs` and named the two existing files. The ready tests patch was applied once, with no change to its text. The implementation patch was not opened.

Second pass, after review round 1: two scenarios were added to the ticket, S8 and S9, with one test each in `test/lane-override-copy.test.mjs`. The review and the brief name the function `overrideNames` in `bin/agc-init.mjs`, and in this pass that function and the copy step around it were read before the two tests were written. The tests use only the command, its exit code, the files in the lane and, as S1 does, what the server serves for a workspace.

## Scenario → Test Map

| scenario | file | test | now |
|---|---|---|---|
| S1 | `test/lane-override-copy.test.mjs` | S1: with local artifacts a new lane reads the primary checkout's override files and exemptions | green, red before the build |
| S2 | `test/lane-override-copy.test.mjs` | S2: one line names the copied files and says that they are a snapshot | green, red before the build |
| S3 | `test/lane-override-copy.test.mjs` | S3: an SOP that the server puts together from parts is copied too, although content/ has no file of its name | green, red before the build |
| S4 | `test/lane-override-copy.test.mjs` | S4: a file that git tracks keeps the version of the lane's checkout | green |
| S4 | `test/lane-override-copy.test.mjs` | S4: a file that git neither tracks nor ignores is not copied | green |
| S5 | `test/lane-override-copy.test.mjs` | S5: no other file of .current/ reaches the lane | green |
| S6 | `test/lane-override-copy.test.mjs` | S6: a file that cannot be copied is named in a warning, and the lane is still created | green, red before the build |
| S7 | `test/agc-adapters.test.mjs` | E711 S7: the help names both cases that pick CLAUDE.local.md and says whose docs/install.md it means | green, red before the build |
| S7 | `test/agc-adapters.test.mjs` | AC22: top-level usage text lists eject | green, red before the build |
| S7 | `test/e444-claude-local-adapter.test.mjs` | AC3: repo-mode / untracked / absent / non-git / ask -> block in CLAUDE.md as before, no local file or rule | green, red before the build |
| S7 | `test/e444-claude-local-adapter.test.mjs` | AC5: --adapter=shared appends + suggests once; a re-run updates in place without the suggestion | green, red before the build |
| S8 | `test/lane-override-copy.test.mjs` | S8: a state folder that can be searched but not listed still gives the lane its override files and exemptions | red |
| S9 | `test/lane-override-copy.test.mjs` | S9: a .current that is a plain file does not stop the start of a lane | green |

The ticket's `Verification:` lines hold one test each; the other tests of S4 and S7 are named in the ticket under *Decisions made during the work*.

S4 and S5 were green before the build too, because only `.config.json` was copied then. They guard the change. S9 is green because the build already keeps a listing error from ending the start; it guards that.

S8 is skipped, with its reason in the output, in a run as root, which can list a folder of any mode. It was not skipped in the runs below.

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

For S8 and S9, tried with `agc trial` on the commit of the two tests, with the listing step of the build replaced:

| listing step | S8 | S9 | the other seven tests |
|---|---|---|---|
| as built: a listing error gives an empty list | red | green | green |
| a listing error ends the start | red (`EACCES`) | red (`ENOTDIR`) | green |
| no listing of `.current/`: each candidate name is tried | green | green | green |

The last row shows only that both tests can be met together; it is not a tested proposal for the build.

For S7, `agc init --help` prints only the part on `init`, so its test checks the one mention of `docs/install.md` there. The mention under `eject`, and `docs/backlog.md`, are checked by AC22, which reads the usage text that `agc` prints without a command. AC3 and AC5 check the note in both ways in which `agc init` adds the block to a tracked `CLAUDE.md`.

## Open Interface Details

None of its own. The exact words that the tests ask for come from the ready tests patch.

## Red Reasons

- S8: the lane has no `.current/const-03-core-surgical.md`; the command exits 0 and its output does not mention the file

The eight tests that were red before the build are green now and are off the red-test list.

## Checks

- First pass, full suite on `41880a0f`: 5365 tests, 5357 pass, 8 fail, none skipped, exit code 1. The 8 were exactly the entries of the red-test list at that time.
- Second pass, the three test files of this ticket: 65 tests, 64 pass, 1 fail (S8), none skipped.
- Second pass, full suite on the clean tree at `ad1b33ad`, `node scripts/test-lock.mjs -- npm test`: 5367 tests, 5366 pass, 1 fail, none skipped, exit code 1. The one is S8, the only entry of the red-test list. The run includes the build, `check:agent-map` and `check:no-comments`.
- `node scripts/check-tickets.mjs docs/tickets/E711.md`: 9 scenarios, 0 problems. `npm run check:no-comments` passes.
- No temp folder of `test/lane-override-copy.test.mjs` is left after a run.
