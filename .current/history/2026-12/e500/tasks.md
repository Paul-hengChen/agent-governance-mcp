<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E500-01 [P0] qa-engineer: write E500 scenarios S1-S13 as red tests in test/e500-*.test.mjs (titles name the scenario id; check + check --cut fixtures, incl. linked-worktree S9 and no-.git S13); confirm S14 suites are green at base | depends_on: none
- [x] T-E500-02 [P0] sr-engineer: implement the re-baseline rule in tools/fanout-manifest.ts (checkLane + runCheckCut/checkCut, raw config read, no git in --cut, rewrite runCheckCut comment per R10) honoring spec build constraints 1-8; npm run build, rebuild dist/tools/fanout-manifest.*; green e500, S14 suites, test/e503-*, npm test | depends_on: T-E500-01
