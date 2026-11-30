# Tests — e468-close-window (T-E468-01)

Ticket: `docs/tickets/E468.md` (S1–S6). Spec: `specs/e468-close-window.md`. No architecture file.
Test-file placement: dispatch brief `Test-file placement` line (pre-authorized new `test/e468-*.test.mjs`; modify
`test/fixtures/e443b/harness.mjs`). New file: `test/e468-close-window.test.mjs`. No `test/fixtures/e468/**` needed.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e468-close-window.test.mjs | S1: the close routine answers the background-work prompt with 1 in that window only |
| S2 | test/e468-close-window.test.mjs | S2: the command the iTerm2 driver writes into a new session leaves no shell after Claude Code exits |
| S3 | test/e468-close-window.test.mjs | S3: a window still there after the bounded wait is force-closed through the driver, re-checked, then reported closed |
| S4 | test/e468-close-window.test.mjs | S4: a window still there after the forced close is reported not closed, left unrecorded, and retried on the next run |
| S5 | test/e468-close-window.test.mjs | S5: --close-finished records and prints closed only after the driver reports the window gone; closeWindow is exported |
| S6 | — (device-or-person) | judge/human: run `--close-finished` on one real finished lane with a mailbox watch running; iTerm2 must no longer list the window |

## Open Interface Details

All in `tools/lane-launch.ts` (exported, built to `dist/tools/lane-launch.js`):

- `closeWindow(driver: WindowDriver, clock: Clock, windowId: string): Promise<"closed" | "not closed">` — the
  shared three-step routine. Reason: the spec names its inputs (driver, clock, window id) and two outcomes; string
  literals keep the conductor's call site readable. Behaviour pinned: sends `/exit` (any send form: text +
  Enter or one newline write); answers `1` only in a window whose text shows a new `Background work is running`
  after `/exit`; never sends `1` otherwise; waits on `driver.exists` until gone; after at least `CLOSE_WAIT_MS` of
  clock sleeps since `/exit` calls `driver.close(windowId)` once, then checks `driver.exists` again; "closed" only on
  a definite `false`. No forced close when the window is gone in time. Must not read `contents` of a gone window
  without catching (the stand-in throws).
- `CLOSE_WAIT_MS: number` — finite, > 0 (the bound before the forced close). Value left to sr-engineer.
- `CLOSE_POLL_MS: number` — > 0 and `!== POLL_INTERVAL_MS` (the stand-in clock fires the launcher's poll hook on
  15 000 ms sleeps). The routine and a close-only run must make no 15 000 ms sleep (asserted).
- `WindowDriver.close(windowId: string): Promise<void>` — new required method. `createItermDriver().close`: one
  fixed osascript program containing `close`, window id through argv only (`["42"]`), a non-integer or empty id
  rejects without running osascript (same `windowArg` rule as the other actions).
- `sessionOpenCommand(command: string): string` — takes the string the run passes to `driver.open`
  (`launchCommand(...)`, unchanged) and returns what `createItermDriver().open` writes into the new session
  (argv `[sessionOpenCommand(command)]`). Exact shell form left to sr-engineer (e.g. `<command>; exit`); pinned by
  behaviour: typed into `/bin/sh` with a stand-in `claude` on PATH, Claude runs in the worktree with the same
  argv and the shell does not run the next line; quoting of a worktree path with a space, `'` and `$(...)` holds.
  Taking the command (not worktree + lane) lets the conductor wrap its own integrator command too.
- Not-closed line: `not closed <lane> — window <id>` (spec Copy close.notClosed), accepted on stdout or stderr;
  no line starting `closed ` for that lane, and `windowClosed` stays unset so the next run retries.

## Harness change (`test/fixtures/e443b/harness.mjs`)

- New exports: `EXIT_LINE`, `BACKGROUND_MARKER` (`Background work is running`), `BACKGROUND_ANSWER` (`1`),
  `BACKGROUND_PROMPT` (marker line plus the three options, with box-drawing glyphs in front).
- `FakeDriver` tracks the submitted line per window (newline-NO text joined with the next newline-YES write).
  A submitted `/exit` makes the window stop existing by default. Per-lane Sets: `backgroundOnExit` (`/exit`
  shows `BACKGROUND_PROMPT`; a submitted `1` then ends the window), `stayAfterExit` (still exists after `/exit`
  and after `1`), `stayAfterClose` (still exists after `close`). New `close(id)`: pushed to `closes` and to the
  timeline as `{ kind: "close", id }`; the window is gone unless its lane is in `stayAfterClose`.
- Every other write is byte-identical (same `writes`, timeline and `Unknown command` behaviour). Verified: the
  81 tests of `test/e443b-*.test.mjs` + `test/e465-*.test.mjs` pass unedited on the current `dist/` with the new
  harness.

## Satisfiability check

The five tests were run once against a throwaway prototype patched into `dist/tools/lane-launch.js` (then
restored with `git checkout`; not committed): 5/5 E468 + 81/81 e443b/e465 green. So the contract can be met
without touching any forbidden test.

## Red Reasons

- S1: `closeWindow` not exported (typeof undefined).
- S2: `sessionOpenCommand` not exported; `createItermDriver().open` writes the bare launch command, which leaves
  the shell alive.
- S3: `closeWindow`, `CLOSE_WAIT_MS`, `CLOSE_POLL_MS` and `createItermDriver().close` not built.
- S4: `closeWindow` not exported; `--close-finished` records `windowClosed: true` and prints `closed t1 …`
  without checking.
- S5: `closeWindow` not exported; `--close-finished` prints closed without asking the driver whether the window
  still exists.

## CI Runnability

Headless: stand-in driver and clock, temp git repos under `os.tmpdir()`, S2 spawns `/bin/sh` with a stub
`claude` on PATH (skipped on win32). No iTerm2, no network, no human interaction.
