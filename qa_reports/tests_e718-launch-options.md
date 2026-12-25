# Tests: e718-launch-options

Placement: the dispatch brief names both new files and authorizes creating them (Constitution §2, branch a).

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | test/e718-launch-options.test.mjs — E718 S1: a lane, an integrator and a fresh conductor each start with the model and the effort that launchOptions names for that kind of window, and with no option it does not name |
| S2 | test/e718-launch-options.test.mjs — E718 S2: without launchOptions in the config no window names a model or an effort |
| S3 | test/e718-launch-options.test.mjs — E718 S3: a launchOptions value that cannot be used is left out and named on standard error by its place in the file, every usable value still counts, every window opens, and an undefined kind or field is not named |
| S4 | test/e718-launch-options.test.mjs — E718 S4: a shell hands the model, the effort and the settings to Claude Code as one unchanged argument each, with the name after -n, in a worktree whose path has spaces |
| S5 | test/e718-deny-rules.test.mjs — E718 S5: a lane, an integrator and a fresh conductor each refuse the git operations that no role may run, and a lane and a conductor also refuse a push and the commands that open or merge a pull request |
| S6 | test/e718-launch-options.test.mjs — E718 S6: the conductor takes the integrator's model from the config on origin/<target>, and from the primary checkout's config under artifacts local |
| S7, S8, S9, S10 | command scenarios, no test of their own; the judge runs each scenario's command |

- S2 is green before the build: no window names a model or an effort today. It stays as the guard for a workspace without the key.
- S3 also covers `null` as the key, `null` and a list as a kind, and `null` as a field: the spec's Interfaces say that `null` and a list are not objects.
- S9: the S1 test of `test/e701-launch-setting.test.mjs` is deleted with the helpers only it used; S2 keeps its title and expects a lane's settings. Until T-E718-07, the S1 verification line of `docs/tickets/E701.md` names the deleted test.
- S10: `test/e443b-window.test.mjs`, `test/e468-close-window.test.mjs`, `test/e466-rotation.test.mjs`, `test/e466-window-state.test.mjs` and `test/fixtures/e466/harness.mjs` follow the new command; no title changed. The two `e466` tests now pass the kind `integrator` and are green before the build, because the extra argument is ignored.
- The verification lines of S1–S6 in `docs/tickets/E718.md` still read `automated test`: the brief for this step closes `docs/`. The table above holds the text for them.

## Open Interface Details

None left open: the spec's Interfaces and Copy tables fix the signature, the command, the order of the rules and the standard-error line. The 19 rules stand once as literal text in `test/fixtures/e466/harness.mjs`, not imported from the code. The two helpers that open the windows stand there too, because both new files use them.

## Red Reasons

- E718 S1, S3, S6: `launchOptions` is not read, so no command holds `--model` or `--effort`.
- E718 S4: `launchCommand` ignores the options it is given.
- E718 S5, E701 S2: the settings of a window hold no `permissions.deny`.
- A2-15 with its three nested tests, A2-16, S2 of `test/e468-close-window.test.mjs`: they expect a lane's command with the deny rules.
- S1 of `test/e515-handover.test.mjs`: not edited; the harness expects the conductor's command with the deny rules.

## Suite

`node scripts/test-lock.mjs -- npm test`: 5399 tests, 5386 passed, 13 failed, 0 skipped, exit code 1. The 13 are the 13 entries of `qa_reports/expected-red_e718-launch-options.txt`. The run needs no person.
