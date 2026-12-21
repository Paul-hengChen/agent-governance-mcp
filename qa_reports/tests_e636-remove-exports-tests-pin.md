# Tests — e636-remove-exports-tests-pin

Placement branch: dispatch brief `Test-file placement` line (edit only the five listed files; no new test file). Ticket
`docs/tickets/E636.md` "Per-file test actions" applied, located by test title / assertion text.

## Scenario → Test Map

| scenario | covered by |
|---|---|
| S1 | command (judge runs): `! grep -rnE "isScannablePath\|TICKET_STATUSES" tools dist/tools test` — red until T-E636-02 |
| S2 | command + `test/e259-comment-scan-brace.test.mjs` — `AC1: langForPath resolves every D2 extension (also in subdirectories) and rejects the rest` (green now) |
| S3 | command: grep for the AC11 text absent + `node --test test/e424-per-scenario-acceptance.test.mjs` (green now) |
| S4 | command (judge runs): `npm run build && git diff --exit-code -- dist` — sr-engineer's dist commit |
| S5 | command (judge runs): `npm test` |

## Per-file actions done

- `test/e259-comment-scan-brace.test.mjs`: AC1 retitled and rewritten to `langForPath(...) !== null` on every case (same case lists); `isScannablePath` dropped from the import.
- `test/e258b-comment-scan.test.mjs`: AC8 `isScannablePath` case test deleted; import dropped.
- `test/e422-ticket-file.test.mjs`: `deepEqual([...TICKET_STATUSES], ...)` deleted, parse loop kept; import dropped.
- `test/e422-ticket-format-doc.test.mjs`: AC8 "the parser exports three status forms" deleted; import dropped.
- `test/e424-per-scenario-acceptance.test.mjs`: AC11 test and its section comment deleted; now-unused `UPDATE_STATE_GATE_PIPELINE` import dropped (`GATE_REGISTRY` and `ticketFile` still used elsewhere); header AC range updated to `AC1-AC10, AC12, AC14`.

## Open Interface Details

None.

## Red Reasons

- S1 (command, not a test): the grep finds the two export definitions in `tools/` and `dist/tools/`, which T-E636-02 deletes. Recorded in `qa_reports/expected-red_e636-remove-exports-tests-pin.txt`.
- No node test is red: the five edited files pass 107/107 against current source.
