# E728 — windows in iTerm2 or in tmux

## Acceptance Criteria

Ticket: docs/tickets/E728.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3, S4 | T-E728-01 | T-E728-05 |
| S5 | T-E728-01 | T-E728-05, T-E728-06 |
| S6 | T-E728-01 | T-E728-05 |
| S7 | T-E728-02 (and the host-driver assertion in T-E728-04) | T-E728-05, T-E728-06 |
| S8 | T-E728-02 | T-E728-05, T-E728-06 |
| S9 | T-E728-01 | T-E728-05 |
| S10 | T-E728-04 | T-E728-07 |
| S11 | `command` (the test title is T-E728-04) | T-E728-08 |
| S12 | T-E728-02 | holds already |
| S13, S14 | `command` | T-E728-07 |
| S15 | `command` | T-E728-08 |
| S16 | `device-or-person` | T-E728-05, T-E728-06 |
| S17 | `command` | T-E728-09 |
| S18, S19 | T-E728-01 | T-E728-05 |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| refuse.neither | `neither iTerm2 nor tmux is installed; the windows open in one of them` | `docs/tickets/E728.md`, Context table |
| refuse.linux-no-tmux | `tmux is not installed; on Linux the windows open only in tmux` | `docs/tickets/E728.md`, Context table |
| refuse.switch-tmux | `agc.windowDriver is tmux, and tmux is not installed` | `docs/tickets/E728.md`, Context table |
| refuse.switch-iterm2 | `agc.windowDriver is iterm2, and iTerm2 is not installed` | `docs/tickets/E728.md`, Context table |
| refuse.switch-value | `agc.windowDriver is "<value>"; it is iterm2 or tmux` | `docs/tickets/E728.md`, Context table |
| refuse.system | `on this system the launcher opens no windows; it opens them on macOS and on Linux` | `docs/tickets/E728.md`, Context table |
| fix.neither | `; fix: install iTerm2 or tmux` | `docs/tickets/E728.md`, fix table |
| fix.linux-no-tmux | `; fix: install tmux` | `docs/tickets/E728.md`, fix table |
| fix.switch-tmux | `; fix: install tmux, or run git config --unset agc.windowDriver` | `docs/tickets/E728.md`, fix table |
| fix.switch-iterm2 | `; fix: install iTerm2 on a Mac, or run git config --unset agc.windowDriver` | `docs/tickets/E728.md`, fix table |
| intro.conductor | `The conductor needs Claude Code on a Mac with iTerm2, or on a Mac or Linux with tmux` | `docs/tickets/E728.md`, Context, documents |
| readme.condition | `on a Mac with iTerm2, or on a Mac or Linux with tmux` | `docs/tickets/E728.md`, Context, documents |
| readme.limit | `**Automated waves need iTerm2 on a Mac, or tmux on a Mac or on Linux.** Elsewhere you run lanes by hand. On Linux the tmux windows were tested with a stand-in program only: no real run has been made there yet.` | `docs/tickets/E728.md`, Context, documents |
| config.start-condition | `A program that opens the windows` | `docs/tickets/E728.md`, Context, documents |
| config.windows-heading | `### The windows — iTerm2 or tmux` | `docs/tickets/E728.md`, Context, documents |
| contract.item | `iTerm2 or tmux` | `docs/tickets/E728.md`, Context, documents |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | authored-here: the feature has no visual surface |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- E727 is merged. `tools/window-tmux.ts` exports `createTmuxDriver(options?: { socketName?, socketPath?, env?, run? }): WindowDriver`, `runTmux`, `TMUX_TIMEOUT_MS` and `TMUX_SOCKET_NAME` (`agc`). Nothing calls it yet. That file takes only types from `tools/lane-launch.ts` (`import type`), and a test of the earlier ticket holds that: the launcher may import the driver, not the other way round. This cut plans no change to it.
- The ticket's line numbers are of `main` @ `0fc05166`; the lane base is `d028b68cc35ea6f616db5ab994a95b7c33ae815e`.
- `scripts/**` and `bin/**` are not this lane's. `scripts/lane-launch.mjs`, `scripts/conductor.mjs` and `bin/agc-init.mjs` call `createHostDeps()` and `createConductorHostDeps()` with no argument, and the launcher knows its clone only after it resolves the manifest's path. So the choice and the driver are bound to the clone without a change to those callers.
- The shape of the four facts in the launcher's dependencies, and the names around them, are the test author's to fix (ticket, *Existing tests*).
- Scope of the lane row: the code of the iTerm2 driver stays where it is and as it is; no real run on Linux; no setup of a machine in the cloud. `docs/agent-map.md` and `content/server-introduction.md` belong to this lane in wave 2. In `docs/tickets/E714.md` only the verification line of its scenario S17 changes.
- S16 is the human's own check, made after the merge. No simulation stands in for it. The lane runs to PASS and the ticket then stops as `stopped — awaiting manual verification`.
- The order of the stand-ins: T-E728-03 and T-E728-04 keep the old member that says whether iTerm2 is installed beside the new one. T-E728-10 removes it after the build. qa-engineer gets that task by a return from sr-engineer, which counts toward the `sr_return` cap; plan no other use of that return for it.
- T-E728-09 is the last build task: the citations move with every earlier source and document change. The `--cites` command of S17 runs after commit. A later source or document change means checking the citations again.
- S12 holds before the build, so its test is not on the list of expected reds.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E728-01 | qa-engineer: tests of the choice, the switch, the launcher's refusal and the host-check paths (S1–S6, S9, S18, S19) | none | 1 | `test/e728-window-choice.test.mjs` |
| T-E728-02 | qa-engineer: tests of the host drivers, the conductor's reasons and fixes, and a window of the other kind (S7, S8, S12) | none | 1 | `test/e728-window-drivers.test.mjs` |
| T-E728-03 | qa-engineer: shared stand-ins take the four facts with the old member kept; the tests that go through them follow | none | 6 | `test/fixtures/e443b/harness.mjs`, `test/fixtures/e466/harness.mjs`, `test/e443b-window.test.mjs`, `test/e443b-scheduling.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`, `test/e552-resume-ruled-ticket.test.mjs` |
| T-E728-04 | qa-engineer: the other stand-ins and pinned sentences, the old member kept; the retitled introduction test (S10) | T-E728-03 | 5 | `test/e466-rotation.test.mjs`, `test/e493-launcher-precheck.test.mjs`, `test/e577-launcher-request-queue.test.mjs`, `test/e704-conductor-precheck.test.mjs`, `test/e714-served-rules.test.mjs` |
| T-E728-05 | sr-engineer: the launcher chooses the kind of window, refuses with its reason, reads Linux's settings file and holds the chosen driver | T-E728-01, T-E728-02, T-E728-04 | 2 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E728-06 | sr-engineer: the conductor holds the driver of the choice and adds each reason's fix | T-E728-05 | 2 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E728-07 | sr-engineer: the introduction, the README and the config document (S10, S13, S14) | T-E728-06 | 3 | `content/server-introduction.md`, `README.md`, `docs/config.md` |
| T-E728-08 | sr-engineer: the contract document and the earlier ticket's verification line (S11, S15) | T-E728-07 | 2 | `docs/bridge-contract.md`, `docs/tickets/E714.md` |
| T-E728-09 | sr-engineer: the architecture map's line citations, last of the build (S17) | T-E728-08 | 1 | `docs/agent-map.md` |
| T-E728-10 | qa-engineer: remove the old member from the stand-ins, after the build and by sr-engineer's return | T-E728-09 | 8 | `test/fixtures/e443b/harness.mjs`, `test/e443b-scheduling.test.mjs`, `test/e493-launcher-precheck.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs`, `test/e552-resume-ruled-ticket.test.mjs`, `test/e577-launcher-request-queue.test.mjs`, `test/e704-conductor-precheck.test.mjs`, `test/e714-served-rules.test.mjs` |
