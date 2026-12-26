<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E722-01 [P0] qa-engineer: apply docs/discussions/2026-12-26-review-followups-run-2/E722-tests.diff once from the repo root (patch --no-backup-if-mismatch -p1 < file), without reading E722.diff; files: test/e617-hook-install-root.test.mjs, test/e722-served-texts.test.mjs, test/e722-launch-settings.test.mjs, and qa_reports/expected-red_e722-lighter-requests.txt listing the nine red tests (S1, S3, S6, S7, S9, S11, S12, S13, E617 adapter lines); S2 and S10 stay green; commit (S1-S3, S6, S7, S9-S13, S16) | depends_on: none
- [x] T-E722-02 [P0] sr-engineer: apply docs/discussions/2026-12-26-review-followups-run-2/E722.diff once from the repo root (patch --no-backup-if-mismatch -p1 < file), do not change qa's tests, npm run build (only registry, config and lane-launch outputs may differ in dist/), npm run agent-map changes nothing; check and commit tools/registry.ts + dist/tools/registry.* (S1-S3; test/e722-served-texts.test.mjs and the e150, e161, e308, e556, e713 tests that hold description sentences) | depends_on: T-E722-01
- [x] T-E722-03 [P0] sr-engineer: check and commit the settings field of the config parser, tools/config.ts + dist/tools/config.* (S9-S13; test/e722-launch-settings.test.mjs) | depends_on: T-E722-02
- [x] T-E722-04 [P0] sr-engineer: check and commit the launcher's command, tools/lane-launch.ts + dist/tools/lane-launch.* (S9-S13; test/e722-launch-settings.test.mjs) | depends_on: T-E722-03
- [x] T-E722-05 [P1] sr-engineer: check and commit docs/architecture.md, CLAUDE.md, AGENTS.md and .antigravityrules; run the verification commands of S4, S5 and S8 | depends_on: T-E722-02
- [x] T-E722-06 [P1] sr-engineer: check and commit templates/agent-adapters/claude.md, codex.md, antigravity.md and bin/agent-governance-context.mjs (S6, S7 in test/e722-served-texts.test.mjs; S16 in test/e617-hook-install-root.test.mjs) | depends_on: T-E722-02
- [x] T-E722-07 [P1] sr-engineer: last build commit before review: docs/config.md, docs/agent-map.md and delete the folder docs/discussions/2026-12-26-review-followups-run-2/ (both patch files; the record .md stays); run the S14 command, then after the commit the S15 --cites check, check:agent-map and the S17 command, and the full suite on a clean tree | depends_on: T-E722-04, T-E722-05, T-E722-06
