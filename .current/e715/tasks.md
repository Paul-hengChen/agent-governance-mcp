<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E715-01 [P0] qa-engineer: write and commit qa_reports/no-new-test_e715-process-docs.txt, one line per scenario S1–S15 with the reason that its command verifies it | depends_on: none
- [ ] T-E715-02 [P0] sr-engineer: apply the ready patch whole (spec Design, The ready patch), then check and commit docs/lane-protocol.md, docs/lane-protocol-addendum.md, docs/ticket-format.md and docs/gate-retro-procedure.md; the commands of S1, S2, S3, S4, S5, S6 and S7 exit 0 | depends_on: T-E715-01
- [ ] T-E715-03 [P0] sr-engineer: check and commit docs/architecture.md and docs/schema-versions.md, already patched with T-E715-02; the commands of S8, S9, S10, S11, S12, S13, S14 and S15 and scripts/check-transitions-sync.mjs exit 0 | depends_on: T-E715-02
