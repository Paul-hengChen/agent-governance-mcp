<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E626-01 [P0] qa-engineer: confirm E626 S1–S9 are command verifications; record no new test (Constitution §2) in the qa report and pending_notes; write qa_reports/expected-red_e626-contributor-docs.txt with no entries | depends_on: none
- [x] T-E626-02 [P0] sr-engineer: index.ts header counts 13 tw_* tools / 15-step pipeline (S1), tools/role.ts ROLE_SKILL_MAP comment without the four-role union (S6), package.json description = About text (S7); rebuild dist/index.*, dist/tools/role.*; respect the ticket's banned strings | depends_on: T-E626-01
- [x] T-E626-03 [P0] sr-engineer: CLAUDE.md + CONTRIBUTING.md — drop release-cd and release scripts from layouts, drop research/ (S2); GATE_REGISTRY fields and tools/exemptions.ts as build-gate exemption manifest loader (S3); dependency-audit bullet without release step (S4); list templates/ticket.md (S8) | depends_on: T-E626-01
- [x] T-E626-04 [P0] sr-engineer: '- Governance context:' line names TODO.md beside .current/ and tasks.md in templates/agent-adapters/claude.md and CLAUDE.md, byte-identical, not equal to any constitution line (S5) | depends_on: T-E626-03
- [x] T-E626-05 [P0] sr-engineer: npm run build + npm test green, npm run check:agent-map clean (stop the ticket if the generated block is stale) (S9) | depends_on: T-E626-02, T-E626-04
