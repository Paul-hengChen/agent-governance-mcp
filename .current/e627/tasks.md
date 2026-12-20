<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E627-01 [P0] qa-engineer: run E627 S1–S5 verification commands on the pre-build tree; record the expected-red set (S1, S2) in qa_reports/expected-red_e627-delete-dated-reports.txt; no test file (all scenarios are command verifications; test/** not owned) | depends_on: none
- [ ] T-E627-02 [P1] sr-engineer: git rm docs/retro-2026-07-13-gate-fire.md, docs/retro-2026-07-15-gate-fire.md, docs/retro-2026-12-14-gate-fire.md, docs/postmortem-visual-fidelity-gate.md (S1) | depends_on: T-E627-01
- [ ] T-E627-03 [P1] sr-engineer: git rm docs/prompt-audit-2026-11-02.md, docs/agc-feedback-2026-11-20-tracked-claude-md.md, docs/backlog-refactor-report.md, docs/existing-test-allowlist-drift-2026-10-19.md (S1) | depends_on: T-E627-01
- [ ] T-E627-04 [P1] sr-engineer: CHANGELOG.md — remove the 14 released citations (path and introducing words only), per spec inventory (S2) | depends_on: T-E627-01
- [ ] T-E627-05 [P1] sr-engineer: docs/backlog.md — remove the 25 citation lines per spec inventory and R12; npm run -s check:bookkeeping exits 0 (S2, S5) | depends_on: T-E627-01
- [ ] T-E627-06 [P1] sr-engineer: docs/tickets/E531.md, E539.md, E563.md, E588.md — remove citations per spec rule 5 (E563 S4 per the Q1 ruling); check-tickets on them exits 0 (S2, S4) | depends_on: T-E627-01
- [ ] T-E627-07 [P1] sr-engineer: docs/tickets/E591.md, E592.md, E593.md, E612.md, E613.md — remove citations per spec rule 5; check-tickets on them exits 0 (S2, S4) | depends_on: T-E627-01
- [ ] T-E627-08 [P1] sr-engineer: docs/tickets/E614.md, E615.md, E616.md, E623.md — remove citations per spec rule 5 (E614:158 drop the one pathspec arg); check-tickets on them exits 0 (S2, S4) | depends_on: T-E627-01
- [ ] T-E627-09 [P1] sr-engineer: docs/discussions/2026-12-07-doc-audit.md, 2026-12-07-e539-dockerfile.md, 2026-12-11-delete-specs-at-finish.md, 2026-12-14-gate-retro-followups.md — remove citations; rulings rows: cell only, no row removed/renumbered; npm run -s check:agent-map exits 0 (S2, S3) | depends_on: T-E627-01
- [ ] T-E627-10 [P1] sr-engineer: docs/discussions/2026-12-14-specs-research-cleanup.md, 2026-12-17-role-guide-doc-writer.md, 2026-12-17-role-guide-release-engineer.md (rulings cells only) + .current/history/2026-09/e232/tasks.md line 10 (postmortem path only; keep line and T-E232-05; :7 stays) (S2, S3) | depends_on: T-E627-01
