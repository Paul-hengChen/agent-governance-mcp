<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E587-01 [P0] qa-engineer: S2, S3 — move the pins per specs/e587-shipped-pointers.md (e394 AC-P8, feature-lease E17-S2, e439 sites 6/7/8 + AC-E439-3, new skill-pm Geometric-Density story assertion); write qa_reports/expected-red_e587-shipped-pointers.txt | touches: test/e394-release-sop.test.mjs, test/feature-lease.test.mjs, test/e439-rationale-fenced-stories.test.mjs | depends_on: none
- [x] T-E587-02 [P0] sr-engineer: S1, S2, S3 — spec edits E1–E6 in content/skill-release-engineer.md, content/constitution-rationale.md, content/skill-design-auditor.md, content/skill-pm.md; map-cited line ranges do not move; S1 command exit 0 | depends_on: T-E587-01
- [x] T-E587-03 [P0] sr-engineer: S1 (closing), S4 — spec edits E7, E8 in tools/registry.ts (lines 1–676 do not move); npm run build (only dist/tools/registry.js + .js.map change); S4 command exit 0; npm run check:agent-map exit 0; full suite green via node scripts/test-lock.mjs -- npm test | depends_on: T-E587-02
