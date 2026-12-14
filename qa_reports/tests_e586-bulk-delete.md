# QA test report — e586-bulk-delete (T-E586-01)

Author: qa-engineer, 2026-12-14. Ticket: `docs/tickets/E586.md` (S1–S9). Placement branch acted on: the dispatch
brief's `Test-file placement` line (four existing test files only, no new test file).

## Scenario → Test Map

| scenario | test file | test name / disposition |
|---|---|---|
| S1 | — | `command` scenario; judge runs the ticket's node one-liner |
| S2 | — | `command` scenario; judge runs the ticket's `test -z "$(git ls-files …)"` |
| S3 | `test/e299-check-bookkeeping.test.mjs` | `E586-S3: in a repository with docs/backlog.md and no docs/v4.0.0-new-tickets.md, the check runs checks (1) and (4) and never stops with `cannot run` for the queue file` |
| S4 | — | `command` scenario; judge runs `node scripts/check-bookkeeping.mjs` |
| S5 | `test/agc-adapters.test.mjs` | `E104(ii)` deleted, `E104(i)` kept, block comment reworded to E104(i) only; judge runs the S5 command |
| S6 | — | `command` scenario (addendum edit is sr-engineer's T-E586-03) |
| S7 | — | `command` scenario |
| S8 | — | `command` scenario (`npm run check:agent-map`) |
| S9 | `test/e299-check-bookkeeping.test.mjs` | `EXIT-0-CLEAN (AC15, E549 re-pin of EXIT-0-WITH-NOTES, E586 re-pin): …` (OK line re-pinned, same `assert.equal` kind) and `EXIT-2 (AC15, E586 re-pin): …` (missing-queue case removed; backlog and no-git cases kept, same assertion kinds). Judge runs `node --test test/e299-check-bookkeeping.test.mjs` |

Other changes (R12): the six `QUEUE-*` tests and `QUEUE_HEAD` / `qrow` / `queue` / the queue entry in `mkFixture`
are deleted from e299, with a retired-section comment like check (2)'s; `QUEUE_HEAD` and the queue-file write are
removed from `test/e158-range-subject.test.mjs` and `test/e549-cite-prs-remove-reports.test.mjs` (the e549 fixture
comment no longer names the queue file). No test in the four files writes or reads `docs/v4.0.0-new-tickets.md`;
the S3 test names it only in its title and in a `doesNotMatch` on the output.

## Open Interface Details

- OK line of `check:bookkeeping` after check (3) is removed: `check:bookkeeping — OK (<n> ticket row(s), <m> decision row(s) checked)` — the existing line with the `queue row(s)` count deleted and nothing else changed (keeps ROOT-FROM-SCRIPT-LOCATION's `OK \(1 ticket row\(s\)` prefix match valid). Pinned in EXIT-0-CLEAN and E586-S3.
- S3 proves "checks (1) and (4) run" two ways in one test: the clean run's OK line counts both ticket and decision rows, and a run with a duplicate id plus a bad decision date reports both findings at exit 1.

## Red Reasons

All 28 reds (manifest `qa_reports/expected-red_e586-bulk-delete.txt`) have one cause: the current
`scripts/check-bookkeeping.mjs` still runs check (3) and exits 2 with `cannot run: docs/v4.0.0-new-tickets.md is
unreadable (ENOENT)` before checks (1) and (4); the fixtures no longer carry that file. Green after T-E586-03.

- e299: 21 tests (every fixture-spawning test, including E586-S3, EXIT-0-CLEAN and EXIT-2) — queue file missing → exit 2.
- e158: 5 `AC-E158-4*` tests — queue file missing → exit 2 with the queue stderr line instead of the expected one.
- e549: S1, S2 — queue file missing → exit 2.
- agc-adapters: no red (E104(ii) deleted; E104(i) green).

Deviation from the spec's PM probe note: it says the e158/e549 queue fixture lines "stay green either way". They do
not against the current script: removing the queue file from a fixture makes `readRequired` exit 2. They are on the
manifest and go green with T-E586-03; no change of scope.

## CI Runnability

`node --test` on the four files runs headless, no interaction.
