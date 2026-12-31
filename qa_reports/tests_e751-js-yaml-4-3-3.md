# Tests: js-yaml 4.3.3 (E751)

No test file is new or changed. Placement: the dispatch brief says none is expected and `test/**` is outside this lane. Reasons per scenario: `qa_reports/no-new-test_e751-js-yaml-4-3-3.txt`.

## Scenario → Test Map

The judge runs the `Verification: command` line of each scenario in `docs/tickets/E751.md`. Before the upgrade each one fails, as it should:

| scenario | verified by | exit code before the upgrade | what to have in place first |
|---|---|---|---|
| S1 | command | 1 | the upgrade committed (the scratch copy is made from the last commit); network |
| S2 | command | 1 | network |
| S3 | command | 134 (heap out of memory) | js-yaml 4.3.3 installed in this worktree: `rm node_modules` (the link only), then `npm ci` |
| S4 | command | 1 | nothing |

## Open Interface Details

None.

## Red Reasons

No test is expected to be red.

## Build gate

`npm run build` exits 0. `npm audit --audit-level=high` exits 1 with one high finding, js-yaml `GHSA-2xrw-5p2q-h55j`, and no critical one. It is accepted until the upgrade by the *Temporary decision, 2027-01-01* bullet of the js-yaml entry in `docs/dependency-advisories.md`.
