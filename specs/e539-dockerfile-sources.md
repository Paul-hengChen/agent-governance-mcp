# e539-dockerfile-sources

## Problem Statement
The `Dockerfile` builder stage copies only part of what `npm run build` reads: `tsconfig.json`'s `include` list also compiles `gates/`, `schema/` and `lib/`, and the `postbuild` check (`scripts/check-transitions-sync.mjs`) reads `specs/qa-flow-enforcement-architecture.md`. None of these are copied, so `docker build` fails. `docs/http-mode.md` carries a "Known problem" note pointing readers to a workaround. The fix copies the missing sources in the builder stage, keeps `npm run build` with its checks, removes the note, and adds a test that keeps the builder stage's `COPY` lines in step with `tsconfig.json`.

## User Stories
- As an HTTP-mode user, I want `docker build` to succeed from a checkout, so that I can run the server from the provided image instead of building my own.
- As a maintainer, I want a test that fails when a new `tsconfig.json` `include` entry is not copied by the builder stage, so that the image cannot silently break again.

## Acceptance Criteria
Ticket: docs/tickets/E539.md

- S1 — automated test `test/e539-dockerfile-sources.test.mjs`.
  proof: `node --test test/e539-dockerfile-sources.test.mjs`
- S2 — the ticket's verification command.
  proof: `node -e "const t=require('fs').readFileSync('docs/http-mode.md','utf8');process.exit(/Known problem/.test(t)||!/docker build -t agent-governance-mcp \./.test(t)?1:0)"; echo "exit=$?"` prints `exit=0`.
- S3 — device-or-person (a person with Docker); the lane stops at `stopped — awaiting manual verification` after PASS (discussion 2026-12-07-v510-tail R3c).

Notes for qa-engineer (S1, not new behaviour): the builder stage is the lines from the first `FROM` up to the second `FROM`; only `COPY` lines before `RUN npm run build` count. Directory entries come from `getTsConfigSourceDirs` (`lib/tsconfig-source-dirs.ts`, as `test/release-staging.test.mjs` uses it); single-file entries are the `include` entries without a `/`, read from `tsconfig.json` directly. A `COPY` source path matches with or without a trailing `/`. Exact parsing and message format are qa-engineer's choice.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | change removes one doc note (`docs/http-mode.md` "Known problem") and introduces no user-facing string |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The runtime stage of `Dockerfile` (PM check: nothing to add for S3 — `dist/` resolves `content/` via `../content` = `/app/content`, which the runtime stage already copies; `node_modules` is pruned with `--omit=dev`, keeping the `better-sqlite3` optional dependency; `prebuild`'s `scripts/check-version.mjs` reads only `package.json`, `index.ts`, `package-lock.json`, all present, and skips a missing `CHANGELOG.md` and git).
- The Node version in the image.
- Any CI job that builds the image.
- E541 (fan-out tool not treating `Dockerfile` as a path).
- `package.json`, `package-lock.json`, `tsconfig.json`, `lib/tsconfig-source-dirs.ts`.

## Dependencies / Prerequisites
- Rulings: `docs/discussions/2026-12-07-e539-dockerfile.md` R1–R3; `docs/discussions/2026-12-07-v510-tail.md` R3 (cut approval = human in the lane window; `fanout.mjs check` reporting `Dockerfile` out of bounds is the known E541 limit, authorized by the ticket; S3 stop state).
- No design source (no-design). External references: none.
- Docker is not available on the build machine; S3 is verified by a person after PASS.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E539-01 | qa-engineer: write S1 as `test/e539-dockerfile-sources.test.mjs` (red until the Dockerfile copies `gates`, `schema`, `lib` and the spec file) | none | 1 | `test/e539-dockerfile-sources.test.mjs` | — |
| T-E539-02 | sr-engineer: builder stage adds `COPY` of `gates/`, `schema/`, `lib/`, `specs/qa-flow-enforcement-architecture.md` before `RUN npm run build`; delete the "Known problem" note in `docs/http-mode.md`, docker example unchanged | T-E539-01 | 2 | `Dockerfile`, `docs/http-mode.md` | — |
| T-E539-03 | code-reviewer: judge S1 (test green, suite green) and run the S2 command verbatim; S3 left for a person | T-E539-02 | 0 | — | — |
