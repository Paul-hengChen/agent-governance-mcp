# Tests — e632-close-review-leftovers-documentation

Test-file placement: dispatch brief branch — edit the existing `test/e262-architect-hop-order.test.mjs` (the only test file this lane may edit); no new test file (the scenario-test checker maps only `Verification: test ...` lines, so S2–S6 command verifications need no test).

## Scenario → Test Map
- S1 → `test/e262-architect-hop-order.test.mjs` — `AC-E262-3: manifest-tier clause in the SOP's architect-hop bullet; the manifest-tier close sentence is unchanged` (the test that held the `W2` copy; the copy and its two assertions are removed, the test is renamed from "...at both sites..." since only the SOP site remains, and the file passes).
- S2 → command (judge runs): `grep -n 'scratch copy of the repository' docs/tickets/E563.md | grep -q 'removed' && node scripts/check-tickets.mjs docs/tickets/E563.md`
- S3 → command (judge runs): `grep -n 'Adding a gate' CONTRIBUTING.md | grep -q -i 'prose'`
- S4 → command (judge runs): the ticket's S4 line (no `e260c-bin-scripts`, header at most 7 `//` lines)
- S5 → command (judge runs): `npm run check:md-tables`
- S6 → command (judge runs): `npm run build && npm test`

## Open Interface Details
- S1 branch chosen: remove the copy and its two assertions, not read `docs/lane-protocol.md`. Reading it was tried and the full suite went red on `test/e538-no-doc-reads.test.mjs` > `S1 — no test file reads a document` (`check-doc-reads` names `test/e262-architect-hop-order.test.mjs: docs/lane-protocol.md`): the repo forbids test files reading `docs/`. The ticket's S1 allows either branch.
- Test renamed: `AC-E262-3: manifest-tier clause at both sites; ...` → `AC-E262-3: manifest-tier clause in the SOP's architect-hop bullet; the manifest-tier close sentence is unchanged` ("both sites" is no longer true).

## Red Reasons
None. S1 is a refactor of an existing pin (spec: "not a red reproduction"); the file is green at its commit. Full suite at the commit: exit 0 (see hand-off note).
