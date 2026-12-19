# e621-conductor-sop

## Problem Statement
The conductor SOP (`content/skill-conductor.md`) contradicts itself on how it reads the config (its Tool calls line
says an addendum may give the call form, while the same line says the conductor reads `.current/.config.json` only
through `conductor.mjs`, which never reads `laneProtocolAddendum`), lists only two of the four facts
`conductor.mjs wave-done` checks, and never explains the line a fresh conductor session is started with at hand-over.
Ruling R41 (D1–D3) fixes the three lines in place; the script does not change.

## User Stories
- As a conductor session, I want one call form for the scripts, so that I never look for a repo addendum I am told I
  do not read.
- As a conductor session waiting on a wave-done report, I want every fact `wave-done` checks listed, so that I can
  tell the integrator what an unmet-fact reply refers to.
- As a fresh conductor session, I want the hand-over line I was started with explained, so that I start at Loop step 1
  without choosing a mode.

## Acceptance Criteria
Ticket: docs/tickets/E621.md

- S1 — The Tool calls line gives one call form
- S2 — Loop step 3 lists every fact wave-done checks
- S3 — The hand-over line is explained
- S4 — The full suite passes

The exact replacement text for the three lines is the ticket's Context items 1–3 (`content/skill-conductor.md` :10,
:16, :29 at `6c59c6ff`; unchanged on this branch).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.tool-calls | the Tool calls line of ticket Context item 1 | docs/tickets/E621.md Context 1 (R41 D1) |
| sop.loop-3-facts | the Loop step 3 sentence of ticket Context item 2 | docs/tickets/E621.md Context 2 (R41 D2) |
| sop.handover-line | the Hand-over prefix of ticket Context item 3, quoting `接手調節 <manifest>，第 <n> 波次已關閉` | docs/tickets/E621.md Context 3 (R41 D3); matches `conductorTakeoverLine` in `tools/conductor.ts:37` |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `tools/conductor.ts` and any script behaviour.
- Compose goldens, `test/context-budget.test.mjs`, `docs/agent-map.md`, `docs/config.md`, backlog, CHANGELOG.
- Any other line of `content/skill-conductor.md`.

## Dependencies / Prerequisites
- E616 merged (wave 15, PR #422) — done.
- No external references: the ticket cites only repo files and the discussion record (Resource Audit: zero hits).
- No design file; Visual Structural Assertions omitted (mode = no-design).
- PM verification of the ticket's Test impact claim (2026-12-19): `grep -rl skill-conductor test/` hits 14 files
  (e466-wave-done, e466-prompt, e474, e476, e488, e490, e493, e501, e505, e506, e507, e513, e515-sop,
  skill-frontmatter); none is a compose golden (`test/fixtures/compose-golden/**` has no hit) and
  `test/context-budget.test.mjs` has no hit. The pins that read the three edited lines stay met by the new text:
  e476 (`TOOL_CALLS_HEAD`, `SOP_ANCHOR` + one space + `SOP_READS`), e505 (step 3 opener and the
  `merged`/`pr-open` clause), e515-sop S8 (a Hand-over line with `` `wave-closed` `` and
  `` `conductor.mjs wave-done` ``; no bare ticket id / URL / repo-only path in the section — the new prefix has none),
  e488 (**Where it reads** once). No existing test pins the deleted call-form clause.

## Cut
| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| T-E621-01 | qa-engineer: write S1–S3 as tests (raw SOP and served `conductor` prompt), red before the edit | none | 1 | `test/e621-conductor-sop.test.mjs` |
| T-E621-02 | sr-engineer: replace the three lines of `content/skill-conductor.md` per ticket Context 1–3; S1–S4 green | T-E621-01 | 1 | `content/skill-conductor.md` |
