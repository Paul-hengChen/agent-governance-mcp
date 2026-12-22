# Test report: e642-stale-test-cleanup-test

Test-file placement: the dispatch brief named four existing files; no new test file.

## Scenario → Test Map

All five scenarios are commands, so none has a test of its own. S1, S2, S3 and S5 were run exactly as written in `docs/tickets/E642.md`, on the final files.

| scenario | exit code | result |
|---|---|---|
| S1 | 0 | no hit |
| S2 | 0 | no hit; the `AC-10 (E591)` old-caller test is there |
| S3 | 0 | 121 tests, 121 pass (135 before the change) |
| S4 | not run | left to sr-engineer (T-E642-04) |
| S5 | 0 | no hit; both kept checks are there |
| E633 S3 (done ticket, re-run) | 0 | 68 tests, 68 pass |

Per file, `node --test`, each exit 0:

| file | tests before | tests after |
|---|---|---|
| `test/e462-stale-comments-wording.test.mjs` | 28 | 20 |
| `test/e431-test-first-server-path.test.mjs` | 36 | 36 |
| `test/visual-gate-e2e.test.mjs` | 18 | 12 |
| `test/context-budget.test.mjs` | 53 | 53 |

## Open Interface Details

None. Three wording choices inside the list:

- `test/e431-test-first-server-path.test.mjs`, AC17 title: now "AC17 (E612): registry has SR_RETURN_CAP_EXCEEDED (shape pinned) and NON_JUDGE_COMPLETED_TASKS_REJECTED; HOP_CAP 14".
- `test/context-budget.test.mjs`, comment above `P2_S4_ANTISWEEP_SENTINELS`: only "(qa_round loop)" is deleted and "S2" stays, because the array still has an S2 row (the `sr_return` sentence).
- `test/context-budget.test.mjs`, WHY comment of "AC-P2-6": only its first sentence stays. The last sentence names no old term, but it is inside the listed range and its "would sweep them" pointed at the deleted sentences. The test title and the two assertion messages still say what must survive.

## Red Reasons

No test is red.
