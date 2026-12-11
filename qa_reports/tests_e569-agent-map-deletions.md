# QA test report — e569-agent-map-deletions

Ticket: `docs/tickets/E569.md`. Spec: `specs/e569-agent-map-deletions.md`. Task: T-E569-01.

Decision: **no new test**. Record: `qa_reports/no-new-test_e569-agent-map-deletions.txt`. No expected-red manifest
(`qa_reports/expected-red_e569-agent-map-deletions.txt` is intentionally absent: there are zero red tests).

Placement branch acted on (step 4a): the dispatch brief's `Test-file placement` line — "no test file — `test/**` is
forbidden to this lane". The ticket's allowed paths are `docs/agent-map.md` only.

## Scenario → Test Map

| scenario | verification | test | who runs it |
|---|---|---|---|
| S1 | device-or-person | none | a human reads the five Deleted entries and the re-pointed citations; code-reviewer logs `manual` |
| S2 | command | none | code-reviewer runs `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400` and logs it in the AC Execution Log |

Why no automated test for S2: it is already a command scenario, and `scripts/check-agent-map.mjs` runs in `pretest`,
so the citation-resolution half is exercised by every `npm test`. A byte-cap test would pin a growable doc to a
size, and `test/**` is outside this lane in any case.

Why no automated test for S1: "each citation points at the line it describes" is a semantic match between prose and
code, which `check:agent-map` cannot judge (it only checks that the cited line exists) and a string test would only
restate the edit.

## Open Interface Details

None: the ticket changes documentation only and defines no interface.

## Red Reasons

None: no test was written, so nothing is red.

## CI Runnability

Unchanged: `npm test` stays headless; this feature adds no test.
