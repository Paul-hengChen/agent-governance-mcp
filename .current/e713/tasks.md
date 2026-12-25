<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E713-01 [P2] qa-engineer: apply E713-tests.diff once (whole patch, from docs/discussions/2026-12-25-doc-check-and-readme-highlights/, with patch --no-backup-if-mismatch -p1); check test/e713-served-texts.test.mjs lines 1–258 (helpers, S1–S7) against the ticket | depends_on: none
- [ ] T-E713-02 [P2] qa-engineer: check test/e713-served-texts.test.mjs lines 259–416 (S8, S10–S14) against the ticket; the file is committed whole with this task | depends_on: T-E713-01
- [ ] T-E713-03 [P2] qa-engineer: check the moved text pins (S1, S6, S7, S8, S11) in test/e178a-integrator-role, test/e424-ac-execution-exports, test/e424-per-scenario-acceptance, test/e434-reviewer-visual, test/e441-tool-description-contracts (.test.mjs) | depends_on: T-E713-02
- [ ] T-E713-04 [P2] qa-engineer: check the moved text pins (S2, S6) in test/e448-judge-evidence-checks, test/e452-allowed-differences, test/e459-pass-evidence-rule (.test.mjs); write qa_reports/expected-red_e713-served-texts.txt with every red test of the nine files | depends_on: T-E713-03
- [ ] T-E713-05 [P2] sr-engineer: apply E713.diff once (whole patch, same folder and command) and run npm run build; check gates/registry.ts, gates/ac-execution.ts, tools/registry.ts, tools/handoff-orchestrator.ts, docs/agent-map.md and their dist files (S2, S3, S4, S6, S8, S9, S10, S11, S12, S15, S16, S17); npm run agent-map changes nothing | depends_on: T-E713-04
- [ ] T-E713-06 [P2] sr-engineer: check prompts/sr-engineer.ts, tools/sync.ts, tools/drift.ts, tools/gate-stats.ts and their dist files (S1, S5, S7) | depends_on: T-E713-05
- [ ] T-E713-07 [P2] sr-engineer: check index.ts, tools/rag.ts and their dist files (S13, S14); every test of qa-engineer's expected-red list is green | depends_on: T-E713-06
