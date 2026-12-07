# Tests — e524-doc-reads-config (T-E524-01)

Author: qa-engineer. Ticket `docs/tickets/E524.md`; survey `specs/e524-doc-reads-config.md` (Survey table).
This task deletes test code only; no new test is written. Test-file placement branch acted on: the brief's
`Test-file placement` line (edit the eleven owned files in place, `git rm` the e512 file, no new file).

## Scenario → Test Map

All three scenarios are `command` scenarios (no test file; the judge runs them).

| scenario | verification | state after T-E524-01 |
|---|---|---|
| S1 | `node scripts/check-doc-reads.mjs <remaining owned test files>` (ticket command) | green, exit 0 |
| S2 | `node --test <remaining owned test files>` (ticket command) | green, exit 0, 94/94 pass |
| S3 | `node scripts/check-tickets.mjs docs/tickets/E465.md docs/tickets/E490.md docs/tickets/E498.md && node scripts/check-scenario-tests.mjs --run` | red until T-E524-02 (see Red Reasons) |

## Per-file changes

| file | removed | kept | title change |
|---|---|---|---|
| `test/e289-config-key.test.mjs` | test `AC-E289-3 …` (whole); `ROOT`, `fileURLToPath` import (then unused); header sentence on the docs section | AC-E289-1 (2), AC-E289-2 | none |
| `test/e291-start-link-locations.test.mjs` | test `AC-E291-13: docs/config.md has a nodeModulesLinks section …` (whole); section comment drops the AC-E291-13 / docs mention | every other test, incl. `Copy e291.usage-start …` | none |
| `test/e292-config-sister-repos.test.mjs` | AC-E292-3 block: `DOC`, `HEADING`, the test; `ROOT`, `fileURLToPath` import (then unused); header `1..3` → `1..2` | AC-E292-1 (6), AC-E292-2 | none |
| `test/e342-config-doc-wording.test.mjs` | `DOC`, `ADDENDUM_INVALID`, `RENDER_FROM_PRIMARY`, `section()`, the two doc-wording tests; header rewritten to describe the remaining behaviour test | `AC-E342-1 the documented rule matches the code: …` (fixture + temp fake `docs/lane-protocol.md`) | none |
| `test/e422-ticket-dir-config.test.mjs` | test `AC9 docs/config.md has exactly one ticketDir section …` (whole); header sentence on the docs section | the other eight AC9 tests | none |
| `test/e443b-config-ancestry.test.mjs` | `CONFIG_SECTION`; in A2-24 every line from the `docs/config.md` read to the end of the test; header mention | A2-23; the loadConfig / getConfigError / CURRENT_VERSIONS half of A2-24 | A2-24 (below) |
| `test/e465-config.test.mjs` | test `S7: docs/config.md documents waveDoneAt …` (whole); `WAVEDONE_SECTION` with its re-pin comment; WHY (S7) header drops the docs mention | S1 (3), the other two S7 tests | none |
| `test/e490-wave-done-host.test.mjs` | in E490 S8 the `docs/config.md` block; `DOCS_LATER_WAVE`, `DOCS_LATER_WAVE_BEFORE`, `DOCS_CONDUCTOR`; header / section comments drop the docs mention | conductor-SOP half of S8 (`content/skill-conductor.md`), S1–S7, S11 | E490 S8 (below) |
| `test/e498-pr-auto-merge.test.mjs` | test `S5: docs/config.md holds the prAutoMerge section …` (whole) with its section comment; `COPY.docsHeading`; header drops the docs mention, `S1..S5` → `S1..S4` | S1–S4, `Copy loadConfig filter`, the four `Interface:` tests | none |
| `test/e512-config-key-cleanup.test.mjs` | whole file (`git rm`): both S4 tests read `docs/config.md`, none left | — | — |
| `test/e434-reviewer-visual.test.mjs` | in AC11 the `docs/config.md` block (`read("docs/config.md")` through the `afterList` assertion); `COPY.configOverrideRow`, `COPY.configMigration` | eval-bundle half of AC11; every other test (AC13 untouched) | AC11 (below) |

Every assertion that reads no document is byte-unchanged; only the removed blocks, their only-used constants,
and comments describing removed checks changed.

### New titles (exact)

- A2-24: `A2-24: loadConfig surfaces laneLaunchLimit only as a positive integer, no default, schema 2`
- E490 S8: `E490 S8: the conductor SOP's Loop Start step holds sop.no-remote and its fact-unmet bullet holds sop.unverifiable`
- AC11: `AC11: eval bundle maps reviewer-visual (offline load)`

## Open Interface Details

- The three new titles are the spec's suggested titles, used verbatim.
- `test/e342-config-doc-wording.test.mjs` keeps its file name (survey: no rename; a file rename is outside the
  ticket's "How to change them").
- Header comments that described a removed check were trimmed (spec allows it; no assertion changes).

## Red Reasons

- S3 (command): `check-scenario-tests.mjs --run` reports 3 named tests not found — E465 S7 and E498 S5 (deleted)
  and E490 S8 (renamed) are still named by `docs/tickets/E465.md:79`, `E490.md:129`, `E498.md:85` until
  sr-engineer's T-E524-02 rewrites them. `check-tickets.mjs` on the three tickets already exits 0.
  Manifest: `qa_reports/expected-red_e524-doc-reads-config.txt`.

## Regression

- S1: exit 0. S2: 94 tests, 94 pass, 0 fail.
- Full `npm test`: exit 0 — 5359 tests, 5356 pass, 0 fail, 3 skipped (S3 is not part of `npm test`).

## CI Runnability

Unchanged: all owned files run headlessly under `node --test`.
