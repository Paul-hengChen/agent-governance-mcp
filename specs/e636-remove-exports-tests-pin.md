# e636-remove-exports-tests-pin

## Problem Statement
Two exports have no caller outside the tests: `isScannablePath` in `tools/comment-scan.ts` (a wrapper of
`langForPath(rel) !== null`; the scanner calls `langForPath` directly) and `TICKET_STATUSES` in `tools/ticket-file.ts`
(the parser accepts statuses through its own strings and `STOPPED_RE`, so the constant can drift while its tests stay
green). Per the human rulings R5 and R14 (record `docs/discussions/2026-12-03-stale-test-audit.md`), both exports go,
with the tests that pin them; the path rule stays tested through `langForPath`, and E424's scope-freeze test AC11 is
deleted whole.

## User Stories
- As an agc maintainer, I want exports with no caller removed, so that tests stop pinning code nothing uses.
- As an agc maintainer, I want the scannable-path rule still tested through the function the scanner calls, so that
  removing the wrapper loses no coverage.

## Acceptance Criteria
Ticket: docs/tickets/E636.md

Scenarios: S1, S2, S3, S4, S5.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces or changes no user-facing string |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any file outside the lane's owned set (`docs/backlog.md`, `CHANGELOG.md`, `docs/agent-map.md`, `content/**`, other
  tests). Mentions of the two names in `docs/backlog.md`, `docs/tickets/E636.md` and `docs/discussions/**` are records,
  not callers, and stay.
- Making the ticket parser use a status constant (the ruling deletes the constant instead).
- Any test or assertion not listed under the ticket's *Per-file test actions*.

## Dependencies / Prerequisites
- Human rulings R5 and R14 are recorded in the ticket and the discussion record; no open question.
- Caller audit at cut time: `grep -rn "isScannablePath\|TICKET_STATUSES"` over the repo finds the two definitions, their
  `dist/tools/` compiled forms and the five owned test files only (plus record documents) — no caller outside the owned
  set.
- Fan-out manifest `specs/fanout-e631-e692.md`, lane `e636`, wave 1, no dependency.
- Line numbers in the ticket are relative to `main` @ `110342d0`; locate by test title and assertion text.
- No design file (non-design feature); Visual Structural Assertions omitted. No schema change.

## Cut
| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| T-E636-01 | qa-engineer: apply the ticket's per-file test actions (rewrite e259 AC1 onto langForPath, delete e258b AC8, the e422 TICKET_STATUSES assertion, e422-ticket-format-doc AC8, e424 AC11 with its section comment; drop the now-unused imports) | none | 5 | `test/e259-comment-scan-brace.test.mjs`, `test/e258b-comment-scan.test.mjs`, `test/e422-ticket-file.test.mjs`, `test/e422-ticket-format-doc.test.mjs`, `test/e424-per-scenario-acceptance.test.mjs` |
| T-E636-02 | sr-engineer: delete isScannablePath and TICKET_STATUSES with their doc comments, run npm run build, commit the dist output | T-E636-01 | 10 | `tools/comment-scan.ts`, `tools/ticket-file.ts`, `dist/tools/comment-scan.js`, `dist/tools/comment-scan.js.map`, `dist/tools/comment-scan.d.ts`, `dist/tools/comment-scan.d.ts.map`, `dist/tools/ticket-file.js`, `dist/tools/ticket-file.js.map`, `dist/tools/ticket-file.d.ts`, `dist/tools/ticket-file.d.ts.map` |
