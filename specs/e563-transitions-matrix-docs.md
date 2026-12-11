# e563-transitions-matrix-docs

## Problem Statement
`npm run build` runs `check:transitions-sync` at `postbuild`, and that script reads the `## ALLOWED_TRANSITIONS Matrix` table from `specs/qa-flow-enforcement-architecture.md` and fails when the file is missing. Later tickets of the same discussion delete specs when work ends, so a build input must not live under `specs/`. This change moves the whole file to `docs/qa-flow-enforcement-architecture.md` with `git mv` (content unchanged) and points every live reference at the new path: the sync script, the `Dockerfile` builder stage, the comments in `tools/transitions.ts` (and its build output), and three tests. Historical records keep the old path.

## User Stories
- As a maintainer, I want the transitions matrix to live under `docs/`, so that deleting finished specs never breaks `npm run build`.
- As an HTTP-mode user, I want the Docker builder stage to copy the matrix from its new place, so that `docker build` keeps working after the move.

## Acceptance Criteria
Ticket: docs/tickets/E563.md

- S1 — the ticket's verification command.
  proof: `npm run build` exits 0 and prints `check:transitions-sync — OK (... exact match between dist/tools/transitions.js and docs/qa-flow-enforcement-architecture.md)`.
- S2 — automated test: a new `CTS-11` test in `test/check-version.test.mjs` (the existing `check-transitions-sync.mjs` fixture suite, `mkSyncFixtureRoot`), building the fixture without `docs/qa-flow-enforcement-architecture.md` and asserting exit non-zero and stderr naming `docs/qa-flow-enforcement-architecture.md`.
  proof: `node --test --test-name-pattern="CTS-11" test/check-version.test.mjs`
- S3 — automated test `test/e539-dockerfile-sources.test.mjs` with `POSTBUILD_SPEC = "docs/qa-flow-enforcement-architecture.md"`.
  proof: `node --test test/e539-dockerfile-sources.test.mjs`
- S4 — the ticket's verification command.
  proof: `git grep -n 'specs/qa-flow-enforcement-architecture.md' -- scripts tools Dockerfile content templates test package.json; echo "exit=$?"` prints only `exit=1`.

Notes for qa-engineer (not new behaviour):
- S2 placement: no existing test covers the missing-mirror branch (`scripts/check-transitions-sync.mjs:66-69`; CTS-1..CTS-10 always write the mirror, CTS-9 covers the missing dist only). Add `CTS-11` to `test/check-version.test.mjs`, which the lane owns, rather than a new test file. The fixture must stay a mkdtemp copy: `scripts/check-doc-reads.mjs` (E522 R11) forbids tests reading a tracked `.md` document, so never read the real `docs/qa-flow-enforcement-architecture.md`.
- `mkSyncFixtureRoot` (`test/check-version.test.mjs:257-272`) writes the mirror under `specs/`; move it to `docs/` (fixture directory and file, ticket `:269-270`). An option to omit the mirror for CTS-11 is qa-engineer's interface choice.
- `test/e437-repo-only-paths.test.mjs:31,117`: replace `specs/qa-flow-enforcement-architecture.md` with `docs/qa-flow-enforcement-architecture.md` in both lists (ticket text).
- Expected red before sr-engineer: `test/e539-dockerfile-sources.test.mjs` (Dockerfile still copies `specs/...`), and the CTS fixture tests that expect a passing or table-level failure (the script still reads `specs/...`). Write `qa_reports/expected-red_e563-transitions-matrix-docs.txt` listing them.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| cts.fail.rederive | `specs/qa-flow-enforcement-architecture.md from tools/transitions.ts before this can pass.` → `docs/qa-flow-enforcement-architecture.md from tools/transitions.ts before this can pass.` | docs/tickets/E563.md Context (`scripts/check-transitions-sync.mjs:174`) |
| cts.ok | `dist/tools/transitions.js and specs/qa-flow-enforcement-architecture.md)` → `dist/tools/transitions.js and docs/qa-flow-enforcement-architecture.md)` | docs/tickets/E563.md Context (`scripts/check-transitions-sync.mjs:181`) |
| cts.missing | `mirror spec not found at docs/qa-flow-enforcement-architecture.md.` (path from `path.relative`, wording unchanged) | docs/tickets/E563.md S2 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Deleting any spec (E564, E565); rewording the matrix document.
- Historical records citing the old path: `CHANGELOG.md`, `docs/backlog.md`, closed tickets, `docs/discussions/*`, `research/*`, other `specs/*` files, `docs/prompt-audit-2026-11-18.md`, `docs/agc-feedback-2026-09-08.md`.
- `docs/agent-map.md` (no citation of the path; its `tools/transitions.ts:177-335` citation stays valid because the six comment edits keep the line count). `npm run check:agent-map` stays exit 0.
- `content/**`, `templates/**`, compose goldens, `test/context-budget.test.mjs`: none cites the path.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): integrator / release-engineer.

## Dependencies / Prerequisites
- Ruling: `docs/discussions/2026-12-11-delete-specs-at-finish.md` R3; fan-out manifest `specs/fanout-delete-specs-at-finish.md`, lane e563, wave 1.
- Chain (manifest *交給 lane 的 PM*): v5 — qa-engineer writes or updates the tests first and writes `qa_reports/expected-red_e563-transitions-matrix-docs.txt` (stating none if none); sr-engineer implements without changing qa's tests; code-reviewer judges, runs the ticket's command scenarios (S1, S4), writes PASS and `tw_complete_task`. No `chain_path` field. No `git commit --amend`. Before the lane report, grep evidence files for absolute paths and run `node scripts/lane-status.mjs --lanes e563`.
- Cut approval: manifest tier (batch lane); the coordinator writes `cut_approved` after the integrator's mailbox pre-review.
- No design source (no-design). External references: none.
- PM probe at base `6b50f8c4` (full suite, `node scripts/test-lock.mjs -- npm test`): exit 0 — 5334 tests, 5331 pass, 0 fail, 3 skipped. No red test in any file.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E563-01 | qa-engineer: S3 — `POSTBUILD_SPEC` in `test/e539-dockerfile-sources.test.mjs` names `docs/qa-flow-enforcement-architecture.md`; S2 — move the `mkSyncFixtureRoot` mirror to `docs/` and add `CTS-11` (mirror absent → exit non-zero, stderr names `docs/qa-flow-enforcement-architecture.md`) in `test/check-version.test.mjs`; S4 — replace the old path with the new one at `test/e437-repo-only-paths.test.mjs:31,117`; write the expected-red manifest | none | 3 | `test/e539-dockerfile-sources.test.mjs`, `test/check-version.test.mjs`, `test/e437-repo-only-paths.test.mjs` | — |
| T-E563-02 | sr-engineer: S1, S2 — `git mv specs/qa-flow-enforcement-architecture.md docs/qa-flow-enforcement-architecture.md` (content unchanged); `scripts/check-transitions-sync.mjs` reads `docs/` at `:17` and names the new path in the header comment `:3` and messages `:174`, `:181` | T-E563-01 | 3 | `specs/qa-flow-enforcement-architecture.md`, `docs/qa-flow-enforcement-architecture.md`, `scripts/check-transitions-sync.mjs` | — |
| T-E563-03 | sr-engineer: S3, S4, S1 — `Dockerfile:16` COPY source and destination become `docs/qa-flow-enforcement-architecture.md`; the six comments in `tools/transitions.ts` (`:3,221,247,283,318,325`) name the new path with the file's line count unchanged; `npm run build` regenerates `dist/tools/transitions.*` (only those dist files change) | T-E563-02 | 3 | `Dockerfile`, `tools/transitions.ts`, `dist/**` | — |
| T-E563-04 | code-reviewer: judge S1–S4 — run `npm run build` and the S4 `git grep` verbatim, the S2/S3 tests and the full suite; confirm `npm run check:agent-map` exit 0 and the `git mv` shows as a rename with no content change | T-E563-03 | 0 | — | — |
