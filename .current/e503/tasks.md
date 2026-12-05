<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E503-01 [P0] qa-engineer: write E503 S1–S8 as tests in test/e503-origin-only-target.test.mjs (temp repos with a bare origin; red before the build) | depends_on: none
- [x] T-E503-02 [P0] sr-engineer: implement spec constraints 1–6 in tools/fanout-handoff.ts and tools/fanout-manifest.ts, rebuild dist/tools/fanout-handoff.* and dist/tools/fanout-manifest.*; test/e503-* and full suite green | depends_on: T-E503-01
