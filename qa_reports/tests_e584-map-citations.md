# Tests report — e584-map-citations (T-E584-01)

Placement branch: the dispatch brief's `Test-file placement` line says no test file. `test/**` is
forbidden in this lane, and the spec made the no-new-test decision in advance. No test was added or
changed.

## Scenario → Test Map

| scenario | verification (ticket `docs/tickets/E584.md`) | evidence | test |
|---|---|---|---|
| S1 — Citations match the merged code | device-or-person | a person or code-reviewer follows each citation, using the independent audit table `qa_reports/citation-audit_e584-map-citations.md` (45 rows: map line, citation now, what the sentence says, merged location, sentence wrong?) | none. This is not an automatable test: `scripts/check-agent-map.mjs` checks only that a cited line exists. Whether the line is the right one is a judgement about meaning. The judge records it as `result: manual` |
| S2 — Every citation resolves and the map stays under its cap | command | code-reviewer runs `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400` verbatim | none. A `command` scenario gets no test (qa SOP 4b) |

## Why no new test

- The ticket's only allowed path is `docs/agent-map.md`, and `test/**` is forbidden in this lane.
- Neither scenario has a `test` verification, so `scripts/check-scenario-tests.mjs` has nothing to
  look up for E584.
- The record is `qa_reports/no-new-test_e584-map-citations.txt`. The red-test manifest
  `qa_reports/expected-red_e584-map-citations.txt` lists no entries.

## Open Interface Details

None. The feature changes documentation only.

## Audit findings for sr-engineer and the judge

These are details from the audit table, not new scenarios.

- Sentences the merge makes wrong:
  - map line 143, `qa_reports/*` *Deleted:* (rows 35–38);
  - map line 216, the lane-lifecycle `--abandoned` clause (row 42; the spec's probe did not list it).

  Both name only the ticket-id match. After E585, both finish verbs also `git rm` the tracked
  first-level reports that the lane's own non-merge commits added after the recorded fork point.
- Map line 144 follows from line 143 and needs no edit of its own.
- Trap, row 13: `tools/lane-launch.ts:749` at HEAD is `private async wake(`. The `waiting` call moved to
  776.
- Row 17 (`tools/lane-launch.ts:102`, "usage-limit pauses wake by the launcher") was already aimed
  loosely before the merge. 103 is content-equivalent; 749 / 754 is the wake itself.
- This audit did not edit the map. The base size of 48,820 bytes is far under the 102,400-byte cap.

## Red Reasons

None. No test was written, so no test is red.

## CI Runnability

Unchanged. The suite was not touched. The spec's base probe ran `npm test`: 5398 tests, 0 fail, exit 0.
`npm run check:agent-map` exits 0 headlessly.
