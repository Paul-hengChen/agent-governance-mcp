<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E535-01 [P0] qa-engineer: run the S1 and S2 Verification commands from docs/tickets/E535.md exactly as written, against the unchanged docs, and record the red baseline (both exit 1, with S1's reported list) in qa_reports/. No test/ file (R11). Spec: specs/e535-docs-architecture-schema.md | depends_on: none
- [x] T-E535-02 [P0] sr-engineer: rewrite docs/architecture.md to describe only the current tool. Fix errors A1-A15 in the spec, use the counts in its verified-facts table, and use no v3./v4. label or ticket-id history (R27). S1 and S2 commands exit 0 | depends_on: T-E535-01
- [x] T-E535-03 [P0] sr-engineer: rewrite docs/schema-versions.md to describe only the current tool. Fix errors B1-B10 in the spec: nine lane files, readHandoffState/getNextTaskFromFile/loadConfig write-back, v16->v17 field drop, a SQLite table, and per-kind tables kept unchanged but marked as history. No migration-v5 link. The S1 command exits 0 | depends_on: T-E535-01
