<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E563-01 [P0] qa-engineer: E563 S2/S3/S4 tests — e539 POSTBUILD_SPEC -> docs/qa-flow-enforcement-architecture.md (S3); check-version.test.mjs mkSyncFixtureRoot mirror -> docs/ + new CTS-11 missing-mirror test naming docs path (S2); e437 :31,:117 old path -> new path (S4); write qa_reports/expected-red_e563-transitions-matrix-docs.txt | depends_on: none
- [ ] T-E563-02 [P0] sr-engineer: E563 S1/S2 — git mv specs/qa-flow-enforcement-architecture.md docs/qa-flow-enforcement-architecture.md (content unchanged); scripts/check-transitions-sync.mjs reads docs/ at :17, new path in :3, :174, :181 | depends_on: T-E563-01
- [ ] T-E563-03 [P0] sr-engineer: E563 S3/S4/S1 — Dockerfile:16 COPY source+destination -> docs/qa-flow-enforcement-architecture.md; six comments in tools/transitions.ts (:3,221,247,283,318,325) -> new path, line count unchanged; npm run build regenerates dist/tools/transitions.* only | depends_on: T-E563-02
- [ ] T-E563-04 [P0] code-reviewer: E563 judge S1-S4 — run npm run build and the S4 git grep verbatim, S2/S3 tests, full suite; confirm npm run check:agent-map exit 0 and git mv is a pure rename | depends_on: T-E563-03
