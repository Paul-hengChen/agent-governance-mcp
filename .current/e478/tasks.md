<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E478-01 [P0] qa-engineer: write docs/tickets/E478.md S1-S3 as tests in test/e478-*.test.mjs (<AGC_INSTALL_ROOT> stand-in; S2 via temp build copy; no absolute local path) per specs/e478-switch-role-install.md | depends_on: none
- [ ] T-E478-02 [P0] sr-engineer: add prompts/install-root.ts (INSTALL_ROOT, fillInstallRoot); prompts/build.ts and tools/role.ts import it; switchRole fills the SOP body after applyTextTransforms; rebuild dist/ (prompt output byte-identical) | depends_on: T-E478-01
