<!-- schema_version: 2 -->
# Tasks

## e486-e486-insertion-lane

- [x] T-E486-01 [P0] qa-engineer: write E486 S1-S3 tests in test/e486-*.test.mjs; S4 re-pins (test/e428-tracker-mirror.test.mjs IN_FILE sha, test/e329-integrator-sop-followups.test.mjs STAGE6_CLOSE, one-line history comment each, no assertion change); qa_reports/expected-red_e486-e486-insertion-lane.txt; S1-S3 Verification lines (no " or & in titles) | depends_on: none
- [x] T-E486-02 [P0] sr-engineer: apply sop.insertion-lane (Mid-wave base fix first line) and sop.close-manifest (Stage 6 step 1) in-line to content/skill-integrator.md, 269 lines kept; S1-S4 green, full suite exits 0 | depends_on: T-E486-01

## e486-e494-launcher-refusal
- [x] T-E494-01 [P0] qa-engineer: write E494 S1 test in test/e494-*.test.mjs; S2 re-pins (test/e428-tracker-mirror.test.mjs IN_FILE sha, test/e443b-served-text.test.mjs COPY.launcher tail, test/e466-integrator-sop.test.mjs AFTER; one-line history comment each, no assertion change; relaunch fixture untouched); qa_reports/expected-red_e486-e494-launcher-refusal.txt; S1 Verification line (no " or & in titles) | depends_on: none
- [x] T-E494-02 [P0] sr-engineer: replace the Stage 3 launcher paragraph's final sentence with sop.refusal in-line in content/skill-integrator.md, 269 lines kept; S1-S2 green, full suite exits 0 | depends_on: T-E494-01

## e486-e495-same-wave-deps
- [ ] T-E495-01 [P0] qa-engineer: write E495 S1-S5 tests in test/e495-*.test.mjs; S6 fixtures (test/fixtures/e443a/manifest-compare.md, manifest-waves.md: dependent lanes to an earlier-wave layout) and re-pins (test/e443a-wave-columns.test.mjs A1-1 waves, test/e443a-integrator-sop.test.mjs SOP_STAGE1_WAVES, test/e443b-scheduling.test.mjs A2-22 validation assertion flipped, test/e428-tracker-mirror.test.mjs IN_FILE sha; one-line history comment each); qa_reports/expected-red_e486-e495-same-wave-deps.txt; S1-S5 Verification lines (no " or & in titles) | depends_on: none
- [ ] T-E495-02 [P0] sr-engineer: add DEPS_SAME_WAVE to FANOUT_CODES and waveRowErrors in tools/fanout-manifest.ts (after the existing 相依 checks; row kept dispatchable when it is its only wave problem, so the launcher still names each pair), npm run build for dist/tools/fanout-manifest.*; apply sop.deps in-line to content/skill-integrator.md Stage 1 step 6, 269 lines kept; S1-S6 green, full suite exits 0 | depends_on: T-E495-01
