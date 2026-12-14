# Test report — e578-e579-agent-map-lines (T-E579-01)

Ticket: `docs/tickets/E579.md`. Spec: `specs/e578-e579-agent-map-lines.md`.

## Decision: no new test

No test file was written or changed. Reasons:

- S1 is verified by a person (`Verification: device-or-person`): reading the three lines against the
  cited code is a judgement on meaning, which no automated test can make.
- S3 and S2 are verified by their own commands (`Verification: command`); the judge runs each
  Verification line verbatim.
- `test/**` is in this lane's forbidden column; the dispatch brief's `Test-file placement` line says no
  test file may be created or edited. Placement branch taken: "none — record no new test".

The no-new-test record is `qa_reports/no-new-test_e578-e579-agent-map-lines.txt`.

No expected-red manifest (`qa_reports/expected-red_e578-e579-agent-map-lines.txt`) was written. The
manifest format lists tests (`<test file> | <test name>`) that the judge diffs against the suite's reds;
S3 is a command, not a suite test, so it cannot appear in that diff, and this is a feature-mode ticket
(no `dispatch_mode: "bugfix"`), so the repro-manifest gate does not apply. S3 being red at base is
recorded here and in the no-new-test record instead.

## Scenario → Test Map

| scenario | test | how the judge verifies it |
|---|---|---|
| S1 — The three lines match the code | none (device-or-person) | read the `--abandoned` clause (map `:216`), the fan-out manifest Instance (`:130`) and the feature spec release sentence (`:139`) against the code each cites; after PASS the ticket stops at `awaiting manual verification` |
| S3 — The Instance opens and the old clause is gone | none (command) | `git cat-file -e beb8be3a:specs/fanout-agent-architecture-map.md && ! grep -q 'abandoned/<ticket-id>/' docs/agent-map.md` exits 0 |
| S2 — Every citation resolves and the map stays under its cap | none (command) | `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400` exits 0 |

## Commands at base

Run at commit 67528cb5 (the E579 cut, before sr-engineer's change):

- S3: `git cat-file -e beb8be3a:specs/fanout-agent-architecture-map.md` — exit 0 (the commit holds the
  file). `grep -q 'abandoned/<ticket-id>/' docs/agent-map.md` — matches on line 216 (the Lane lifecycle
  `--abandoned` clause), so the full S3 command exits **1**. Expected red: sr-engineer's rewrite of
  that clause turns it green.
- S2: `npm run check:agent-map` — exit 0; `wc -c < docs/agent-map.md` — 48522 bytes,
  `test 48522 -le 102400` — exit 0. The full S2 command exits 0. S2 is green at base; it guards
  against a broken citation or an oversized map after the change.

## Open Interface Details

None. All scenarios use existing interfaces (`git cat-file`, `grep`, `npm run check:agent-map`, `wc -c`).

## Red Reasons

No test is red (no new or updated test). Command S3 is red at base: `docs/agent-map.md:216` still says
`abandoned/<ticket-id>/`.

## CI Runnability

S3's and S2's commands run headlessly. S1 needs a person by design.
