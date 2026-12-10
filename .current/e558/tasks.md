<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E558-01 [P0] qa-engineer: generator tests S1, S2, S3 in test/e558-agent-map-generator.test.mjs (stand-in maps in a temp dir, --map/--root) | depends_on: none
- [x] T-E558-02 [P0] qa-engineer: checker tests S4, S5, S6, S7 in test/e558-check-agent-map.test.mjs + stand-in records under test/fixtures/e558/** | depends_on: none
- [x] T-E558-03 [P0] qa-engineer: S8 wiring test test/e558-wiring.test.mjs; move test/e427-ci-wiring.test.mjs pin to allow exactly the Check agent map step after Check ticket scenario tests; write qa_reports/expected-red_e558-agent-map-skeleton.txt | depends_on: none
- [x] T-E558-04 [P0] sr-engineer: scripts/agent-map.mjs (five blocks from dist/ registries, marker-only rewrite, create-if-missing with five empty E560 headings, --map/--root); tools/role.ts export before ROLE_SKILL_MAP only (S1, S2, S3) | depends_on: T-E558-01
- [x] T-E558-05 [P0] sr-engineer: scripts/check-agent-map.mjs (stale block, citations outside blocks, rulings index, 40,960-byte cap; exit 0/1, one stderr line per problem naming the fix) (S4, S5, S6, S7) | depends_on: T-E558-02, T-E558-04
- [x] T-E558-06 [P0] sr-engineer: package.json scripts agent-map, check:agent-map, pretest = npm run build && npm run check:agent-map; .github/workflows/ci.yml last step Check agent map, if !cancelled() (S8) | depends_on: T-E558-03, T-E558-05
- [x] T-E558-07 [P0] sr-engineer: docs/lane-protocol-addendum.md §2 lists docs/agent-map.md + fan-out assignment rule (S10); npm run build, npm run agent-map, commit docs/agent-map.md and dist/** (S9); land together with T-E558-06 | depends_on: T-E558-06
