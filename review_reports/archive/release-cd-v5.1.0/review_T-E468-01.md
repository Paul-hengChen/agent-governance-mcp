# Review — T-E468-01, T-E468-02 (e468-close-window)

covers: T-E468-01, T-E468-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Scope: `git diff origin/main...HEAD` (merge-base rule; mid-wave base merge d6172ae3 in history). qa 2c1b220d (harness + `test/e468-close-window.test.mjs` + expected-red manifest + ticket `Verification:` lines); sr 97c7110d (`tools/lane-launch.ts` + `dist/tools/lane-launch.*`).
- Adds exported `closeWindow(driver, clock, windowId)` (`/exit`, `1` on a new background-work prompt, bounded wait `CLOSE_WAIT_MS`=20 000 at `CLOSE_POLL_MS`=1 000, forced `driver.close`, `CLOSE_RECHECKS`=3 re-checks), `WindowDriver.close` + iTerm2 `OSA_CLOSE`, `sessionOpenCommand(command)` = `<command>; exit` written by `createItermDriver().open`, and `--close-finished` routed through the routine with the new `OUT.notClosed` line.
- `launchCommand` return value and the string passed to `driver.open` are unchanged (tools/lane-launch.ts:387, S2 asserts `launchCommand` verbatim). No `test/e465-*` / `test/e443b-*` file in the diff; all 81 of their tests green unedited.
- Suite on a clean tree: 5016 tests / 5013 pass / 0 fail / 3 skipped. Committed `dist/` matches a fresh build (no dist diff after `npm test` prebuild).
- S6 (device-or-person) is pending manual verification: run `--close-finished` on one real finished lane with a mailbox watch running and confirm iTerm2 no longer lists the window. Verdict: APPROVED for S1–S5 and the code.

## AC Completeness
Spec AC = ticket `docs/tickets/E468.md` S1–S6.
- S1 — implemented — tools/lane-launch.ts:741-746 (new `Background work is running` count above baseline → send `1`); test S1 green, asserts `1` in that window only and nothing in the others.
- S2 — implemented — tools/lane-launch.ts:390-393 `sessionOpenCommand`, :839 driver `open` writes it via argv; test S2 green (real `/bin/sh`, shell does not survive, quoting of space/`'`/`$(...)` holds).
- S3 — implemented — tools/lane-launch.ts:747-756 (deadline loop, `driver.close`, re-check, "closed" only on definite `exists=false`); test S3 green.
- S4 — implemented — tools/lane-launch.ts:580-582 (`OUT.notClosed` printed, `windowClosed` left unset → retried next run); test S4 green including the retry run.
- S5 — implemented — tools/lane-launch.ts:580-584 + `export async function closeWindow` :729; test S5 green.
- S6 — pending manual verification (device-or-person; not runnable here). Coordinator sets the ticket to `stopped — awaiting manual verification`.

## Correctness
Tests (T-E468-01):
- Each automatable scenario S1–S5 has one test on the public interface (exports of `dist/tools/lane-launch.js`, the CLI `--close-finished` path via `runCli`) with outcome-checking assertions; titles match the ticket `Verification:` lines exactly (step 4a checked for all five).
- S2 includes a positive control (bare launch command leaves the shell alive) so the assertion cannot pass vacuously.
- Harness change (`test/fixtures/e443b/harness.mjs`) only alters behaviour for a submitted `/exit` / `1`; other writes keep the same `writes`, timeline and `Unknown command` behaviour — confirmed by the 81 e443b/e465 tests passing unedited.
- No findings.

Implementation (T-E468-02):
- `closeWindow` never throws: `exists` failure counts as still there (:731), `contents` failure is `undefined` (:732), send errors swallowed and judged by `exists` (:733-735), `driver.close` errors swallowed (:752). Gone-up-front short-circuits without reading a gone window (:736), satisfying the spec's "check `exists` first" constraint.
- The background answer branch `continue`s without sleeping, but only fires when the marker count strictly grows, so it is bounded by the number of new prompt lines; each `sendText` also advances the clock by `SEND_GAP_MS`. No livelock.
- `; exit` after `cd … && claude …`: `exit` runs whether `cd` or `claude` fails, so a failed `cd` also ends the window (the lane then lands in the existing start-failed / window-gone path) — consistent with S2's "no shell left".
- No close-routine sleep equals `POLL_INTERVAL_MS` (asserted in S1/S3/S4/S5).
- No findings.

## Quality
- optional — test/e468-close-window.test.mjs:1-21: `agc check — comments` long-block warning (21 lines, limit 7). Kept: it follows the header convention of the sibling `test/e465-window.test.mjs` and records the interface the test author decided; the interface part duplicates `qa_reports/tests_e468-close-window.md` and could be trimmed to a pointer.
- recommended — `docs/tickets/E468.md` and `docs/tickets/E477.md` still carry the `## Open question` sections from the pre-cut batch stop (f7693ad7), which rulings Q13–Q15 have since resolved (spec *Dependencies*). Stale bookkeeping, not a code defect; strip at merge or in the E477 cut.
- Naming and structure match the surrounding launcher code (`OUT.*`, `osascript` program arrays, `windowArg`).

## Architecture
No `specs/e468-close-window-architecture.md`. The routine sits beside `startSession` / `sendText` in `tools/lane-launch.ts`, exported for the conductor as the spec requires; the shell-ending form lives on a separate builder applied in the iTerm2 driver, not on `launchCommand`, exactly as the spec's *S2 placement* directs.

Owned-files boundary: `node scripts/fanout.mjs check specs/fanout-conductor-s9.md e468 --base origin/main` → 2 out of bounds, both ticket files (`docs/tickets/E468.md`, `docs/tickets/E477.md`): `Verification:` line edits (accepted bookkeeping) plus the pre-cut `Open question` sections and status lines written by the PM batch stop (19e59cba, f7693ad7, 6697aa17). No source or test file outside the lane's owned set. No `test/e465-*` / `test/e443b-*` edit.

## Security
- `OSA_CLOSE` is a fixed program; the window id reaches osascript only through argv after `windowArg` integer validation (tools/lane-launch.ts:831, :843); S3 asserts non-integer and empty ids are rejected before osascript runs.
- `sessionOpenCommand` appends a constant `; exit` to the already `shellQuote`d launch command; it is passed as argv to the open program, never interpolated into AppleScript. S2 proves `$(...)` in the worktree path does not execute.
- No secrets, no absolute local paths in the diff or evidence.

## Performance
No findings. Bounded wait: at most ~20 s of 1 s polls plus 3 re-checks per finished lane, only in the close-only run; each poll is one `exists` + one `contents` osascript call. No hot-path change to the launch/poll loop.

## Verdict
APPROVED — S1–S5 are implemented and proven by green, outcome-checking tests with the e443b/e465 suites green unedited and the launch command unchanged; S6 remains pending manual verification on a real iTerm2 window.

Negative control: not separately run; the expected-red manifest records all five tests red on the pre-implementation tree and S2 carries an in-test positive control.
