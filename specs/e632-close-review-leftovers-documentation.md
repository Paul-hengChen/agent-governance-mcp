# e632-close-review-leftovers-documentation

## Problem Statement
The code-reviewers of the documentation sweep (E624 to E630) left five findings that need no design decision
(L1, L2, L4, L11, L12 of `docs/discussions/2026-12-21-token-brake-and-review-leftovers.md`): a test that pins a
copy of a lane-protocol line instead of the file, a ticket scenario whose Given no longer states its condition,
a contributor step that lists seven of the eight gate-registry fields, a hook header over the 7-line comment
limit that cites a missing spec, and a discussion record whose table rows fail `npm run check:md-tables`.

## User Stories
- As a maintainer, I want the lane-protocol pin to read `docs/lane-protocol.md`, so that it catches a real regression.
- As a contributor, I want the *Adding a gate* step to list every `GateDefinition` field, so that I fill them all.
- As a maintainer, I want `npm run check:md-tables` green and the hook header short, so that the repo checks pass.

## Acceptance Criteria
Ticket: docs/tickets/E632.md

S1, S2, S3, S4, S5, S6

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | ticket changes no user-facing string; doc and comment wording is left to the builder within the scenarios |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Adding `check:md-tables` to CI.
- Any other comment of `bin/agent-governance-usage-hook.mjs`; its code stays byte-identical below the header.
- `docs/agent-map.md`: its citation `bin/agent-governance-usage-hook.mjs:169` (the `appendUsageRecord` call)
  moves up when the header shrinks; E633 re-points it (wave 3, record `docs/discussions/2026-12-21-repo-comment-cleanup.md` R19).
- The other citations of `specs/e260c-bin-scripts.md` under `scripts/`.

## Dependencies / Prerequisites
None blocking. No design file (`design:` empty), no external references (Resource Audit: zero hits), no
clarifications (Question Batch Gate: no-op).

Pre-cut checks done by the planner:
- `npm run check:agent-map` (run by `pretest`) only fails a citation that points past the end of the cited file.
  The hook is 176 lines; a header cut of 2 to 3 lines leaves line 169 in range, so S6 stays green. The citation
  goes stale in meaning until E633, which is accepted by the ticket.
- No test pins the text or line numbers of the hook header, `CONTRIBUTING.md`'s *Adding a gate* item,
  `docs/tickets/E563.md:49` or the discussion file's rows (`test/check-md-tables.test.mjs` runs on scratch
  fixtures; `test/usage-accounting.test.mjs` runs the hook, not its comments). No re-baseline scenario is needed.
- `test/e262-architect-hop-order.test.mjs` passes today; S1 is a refactor of its pin, not a red reproduction.
  `docs/lane-protocol.md:119` already says qa-engineer.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E632 | Close review leftovers L1, L2, L4, L11, L12: e262 pin reads the lane protocol (qa-engineer), E563 S2 Given, CONTRIBUTING gate fields, hook header, md-table pipes | none | 5 | `test/e262-architect-hop-order.test.mjs`, `docs/tickets/E563.md`, `CONTRIBUTING.md`, `bin/agent-governance-usage-hook.mjs`, `docs/discussions/2026-12-16-role-guide-pm.md` |
