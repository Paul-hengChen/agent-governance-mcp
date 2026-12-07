<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E541-01 [P0] qa-engineer: write E541 scenarios S1, S2, S3, S4, S6, S5 as tests in test/e541-extensionless-root-path.test.mjs (temp git repos, public CLI); expected-red list in qa_reports/ | depends_on: none
- [x] T-E541-02 [P0] sr-engineer: tracked-root-file rule (R8) as an optional input to isPathToken/pathTokens/ownedPathTokens/parseManifest/validateManifest; wire into check (--repo), waves (primary), check --cut (spec working tree; one lazy, fail-soft git ls-files only when a candidate bare span exists); malformedCutSpan refusal text + doc comments; npm run build (dist/tools/fanout-*) | depends_on: T-E541-01
