# Test report — e624-user-guides (T-E624-01)

Ticket: docs/tickets/E624.md (S1–S7). Spec: specs/e624-user-guides.md.

## Test File Discovery

Branch acted on: dispatch brief `Test-file placement` line — no test file; test/** is forbidden to this lane by
the fan-out manifest. All seven scenarios carry `Verification: command`, so per core step 4b none gets a test;
the judge runs the commands. Record: `qa_reports/no-new-test_e624-user-guides.txt` (no expected-red manifest).
`node scripts/check-doc-reads.mjs test/*.test.mjs` exits 0: no existing test reads the four docs, so no
existing test pin moves.

## Scenario → Test Map

| scenario | test | how verified |
|---|---|---|
| S1 | none (command scenario) | judge runs the ticket's S1 command |
| S2 | none (command scenario) | judge runs the ticket's S2 command |
| S3 | none (command scenario) | judge runs the ticket's S3 command |
| S4 | none (command scenario) | judge runs the ticket's S4 command, plus `node scripts/check-md-tables.mjs` |
| S5 | none (command scenario) | judge runs the ticket's S5 command |
| S6 | none (command scenario) | judge runs the ticket's S6 command |
| S7 | none (command scenario) | judge runs the ticket's S7 command |

## Open Interface Details

None. The scenarios fix the observable text checks; wording is sr-engineer's within them.

Notes for the build and the judge:
- S4 compares `wc -c` output as strings; macOS `wc` pads with spaces, but both sides pad the same way, so the
  comparison holds when the counts match (pre-change: row `0`, header `4`).
- S4's row must have exactly as many unescaped `|` as the header `| Key | Type | Read by |` (4), i.e. three cells.

## Red Reasons

All seven commands were run against the unchanged docs (commit 075eaf7b); each exits 1.

- S1 red: the override section lists all 5 role files, the "every other prompt reads the file of its own name)" sentence is present (1), and the PM/QA use cases are present (2).
- S2 red: the caveat line names `skill-code-reviewer` (1).
- S3 red: `docs/config.md:16` defines Role guide as the server's per-role instructions, without `roleGuides`; no Core SOP / Role SOP item.
- S4 red: no `architectureMap` row in the key table (0 vs header 4).
- S5 red: `docs/arming.md` has no `80%` and still says "running total crosses the budget".
- S6 red: `docs/http-mode.md` does not mention `--artifacts=repo`.
- S7 red: the "hook misconfigured" bullet in `docs/install.md` omits `SDD_SERVER_ROOT`.

## Baselines

- `node scripts/check-md-tables.mjs` exits 1 before this change, with 5 sites, all in
  `docs/discussions/2026-12-16-role-guide-pm.md` (outside this ticket's allowed paths); none in the four docs.
  The S4 edit must add no site in `docs/config.md`.
- Full suite not run: this hop changes no test, source or doc file (only qa_reports/), so the suite is unchanged
  from the lane base.
