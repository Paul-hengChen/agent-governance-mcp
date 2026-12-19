# e622-spec-workshop-design-export

## Problem Statement
spec-workshop does not fetch or export a design source at ticket cut, does not hand ticket-reviewer the design file,
and ignores `prAutoMerge` and `"knowledge": "local"` at its own commit; ticket-reviewer reads and checks no design
file and stops after two rounds; `agc feature start` opens a lane even when an open ticket's design file is not on
the base. Ticket E622 (changes 1–16) fixes the two SOPs, `docs/config.md`, `docs/install.md`, `docs/agent-map.md`
and `runFeatureStart` in `bin/agc-init.mjs`.

## User Stories
- As a human running spec-workshop on work with a design source, I want the source fetched and exported into
  `design/<name>/` at ticket cut, so that downstream roles take design values only from the ticket and the design file.
- As ticket-reviewer, I want the design source and the design file in my read list and checks, and no round limit,
  so that I review until `close`.
- As an integrator starting a lane, I want `agc feature start` to refuse, creating nothing, when an open ticket's
  design file is missing on the base, so that no lane builds against a design file it cannot read.

## Acceptance Criteria
Ticket: docs/tickets/E622.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

## Copy / Strings
The SOP and doc text is the ticket's quoted text, copied verbatim by the builder from the ticket; it is not repeated
here. The CLI strings this ticket introduces:

| string id | exact text (quote verbatim) | source |
|---|---|---|
| start.design-missing | `<id>: <path> not on the base — nothing created` (first line names the first such ticket; one line per missing ticket) | docs/tickets/E622.md change 13 |
| start.ticket-unparsed | `warning: <path> at <base> could not be parsed; its design file was not checked` | docs/tickets/E622.md change 13 |
| sop.sw-and-tr-text | changes 1, 2, 4–11, 16 quoted text | docs/tickets/E622.md changes 1–11, 16 |
| docs.config-install-map | changes 12, 14, 15, 16 quoted text | docs/tickets/E622.md changes 12, 14–16 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `docs/tickets/E481.md` and the E481 row of `docs/backlog.md` (history, R103).
- Rulings index lines in `docs/agent-map.md` (change 15).
- Any `dist/**` change (`bin/agc-init.mjs` is not compiled).
- Integrator Stage 0 (deleted by E620).

## Dependencies / Prerequisites
- E616 and E611 are merged on the base (`c268f764`); the E611 design-file Outputs bullet is the anchor of changes 8 and 9.
- No external reference: the ticket names design sources only by class. No design file (`design` field absent, mode
  no-design), so Visual Structural Assertions are omitted.
- Re-baseline survey (grep of every test reading the two SOPs, the two docs, the agent map and `runFeatureStart`):
  every test that pins changed text is in the ticket's allowed paths (Test impact list); `test/e611-design-file.test.mjs`
  (the design-file bullet follows Ticket files — unchanged), `test/e453-served-text-v5.test.mjs` (repo-only scan — new
  text cites no repo-only path), `test/e482-*`/`test/e499-*` (integrator text, not spec-workshop) stay green. No compose
  golden holds either SOP. No `## Added during build` scenario is needed.
- `test/context-budget.test.mjs` AC21 (spec-workshop cap, zero headroom) and the `test/e428-tracker-mirror.test.mjs`
  sha256 pin are re-measured by qa-engineer against the post-change SOP built in a scratch copy from the ticket's text
  (qa owns the pin; sr-engineer edits no test).

## Cut

| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| E622 | spec-workshop design fetch/export, hand-off and reviewer list; ticket-reviewer design-file checks and no round limit; prAutoMerge/knowledge docs; `agc feature start` design-file check; install guide and agent map | E616 | 19 | `content/skill-spec-workshop.md`, `content/skill-ticket-reviewer.md`, `docs/config.md`, `docs/install.md`, `docs/agent-map.md`, `bin/agc-init.mjs`, `test/e622-*.test.mjs`, `test/fixtures/e622/**`, `test/e423-spec-workshop.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e445-spec-workshop-questioning.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/e480-spec-workshop-sourcing.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e497-raw-text-tests.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/e559-premise-check.test.mjs`, `test/e562-agent-map-index.test.mjs`, `test/context-budget.test.mjs` |

## Task Plan

Tasks (lane ledger `.current/e622/tasks.md`):

| task | role | scope | files |
|---|---|---|---|
| T-E622-01 | qa-engineer | S1, S2, S10 (spec-workshop part) — new `test/e622-spec-workshop.test.mjs` | 1 |
| T-E622-02 | qa-engineer | S3, S4, S7 (install/map greps), S10 (ticket-reviewer and map part) — new `test/e622-ticket-reviewer-docs.test.mjs` | 1 |
| T-E622-03 | qa-engineer | S5, S6, S9 — new `test/e622-feature-start-design.test.mjs` (temp repos; fixtures under `test/fixtures/e622/` only if needed); write `qa_reports/expected-red_e622-spec-workshop-design-export.txt` | ≤3 |
| T-E622-04 | qa-engineer | re-pin spec-workshop pins: e423 (:219, :222), e428 (sha256), e445, e462 (incl. :165), e480 | 5 |
| T-E622-05 | qa-engineer | re-pin e481 (S4, S5, S6, header comment), e497 (step 2), e516 (Outputs, AC21 measured size), e559 (frozen base), e562 (line numbers and counts) | 5 |
| T-E622-06 | qa-engineer | re-measure `test/context-budget.test.mjs` AC21 cap against the scratch-built post-change spec-workshop SOP, zero headroom | 1 |
| T-E622-07 | sr-engineer | changes 1, 2, 4–10 and the spec-workshop part of 16 in `content/skill-spec-workshop.md` | 1 |
| T-E622-08 | sr-engineer | change 11 and the ticket-reviewer part of 16 in `content/skill-ticket-reviewer.md` | 1 |
| T-E622-09 | sr-engineer | change 13 in `runFeatureStart`, `bin/agc-init.mjs` | 1 |
| T-E622-10 | sr-engineer | change 12 in `docs/config.md`, change 14 in `docs/install.md` | 2 |
| T-E622-11 | sr-engineer | changes 15 and the map part of 16 in `docs/agent-map.md`, re-cite moved lines, `npm run check:agent-map` exit 0; full suite green with no test edit (S8) | 1 |
