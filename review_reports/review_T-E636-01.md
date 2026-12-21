# Review — T-E636-01

covers: T-E636-01, T-E636-02

## Summary
Deletes the uncalled exports `isScannablePath` (tools/comment-scan.ts) and `TICKET_STATUSES` (tools/ticket-file.ts) with their rebuilt dist output, and applies the ticket's per-file test actions to the five owned test files (15 owned files, 0 out of bounds per the fan-out check).

## AC Completeness
S1 — implemented — the grep over tools, dist/tools and test finds neither name (tools/comment-scan.ts:181, tools/ticket-file.ts:38 removed)
S2 — implemented — test/e259-comment-scan-brace.test.mjs:27 AC1 calls `langForPath(...) !== null` on the same yes/no case lists as before
S3 — implemented — test/e424-per-scenario-acceptance.test.mjs AC11 test and its section comment deleted
S4 — implemented — dist/tools/comment-scan.* and dist/tools/ticket-file.* rebuilt; `npm run build` leaves dist unchanged
S5 — implemented — full suite clean, scenario checker exit 0

## Correctness
ok

## Quality
optional — test/e424-per-scenario-acceptance.test.mjs:1-2,15 — qa also dropped the `UPDATE_STATE_GATE_PIPELINE` import (used only by the deleted AC11) and narrowed the header AC range to `AC1-AC10, AC12, AC14`; both fall under the ticket's rule that imports and explanatory comments left unused or stale by a deleted test go with it, so they are in scope. `GATE_REGISTRY` and `ticketFile` remain used (lines 293, 310).

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every per-file test action is applied as listed, both exports are gone from source and dist, `langForPath` keeps the path rule tested, and S1–S5 pass.
