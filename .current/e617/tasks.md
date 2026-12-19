<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E617-01 [P0] qa-engineer: write E617 S1-S3 tests (test/e617-hook-install-root.test.mjs), stand the root in on the two hook tests of test/compose-equivalence.test.mjs with no-raw-placeholder asserts, re-baseline hook-full.txt (<agc install> -> <AGC_INSTALL_ROOT>), write expected-red manifest | depends_on: none
- [ ] T-E617-02 [P0] sr-engineer: hook fills <agc install> via fillInstallRoot in constitution and coordinator text (import failure -> ""); replace the - Watermark: line in 3 adapter templates, CLAUDE.md, AGENTS.md, .antigravityrules per ticket change 3; rerun capture, goldens unchanged; S1-S5 green | depends_on: T-E617-01
