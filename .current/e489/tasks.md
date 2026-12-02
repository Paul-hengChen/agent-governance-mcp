<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E489-01 [P0] qa-engineer: write S1-S5 (resolvePrHost key-wins / GitHub / Azure DevOps / none / unknown; loadConfig prHost filter, schema 2) as red tests in test/e489-*.test.mjs; start qa_reports/expected-red_e489-pr-host.txt; record the git-seam shape and export names in the qa report | depends_on: none
- [ ] T-E489-02 [P0] qa-engineer: write S6, S7, S8, S11 (agc init without/with --pr-host, bad value exit 2, fresh-directory template; agc pr-host four outputs) as red CLI tests in test/e489-*.test.mjs on scratch git repos; Azure DevOps origin URLs built from parts | depends_on: T-E489-01
- [ ] T-E489-03 [P0] qa-engineer: write S9 (docs/config.md prHost section after the waveDoneAt closing ---; CLAUDE.md row after tools/conductor.ts, 251 lines) and the S10 re-pins (e447-init-knowledge usage line; e436 lines; e432 AC14, e481 S7, e443b A2-25 to 251); list every red in the expected-red manifest | depends_on: T-E489-02
- [ ] T-E489-04 [P0] sr-engineer: tools/pr-host.ts (resolvePrHost, host table, hint.not-set export) and the prHost filter in tools/config.ts (no default, schema 2); npm run build for dist/tools/pr-host.* and dist/tools/config.*; S1-S5 green | depends_on: T-E489-03
- [ ] T-E489-05 [P0] sr-engineer: bin/agc-init.mjs --pr-host parsing/validation, init.* lines on stdout, key write via template or upsert, pr-host subcommand and usage lines, header comment; dist/tools/pr-host.js loaded by dynamic import on init and pr-host paths only; S6-S8, S11 green | depends_on: T-E489-04
- [ ] T-E489-06 [P1] sr-engineer: docs/config.md prHost section (after the waveDoneAt closing ---, own closing ---), docs/install.md --pr-host subsection, CLAUDE.md Layout row after tools/conductor.ts (251 lines); S9 green and the full suite exits 0 (S10) | depends_on: T-E489-05
