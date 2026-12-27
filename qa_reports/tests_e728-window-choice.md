# Tests of e728-window-choice

Placement: the dispatch brief names the two new files and the existing ones; no other test file was made.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/e728-window-choice.test.mjs` | S1: a Mac with iTerm2 and no switch opens iTerm2 windows, with tmux installed and without |
| S2 | `test/e728-window-choice.test.mjs` | S2: without iTerm2 and without a switch the windows are tmux windows where tmux is installed, and otherwise macOS and Linux each refuse with their own sentence |
| S3 | `test/e728-window-choice.test.mjs` | S3: the switch decides before the machine, refuses for a program that is not installed and for any other value, and counts as not set when it is empty or white space |
| S4 | `test/e728-window-choice.test.mjs` | S4: a system that is neither macOS nor Linux is refused, whatever the switch and the installed programs are |
| S5 | `test/e728-window-choice.test.mjs` | S5: the switch is read from git's config of the clone, by the launcher from outside the repository and by precheck in every worktree, and from no config key and no environment variable |
| S6 | `test/e728-window-choice.test.mjs` | S6: the launcher prints the refusal of the choice before the other reasons of the host check, exits 1, opens no window and starts no lane |
| S7 | `test/e728-window-drivers.test.mjs` | S7: the launcher and the conductor each hold the driver of the chosen kind, and when the choice refuses every action on a window is rejected with its sentence |
| S8 | `test/e728-window-drivers.test.mjs` | S8: precheck, open --record and start each name what the lane launcher would refuse, followed by the fix of that reason where it has one, and open no window |
| S9 | `test/e728-window-choice.test.mjs` | S9: the host check reads the managed settings of Claude Code under /etc/claude-code on Linux and under /Library on macOS, and the person's files under the home directory |
| S10 | `test/e714-served-rules.test.mjs` | S17: the introduction names iTerm2 on a Mac or tmux, which is what the launcher checks |
| S12 | `test/e728-window-drivers.test.mjs` | S12: a window of the other kind is never taken for gone, neither a lane's by the launcher nor an integrator's by check |
| S18 | `test/e728-window-choice.test.mjs` | S18: a tmux that exits 1 for tmux -V counts as not installed, and one that exits 0 as installed, for the launcher and for precheck |
| S19 | `test/e728-window-choice.test.mjs` | S19: a switch in the user's global git config counts, the clone's own value comes before it, and white space around the value is dropped |

No test, for the judge to run: S11, S13, S14, S15 and S17 by their `command`; S16 is the human's own run on their Mac.

S12 is green before the build, as the spec says: each driver already refuses an id of the other form. The test stays.

## Open Interface Details

- `WindowFacts` = `{ system, iterm2, tmux, setting }`: `system` is `process.platform`; `iterm2` and `tmux` are booleans; `setting` is a string, `""` when git prints no value. One plain object, so that the rule needs no machine.
- `chooseWindowDriver(facts)` exported from `tools/lane-launch.ts` returns `{ ok: true, kind: "iterm2" | "tmux" }` or `{ ok: false, reason }`, the result form this code uses elsewhere. It takes a `setting` of white space alone as not set.
- The launcher's dependencies get `windowFacts(primary)` in place of `itermInstalled`. `hostRefusals` and `launcherRefusals` call it with the primary checkout. It takes the checkout because the launcher knows its clone only after it read the manifest's path.
- `driver` stays a member of both host parts and is used as it is given; the stand-ins rely on this.
- `createHostDeps(primary?)`: with the argument, `driver` belongs to that clone. Without it, as the script calls it, a run uses the driver of the manifest's clone, whatever the current directory is; how is open.
- `createConductorHostDeps()` keeps no argument; its `driver` belongs to the clone of the current directory, its `closeFinished(manifest)` closes with the driver of the manifest's clone.
- `createHostDeps().host` holds the paths of the system it is made on; `process.platform` is read at the call, not when the module loads.
- When the choice refuses, each driver action returns a rejected promise with the refusal as its message; it does not throw at the call, because callers use `.catch` on it.

## Red Reasons

As of the first hand-off, before the build.

- `test/e443b-window.test.mjs` — a Mac with neither iTerm2 nor tmux: the host check still asks the old member and prints the old iTerm2 sentence.
- `test/e443b-window.test.mjs` — A2-18: no trust entry, no iTerm2, autoContinueAtUsageLimit in project/local settings, or fallbackModel anywhere refuses, naming the cause: red only for its case above.
- `test/e466-rotation.test.mjs` — S12: open uses the launcher's command (the iTerm2 driver wraps it in the session command, so the window ends with Claude Code) and starts the integrator with the launcher's start routine for prompt integrator — an Unknown command on the old slash form falls back to the new one: the conductor's host part always holds the iTerm2 driver, so nothing goes to the stand-in for tmux.
- `test/e493-launcher-precheck.test.mjs` — E493 S2: with a passing tier and a stand-in user settings file setting fallbackModel, open --record prints one out.refused-launcher line naming that file and ending with the launcher's own fix, and opens no window: the conductor still prints the old iTerm2 reason and its old fix.
- `test/e714-served-rules.test.mjs` — S17: the introduction names iTerm2 on a Mac or tmux, which is what the launcher checks: hostRefusals does not read windowFacts yet, and the introduction still has the old sentence.
- `test/e728-window-choice.test.mjs` — S1: a Mac with iTerm2 and no switch opens iTerm2 windows, with tmux installed and without: the launcher exports no chooseWindowDriver yet.
- `test/e728-window-choice.test.mjs` — S2: without iTerm2 and without a switch the windows are tmux windows where tmux is installed, and otherwise macOS and Linux each refuse with their own sentence: the launcher exports no chooseWindowDriver yet.
- `test/e728-window-choice.test.mjs` — S3: the switch decides before the machine, refuses for a program that is not installed and for any other value, and counts as not set when it is empty or white space: the launcher exports no chooseWindowDriver yet.
- `test/e728-window-choice.test.mjs` — S4: a system that is neither macOS nor Linux is refused, whatever the switch and the installed programs are: the launcher exports no chooseWindowDriver yet.
- `test/e728-window-choice.test.mjs` — S5: the switch is read from git's config of the clone, by the launcher from outside the repository and by precheck in every worktree, and from no config key and no environment variable: nothing reads agc.windowDriver from git's config yet.
- `test/e728-window-choice.test.mjs` — S6: the launcher prints the refusal of the choice before the other reasons of the host check, exits 1, opens no window and starts no lane: the first host reason is still the old iTerm2 sentence.
- `test/e728-window-choice.test.mjs` — S9: the host check reads the managed settings of Claude Code under /etc/claude-code on Linux and under /Library on macOS, and the person's files under the home directory: the managed settings path is the one of macOS on every system.
- `test/e728-window-choice.test.mjs` — S18: a tmux that exits 1 for tmux -V counts as not installed, and one that exits 0 as installed, for the launcher and for precheck: nothing asks tmux for its version yet.
- `test/e728-window-choice.test.mjs` — S19: a switch in the user's global git config counts, the clone's own value comes before it, and white space around the value is dropped: nothing reads agc.windowDriver from git's config yet.
- `test/e728-window-drivers.test.mjs` — S7: the launcher and the conductor each hold the driver of the chosen kind, and when the choice refuses every action on a window is rejected with its sentence: both host parts always hold the iTerm2 driver.
- `test/e728-window-drivers.test.mjs` — S8: precheck, open --record and start each name what the lane launcher would refuse, followed by the fix of that reason where it has one, and open no window: launcherRefusals does not read windowFacts yet and has no fix for the new reasons.

Suite: 5517 tests, 5501 passed, 16 failed, all 16 on the red list (one is a nested case and one the test that holds it).

## Notes

- Stand-ins, first pass: `windowFacts` stood beside the old member `itermInstalled` in `test/fixtures/e443b/harness.mjs`, `test/e493-launcher-precheck.test.mjs`, `test/e577-launcher-request-queue.test.mjs`, `test/e704-conductor-precheck.test.mjs` and `test/e714-served-rules.test.mjs` (its S10 test), so that no test failed for its stand-in alone before the build.
- Stand-ins, after the build (T-E728-10): the old member is gone from these five files, and with it the entry it added to the shared counter `calls.windowFacts`, which now holds only the checkouts the facts were asked for. `test/e443b-scheduling.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs` and `test/e552-resume-ruled-ticket.test.mjs` read that counter and needed no change. No title and no assertion changed, and no test was added.
- The introduction test has a new title. `docs/tickets/E714.md`, scenario S17, names the old one until the build changes that line; until then the CI check of named tests fails for that ticket.
- No test opens a window: the programs `tmux` and `osascript` are stand-ins in a temporary `PATH` that holds nothing else but git.
- The new tests were run against a throwaway build in a scratch copy, since removed: all green there, and red again for each of nine wrong variants of it.
