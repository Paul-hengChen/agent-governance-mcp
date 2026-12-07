<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E537-01 [P0] qa-engineer: S1 behaviour tests — drop the migration-v5 hint sentence from every expected rejection text, invert "names docs/migration-v5.md" assertions, MIGRATION_HINT undefined, e435 AC8 asserts the guide is absent, e462 hint-line pin removed (28 red until T-E537-02; see spec Trial) | depends_on: none
- [ ] T-E537-02 [P0] sr-engineer: S1 — remove MIGRATION_HINT and every append in tools/transitions.ts (other rejection text byte-identical), delete docs/migration-v5.md, npm run build (dist/tools/transitions.* only) | depends_on: T-E537-01
- [ ] T-E537-03 [P1] sr-engineer: S2 — rewrite docs/release-cd.md and docs/gate-retro-procedure.md to the current tool (two rework families, tool-boundary producer, release engineer runs the retro, no v3./v4. labels; keep Manual fallback section and retro step 5); release.yml:4 comment names the code-reviewer PASS write, no URL/personal path | depends_on: T-E537-01
- [ ] T-E537-04 [P1] sr-engineer: S3 — rewrite docs/dependency-advisories.md: every GHSA id of fd387d58 kept with decision + re-review trigger, current refs (handoff-parse.ts:156/:418, .current/<lane>/handoff.md, storage-sqlite.ts:991, SDK 1.32.1, esbuild via tsx, protobufjs via onnx-proto), no 1.29.0, no dated history | depends_on: T-E537-01
