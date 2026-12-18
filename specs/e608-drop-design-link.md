# e608-drop-design-link

## Problem Statement
The pm cut table ends in a `design-link` column. When a design file is armed, the pm core asks for a design-tool
node id plus the full design-tool URL, which embeds the file key, and the table is copied into the spec's `## Cut`.
The constitution's information-hygiene rule keeps design-tool file keys out of every durable output. The column's
only reader is the human approving the cut (`check --cut` reads only the `id` and `touches` cells), so the column
goes: the pm core loses the `design-link` rule and the sixth header cell, and the cut checker's `CUT_HEADER` drops
`"design-link"`, rejecting the old six-column header with the existing `CUT_HEADER_DIFFERS`. Breaking change for
fan-out specs written with the old header; ships with 6.0.0.

## User Stories
- As the human approving a cut, I want a cut table without a design-tool URL column, so that no file key lands in a durable spec.
- As a pm writing a fan-out spec, I want `check --cut` to accept exactly the five-column header the pm core quotes, so that the core and the checker agree.

## Acceptance Criteria
Ticket: docs/tickets/E608.md

- S1 — The pm guide has no design-link column
- S2 — The cut checker takes only the five-column header
- S3 — The full suite passes

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| pm.cut-header | `id \| desc \| depends_on \| est. files \| touches` | docs/tickets/E608.md Context 1 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The backlog ticket table and its `priority` column, and the tests that build it (ticket Context 3, R9).
- `CHANGELOG.md`, `docs/backlog.md`, `specs/fanout-*.md` (release / integrator bookkeeping).
- Accepting the old six-column header as an alternative.

## Dependencies / Prerequisites
- E607 merged (wave 7, PR #414): its pm core text and `test/fixtures/e607/expected-core.md` are the baseline this ticket edits.
- No external references (resource audit: the ticket names design-tool URLs only by class).
- No `design/e608-drop-design-link.md`; Visual Structural Assertions omitted (no-design).
- This spec's own `## Cut` uses the six-column header because `CUT_HEADER` in `tools/fanout-manifest.ts` still requires it until this ticket lands.
- Cut amended 2026-12-19 per the integrator's cut pre-review: T-E608-02 voided (it gave sr-engineer a test file, Constitution §2) and replaced by T-E608-05; the qa work split into T-E608-01/03/04 (task_size ≤ 5 files). The context-budget pm cap is measured up front by qa on a scratch copy, not after the build.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E608-01 | qa-engineer: S1 and S2 tests and the expected-red manifest; Cut-Approval row and header in the E607 core fixture; pm cap in context-budget lowered to the size measured up front on a scratch copy (`agc trial` or `$TMPDIR`, never the repo root) with the ticket's two `content/skill-pm.md` edits applied | none | 4 | `test/e608-*.test.mjs`, `test/fixtures/e608/**`, `test/e607-*.test.mjs`, `test/fixtures/e607/**`, `test/context-budget.test.mjs` | — |
| T-E608-03 | qa-engineer: five-column `## Cut` header in e283, e292, e296, e316; re-pin C3 of cut-approval-gate | none | 5 | `test/cut-approval-gate.test.mjs`, `test/e283-validate-handoff.test.mjs`, `test/e292-external-deps-validate.test.mjs`, `test/e296-manifest-tier.test.mjs`, `test/e316-cut-heading-variants.test.mjs` | — |
| T-E608-04 | qa-engineer: five-column `## Cut` header in e381, e447-cut-reseed, e447-mode-off, e500, e541 | none | 5 | `test/e381-owned-clause-tokens.test.mjs`, `test/e447-cut-reseed.test.mjs`, `test/e447-mode-off.test.mjs`, `test/e500-cut-rebaseline.test.mjs`, `test/e541-extensionless-root-path.test.mjs` | — |
| T-E608-05 | sr-engineer: delete the `design-link` rule passage and sixth header cell in the pm core (line count unchanged); drop `"design-link"` from `CUT_HEADER`; `npm run build`; full suite green (S3); no test file | T-E608-01, T-E608-03, T-E608-04 | 3 | `content/skill-pm.md`, `tools/fanout-manifest.ts`, `dist/tools/*` | — |
