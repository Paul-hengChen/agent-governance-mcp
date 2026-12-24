<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E708-01 [P0] qa-engineer: write test/e708-server-introduction.test.mjs for S1–S7, S9 and S10 (spec Design / Tests), list the red tests in qa_reports/expected-red_e708-server-introduction.txt (S2 and S3 are green before the change), and fill in the ticket's Verification lines of those scenarios | depends_on: none
- [x] T-E708-02 [P0] sr-engineer: add content/server-introduction.md (the ticket's text block, byte for byte), the loader in prompts/build.ts, the sending in index.ts and the override paragraph in docs/config.md, and rebuild dist (S1–S7, S9, S10; S8 for docs/config.md) | depends_on: T-E708-01
- [x] T-E708-03 [P0] sr-engineer: README.md, docs/install.md, CLAUDE.md, docs/architecture.md and docs/agent-map.md say what a session gets without a prompt, and every citation in the map that this change moves is corrected (spec Design / Documents); the S8 command exits 0 | depends_on: T-E708-02
