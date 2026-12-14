# Test report — e578-agent-map-citations (T-E578-01)

Ticket: `docs/tickets/E578.md`. Spec: `specs/e578-agent-map-citations.md`.

## Decision: no new test

No test file was written or changed this round. Reasons:

- S1 is verified by a person (`Verification: device-or-person`): following each citation into the
  files E572–E577 changed and comparing it with the sentence that cites it is a judgement on meaning,
  which no automated test can make.
- S2 is verified by its own command (`Verification: command`); the judge runs that command.
- `test/**` is in this lane's forbidden column; the dispatch brief's `Test-file placement` line says no
  test file may be created or edited. Placement branch taken: "none — record no new test".

The no-new-test record is `qa_reports/no-new-test_e578-agent-map-citations.txt`. No expected-red
manifest (`qa_reports/expected-red_e578-agent-map-citations.txt`) is needed: no test is red, and this
is not a bug-fix ticket.

## Scenario → Test Map

| scenario | test | how the judge verifies it |
|---|---|---|
| S1 — Citations match the merged code | none (device-or-person) | follow every `file:line` citation in `docs/agent-map.md` into the files E572–E577 changed; each must point at the line it describes, and no sentence may contradict the merged behaviour |
| S2 — Every citation resolves and the map stays under its cap | none (command) | `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400` exits 0 |

## S2 command at base

Run once at the lane base (commit 31f78c1d, before sr-engineer's change), to confirm the command runs:

- `npm run check:agent-map` — exit 0
- `wc -c < docs/agent-map.md` — 48129 bytes; `test 48129 -le 102400` — exit 0

S2 is already green at base. That is expected: `check:agent-map` checks only that a cited line exists,
so a shifted citation passes it (ticket Context). S2 guards against a broken citation or an oversized
map after the change; S1 carries the real check.

## Open Interface Details

None. Both scenarios use existing interfaces (`npm run check:agent-map`, `wc -c`).

## Red Reasons

None — no new or updated test.

## CI Runnability

S2's command runs headlessly. S1 needs a person by design.
