# Test report — e627-delete-dated-reports (T-E627-01)

qa-engineer, 2026-12-20, pre-build tree at 39f5cc6f (branch feat/e627-delete-dated-reports).

## No-new-test disclosure

No test file was written or edited. Every scenario in `docs/tickets/E627.md` (S1–S5) has a
`Verification: command ...` line, so per the core SOP step 4b a command scenario gets no test and the judge runs
the command. Test-file placement branch acted on: the dispatch brief's `Test-file placement` line ("no test file —
every E627 scenario is a command verification and `test/**` is outside this lane's owned files"). The red-test
manifest `qa_reports/expected-red_e627-delete-dated-reports.txt` lists the two scenario commands red on the
pre-build tree (S1, S2), as the dispatch brief asked.

## Scenario → Test Map

| scenario | test | pre-build result |
|---|---|---|
| S1 — The eight reports are gone | none — command (ticket S1 Verification line), run by the judge | red, exit 1 |
| S2 — The records no longer cite them or the retired document | none — command (ticket S2 Verification line), run by the judge | red, exit 1 |
| S3 — The rulings rows the agent map indexes survive | none — command `npm run -s check:agent-map` | green, exit 0 |
| S4 — The edited ticket files still pass the ticket checker | none — command `node scripts/check-tickets.mjs <12 tickets>` | green, exit 0 (12 files, 77 scenarios, 0 problems) |
| S5 — The backlog bookkeeping still holds | none — command `npm run -s check:bookkeeping` | green, exit 0 (680 ticket rows, 5 decision rows) |

S3–S5 are already green: they are regression guards on the edits, which must keep them green.

## Pre-build run details

- S1: all eight files present: docs/retro-2026-07-13-gate-fire.md, docs/retro-2026-07-15-gate-fire.md,
  docs/retro-2026-12-14-gate-fire.md, docs/postmortem-visual-fidelity-gate.md, docs/prompt-audit-2026-11-02.md,
  docs/agc-feedback-2026-11-20-tracked-claude-md.md, docs/backlog-refactor-report.md,
  docs/existing-test-allowlist-drift-2026-10-19.md.
- S2: `git grep -l` (exclusions as in the ticket) hits 21 files: CHANGELOG.md, docs/backlog.md;
  docs/discussions/2026-12-07-doc-audit.md, 2026-12-07-e539-dockerfile.md, 2026-12-11-delete-specs-at-finish.md,
  2026-12-14-gate-retro-followups.md, 2026-12-14-specs-research-cleanup.md, 2026-12-17-role-guide-doc-writer.md,
  2026-12-17-role-guide-release-engineer.md; docs/tickets/E531, E539, E588, E591, E592, E593, E612, E613, E614,
  E615, E616, E623. Every hit is inside the ticket's allowed paths; no hit falls outside them.
  `grep -c postmortem-visual-fidelity-gate .current/history/2026-09/e232/tasks.md` = 1.

## Open Interface Details

- Manifest entry shape for command scenarios: `docs/tickets/E627.md | <scenario id and title>` stands in for
  `<test file> | <test name>`, since no test file exists; the judge runs that scenario's Verification command.

## Red Reasons

- S1: the eight reports have not been deleted yet (loop exits 1 on the first present file).
- S2: the citations in the 21 record files and the e232 history task line have not been removed yet.
