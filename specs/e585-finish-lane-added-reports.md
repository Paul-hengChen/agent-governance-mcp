# e585-finish-lane-added-reports

## Problem Statement
`agc feature finish --shipped` and `--abandoned` remove only the tracked first-level `qa_reports/` and
`review_reports/` files whose name carries the lane's ticket id. A lane that builds more than one ticket
(lane e574 built E574 and E577; lane e578 built E578 and E579) leaves the reports of its other tickets
tracked on the base until someone removes them by hand. Both modes must also remove the first-level reports
the lane's own non-merge commits added after the recorded fork point, the same rule that already finds the
specs a lane added; with no fork point record, only the name match applies.

## User Stories
- As an integrator, I want `finish --shipped` to remove every report a multi-ticket lane added, so that no other ticket's reports stay tracked on the base after the lane closes.
- As an integrator, I want `finish --abandoned` to remove the same set on the kept branch, so that both modes follow one rule.
- As a lane reader, I want the usage text, `docs/lane-protocol.md` and `docs/install.md` to state that rule, so that what finish removes is documented where I look it up.

## Acceptance Criteria
Ticket: docs/tickets/E585.md

S1, S2, S3, S4, S5, S6, S7, S8

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| e585.usage-and-docs | the finish usage paragraphs (`bin/agc-init.mjs:1495-1496`, `:1504-1505`), `docs/lane-protocol.md:44`, `docs/install.md:290`, `:301` reworded to the rule of S6 | docs/tickets/E585.md S6 (wording left to sr-engineer; S6 is device-or-person) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Deleting any report file in this repository (E577's and E579's leftovers were removed by `81cd0050`; S8 only checks).
- The specs removal rule; where abandoned evidence goes; `docs/agent-map.md` (E584, wave 2).
- Reports below the first level of `qa_reports/` / `review_reports/`, and a `qa_reports` / `review_reports` path that is itself a symlink: never removed through (S5).

## Dependencies / Prerequisites
- Rulings (not reopened): `docs/discussions/2026-12-14-finish-reports-and-e580.md` R2, R5, R6, R8, R9, R10; `docs/discussions/2026-12-14-e580-e585-merged-waves.md` R2.
- Reuses the fork-point read of `planLaneSpecRemoval` (`.current/<lane>/base-sha`); the lane-added set is the union with today's name match, read on `--base` (`--shipped`) or at the kept branch's head (`--abandoned`).
- `test/agc-feature-lifecycle.test.mjs:506-535` commits the decoy `review_T-E22X0-01.md` from the lane after its fork point; under the new rule it is removed, so qa-engineer rebuilds the decoy (for example committed on main before the fork) keeping the bounded-token intent.
- `test/e565-abandon-no-copies.test.mjs:145-175` and `test/e564-shipped-specs-not-copied.test.mjs:153-163` check words of the usage text; the new wording keeps them green, or qa-engineer re-pins them (both are owned files).
- `docs/lane-protocol.md` line 44 stays one line; the file stays 177 lines (S7).
- S6 is `device-or-person`: after code-reviewer PASS the ticket goes to `stopped — awaiting manual verification` (lane protocol §3 *批次 lane*).
- External references: none (Resource Audit: no URL, design or external ticket reference in the ticket file).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E585 | finish --shipped / --abandoned also git rm the first-level qa_reports/ + review_reports/ reports the lane's own non-merge commits added after the recorded fork point (name match only without a record); usage text, lane protocol :44 and install guide :290/:301 state it; lifecycle decoy rebuilt (S1–S8) | none | 7 | `bin/agc-init.mjs`, `docs/lane-protocol.md`, `docs/install.md`, `test/e585-finish-lane-added-reports.test.mjs`, `test/agc-feature-lifecycle.test.mjs`, `test/e565-abandon-no-copies.test.mjs`, `test/e564-shipped-specs-not-copied.test.mjs` | — |
