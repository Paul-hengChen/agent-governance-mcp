<!-- schema_version: 2 -->
# Tasks

## e486-e486-insertion-lane

- [x] T-E486-01 [P0] qa-engineer: write E486 S1-S3 tests in test/e486-*.test.mjs; S4 re-pins (test/e428-tracker-mirror.test.mjs IN_FILE sha, test/e329-integrator-sop-followups.test.mjs STAGE6_CLOSE, one-line history comment each, no assertion change); qa_reports/expected-red_e486-e486-insertion-lane.txt; S1-S3 Verification lines (no " or & in titles) | depends_on: none
- [x] T-E486-02 [P0] sr-engineer: apply sop.insertion-lane (Mid-wave base fix first line) and sop.close-manifest (Stage 6 step 1) in-line to content/skill-integrator.md, 269 lines kept; S1-S4 green, full suite exits 0 | depends_on: T-E486-01

## e486-e494-launcher-refusal
- [x] T-E494-01 [P0] qa-engineer: write E494 S1 test in test/e494-*.test.mjs; S2 re-pins (test/e428-tracker-mirror.test.mjs IN_FILE sha, test/e443b-served-text.test.mjs COPY.launcher tail, test/e466-integrator-sop.test.mjs AFTER; one-line history comment each, no assertion change; relaunch fixture untouched); qa_reports/expected-red_e486-e494-launcher-refusal.txt; S1 Verification line (no " or & in titles) | depends_on: none
- [x] T-E494-02 [P0] sr-engineer: replace the Stage 3 launcher paragraph's final sentence with sop.refusal in-line in content/skill-integrator.md, 269 lines kept; S1-S2 green, full suite exits 0 | depends_on: T-E494-01
