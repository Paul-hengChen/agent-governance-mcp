# Test report — e727-tmux-driver

Placement: the dispatch brief named `test/e727-tmux-driver.test.mjs`, `test/fixtures/e727/**` and the two step-list tests in advance.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | `test/e727-tmux-driver.test.mjs` | S1: open makes one tmux session of 200 by 50 named agc- and eight hex digits, in the home directory, runs the command and types nothing |
| S2 | `test/e727-tmux-driver.test.mjs` | S2: a window whose command has ended is gone without close, also when it was the only one on the socket |
| S3 | `test/e727-tmux-driver.test.mjs` | S3: the program of a window gets HOME, PATH and SSH_AUTH_SOCK of the caller and none of the variables outside the ten |
| S4 | `test/e727-tmux-driver.test.mjs` | S4: writeText without newline delivers each text byte for byte and nothing after it |
| S5 | `test/e727-tmux-driver.test.mjs` | S5: newline true sends one carriage return after the text, and one alone for an empty text |
| S6 | `test/e727-tmux-driver.test.mjs` | S6: a text and an Enter reach the program of a pane that was left in copy mode |
| S7 | `test/e727-tmux-driver.test.mjs` | S7: contents holds the printed lines, also outside ASCII, and does not end with a line break |
| S8 | `test/e727-tmux-driver.test.mjs` | S8: exists is false on an unused socket, for an ended window beside an open one, and for an id that only begins a session's name |
| S9 | `test/e727-tmux-driver.test.mjs` | S9: contents, writeText, exists and close refuse an id of another form before tmux is called |
| S10 | `test/e727-tmux-driver.test.mjs` | S10: exists rejects on a protocol mismatch, on a time-out with the code ETIMEDOUT, and when tmux cannot be found |
| S11 | `test/e727-tmux-driver.test.mjs` | S11: close ends one window and leaves the other, and closing a window that is gone is not an error |
| S12 | `test/e727-tmux-driver.test.mjs` | S12: a driver for another socket sees no window of the first and cannot close it |
| S13 | `test/e727-tmux-driver.test.mjs` | S13: the launcher's startSession and closeWindow work on a tmux window |
| S14 | none | `command` scenario, for the judge to run |
| S15 | none | `command` scenario, for the judge to run |
| S16 | none | `command` scenario, for the judge to run |
| S17 | `test/e427-ci-wiring.test.mjs` | AC14 ci.yml keeps job test on [20, 22], runs Test with reporters before the package.json glob, then the Check ticket scenario tests step (updated) |
| S18 | `test/e405-release-workflow.test.mjs` | AC-W3 [E614 re-pin] step names and order are the architecture's (updated) |
| S19 | `test/e727-tmux-driver.test.mjs` | S19: a command of 6 000 bytes runs after a slow start file, the window ends with it, and an escaped semicolon as the last word arrives |
| S20 | `test/e727-tmux-driver.test.mjs` | S20: Ctrl+Z typed in an attached client does not reach the program, the next letter does, and the window goes on |
| S21 | `test/e727-tmux-driver.test.mjs` | S21: every tmux call names -L agc, -f /dev/null and -u, passes the caller's ten variables alone and has a limit of 30 seconds |
| S22 | `test/e727-tmux-driver.test.mjs` | S22: without SHELL the window runs the shell of the user's account with -l -i -c and the command |
| S23 | `test/e727-tmux-driver.test.mjs` | S23: a refused connection to the socket is an error for every action |
| S24 | `test/e727-tmux-driver.test.mjs` | S24: contents leaves out the lines that have scrolled off the screen |
| S25 | `test/e727-tmux-driver.test.mjs` | S25: a server that starts again gets the Ctrl+Z binding, once for two windows |
| S26 | `test/e727-tmux-driver.test.mjs` | S26: the driver's socket can be given by its name or by the path of its file |
| S27 | `test/e727-tmux-driver.test.mjs` | S27: a driver that is given no environment takes that of its own process, the shell included |
| S28 | `test/e727-tmux-driver.test.mjs` | S28: a long text of characters of four bytes arrives whole wherever it is cut into pieces |
| S29 | `test/e727-tmux-driver.test.mjs` | S29: a window takes the width of a terminal that attaches and keeps it when that terminal leaves |
| S30 | `test/e727-tmux-driver.test.mjs` | S30: the driver's file runs without the launcher's and the conductor's |
| S31 | `test/e727-tmux-driver.test.mjs` | S31: a time-out is an error with the code ETIMEDOUT for every action |
| S32 | `test/e727-tmux-driver.test.mjs` | S32: a text that is the name of a tmux key arrives as that text and not as the key |
| S33 | `test/e727-tmux-driver.test.mjs` | S33: without SHELL the window runs /bin/sh when the user's account has no shell or cannot be read |
| S34 | `test/e727-tmux-driver.test.mjs` | S34: without HOME the window opens in the home directory of the user's account, and in / when the account has none or cannot be read |

S26 to S34 were added under `## Added during build` of the ticket: cases that its Context decides and no scenario checked. S32 to S34 came after code review round 1.

## Open Interface Details

| detail | decision | reason |
|---|---|---|
| module and export | `dist/tools/window-tmux.js` exports `createTmuxDriver(options?)`, which returns a `WindowDriver` | named after `createItermDriver` |
| the socket | option `socketName` (default `agc`, passed as `-L <name>`) or option `socketPath` (passed as `-S <path>`) | tmux's own two ways to name it |
| the caller's environment | option `env`, default `process.env` | the ten variables and the shell are read from it, never from another place |
| the function that runs tmux | option `run`, default the exported `runTmux`; `run(args, { env, timeout })` gets the arguments without the program's name, returns the standard output as a string and throws when tmux fails | the shape of `OsascriptRunner`, with the two things that S21 checks |
| `runTmux` | exported; looks `tmux` up in the `PATH` of the `env` it is given, and applies the `timeout` it is given | S10 and S31 make a real time-out with a limit of 300 ms |
| failure | the error of a failed call has a message that holds what tmux printed; that of a time-out has the code `ETIMEDOUT` | what `execFileSync` gives |
| a call that prints nothing | `open` makes its id itself and does not read it from tmux's output | the stand-in for `run` answers an empty string |
| the global options | `-L` or `-S`, `-f /dev/null` and `-u` as separate arguments before tmux's command, in any order | S21 |
| the program of a session | shell, `-l`, `-i`, `-c`, command as five separate arguments in a row | S22 |
| the directory of a session | `-c` and the directory as two separate arguments of `new-session`, before the shell | S33, S34 |
| the user's account | read with `os.userInfo()` of `node:os`, when `open` is called | S33 and S34 replace that function |
| a caller without `HOME` | the account's home directory, then `/` | the order the ticket gives for the shell: the caller, the account, a fixed last value |
| a refused id | the action rejects with the message `not a tmux window id: <id>` | the spec's table of strings |
| the step in the workflows | `Install tmux` comes directly after `Build` in both files, in `ci.yml` with the keys `name` and `run` alone | the last step before the suite runs in each |

## Red Reasons

- S1 to S13 and S19 to S31, the first 26 tests of `test/e727-tmux-driver.test.mjs`: `Cannot find module … window-tmux.js`; the driver is not built yet.
- S32, S33 and S34 are green at their commit: the driver was built before they were written and already behaves this way. They have no entry in the manifest.
- S17: the steps before `Test` in `ci.yml` lack `Install tmux`.
- S18: the step names of `release.yml` lack `Install tmux`.

## How the tests were checked

- A scratch driver outside the worktree turned all tests of the new file green, on tmux 3.8a, and on 3.4 and 3.6a built from source for this check. It is deleted.
- 31 wrong variants of that driver each turned at least one test red, the one for the rule it broke.
- The command of S14 exits 0 with that driver in place: 17 tests fail with `tmux is not installed`, none is skipped or left to do.
- S32 to S34 were run against twelve wrong variants of the built driver in scratch copies, made by wrapping the driver and changing what it hands to tmux or when it reads the account. The unchanged wrapper left all 29 tests green. Eleven variants turned one of the three red and no other test: `send-keys` without `-l`, for every text and for `C-c` alone (S32); `/bin/bash` as the last shell, the `SHELL` of the driver's own process as the last shell, an empty shell of the account kept, an unreadable account not caught (S33); `/` without asking the account, the `HOME` of the driver's own process, an empty home directory of the account kept, an unreadable account not caught, the account's home directory passed on as `HOME` (S34). The twelfth, the account's home directory in place of the caller's `HOME`, turned S1 and S33 red.
- 20 further runs, four at a time, had no red test. With 15 copies at once one `open` failed once: macOS refused a new terminal (`fork failed: Device not configured`).
- No session, server, socket file or stand-in process was left behind.

## Observations

- tmux 3.2a, the version of Ubuntu 22.04, built from source on this Mac: `new-session -d -x 200 -y 50` makes a window of 80 by 23, so S1 and S29 are red there; the other tests are green. CI uses `ubuntu-latest`, which has 3.4 or 3.6a.
- Correction: this report said that `/bin/sh` as the last shell has no test, because a test cannot make an account without a shell. That was wrong. A test can replace `os.userInfo` with `mock.method` and call `syncBuiltinESMExports()`; S33 and S34 do so.
- The number of driver variants in code review round 1 is 44, of which 36 turned a test red and 8 did not (`review_reports/review_T-E727-01.md`). The six files `qa_reports/review_T-E727-0*.md` say 43 and 35, which that review names a miscount; they are the judge's evidence and are left as they were written.
