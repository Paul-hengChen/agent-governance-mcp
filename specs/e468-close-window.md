# e468-close-window

## Problem Statement
The lane launcher's close-only run (`--close-finished`, E465) sends `/exit` into each finished lane's window and
records the window closed without checking. In the conductor's real two-wave run one lane sat on Claude Code's
*Background work is running* prompt (its mailbox watch was still running) and the other exited to a shell
prompt; both windows still existed afterwards, yet both were recorded closed. The launch command
(`cd <worktree> && claude … -n <lane>`) leaves the shell alive after Claude Code exits, and the iTerm2 driver has
no close action. Ruling Q2 fixes this with one three-step close routine in `tools/lane-launch.ts`, shared with
the conductor (E466, wave 2): send `/exit` and answer `1` on the background-work prompt; open sessions so the
shell ends with Claude Code; wait, with a bound, for the window to disappear before recording it closed, else
force-close through the driver and check again, and report a window that still exists as not closed.

## User Stories
- As an integrator running `--close-finished`, I want a finished lane's window to be really gone when the run says it is closed, so that I do not have to hunt for leftover iTerm2 windows.
- As an integrator, I want a window that will not close to be named with its lane and window id and left unrecorded, so that the next close-only run tries it again.
- As the conductor (E466), I want to import the same close routine and session-open command builder, so that the integrator window is closed by exactly the launcher's rules.

## Acceptance Criteria
Ticket: docs/tickets/E468.md

Scenarios: S1, S2, S3, S4, S5, S6 (no `## Added during build` scenarios at the cut). S6 is
`device-or-person`: after code-reviewer PASS the ticket stops at `stopped — awaiting manual verification`
(`docs/ticket-format.md` *Status values*); the human checks it before the wave merges.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| close.done | `closed <lane> — window <id>` (existing `OUT.closed`, unchanged) | E465 spec Copy close.done; pinned by `test/e465-window.test.mjs` |
| close.notClosed | `not closed <lane> — window <id>` | authored-here — mirrors close.done so a reader greps both; must not start with `closed ` (e465 asserts no `closed t2`/`closed ` lines for kept windows) |
| close.exitLine | `/exit` (existing `EXIT_LINE`, unchanged) | ruling Q2 step 1 |
| close.backgroundMarker | `Background work is running` | `docs/discussions/2026-11-30-conductor-s9-findings.md` line 10 (recordings b_00210, b_00930) |
| close.backgroundAnswer | `1` | ruling Q2 step 1 (option 1, *Exit and stop tasks*) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The conductor's own use of the close routine and the session-open builder (E466, wave 2).
- `agc feature finish` closing windows first (E473); `docs/config.md` (ruling Q12).
- Any change to `launchCommand`'s return value (pinned by `test/e443b-window.test.mjs` line 246) or to the string
  the launch run passes to `driver.open` (the stand-in driver parses ` -n <lane>$`).
- Any edit to `test/e465-*.test.mjs` or to `test/e443b-*.test.mjs` other than `test/e443b-window.test.mjs`
  (forbidden to this lane; E468 needs no edit to `test/e443b-window.test.mjs`).
- E477 (same lane, separate feature after this one PASSes — see *Lane order*).

## Dependencies / Prerequisites
- **Rulings Q13–Q15 (human, 2026-11-30)**, `specs/fanout-conductor-s9.md` Decisions: E468 may change
  `test/fixtures/e443b/harness.mjs`; the ticket's `allowed paths` already carry it. This resolves the earlier
  batch-lane stop (the e465 S6 tests' stand-in window never disappeared after `/exit` and had no close action).
- **Forbidden reader that must stay green unedited — `test/e465-window.test.mjs` S6 (four tests):** after
  `--close-finished` the finished lane's window gets exactly `[["/exit", false], ["", true]]`, the run prints
  `closed t1 — window <id>`, the record has `windowClosed: true`, stopped lanes get nothing, and a second run sends
  no second `/exit`. So: (a) the stand-in window disappears after `/exit` (harness change), (b) the routine sends
  `1` only when the background-work marker appears after `/exit`, never otherwise, (c) once the window is gone
  the routine reads nothing from it (a `contents` call on a gone stand-in window throws — check `exists` first;
  a failed read is not a background prompt).
- **Stand-in clock:** `FakeClock` fires the test's `onPoll` hook on every sleep equal to `POLL_INTERVAL_MS`
  (15 000 ms). The close routine's wait sleeps must use a different interval, or a close-only run would fire
  poll hooks.
- **Harness changes (qa-engineer, T-E468-01)** in `test/fixtures/e443b/harness.mjs`: the stand-in window stops
  existing after it receives `/exit` plus Enter by default; per-window or per-lane switches for "shows the
  background-work prompt after `/exit`" (and goes away after `1`), "still exists after `/exit`", and "still exists
  after the forced close"; a `close(id)` action recorded in the timeline. Existing behaviour for every other
  write stays byte-identical, so `test/e443b-*.test.mjs` and `test/e465-*.test.mjs` stay green.
- **S2 placement (integrator scope, previous PM note):** the shell-ending form goes on a separate exported
  builder of the command the iTerm2 driver actually writes into the new session (e.g. `exec`, or `; exit`
  appended — interface detail), not on `launchCommand`. S2 is testable through `createItermDriver` with a stub
  `OsascriptRunner` capturing the argv of the open program, and/or the exported builder directly.
- **Interface details left to qa-engineer** (recorded in its report): the routine's name and signature (it
  takes the driver, clock and window id and returns closed / not closed), the `WindowDriver.close` method name,
  the wait bound and poll interval, the session-open builder's name and exact shell form.
- **Not-closed lane on a later run:** a lane reported not closed keeps `windowClosed` unset, so the next
  `--close-finished` run applies the routine again (behaviour E465 already decides for an unrecorded window).
- **Planner decision (batch lane, 2026-11-30) — one ticket per spec:** the PASS-time ticket check
  (`gates/ac-execution.ts`, `evaluateTicketAcceptance`) rejects a spec whose `Ticket:` lines cite two ticket files
  (`The spec cites more than one ticket file … cite exactly one`), and `docs/ticket-format.md` has no form for
  naming two. The lane therefore runs E468 then E477 as two consecutive features, as lane e469 did with
  E469 → E471 (`specs/e469-install-path.md` *Out of Scope*). The open-task check at PASS counts every open row of
  `.current/e468/tasks.md`, so E477's task rows are added when its feature opens, not now.
- **PM probe:** see *Probe*.
- External refs: none (no URL, design or tracker reference in the ticket; the discussion record is in-repo).

## Lane order
1. `e468-close-window` (this spec) — E468 S1–S6, tasks T-E468-01..02.
2. `e468-slash-fallback` (`specs/e468-slash-fallback.md`, cut after this feature's PASS) — E477 S1–S4: the
   exported start routine takes the prompt name; after a new `Unknown command` on
   `/mcp__agent-governance-mcp__<prompt>` it sends `/agent-governance-mcp:<prompt>`; both forms unknown still
   end in the existing bounded failure. Planned touches: `tools/lane-launch.ts`, `dist/tools/lane-launch.*`,
   `test/e443b-window.test.mjs` (A2-17 re-pinned to the new-form fallback), `test/fixtures/e443b/harness.mjs`
   (the new form can also answer `Unknown command`), `test/e477-*.test.mjs`; tasks T-E477-01 (qa) then
   T-E477-02 (sr).

## Lane Tasks
Lane tasks: T-E468-01 (qa-engineer: harness + S1–S5 red tests + expected-red list), T-E468-02 (sr-engineer:
close routine, driver close action, session-open builder, `--close-finished`, dist).

## Probe
PM probe, 2026-11-30, on base `6697aa17` (`node scripts/test-lock.mjs -- npm test`): exit 0, 5011 tests,
5008 pass, 0 fail, 3 skipped. No test is red on the base.

Expected readers of the change (by grep, not a patched run): `test/e465-window.test.mjs` S6 (four tests, forbidden)
— green only once the harness window disappears after `/exit`, which T-E468-01 does before T-E468-02 lands;
`test/e443b-window.test.mjs` line 246 (`launchCommand` verbatim) — untouched, the shell-ending form lives on a
separate builder; `test/e443b-scheduling`, `e443b-window`, `e465-config`, `e465-dependency`, `e465-window` import
the harness — the harness keeps every non-`/exit` write byte-identical. No other file calls `startSession`,
`createItermDriver` or `WindowDriver`. No compose golden or context-budget cap moves (no `content/**` change).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E468 | A closed window is really closed (S1–S6): exported close routine (`/exit`, `1` on the background-work prompt, bounded wait for the window to disappear, forced close through a new driver close action, re-check, not-closed line and no record); session-open builder whose shell ends with Claude Code, written by the iTerm2 driver; `--close-finished` uses the routine. S6 stops at awaiting manual verification after PASS | none | 6 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*`, `test/fixtures/e443b/harness.mjs`, `test/e468-*.test.mjs`, `specs/e468-*.md` | — |
