# Tests — e533-docs-config

Ticket: `docs/tickets/E533.md` (scenarios S1, S2, S3). Spec: `specs/e533-docs-config.md`. Task: T-E533-01.

## Decision: no new test file

Branch acted on (Constitution §2 *Conditional test writing*): the dispatch brief's `Test-file placement` line —
"no new test file — per rulings R11/R13 no test reads docs/config.md; the ticket's S1/S2 one-shot commands are the
verification, and S3 is a human read."

Reasons:

1. Rulings R11 and R13 (`docs/discussions/2026-12-07-install-pins-e521.md`): no test reads `docs/config.md`; the
   living documents are verified by the ticket's one-shot commands, not by resident tests.
2. Both automatable scenarios (S1, S2) are written in the ticket as `Verification: command ...`, not
   `automated test`: per the SOP (step 4b) a `command` scenario gets no test and is run by the judge.
3. S3 is `device-or-person` (the human reads `docs/config.md` on the pull request) and is not automatable.
4. Allowed paths of the ticket are `docs/config.md` only; a new test under `test/` would be outside them.

No file under `test/` is added or changed; `docs/config.md` is not edited by this hop.

## Scenario → Test Map

| scenario | test | verification |
|---|---|---|
| S1 | none (command scenario) | ticket S1 command, verbatim; run by code-reviewer; must exit 0 |
| S2 | none (command scenario) | ticket S2 command, verbatim; run by code-reviewer; must exit 0 |
| S3 | none (device-or-person) | the human reads `docs/config.md` in full after code-reviewer PASS (lane stops `stopped — awaiting manual verification`) |

## Open Interface Details

None. The scenarios fix the commands verbatim; no interface detail was left open.

## Red Reasons

Recorded in `qa_reports/expected-red_e533-docs-config.txt` with the exact commands, exit codes and output, run on the
unchanged `docs/config.md` at lane commit 154a5046:

- S1 command — exit 1: missing headings for `taskPattern`, `taskPaths`, `driftBaselineIds`, `tokenBudgetPerFeature`.
- S2 command — exit 1: `skill-integrator.md`, `skill-conductor.md`, `skill-spec-workshop.md`,
  `skill-ticket-reviewer.md`, `AGC_SERVER_ROOT` not named; `version label` (a `v3.`/`v4.` string) and
  `skill-qa-visual` present.

Both results match the PM probe in the spec. Both commands are well-formed and can turn green within the allowed path
(`docs/config.md`); no scenario defect found.

## CI Runnability

Not applicable: no test is added; `npm test` is unaffected (no test reads `docs/config.md`).
