<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E502-01 [P0] qa-engineer: write E502 scenarios S1, S2, S2b, S3, S4 as tests in test/e502-*.test.mjs (spec specs/e502-init-help.md) | depends_on: none
- [x] T-E502-02 [P0] sr-engineer: bin/agc-init.mjs — agc init scans for --help/-h first (usage to stdout, exit 0, nothing written); any other unrecognised argument is a usage error (agc init: unknown option arg + usage, exit 2) before anything is written; update the comment above parseInitArgs | depends_on: T-E502-01
