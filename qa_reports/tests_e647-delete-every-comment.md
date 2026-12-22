# Test report — e647-delete-every-comment (T-E647-01, T-E647-02)

Placement: the dispatch brief's `Test-file placement` line — six existing test files, no new one.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S8 | `test/e558-wiring.test.mjs` | E647 S8: pretest runs the build, then check:agent-map, then check:no-comments, and nothing else, and CI runs check:no-comments in its own last step |
| S1–S7, S9–S13 | none, command | the command in each scenario of `docs/tickets/E647.md` |

Existing tests changed for this ticket:

| test file | change | now |
|---|---|---|
| `test/e513-trial.test.mjs` | S8 no longer reads the comment header; new title, named by E513 S8 | green |
| `test/error-code-contract.test.mjs` | the doc-file mapping test with its parser and the E592 count comments test are gone; E606 S9 is a command | green |
| `test/e408-core-task-alias-tail.test.mjs` | two assertions on deleted comments of `tools/role.ts` are gone, four stay | green |
| `test/check-no-comments.test.mjs` | the E646 S6 and S14 tests and the ratchet rows of E646 S12 are gone; E646 S6 and S14 are a command | green |
| `test/e558-wiring.test.mjs` | the E646 S7 test became the E647 S8 test, named by E646 S7 too; the E558 S8 test checks that `Check agent map` comes right after `Check ticket scenario tests` | E647 S8 red, E558 S8 green |
| `test/e427-ci-wiring.test.mjs` | after `Check ticket scenario tests` come `Check agent map` and `Check no comments`, and nothing else | red |

## Open Interface Details

- None open: the spec fixes the script name, the `pretest` text and the three keys of the CI step.
- The E646 S12 row "two modes at once" used `--ratchet` with `--same-code`. It now uses `--same-code` with `--cites`, so the case stays covered; it exits 2 today and must still do so without the ratchet mode.

## Red Reasons

- E647 S8: `package.json` has no `check:no-comments` script and `pretest` ends with the ratchet. The test stops there; its second assertion, on the last CI step, is red too, because that step is `Check agent map`.
- AC14: `.github/workflows/ci.yml` has no `Check no comments` step after `Check agent map`.

## Runs

- Full suite (`node scripts/test-lock.mjs -- npm test`) at `928bf027`, source comments still in place: 5143 tests, 5141 pass, 2 fail; the 2 are the manifest's. The base had 5147; four tests are deleted.
- The two wiring files in a scratch directory with the spec's edits to `package.json` and `ci.yml`: all pass. They fail when the CI step is missing, has no `if`, is not last or stands before the map check, when `pretest` keeps the ratchet, and when the package script is missing.
- The commands of E647 S5 and S6 and of E606 S9: exit 0. The command that E646 S6 and S14 now name fails until T-E647-05 adds the script.
- `node scripts/check-tickets.mjs` on E513, E606, E646 and E647: 0 problems. `node scripts/check-doc-reads.mjs` on the six test files: exit 0.
- No done ticket names a deleted or retitled test (old titles searched in `docs/tickets/`).
- Headless, no network.

## Review round 1

- Finding (`review_reports/review_T-E647-01.md`): the diff added five comment lines in three test files. They are deleted, not reworded, together with the rest of the block each stood in: `test/e408-core-task-alias-tail.test.mjs` lines 2-6, `test/e513-trial.test.mjs` lines 241-242, `test/e558-wiring.test.mjs` lines 2-6. No title, assertion or code line changed.
- No test is new or changed, so the manifest keeps its two entries; both have been green since T-E647-05.
- Runs: the three files, 17 tests, 17 pass; the commands of E647 S5 and S6 exit 0; `node bin/agc-init.mjs check` lists no added comment, and it does list one planted in `test/e558-wiring.test.mjs` as a control (removed again). The full suite was not run this round; the judge runs it.
