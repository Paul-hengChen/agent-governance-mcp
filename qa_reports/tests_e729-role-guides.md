# Test report: e729-role-guides

No new test and no expected red: the edits take assertions out of eleven existing test files and delete one frozen
copy that has no reader left. The record is `qa_reports/no-new-test_e729-role-guides.txt`.

Test-file placement: the dispatch brief named the files; no test file was created.

## Scenario → Test Map

Every scenario is verified by its command in `docs/tickets/E729.md`, so none has a test of its own. S1 to S7 are
the documents sr-engineer builds next; they were not run here.

| scenario | file | command result | tests of the file(s) |
|---|---|---|---|
| S8 | `test/e329-integrator-sop-followups.test.mjs` | exit 0 | 5 of 5 pass |
| S9 | `test/e393-builder-judge-core.test.mjs` | exit 0 | 7 of 7 pass |
| S10 | `test/e434-reviewer-visual.test.mjs` | exit 0 | 10 of 10 pass |
| S11 | `test/e438-origin-fenced-labels.test.mjs` | exit 0 | 30 of 30 pass |
| S12 | `test/e439-rationale-fenced-stories.test.mjs` | exit 0 | 6 of 6 pass |
| S13 | `test/phase-0-5-sop.test.mjs` | exit 0 | 15 of 15 pass |
| S14 | `test/e603-sr-engineer-core.test.mjs`, `test/e605-qa-engineer-core.test.mjs`, `test/e606-code-reviewer-core.test.mjs`, `test/e607-pm-core.test.mjs`, `test/e609-architect-core.test.mjs` | exit 0 | 28 of 28 pass |
| S15 | `test/fixtures/e603/role-guide-body.txt` (deleted) | exit 0 | — |

Titles changed, as the ticket words them: one in e329, one in e434, one in e439, two in phase-0-5-sop. No test was
added or removed.

## Open Interface Details

None.

## Red Reasons

None: no test is red.

## Full suite

`node scripts/test-lock.mjs -- npm test` at commit `55f236a8`, clean tree: exit 0, 5476 tests, 5476 pass, 0 fail,
0 skipped. It runs headless.

`npm run build` leaves `dist/` unchanged; `npm audit --audit-level=high`, `check:no-comments` and
`check:agent-map` exit 0.
