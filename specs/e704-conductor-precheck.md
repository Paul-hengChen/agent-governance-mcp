# e704-conductor-precheck

## Problem Statement

`conductor.mjs open` is the only command that tells whether a conductor run can start, and when the run can start, it opens a window. It also stops at the first group of reasons, so a person repairs one condition only to learn about the next. After this change `conductor.mjs precheck --record <record>` goes through every start condition, prints one line per unmet condition, and opens nothing. It also checks what `open --record` leaves to a later step: that the record is where the run reads it, in the version of the checkout.

## User Stories

- As a person with approved tickets, I want every unmet start condition at once, so that I repair them in one go before I start the run.
- As an agent that hands over the start of a run, I want a command that only checks, so that I neither open a window nor read the source to find out what is missing.

## Acceptance Criteria

Ticket: docs/tickets/E704.md

- S1, S2, S3, S4, S5, S6, S7
- Added during build: S8, S9

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2, S3, S4, S5, S7, S8, S9, all in `test/e704-conductor-precheck.test.mjs` |
| command | S6 |

## Design

The ticket's Context is the contract. This section settles what it leaves to the build. The names of new functions are the builder's, except `conductorPrecheck`, which `tools/conductor.ts` exports beside `conductorOpen`.

### Checks and their order

There is no return between the checks. Each one adds at most its own reasons to a list, and the lines are printed in this order:

| # | check | reason | skipped when |
|---|---|---|---|
| 1 | the conductor's state file can be read | the `error` of `readConductorState` | no state file |
| 2 | no integrator window of a recorded run is open (the test of `openWith`: an open step and a window id) | `refusedOpen`; when the window check itself throws, `refusedStart(<window id>, <error text>)` | no state, or a state that check 1 reported |
| 3 | the workspace has an origin (`hostLookup`, with the run that `open` uses before its fetch) | `refusedNoRemote(<record key>)` | never |
| 4 | the launcher's checks (`deps.launcherChecks`) | `refusedLauncher(<reason>)`, one per reason, in the launcher's order | never |
| 5 | the target branch can be fetched | `refusedFetch(<branch>, <why>)` | check 3 reported |
| 6 | the record is where the run reads it | one of the three record reasons below | check 3 or check 5 reported |

- Exit 1 when the list has a reason, else the ready line on stdout and exit 0.
- `prHost` set to `"none"` counts as no origin even when a remote exists, as in `open`.
- When a state file cannot be parsed, the later checks go on as if there were no state.
- `openWith` keeps its early returns, its order and its output. The two share the existing helpers, not a common loop.

### The record (check 6)

The key is the record's path from the root of the primary checkout (`toPrimaryKey`). At most one reason, tried in this order:

1. The key is outside the primary checkout → `recordNotInPrimary`, whichever side the run reads. This is the only way a record that is read from the primary checkout can be missing: a file that does not exist was already refused with the usage.
2. `readConductorFile` finds nothing → `recordNotOnTarget`. A record that is only committed locally, or not committed at all, ends here.
3. The text it returns differs from the text of the file named on the command line → `recordDiffers`. With `"knowledge": "local"` both are the same file.

### Other output

- The line that names the target branch (`target main (origin default branch)` and its variants) goes to stdout as in `open`, just before the fetch. With no origin it is not printed.
- The hint `prHost not set — detected …` stays on stderr as in `open`. It is not a condition and does not change the exit code.
- The line of `open` about pull requests that wait for a person (`unattendedAfterMinutes`) is not printed: it is advice that follows a start, not a start condition.
- A directory that is not in a git repository gives `conductor: refused — …` and exit 1, from the code that every command shares.

### Nothing is written

`precheck` calls neither `save`, `ensureConductorMailbox` nor `appendConductorReply`, and of the window driver only `exists`. A state file and a mailbox that exist stay byte-identical; where there were none, none are created. Its only lasting effect is the `git fetch`.

### Arguments

- `precheck` takes `--record <record>` and optionally `--target <branch>`, under the rules of `open --record`: each flag once, no empty value, no branch that starts with `-`. Anything else, `--manifest` and `--wave` included, prints the usage and exits 2.
- A record that cannot be read prints `conductor: cannot read <record>: <why>` and the usage, and exits 2, through the code of `open`.
- `scripts/conductor.mjs` does not change: it passes the arguments on.

### Tests

`test/e704-conductor-precheck.test.mjs`, one test or more per scenario, no comments:

- The stand-in for the launcher's host files is the one in `test/e493-launcher-precheck.test.mjs`; the tests call `launcherRefusals` with it. S4 uses `resolveConductorPrHost` in place of the harness's fixed host answer, so that the repository without an origin is judged by the code.
- S1 and S4 compare the whole list of `not ready — ` lines, order included. S3 compares the bytes of the state file and of both mailbox files, and the driver's opens and writes. S8 has one driver whose `exists` throws.
- `USAGE` in `test/fixtures/e466/harness.mjs` gets the new part. Four existing files read it: `test/e466-window-state.test.mjs`, `test/e488-conductor-target.test.mjs`, `test/e490-wave-done-host.test.mjs` and `test/e699-answer.test.mjs`. They are not edited. Their tests that compare the usage are red until the build, so they are listed with the new tests in `qa_reports/expected-red_e704-conductor-precheck.txt`.

### The documents (S6)

- `docs/config.md`: the paragraph `doc.config` below is added as one line after the paragraph of *The conductor — what it reads*. Nothing above it moves, so the map's citation `docs/config.md:21` stays right.
- `docs/agent-map.md` cites `tools/conductor.ts` in three places, and the change moves all of them. The builder re-points each by content after the code task:

| map line | citation today | the code it must point at |
|---|---|---|
| 118 | `tools/conductor.ts:267` | `export function readConductorFile(` |
| 156 | `tools/conductor.ts:568-573` | the whole of `function loadLaunchState(` |
| 213 | `tools/conductor.ts:692-731` | the whole of `function planAfterWave(` |

`check:agent-map` only checks that a cited line exists, so the builder and code-reviewer compare the three with the code. The generated blocks do not change, and the rulings index already has the line for Q4.

## Copy / Strings

New texts. `${…}` are parameters; `—` is the em dash of the other lines.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| notReady | `not ready — ${reason}` | docs/tickets/E704.md, Context |
| ready | `ready — start the conductor prompt, then send ${record} as the next message` | docs/tickets/E704.md, Context |
| recordNotOnTarget | `${key} is not on origin/${branch}; fix: merge the record into ${branch}` | authored-here — docs/tickets/E704.md, S1: the words of `refusedNotOnTarget` with the fix |
| recordDiffers | `origin/${branch} has another version of ${key}; fix: bring the checkout up to date with origin/${branch}, or merge the change into ${branch}` | authored-here — docs/tickets/E704.md, S7 |
| recordNotInPrimary | `${key} is not in the primary checkout; fix: name the copy of the record in the primary checkout` | authored-here — docs/tickets/E704.md, S9: the words of `refusedNotInPrimary` with the fix |
| usage | in `CONDUCTOR_USAGE`, between `open (…)` and `close`: `precheck --record <record> [--target <branch>] \| ` (the backslash only escapes the table) | docs/tickets/E704.md, S5 |
| doc.config | the block below | authored-here — docs/tickets/E704.md, S6 |

The usage line then starts:

```
usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | precheck --record <record> [--target <branch>] | close | wake | …
```

`doc.config`:

```
To ask what still stops a run before you start it, run `node <agc>/scripts/conductor.mjs precheck --record <record> [--target <branch>]` in the primary checkout, where `<agc>` is the folder agc is installed in. It runs the checks of `open --record` and looks where the record is: the version in your checkout must be the one on the target branch (`origin/<target>`), or, under `"knowledge": "local"`, the record must be in the primary checkout. It goes through every check and prints one `not ready — <reason>` line for each condition that is not met. It opens no window, starts no session and writes neither `agc-conductor.json` nor the mailbox; it only runs the `git fetch` that `open` also runs. It exits 0 when all conditions are met and exits 1 otherwise; wrong arguments, or a record that cannot be read, print the usage and exit 2.
```

Reused from `CONDUCTOR_OUT` without a change, each after `not ready — ` in place of `conductor: refused — `:

| string id | text today |
|---|---|
| refusedOpen | `an integrator is already open — window ${id}; close it first` |
| refusedStart | `integrator window ${id}: ${why}` |
| refusedNoRemote | `no origin remote (prHost none): the conductor does not support this workspace yet; open a session with the integrator prompt and type fan-out ${record} — the integrator runs the lane launcher itself` |
| refusedLauncher | `the lane launcher would refuse: ${reason}` and, for two reasons, the fix of `LAUNCHER_FIX` |
| refusedFetch | `git fetch origin ${branch} failed: ${why}` |

The state file's reason is the text of `readConductorState`: `the conductor state ${file} does not parse; move it aside`.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A precheck for `--manifest`, and any start condition beyond those in the table.
- The role texts that tell an agent to run the command (E705).
- A change of the record that waits in an open pull request while the checkout is back on the target branch: nothing here can see it (docs/tickets/E704.md, Context).
- What `open` does when its window check throws, or when the record is outside the primary checkout.

## Dependencies / Prerequisites

- No open question: ruling Q4 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` and the ticket decide the behaviour. No external reference.
- Chain: qa-engineer → sr-engineer → code-reviewer, dispatch mode `feature`. No architect hop: one source module changes, there is no new module, data model or `schema_version`, and *Design* fixes the order, the texts and the arguments.
- The cut was tried on a scratch copy: every scenario gave the output described here, the 25 test files that read the harness passed with only its usage line moved, and the first half of the command of S6 passed. `scripts/conductor.mjs` needed no change.
- `check:agent-map` and `check:no-comments` exit 0 at the end. No tracked file holds an absolute path of a machine. Visual Structural Assertions are left out: the ticket has no design.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E704-01 | qa: the new test file for S1 to S5 and S7 to S9, the usage line of the shared harness, and the list of expected red tests | — | 2 | `test/e704-conductor-precheck.test.mjs`, `test/fixtures/e466/harness.mjs` |
| T-E704-02 | sr: `precheck` in the conductor: arguments, usage line, checks and texts (S1, S2, S3, S4, S5, S7, S8, S9) | T-E704-01 | 1 + dist | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E704-03 | sr: the paragraph on `precheck`, and the three citations of the map that T-E704-02 moved (S6) | T-E704-02 | 2 | `docs/config.md`, `docs/agent-map.md` |
