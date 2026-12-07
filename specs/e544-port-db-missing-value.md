# e544-port-db-missing-value

## Problem Statement
`docs/http-mode.md:18` and the comment at `index.ts:216` say a bad `--port` stops the server instead of falling back to stdio. The startup IIFE of `index.ts` reads each flag's value as the next argument, so `--port` as the last argument yields `undefined`, the `if (portRaw !== undefined)` branch is skipped and the server starts on stdio without a word. `--db` is read only inside the `--port` branch: as the last argument it gives an `undefined` database path, with no `--port` it is never checked, and in `--db --port 3000` it takes `--port` as the database path. Per rulings R4 and R10 (`docs/discussions/2026-12-07-doc-audit.md`), a missing value, or an argument starting with `--` in the value's place, stops the server with a non-zero exit and a stderr line naming the flag, for both flags, with or without `--port`.

## User Stories
- As an operator starting HTTP mode, I want a `--port` with no value to stop the server with an error, so that I do not get a stdio server I did not ask for.
- As an operator, I want a `--db` with no value (or a flag in its place) to stop the server naming `--db`, so that no database or stray file named `--port` is created.

## Acceptance Criteria
Ticket: docs/tickets/E544.md

- S1 — --port with no value stops the server.
- S2 — --db with no value stops the server.
- S5 — --db with no value stops the server without --port too.
- S6 — A flag in the value's place counts as no value.
- S3 — Valid values still start HTTP mode.
- S4 — No --port still starts stdio mode.

Each scenario's verification line is `automated test`; qa-engineer writes them in `test/e544-port-db-missing-value.test.mjs`, spawning the built `dist/index.js`, and code-reviewer runs that file plus the full suite. S3: when the optional `better-sqlite3` cannot be loaded, the test records that (skip with a reason naming `better-sqlite3`) rather than failing, per the ticket Context.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| startup.missing-port | `Missing value for --port.` | authored-here — S1/S6 require stderr to name `--port` and say the value is missing; printed after the existing `❌ Agent Governance MCP failed to start:` prefix |
| startup.missing-db | `Missing value for --db.` | authored-here — S2/S5/S6 require stderr to name `--db` and say the value is missing; same prefix |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `docs/http-mode.md` and `transport/http.ts` (ticket Out of scope; R4 fixes the code, not the document).
- A `--db` that has a value but no `--port`: still ignored, stdio mode.
- The existing integer and range checks on a present `--port` value; their wording stays.
- Any other startup flag or environment variable (`TW_AUTH_TOKEN`, `TW_ALLOWED_ORIGINS`).

## Dependencies / Prerequisites
None. No design file (mode = no-design), so Visual Structural Assertions are omitted. Zero external references (Resource Audit). The integrator's scope (R4, R10) is fixed and not reopened. HTTP mode needs the optional `better-sqlite3`; S3 records its absence instead of failing.

## Chain plan (v5)
1. qa-engineer (T-E544-01): writes `test/e544-port-db-missing-value.test.mjs` covering S1, S2, S5, S6 (both runs, in a temporary working directory so the "no file named `--port`" check is exact), S3 and S4, and writes `qa_reports/expected-red_e544-port-db-missing-value.txt` listing the tests red on the base tree (expected: S1, S2, S5, S6 first run; S6 second run if it asserts the "missing" wording). S3 and S4 are expected green on base.
2. sr-engineer (T-E544-02, T-E544-03): implements in the startup IIFE of `index.ts`, then `npm run build` and commits only `dist/index.js`, `dist/index.js.map`, `dist/index.d.ts`, `dist/index.d.ts.map`. Does not edit qa's tests.
3. code-reviewer: judges against the six scenarios, runs the test file and `node scripts/test-lock.mjs -- npm test`, writes PASS and `tw_complete_task`.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E544-01 | qa-engineer: S1, S2, S5, S6, S3, S4 — write `test/e544-port-db-missing-value.test.mjs` spawning `dist/index.js` per scenario (S3 records a missing `better-sqlite3` as a skip, not a failure) and `qa_reports/expected-red_e544-port-db-missing-value.txt` listing the tests red on base | none | 2 | `test/e544-port-db-missing-value.test.mjs` | — |
| T-E544-02 | sr-engineer: S1, S2, S5, S6 — in the `index.ts` startup IIFE, read `--port` and `--db` values so a missing value or a next argument starting with `--` throws `Missing value for --port.` / `Missing value for --db.` (non-zero exit via the existing catch), `--db` checked whether or not `--port` is given; a `--db` with a value and no `--port` still starts stdio | T-E544-01 | 1 | `index.ts` | — |
| T-E544-03 | sr-engineer: S3, S4 — keep the valid `--port <n> --db <path>` HTTP start and the no-flag stdio start unchanged, run `npm run build` and commit only the rebuilt `dist/index.*` files | T-E544-02 | 4 | `dist/index.js`, `dist/index.js.map`, `dist/index.d.ts`, `dist/index.d.ts.map` | — |

## Scenario → task map
Each task is within the `task_size` budget. Every scenario has a qa task and an implementation task: S1, S2, S5, S6 → T-E544-01 + T-E544-02; S3, S4 → T-E544-01 + T-E544-03.

## PM probe
Full suite `node scripts/test-lock.mjs -- npm test` on the base tree (`8936553e`): exit 0 — 5238 tests, 5235 pass, 0 fail, 3 skipped. Red test files: none. No re-baseline needed. `node scripts/fanout.mjs check --cut specs/fanout-doc-audit.md e544 specs/e544-port-db-missing-value.md`: exit 0, 3 tickets, 6 tokens, 0 out of bounds.

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest; this lane is one ticket, serial inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none — the integrator fixed the scope (R4, R10); the exact error text is authored here as an interface detail within S1, S2, S5, S6.
- Cut-Approval: left to the coordinator (manifest tier after the integrator's cut pre-review); this PM sets no `cut_approved`.
