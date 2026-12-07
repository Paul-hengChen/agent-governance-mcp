# Test report — e539-dockerfile-sources (T-E539-01)

Placement: dispatch brief `Test-file placement` line pre-authorized creating
`test/e539-dockerfile-sources.test.mjs` (no existing test reads `Dockerfile`).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e539-dockerfile-sources.test.mjs | S1 — The builder stage copies everything `npm run build` reads |
| S2 | none (command scenario) | judge runs the ticket's `node -e` command |
| S3 | none (device-or-person) | a person with Docker builds and runs the image |

## Open Interface Details

- Builder stage = logical lines after the first `FROM` up to the second `FROM`; backslash continuations joined, blank and `#` lines ignored.
- Only `COPY` lines before the first `RUN ... npm run build` line count; a copy after the build cannot feed it.
- COPY sources = every argument except the last (destination); `--flag=` options dropped; JSON-array form parsed. Sources and required entries are compared after stripping a leading `./` and trailing `/`, so `COPY lib ./lib` and `COPY lib/ ./lib/` both satisfy `lib`.
- Required set = `getTsConfigSourceDirs(tsconfig.json)` (dist/lib, as test/release-staging.test.mjs uses it) + every `include` entry without `/` + `specs/qa-flow-enforcement-architecture.md`. Copying the whole `specs` directory is NOT accepted as covering the spec file (exact-path match); the cut names the single file.
- Sanity asserts (gates/schema/lib returned by the helper, index.ts in include) keep the test from going vacuously green on a broken import or emptied include list.
- `tsconfig.json` itself is not in the required set (not named by S1; already copied).
- The ticket's `Verification:` line for S1 was not rewritten: docs/tickets/ is outside this hop's assigned paths (test file + qa_reports/ only). Proposed value: `Verification: test test/e539-dockerfile-sources.test.mjs — S1 — The builder stage copies everything \`npm run build\` reads`.

## Red Reasons

- S1 — red now: `Dockerfile builder stage does not COPY these build sources before \`RUN npm run build\`: gates, schema, lib, specs/qa-flow-enforcement-architecture.md`.

Green-path check: the same test run against a scratch copy of the Dockerfile with the four COPY lines added passes (1/1). Full suite not run this hop per the dispatch brief; the new test is standalone (reads only Dockerfile, tsconfig.json, dist/lib) and touches no other test. CI runnability: headless, no interaction.
