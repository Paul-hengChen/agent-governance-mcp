# Tests — e518-close-stopped-lane (T-E518-01, T-E518-02)

Author: qa-engineer (test author; no verdict). Ticket: `docs/tickets/E518.md`. Spec: `specs/e518-close-stopped-lane.md` (design decisions 1–7 binding).

Test-file placement: the dispatch brief's `Test-file placement` line (new files `test/e518-branch-read.test.mjs`, `test/e518-unreadable-local.test.mjs`, fixtures under `test/fixtures/e518/`, creation pre-authorized). No existing test file covers the integration-branch read. Existing close-pass tests (`test/e465-window.test.mjs`, `test/e468-close-window.test.mjs`) were not changed.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e518-branch-read.test.mjs | S1: done on the local integration branch closes the stopped lane's window, records it closed, prints closed, no kept line |
| S2 | test/e518-branch-read.test.mjs | S2: with no local integration branch, done on origin/<integration branch> closes the window as in S1, without a fetch |
| S3 | test/e518-branch-read.test.mjs | S3: a ticket still stopped on the integration branch keeps the window, leaves the record, prints the kept line |
| S4 | test/e518-branch-read.test.mjs | S4: two stopped tickets, one done and one still stopped on the integration branch, keep the window with the kept line |
| S5 | test/e518-unreadable-local.test.mjs | S5: an unreadable integration branch keeps the window, prints the kept line, exits 0 (subtests: `case 1: neither the local integration branch nor origin/<integration branch> exists`; `case 2: the local branch exists but no ticket file on it carries the id (origin reads done: no fall-through)`; `case 3: the manifest has no integration branch: line (a branch of the usual name reading done is not guessed)`) |
| S6 | test/e518-unreadable-local.test.mjs | S6: under knowledge local the primary checkout's ticket decides — done closes; not started or stopped keeps with the kept line (subtests: primary done closes; primary not started keeps; primary still stopped keeps — in each the integration branch reads the opposite, so it must not be consulted) |
| S7 | — | `command` scenario: the judge runs `npm run build && node --test test/e465-window.test.mjs test/e468-close-window.test.mjs test/e465-config.test.mjs test/e507-iterm-timeout.test.mjs test/e515-handover.test.mjs test/e466-wave-done.test.mjs` |
| S8 | test/e518-branch-read.test.mjs | S8: a ticket that reads not started on the existing local integration branch keeps the window, with no fall-through to origin |

Harness: `test/fixtures/e518/flow.mjs` over the E443b stand-ins (`test/fixtures/e443b/harness.mjs`: scripted window driver, fake clock, temp git primary under `os.tmpdir()`, removed with `fs.rmSync` by `cleanup`). Run 1 finishes the lane by a batch stop (worktree tickets `stopped — awaiting manual verification`); run 2 is `runLaneLaunchCli([manifest, "--close-finished"], deps)`. Branch reads are real git: local branch `integ/e443b-fixture` in the temp primary; `origin/<name>` from a real push to a bare repo registered as `origin` (S2) or a `git update-ref refs/remotes/origin/<name>` (S8, S5 case 2).

## Open Interface Details

- Close assertions reuse the existing contract: `/exit` submitted into the recorded window, `windowClosed: true`, `closed <lane> — window <id>` on `deps.out`. Keep assertions: zero writes to the window, the lane's launch record deep-equal to its pre-run copy, exactly one `kept <lane> — ticket stopped` line on `deps.out` (standard output, per decision 3), no `closed`/`not closed` line, run code 0.
- "No fetch" (decision 4, S2) is checked by recording every `deps.git` argv and asserting none contains `fetch` or `pull`. A git call made outside `deps.git` would not be seen; the spec routes git reads through `deps.git` (decision 5).
- S5 case 2 ("branch holds no ticket file with that id") is written as: the branch's `t1.md` reads `done` but under `id: T1-RENAMED`, so the test also pins match-by-id-not-file-name (decision 5). `origin/<name>` reads `done` there too, pinning no fall-through (decision 4).
- S5 case 3 creates a local branch of the usual name reading `done`, so a guessed branch name would wrongly close.
- S6 reads the primary's on-disk (uncommitted) ticket copy, as `laneTicketStatuses(primary, …)` does (decision 6).
- S5 and S6 are one test each with their cases as subtests (one test per scenario; a failing case does not hide the others).
- Ticket verification lines: SOP step 6 asks to rewrite `Verification: automated test` in `docs/tickets/E518.md`; that file is outside this hop's owned paths (brief: `test/e518-*`, `test/fixtures/e518/*`, `qa_reports/`, `.current/e518/**`), so it is left unchanged. The map above is the record.

## Red Reasons

- S1: window not closed — the close pass skips a lane with a stopped worktree ticket and has no integration-branch read (`/exit went into t1's window` fails).
- S2: same as S1, via `origin/<name>`.
- S3: window already kept today, but the `kept t1 — ticket stopped` line is not printed.
- S4: same as S3 (two tickets).
- S8: same as S3.
- S5 (all three cases): same as S3.
- S6 primary-done case: no knowledge-local second read, window not closed; the two keep cases: no kept line.

## Run

- `node --test test/e518-branch-read.test.mjs test/e518-unreadable-local.test.mjs`: 7 top-level tests (13 with subtests), 0 pass, all red at the intended assertion (fixture setup succeeds in each).
- Full suite `node scripts/test-lock.mjs -- npm test` (prebuild included): 5356 tests, 5340 pass, 13 fail, 3 skipped. The 13 failures are exactly the 7 new top-level tests plus their 6 subtests; no other test is red (PM baseline 5343 + 13 new = 5356; the e326 timing test flagged in the spec was green on this run). Build gate: zero compile errors (no source touched).
- CI runnability: headless, no iTerm2, no network (the "origin" is a local bare repo).
