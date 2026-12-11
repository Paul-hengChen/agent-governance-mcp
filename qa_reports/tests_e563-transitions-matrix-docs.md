# Tests — e563-transitions-matrix-docs

Ticket: docs/tickets/E563.md. Placement: the dispatch brief's `Test-file placement` line (three existing files, no new file); acted on that branch.

## Scenario → Test Map
| scenario | test |
|---|---|
| S1 | command scenario (`npm run build`) — no test; the judge runs it. |
| S2 | test/check-version.test.mjs — `CTS-11: E563 S2 — docs/qa-flow-enforcement-architecture.md absent -> fails loud and names the docs/ path` |
| S3 | test/e539-dockerfile-sources.test.mjs — `S1 — The builder stage copies everything `npm run build` reads` (existing test; `POSTBUILD_SPEC` now `docs/qa-flow-enforcement-architecture.md`) |
| S4 | command scenario (`git grep ...`) — no test; the judge runs it. Supporting test edit: test/e437-repo-only-paths.test.mjs lines 31 and 117 now list `docs/qa-flow-enforcement-architecture.md` (also removes the old path from `test/`, which S4's grep covers). |

Fixture change: `mkSyncFixtureRoot` in test/check-version.test.mjs writes the mirror under `docs/` (was `specs/`), so CTS-1..CTS-10 now exercise the new read path.

## Open Interface Details
- `mkSyncFixtureRoot({ omitSpec: true })` leaves the mirror out, mirroring the existing `omitDist` option.
- CTS-11 asserts the existing message wording `mirror spec not found at docs/qa-flow-enforcement-architecture.md` (spec Copy row cts.missing; separator matched as `[\\/]`), and that stderr does not name the `specs/` path.
- No test reads the real tracked `docs/qa-flow-enforcement-architecture.md` (check-doc-reads: exit 0 on all three files).

## Red Reasons
- CTS-1..CTS-8, CTS-10: the fixture mirror is in `docs/`, the script still reads `specs/` → early "mirror spec not found at specs/...".
- CTS-11: the script exits 1 but its message names `specs/qa-flow-enforcement-architecture.md`.
- e539 S1: `Dockerfile:16` still COPYs `specs/qa-flow-enforcement-architecture.md`.
- Green as before: CTS-9 (dist check runs before the mirror check), all e437 tests (served text cites neither path).

## CI Runnability
Headless; `npm test` needs no interaction.
