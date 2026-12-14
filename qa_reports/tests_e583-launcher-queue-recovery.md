# Tests — e583-launcher-queue-recovery (qa-engineer)

Ticket: `docs/tickets/E583.md` S1–S6. Tasks: T-E583-01 (S1–S5 tests), T-E583-06 (S6 comment edit).

Test-file placement: the dispatch brief's `Test-file placement` line (new file
`test/e583-launcher-queue-recovery.test.mjs`, creation pre-authorized; `test/e577-launcher-request-queue.test.mjs`
for S6 only). No existing file was extended with scenario tests.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e583-launcher-queue-recovery.test.mjs | S1 — A run that throws still handles the queued requests: after releasing the lock it re-takes it, relaunches the queued lane once as a direct --relaunch would, and ends with the original error; a later error is printed to stderr and dropped |
| S2 | test/e583-launcher-queue-recovery.test.mjs | S2 — A dead writer's temp file is removed at start: a run that takes the lock removes the request temp file whose name carries a dead pid and keeps the live writer's and the one with no pid |
| S3 | test/e583-launcher-queue-recovery.test.mjs | S3 — A request older than the run is handled with a note: a request whose time is before the run's start is announced on stdout with its ISO time, then handled as a direct --relaunch; one written at the run's start time gets no note |
| S4 | test/e583-launcher-queue-recovery.test.mjs | S4 — A just-created lock with no pid is held: with its mtime 5 s (and exactly 10 s) before the injected now, a plain run and a --relaunch leave the file, print the busy refusal with pid -1, exit 1 and queue nothing |
| S5 | test/e583-launcher-queue-recovery.test.mjs | S5 — An old lock with no pid is stale: with its mtime 15 s before the injected now, an invocation removes the file and takes the lock |
| S6 | — (command scenario) | the ticket's `Verification: command node -e ...` line; the judge runs it. Exits 0 after the T-E583-06 edit. |

Each S1–S5 scenario's `Verification:` line in the ticket now names its test (`test <file> — <title>`).

## Open Interface Details

- **S1 error injection**: the poll hook (`FakeClock.onPoll`, poll 1) runs invocation B (`--relaunch t1`, queued) and then throws a `RunBoom` error (not `StopRun`). The test asserts that `runCli` rejects with the same error object (`thrown === boom`), so the original error is re-thrown, not wrapped.
- **S1 "printed to stderr"**: the format is open. The test only requires some `deps.err` line to contain the later error's `message`. The second sub-case throws that later error from the poll hook while the relaunched lane is polled.
- **S1 "takes it again"**: checked by reading the lock in the first poll after the relaunch window opened: the lock pid is run A's.
- **S2 temp-file names**: dead `.<16-digit time>-583901-0.json.tmp` (pid not in `alivePids`), live `.<16-digit time>-583902-0.json.tmp` (pid in `alivePids`), no-pid `.leftover.json.tmp`. The test checks them at poll 1, while the run holds the lock, and again after the run. The request directory comes from the existing export `launchRequestDir(gitCommonDir)`.
- **S3 setup**: the request is written before the run with the existing export `writeLaunchRequest(dir, req, now, pid)`, at `CLOCK_START - 60000` (noted) and at `CLOCK_START` (no note: settled interpretation). The note must come before the relaunched line, appear once, and be on stdout only.
- **S4 "no readable pid"**: an empty lock file (the state between the exclusive create and the write). Its mtime is set with `fs.utimesSync` relative to the fake clock's start, which is the injected `now` that `acquireLaunchLock` receives (no sleep happens before the lock take). The test also covers the boundary at exactly 10 s (held, per the settled `now − mtime ≤ 10000` interpretation). "Does not remove the file" is checked as: the file exists and is still empty.
- **S4 `--relaunch` fixture**: the E577 `twoLanes` relaunch fixture, so a direct `--relaunch t1` would be accepted. The refusal can therefore only come from the lock.

## Red Reasons

- S1: a poll error leaves `runLaneLaunch` through the `finally` before the look at the queue after release. The queued relaunch is never handled (t1 keeps 1 window). The earlier assertions pass (B queued, original error re-thrown).
- S2: nothing removes request temp files when the lock is taken. The dead writer's temp file is still there at poll 1.
- S3: the `e583.queued-before-run` note is not built. The request is relaunched silently, and the relaunch assertions before the note check pass.
- S4: `acquireLaunchLock` removes any lock with no pid regardless of age, so the plain run takes the lock and runs (exit 0 instead of 1).

## Expected green before the build

- **S5 is green now and kept**: today's `acquireLaunchLock` already removes every lock with no readable pid. It is not in the expected-red manifest. It pins that the S4 change keeps an old lock with no pid stale.
- **S3's second half** (a request at the run's start time gets no note) is green today, but it sits in the same test as the red first half.
- **S6 command**: exits 0 after the comment edit.

## Runs (2026-12-14, before any build)

- `node --test test/e583-launcher-queue-recovery.test.mjs`: 5 tests, 1 pass (S5), 4 fail (S1–S4). Each fails at the intended assertion.
- `node --test test/e577-launcher-request-queue.test.mjs`, after the S6 comment edit: 8 tests, 8 pass. Only the opening comment changed (24 lines became 5 `//` lines plus the `Coded by` line); no test body was touched.
- The S6 command from the ticket: exit 0.
- Full suite not re-run. No file outside the two test files, the ticket's Verification lines and qa_reports was changed. The PM probe recorded the full suite green before the change.

## CI Runnability

Both files run headlessly under `node --test`. They use in-process stand-ins only (fake clock, fake window driver, temp git repos), with no human interaction and no real terminal.
