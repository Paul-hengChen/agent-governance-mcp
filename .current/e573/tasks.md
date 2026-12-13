<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E573-01 [P2] E573 S1–S2 (docs/tickets/E573.md): qa-engineer writes test/e573-capture-stand-in.test.mjs (S2: scratch copy reached via self-made symlink, fs.rmSync cleanup); sr-engineer makes scripts/capture-constitution-golden.mjs replace the checkout root and its realpath (longest first) with <AGC_INSTALL_ROOT> before every fixture write, keeping BUILD_MODES / captureHook("<file>" / writeFixture("<file>" shapes; S1 = npm run build && node scripts/capture-constitution-golden.mjs && git diff --exit-code -- test/fixtures/compose-golden/ | depends_on: none (note: PASS — review_reports/review_T-E573-01.md)
