# e483-quoted-test-names

## Problem Statement
CI checks that every test a done ticket names exists and passed by reading the junit results that
`scripts/scenario-results-node.mjs` writes. Node's junit reporter writes a `"` in a test name as `&amp;quot;`, and
`readResults` decodes each attribute once, so a test name holding `"` reads back holding `&quot;` and never matches
the title in a ticket's `Verification: test` line. Ruling R1 (`docs/discussions/2026-12-05-e483-e502.md`): when
`readResults` reads a `name` attribute (the `testcase` name and the `testsuite` name a nested title is built from),
it decodes once as today and then turns each `&quot;` back into `"`; every other character keeps today's single decode.

## User Stories
- As a ticket author, I want CI to find a done ticket's test whose name holds a double quote, so that a passing test is not reported missing.

## Acceptance Criteria
Ticket: docs/tickets/E483.md

Scenarios: S1, S2, S3.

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
- Reopening ruling R1 (including making a literal `&quot;` in a test name read back as `&quot;`; by design it reads back as `"`).
- Test names holding a line break (Node drops it); any attribute other than `name`.
- Any CI config change (`.github/workflows/**`) and any change to `scripts/check-scenario-tests.mjs`.
- Release bookkeeping (version bump, CHANGELOG, `docs/backlog.md`) — release-engineer / integrator.

## Dependencies / Prerequisites
- Ticket file `docs/tickets/E483.md` (approved 2026-12-05) and ruling R1 in `docs/discussions/2026-12-05-e483-e502.md`.
- Write scope = the ticket's allowed paths: `scripts/scenario-results-node.mjs`, `test/e483-*.test.mjs`,
  `test/fixtures/e483/**`, `test/e427-scenario-results-node.test.mjs`, `test/e427-check-scenario-tests.test.mjs`.
  The two e427 test files are expected to pass unchanged (neither holds a name with `"`); they are listed only so a
  forced edit stays in scope.
- S1/S2 run the real Node junit reporter (CI: Node 20 and 22), as `test/e427-scenario-results-node.test.mjs` does.
- No design file (mode = no-design); Visual Structural Assertions omitted.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E483-01 | qa-engineer: write S1–S3 as tests (real reporter run over an e483 fixture test file; S3 runs `scripts/check-scenario-tests.mjs` on a done-ticket fixture naming the quoted test) | none | 3 | `test/e483-*.test.mjs`, `test/fixtures/e483/**` | — |
| T-E483-02 | sr-engineer: in `readResults`, after the single decode of the `testcase` and `testsuite` `name` attributes, turn each `&quot;` back into `"`; e427 tests stay green | T-E483-01 | 1 | `scripts/scenario-results-node.mjs` | — |
