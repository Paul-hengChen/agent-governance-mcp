# e9901-scratch-wave1

## Problem Statement
Wave 1 of the S9 two-wave conductor hand-over trial needs one trivial, testable change on the scratch branch `s9-scratch`: a scratch file `scratch-s9/e9901.md` holding the single line `E9901 wave 1`, with a test. Adding the new tracked top-level directory `scratch-s9/` turns the release-staging Partition test red, so that test needs a one-entry re-baseline.

## User Stories
- As the integrator running the S9 trial, I want a trivial wave-1 change with a test, so that the conductor's hand-over at the wave boundary can be watched.

## Acceptance Criteria
Ticket: docs/tickets/E9901.md

- S1 — The wave-1 scratch file holds its one line
- S2 — The release-staging Partition test stays green with `scratch-s9/` classified (`## Added during build`)

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| scratch.e9901.line | `E9901 wave 1` | docs/tickets/E9901.md S1 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- E9902 and every path outside the ticket's allowed paths and the named re-baseline: `dist/**`, `content/**`, `tools/**`, `bin/**`, `scripts/**`, `package.json`, `docs/backlog.md`, `specs/fanout-*.md`, e9902 files.
- No release bookkeeping (version bump, CHANGELOG, backlog marking): the scratch branch never ships.

## Dependencies / Prerequisites
- Fan-out manifest `specs/fanout-s9-scratch.md`, lane e9901 (wave 1, no dependency). Base `087c1a32`.
- Re-baseline allowed by the manifest scope cut (需要更新基準): `test/release-staging.test.mjs` gains `"scratch-s9/"` as one entry in `NON_SOURCE_DIRS`; recorded as ticket scenario S2.
- Resource audit: no external references (no URLs, design files or outside tickets). Question batch: none. Ambiguity: none.
- No design file; mode = no-design (Visual Structural Assertions omitted). Scope: single feature.

## Gate Summary

| gate | outcome |
|---|---|
| Visual State-Count Split | not triggered — no design, no visual states |
| Geometric-Density Split Gate | not triggered — non-design feature |
| Parallel-Lane Cut | already cut by the integrator — this spec is lane e9901 of `specs/fanout-s9-scratch.md`; one ticket, no further split |
| Scope Decision Gate | `scope_decision: single-feature` on the routing write |
| Resource Audit Gate | zero external references — `external_refs` omitted |
| Source-Credibility Gate | not applicable — no fetch-based design file |
| Question Batch Gate | zero clarifications — no-op |
| Ambiguity Gate | not triggered |
| Cut-Approval Gate | cut presented in the PM reply; `cut_approved` not set by PM (Task-dispatched) |
| Manifest-Tier Self-Attestation | `check --cut` exit 0; no option choice, no needs-human-ruling item |

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E9901-01 | qa-engineer: write S1 as `test/e9901-scratch.test.mjs` (reads `scratch-s9/e9901.md`, asserts exactly `E9901 wave 1\n`) and re-baseline S2 by adding `"scratch-s9/"` to `NON_SOURCE_DIRS` in `test/release-staging.test.mjs`. sr-engineer: create `scratch-s9/e9901.md`. code-reviewer: S1, S2 and the three re-baseline conditions | none | 3 | `scratch-s9/e9901.md`, `test/e9901-scratch.test.mjs`, `test/release-staging.test.mjs` | — |
