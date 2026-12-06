# e9902-scratch-wave2

## Problem Statement
Wave 2 of the S9 two-wave conductor hand-over trial needs one trivial, testable change on the scratch branch `s9-scratch`, built after wave 1 (E9901) is merged: a scratch file `scratch-s9/e9902.md` holding the single line `E9902 wave 2`, with a test. The directory `scratch-s9/` is already classified in the release-staging Partition test by wave 1, so no re-baseline is needed.

## User Stories
- As the integrator running the S9 trial, I want a trivial wave-2 change with a test, so that the conductor's hand-over at the wave boundary can be watched.

## Acceptance Criteria
Ticket: docs/tickets/E9902.md

- S1 — The wave-2 scratch file holds its one line

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| scratch.e9902.line | `E9902 wave 2` | docs/tickets/E9902.md S1 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- E9901 and every path outside the ticket's allowed paths: `dist/**`, `content/**`, `tools/**`, `bin/**`, `scripts/**`, `package.json`, `docs/backlog.md`, `specs/fanout-*.md`, e9901 files.
- No re-baseline: `scratch-s9/` is already classified in `test/release-staging.test.mjs` by wave 1.
- No release bookkeeping (version bump, CHANGELOG, backlog marking): the scratch branch never ships.

## Dependencies / Prerequisites
- Fan-out manifest `specs/fanout-s9-scratch.md`, lane e9902 (wave 2, depends on E9901, already merged).
- Resource audit: no external references (no URLs, design files or outside tickets). Question batch: none. Ambiguity: none.
- No design file; mode = no-design (Visual Structural Assertions omitted). Scope: single feature.

## Gate Summary

| gate | outcome |
|---|---|
| Visual State-Count Split | not triggered — no design, no visual states |
| Geometric-Density Split Gate | not triggered — non-design feature |
| Parallel-Lane Cut | already cut by the integrator — this spec is lane e9902 of `specs/fanout-s9-scratch.md`; one ticket, no further split |
| Scope Decision Gate | `scope_decision: single-feature` on the routing write |
| Resource Audit Gate | zero external references — `external_refs` omitted |
| Source-Credibility Gate | not applicable — no fetch-based design file |
| Question Batch Gate | zero clarifications — no-op |
| Ambiguity Gate | not triggered |
| Cut-Approval Gate | cut presented in the PM reply; `cut_approved` not set by PM (Task-dispatched) |
| Manifest-Tier Self-Attestation | `check --cut` run; no option choice, no needs-human-ruling item |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E9902-01 | qa-engineer: write S1 as `test/e9902-scratch.test.mjs` (reads `scratch-s9/e9902.md`, asserts exactly `E9902 wave 2\n`). sr-engineer: create `scratch-s9/e9902.md`. code-reviewer: S1 | none | 2 | `scratch-s9/e9902.md`, `test/e9902-scratch.test.mjs` | — |
