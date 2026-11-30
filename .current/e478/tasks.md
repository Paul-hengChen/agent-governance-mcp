<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E478-01 [P0] qa-engineer: write docs/tickets/E478.md S1-S3 as tests in test/e478-*.test.mjs (<AGC_INSTALL_ROOT> stand-in; S2 via temp build copy; no absolute local path) per specs/e478-switch-role-install.md | depends_on: none
- [ ] T-E478-02 [P0] sr-engineer: add prompts/install-root.ts (INSTALL_ROOT, fillInstallRoot); prompts/build.ts and tools/role.ts import it; switchRole fills the SOP body after applyTextTransforms; rebuild dist/ (prompt output byte-identical) | depends_on: T-E478-01
- [ ] T-E478-03 [P0] qa-engineer: ruling Q5 (a) — in test/skill-manifest.test.mjs (t-e51-switchRole-uses-the-shared-pass) and test/e392-subagent-templates.test.mjs (AC3 switchRole("coordinator") parity, claude-code + no-config via expectedSop), apply fillInstallRoot (from dist/prompts/install-root.js) to the shared-pipeline expected value; still assert the shared text-transform pass; no other change to those tests. Other 5 switchRole-calling test files stay forbidden and green. Per specs/e478-switch-role-install.md Scope 5 | depends_on: T-E478-02
