# Tests — e582-two-accepted-relaunch (T-E582-01)

Test-file placement: brief's `Test-file placement` line — added to the existing `test/e575-relaunch-accepted.test.mjs` (no new file).
Test commit: 31df9c03. Run after commit (tree clean apart from `.current/e582/` governance files):
`node --test test/e575-relaunch-accepted.test.mjs` → 7 tests, 7 pass, 0 fail.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| E582 S1 | test/e575-relaunch-accepted.test.mjs | E582 S1 — two accepted tickets relaunch the lane once |

## Open Interface Details

- Test title prefixed `E582 S1 — ` so it is distinct from the file's E575 `S1 — …` test and unambiguous for `scripts/check-scenario-tests.mjs`, which matches a ticket's `Verification: test <file> — <title>` line against file + full title.
- Ticket Verification line NOT edited: the brief limits writes to the test file, `qa_reports/` and `.current/e582/` (ticket allowed paths: the test file only). Whoever may edit `docs/tickets/E582.md` should set S1's line to:
  `Verification: test test/e575-relaunch-accepted.test.mjs — E582 S1 — two accepted tickets relaunch the lane once`
  Until then the checker sees S1 as `automated test` (unnamed), so it does not check it.
- T2's acceptance row content chosen as `驗收 T2 S2：通過，手機上看過。` (space form, distinct text from T1 so order is observable).
- The run is ended by a new lane report written on poll 2 (as the E575 S1 test does), so exit 0 is the natural end of the run.

## Red Reasons

None. The test is green on first run: `relaunch()` already iterates every stopped ticket (PM's expectation). Expected-red manifest: none (no red test), so `qa_reports/expected-red_e582-two-accepted-relaunch.txt` is not written. sr-engineer: nothing to build.

## CI Runnability

Headless, no human interaction (`npm test` / `node --test`).
