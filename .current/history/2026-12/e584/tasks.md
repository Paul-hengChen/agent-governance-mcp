<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E584-01 [P0] qa-engineer: write qa_reports/citation-audit_e584-map-citations.md (one row per map citation into tools/fanout-manifest.ts, tools/lane-launch.ts, bin/agc-init.mjs: map line | citation now | what the sentence says | merged location found independently | sentence wrong after merge?), qa_reports/tests_e584-map-citations.md (S1 -> audit table + person, S2 -> command; no new test, test/** forbidden), qa_reports/no-new-test_e584-map-citations.txt, qa_reports/expected-red_e584-map-citations.txt (no expected red, stated in a # comment) | depends_on: none
- [x] T-E584-02 [P0] sr-engineer: re-point every docs/agent-map.md citation into tools/fanout-manifest.ts and tools/lane-launch.ts at the merged content it describes; change a sentence only where merged behaviour makes it wrong (E584 S1, S2) | depends_on: T-E584-01
- [x] T-E584-03 [P0] sr-engineer: re-point every docs/agent-map.md citation into bin/agc-init.mjs at the merged content it describes and correct the finish 'Deleted:' sentences E585 made wrong (map lines 139/143); run npm run check:agent-map and the 102,400-byte cap check (E584 S1, S2) | depends_on: T-E584-01
