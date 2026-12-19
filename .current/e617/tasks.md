<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E617-01 [P0] qa-engineer: write E617 S1-S3 tests (test/e617-hook-install-root.test.mjs), stand the root in on the two hook tests of test/compose-equivalence.test.mjs with no-raw-placeholder asserts, re-baseline hook-full.txt (<agc install> -> <AGC_INSTALL_ROOT>), write expected-red manifest | depends_on: none
- [x] T-E617-02 [P0] sr-engineer: hook fills <agc install> via fillInstallRoot in constitution and coordinator text (import failure -> "") in bin/agent-governance-context.mjs only; rerun capture, goldens unchanged; S1/S2 green | depends_on: T-E617-01
- [x] T-E617-03 [P1] sr-engineer: replace the - Watermark: line of templates/agent-adapters/claude.md, codex.md, antigravity.md per ticket change 3; S3 green | depends_on: T-E617-02
- [x] T-E617-04 [P1] sr-engineer: replace the - Watermark: line of CLAUDE.md (claude.md line), AGENTS.md and .antigravityrules (codex/antigravity line) per ticket change 3; run the ticket's S4 grep; S5 full suite green | depends_on: T-E617-03
