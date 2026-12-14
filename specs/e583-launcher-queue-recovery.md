# e583-launcher-queue-recovery

## Problem Statement
The launcher's request queue (E577) and launch lock have four gaps found in review (`docs/discussions/2026-12-14-wave1-review-followups.md`, R1–R5, R8, R10–R12). When `run.run()` throws, `runLaneLaunch`'s `finally` releases the lock and the exception leaves before the look at queued requests after the release, so a request whose writer already printed "queued" waits for the next run of that manifest. `writeLaunchRequest` writes `.<name>.tmp` then renames it; a crash between the two leaves a temp file that nothing removes. A request queued for a run that then crashed is picked up by the next run silently. `acquireLaunchLock` removes a lock whose pid it cannot read, so a reader that sees the file between another process's exclusive create and its write deletes a live lock. Separately, `test/e577-launcher-request-queue.test.mjs` opens with a 24-line comment, over the comment-length limit `agc check` reports.

## User Stories
- As the integrator, I want a queued `--relaunch` to be handled even when the running launcher run throws, so that a request the launcher said was queued is not left waiting for a later run.
- As the integrator, I want temp files of crashed request writers removed when a launcher run starts, so that the request directory does not collect debris.
- As the integrator, I want a note when a run handles a request queued before it started, so that a request left over from a crashed run is not acted on silently.
- As the integrator, I want a lock that was just created and not yet written to stay held, so that a second invocation never deletes a live run's lock.
- As a maintainer, I want the E577 test file's opening comment short and pointing at its ticket, so that `agc check` stops reporting it.

## Acceptance Criteria
Ticket: docs/tickets/E583.md
- S1, S2, S3, S4, S5, S6

Build notes (guidance; the ticket file is the contract). Each follows from the ticket text, the rulings or current code; none is an option for the human:
- **S1** — in `runLaneLaunch`'s lock loop (`tools/lane-launch.ts` `for (let first = true; ; first = false)`), an error thrown inside the `try` is held, not propagated: the `finally` still releases the lock, the existing "released first, looked at after" step runs unchanged (re-take, or the current rule when the re-take fails, per R2), and later iterations call `serve()` as today. Once an error is held, every later error thrown in that loop is printed to stderr and dropped (R12). Where the loop would `return code`, it throws the held error instead when one is held. Each request is claimed (unlinked) before it is handled, so it is handled at most once.
- **S2** — when a run (any manifest) has taken the lock, it removes every request-directory file named `.<16-digit time>-<pid>-<seq>.json.tmp` (the name `writeLaunchRequest` builds) whose pid `deps.isPidAlive` reports dead; a temp file whose name does not carry a pid in that shape, and one whose pid is alive, stay. A missing request directory is not an error.
- **S3** — "this run started" is the `now` of this invocation's first successful `acquireLaunchLock` (the time the lock's `startedAt` records); a re-take later in the same invocation does not move it. A request's time is the leading 16-digit field of its file name. Before handling a claimed request whose time is strictly earlier than that start, the run prints the line in *Copy / Strings* (`e583.queued-before-run`) to stdout via `deps.out`, then handles the request exactly as today. It applies at every place this run claims a request for handling (`drain()` and the unreadable-launch-state refusal loop in `runLaneLaunch`).
- **S4 / S5** — in `acquireLaunchLock`, a lock with no readable pid is compared by its mtime against the `now` argument (the injected clock, R11; never `Date.now()`): `now - mtimeMs <= 10_000` (a mtime ahead of `now` included) counts as held and returns `{ ok: false, pid: -1 }` with no `manifest`, so `enqueueOrRefuse` prints the current busy refusal and nothing is queued (R10); only `now - mtimeMs > 10_000` removes the file and retries as today. A lock that vanishes between the read and the stat is retried as today.
- **S6** — `test/e577-launcher-request-queue.test.mjs` lines 1–24 become a comment of at most 7 `//` lines that names `docs/tickets/E577.md` and no `qa_reports/` path; the test bodies do not change.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| e583.queued-before-run | `lane-launch: handling a request queued at <ISO time>, before this run started` | docs/tickets/E583.md S3 (`<ISO time>` = the request's time in `toISOString()` form) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The queue's file format and name; refusal reasons (ticket E583 *Out of scope*).
- `docs/agent-map.md` line references into `tools/lane-launch.ts` (E584, wave 2).
- `scripts/lane-launch.mjs` and every file outside the e583 row's 擁有 cell of `specs/fanout-e580-e585.md`.

## Dependencies / Prerequisites
- E578 (ticket `depends on`), merged on `main`.
- No `design/e583-launcher-queue-recovery.md`; mode = no-design (Visual Structural Assertions omitted).
- No external references in the ticket (Resource Audit: zero hits).
- Chain (manifest *交給 lane 的 PM*): qa-engineer writes the S1–S5 tests in the new file `test/e583-launcher-queue-recovery.test.mjs` (placement decided at this cut, as the ticket asks) and records `qa_reports/expected-red_e583-launcher-queue-recovery.txt`; qa-engineer also owns the S6 comment edit because `test/` is qa-engineer's (addendum §2); sr-engineer builds `tools/lane-launch.ts` and the tracked `dist/tools/lane-launch.*` (`npm run build`) without editing qa's tests; code-reviewer judges, runs the S6 command and writes PASS.
- E577's tests run the second invocation with its own fake clock starting at the same instant as the running run's start, so their requests carry the run's start time and get no S3 note (the ticket's "a request written at the run's start time gets no note"); `test/e577-launcher-request-queue.test.mjs` output assertions are expected to stay green.
- Probe (full suite, `node scripts/test-lock.mjs -- npm test`, before any change, 2026-12-14): exit 0, 5386 tests, 5383 pass, 0 fail, 3 skipped — no red test in any file.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E583-01 | qa-engineer: write the E583 S1–S5 tests in a new file and the expected-red manifest | none | 1 | `test/e583-launcher-queue-recovery.test.mjs` | — |
| T-E583-02 | sr-engineer: S1 — a run that throws still releases, re-takes the lock, handles queued requests once, prints later errors to stderr and ends with the original error | T-E583-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.js`, `dist/tools/lane-launch.js.map`, `dist/tools/lane-launch.d.ts`, `dist/tools/lane-launch.d.ts.map` | — |
| T-E583-03 | sr-engineer: S2 — on taking the lock, remove request temp files of dead writers only | T-E583-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.js`, `dist/tools/lane-launch.js.map`, `dist/tools/lane-launch.d.ts`, `dist/tools/lane-launch.d.ts.map` | — |
| T-E583-04 | sr-engineer: S3 — print `e583.queued-before-run` before handling a request older than the run's first lock | T-E583-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.js`, `dist/tools/lane-launch.js.map`, `dist/tools/lane-launch.d.ts`, `dist/tools/lane-launch.d.ts.map` | — |
| T-E583-05 | sr-engineer: S4, S5 — a no-pid lock is held when its mtime is within 10 s of the injected `now`, stale only after | T-E583-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.js`, `dist/tools/lane-launch.js.map`, `dist/tools/lane-launch.d.ts`, `dist/tools/lane-launch.d.ts.map` | — |
| T-E583-06 | qa-engineer: S6 — shorten the E577 test file's opening comment to at most 7 lines pointing at `docs/tickets/E577.md` | none | 1 | `test/e577-launcher-request-queue.test.mjs` | — |
