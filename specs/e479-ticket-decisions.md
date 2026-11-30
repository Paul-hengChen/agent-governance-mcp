# e479-ticket-decisions

## Problem Statement
A batch lane's summary goes into its own ticket file, and the ticket format (*Batch summary*) asks the lane to
record decisions in a `## Decisions made during the work` section. The implicit ticket-file bookkeeping that
`fanout.mjs check` applies today covers four parts only (`status:` line, `Verification:` lines,
`## Open question`, `## Added during build`), so an edit to the Decisions section is reported out of bounds and
the integrator has to accept it by hand. Ruling Q4 (`docs/discussions/2026-11-30-e478-e479.md`) makes that
section the fifth part, handled like `## Open question` (from its heading to the next `## ` heading); every other
line of the ticket file stays out of bounds.

## User Stories
- As a batch lane, I want my edits to the `## Decisions made during the work` section of my own ticket file to pass `fanout.mjs check`, so that recording a decision the ticket format asks for is not an out-of-bounds change.
- As an integrator, I want any other line of the lane's ticket file still reported out of bounds, so that the scenario contract cannot be changed under cover of a Decisions edit.
- As a lane reading `check` output or the lane protocol, I want both to name all five parts, so that I know the boundary before I edit.

## Acceptance Criteria
Ticket: docs/tickets/E479.md

Scenarios: S1, S2, S3, S4 (no `## Added during build` scenarios at the cut).

## Scope
1. **`check` (S1, S2)** — `tools/fanout-manifest.ts`, `ticketWithoutBookkeeping` (used only by `checkLane` via
   `ticketChangeIsBookkeeping`): the `## Decisions made during the work` section (its heading through the line
   before the next `## ` heading, or end of file) is removed before the base/branch comparison, exactly as the
   `## Open question` section is. Adding, changing or removing it is in bounds; a change to any other line
   (e.g. `## Context`, a scenario's Given/When/Then, `allowed paths`) is out of bounds, also when it comes with a
   Decisions edit. The existing four parts and the added/deleted-file rule are unchanged. Doc comments that say
   "four" parts are updated to five.
2. **Printed line (S3)** — `ticketBookkeepingLine` prints Copy / Strings `check.ticketBookkeeping` (the fifth part
   inserted between `## Open question` and `## Added during build`, the order the sections appear in a ticket
   file per `docs/ticket-format.md`). The `implicit lane bookkeeping: …` line stays byte-identical, and the
   ticket-file line is still printed only when the lane has an own ticket file.
3. **Lane protocol (S4)** — `docs/lane-protocol.md` §3, only the `- **lane 自己的票檔也是 lane bookkeeping**`
   bullet, replaced by Copy / Strings `lp.ownTicketFile` (五個部分, the Decisions section added; the
   "其他任何一行……仍算越界" sentence kept). No other line of `docs/lane-protocol.md` changes.
4. **Tests** — `test/e471-ticket-bookkeeping.test.mjs` is rewritten in place (no new test file): its
   `TICKET_LINE` expectation names five parts; the `## Decisions made during the work added → OUT` case is
   replaced by E479 S1 (in bounds: added, and edited when the base already has the section) and S2 (Decisions
   edit plus one `## Context` line → OUT); the lane-protocol test asserts the five parts and `越界` (S4). E471
   S1–S6 coverage otherwise stays. Fixtures under `test/fixtures/e471/**` are not in this lane's paths;
   variants are derived in-test, as the file already does.
5. `dist/tools/fanout-manifest.*` rebuilt with `npm run build`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| check.ticketBookkeeping | `implicit ticket-file bookkeeping: <file>[, <file>…] (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)` — `<file>` = each own ticket file's repo-relative path, in `票` cell order | authored-here — ruling Q4 adds the fifth part to the existing E471 line; order follows the section order in a ticket file |
| lp.ownTicketFile | `- **lane 自己的票檔也是 lane bookkeeping**：派工清單裡這條 lane 的票，在票檔目錄（`ticketDir`，預設 `docs/tickets/`）裡的票檔，lane 可以改，但只限五個部分：`status:` 行、`Verification:` 行、`## Open question` 一節、`## Decisions made during the work` 一節、`## Added during build` 一節（`fanout.mjs check` 與 `fanout.mjs waves` 都照這條，清單的擁有欄不必列票檔）。改到這個票檔的其他任何一行，或改到別條 lane 的票檔，仍算越界。` | authored-here — ruling Q4 wording applied to the existing bullet; no bare ticket id, no repo-only path |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Test Plan (scenario → test)
| scenario | test (in `test/e471-ticket-bookkeeping.test.mjs`, rewritten) |
|---|---|
| S1 | temp git repo, lane `票` cell names the ticket: (a) branch adds a `## Decisions made during the work` section between the field block and `## Scenarios` → `check` exit 0, no `OUT` for the ticket file; (b) base already has the section, branch adds/edits an item in it → exit 0 |
| S2 | branch edits the Decisions section and one `## Context` line → exit 1, `OUT  docs/tickets/<id>.md` |
| S3 | the printed `implicit ticket-file bookkeeping:` line equals `check.ticketBookkeeping` (names `## Decisions made during the work` with the other four parts), directly after the unchanged `implicit lane bookkeeping:` line |
| S4 | `docs/lane-protocol.md` §3 own-ticket-file bullet names the five parts including `` `## Decisions made during the work` `` and contains `越界` |
| guards (unedited, must stay green) | `test/e177a-check-cli.test.mjs`, `test/e178b-fanout-unmatched.test.mjs` (implicit line and full-output order), every other `docs/lane-protocol.md` reader |

## Out of Scope
- `fanout.mjs waves` and `tools/fanout-waves.ts` (compares paths only, ruling Q4).
- `docs/ticket-format.md`, `scripts/**`, `check --cut`, any other test file or fixture.
- Any other section of a ticket file becoming bookkeeping; any other line of `docs/lane-protocol.md`.
- The `implicit lane bookkeeping: …` line; any server write, gate or error code.

## Dependencies / Prerequisites
- Builds on E471 (merged on `main`): `ticketWithoutBookkeeping`, `ticketBookkeepingLine`, the §3 bullet and
  `test/e471-ticket-bookkeeping.test.mjs` exist; E466 (wave 2) is merged, so `docs/lane-protocol.md` is free.
- Reader tests (manifest *讀者測試*): the §3 bullet and the printed ticket-file line are pinned only by
  `test/e471-ticket-bookkeeping.test.mjs` (owned, rewritten). grep on this branch finds the four-part strings
  only in owned files, the E471 spec and E471 QA/review reports (history, not edited).
- External refs: the ruling file `docs/discussions/2026-11-30-e478-e479.md` (in-repo, read); no URL, design or
  tracker reference.
- No architect hop: one function, one output helper, one doc bullet, one test file.

## Lane Tasks
T-E479-01 (qa-engineer, rewrite `test/e471-ticket-bookkeeping.test.mjs` for S1–S4), T-E479-02 (sr-engineer,
`check` fifth part + printed line + dist), T-E479-03 (sr-engineer, lane-protocol §3 bullet).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E479 | The lane's own ticket file's `## Decisions made during the work` section becomes the fifth implicit bookkeeping part, handled like `## Open question` (S1, S2); `check`'s printed ticket-file bookkeeping line (S3) and the lane-protocol §3 bullet (S4) name five parts; the E471 test file is rewritten | none | ~5 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*`, `docs/lane-protocol.md`, `test/e471-*.test.mjs` | — |
