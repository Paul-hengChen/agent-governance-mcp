# e624-user-guides

## Problem Statement

Four user guides (`docs/config.md`, `docs/install.md`, `docs/arming.md`, `docs/http-mode.md`) contain
statements that 6.0.0 made false. The worst tells users that a whole-file `.current/skill-<role>.md` override
works for the five roles now served as core SOP plus a `roleGuides` role guide (`sr-engineer`, `qa-engineer`,
`code-reviewer`, `pm`, `architect`); the server ignores those files without a warning. The page also uses
"role guide" in two senses, misses `architectureMap` in its key table, and three smaller statements in the
other guides disagree with the code (the 80% token-budget stop, `--artifacts=repo` before committing
`.current/<lane>/`, the `SDD_SERVER_ROOT` alias). The human ruled (discussion record
`docs/discussions/2026-12-20-doc-staleness-sweep.md`, R1, R2, R5) to fix these before 6.0.0 ships.

## User Stories

- As an adopter customizing a role, I want the override docs to list only files the server reads, so that I
  do not drop in a file that silently does nothing.
- As a reader of `docs/config.md`, I want "role guide" to mean one thing, so that the `roleGuides` section and
  the override sections do not contradict each other.
- As an adopter arming the token budget, sharing state over git, or moving a checkout, I want the guides to
  match the code, so that I configure the feature correctly the first time.

## Acceptance Criteria

Ticket: docs/tickets/E624.md

- S1 — The whole-file override section no longer offers the five role-guide roles
- S2 — The override caveat's example is a file that is still read
- S3 — "Role guide" has one meaning on the page
- S4 — The key table lists architectureMap
- S5 — The arming guide states the 80% stop
- S6 — The HTTP-mode advice names the artifacts setting
- S7 — The install guide names all three server-root variables

Each scenario carries its own `Verification: command` line in the ticket file; the ticket file is the contract.

## Copy / Strings

Prose edits to user documentation; no product strings (CLI output, error messages, UI copy) are introduced or
changed.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature changes documentation prose only; wording is governed by the ticket scenarios (docs/tickets/E624.md S1–S7) |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The usage-hook matcher lines (`docs/install.md:514`, `docs/arming.md:18`, `:25`, `:33`, `docs/config.md:135`)
  — E628, wave 2.
- Every line of `docs/agent-map.md` — E629, wave 3.
- Heading text. No heading changes, so the anchors `#currentskill-rolemd--role-guides` and
  `#host--the-agent-host-role-guides-are-composed-for-optional` keep working. Three headings of
  `docs/config.md` (`host`, `.current/skill-<role>.md`, `.current/coord-*.md` and `.current/partial-*.md`) keep
  the words "role guides" by this ticket's heading rule; S3's single meaning applies to the definitions list
  and body text. S3 adds definition-list items (`- **Role guide**:`, `- **Role SOP**:` or `- **Core SOP**:`),
  not headings.
- Any file under `test/` (forbidden to this lane by the manifest); code, `content/**`.

## Dependencies / Prerequisites

- No design source (ticket `design:` empty); Visual Structural Assertions omitted, mode = no-design.
- Resource audit: the ticket and the discussion record cite only repository paths; no external references
  (zero hits for http(s)/figma/mockup/JIRA/Azure DevOps beyond repo paths). `external_refs` omitted.
- No clarifications needed; no question batch.
- QA approach: a documentation ticket whose scenarios are command verifications. No new test file (test/** is
  forbidden to this lane); qa-engineer records `qa_reports/no-new-test_e624-user-guides.txt` (each scenario's
  verification command and its pre-change result) and discloses it in pending_notes and the qa test report.
- `node scripts/check-doc-reads.mjs test/*.test.mjs` exits 0 today: no test reads these four files, so no test
  pin, compose golden or `test/context-budget.test.mjs` cap moves.
- Markdown tables edited (S4) must still pass `node scripts/check-md-tables.mjs`.

## Tasks

- T-E624-01 [P0] qa-engineer: run the S1–S7 verification commands against the unchanged docs, record them
  and their results in `qa_reports/no-new-test_e624-user-guides.txt` (no test file) | depends_on: none
- T-E624-02 [P0] sr-engineer: `docs/config.md` override section and caveat (S1, S2) | depends_on: T-E624-01
- T-E624-03 [P1] sr-engineer: `docs/config.md` one meaning of "role guide": definitions list and body text
  (S3) | depends_on: T-E624-02
- T-E624-04 [P1] sr-engineer: `docs/config.md` key table `architectureMap` row (S4) | depends_on: T-E624-03
- T-E624-05 [P1] sr-engineer: `docs/arming.md` 80% stop, `docs/http-mode.md` `--artifacts=repo`,
  `docs/install.md` `SDD_SERVER_ROOT` (S5, S6, S7) | depends_on: T-E624-01

T-E624-02..04 edit the same file and run serially.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E624 | The configuration, install, arming and HTTP-mode guides match 6.0.0 (S1–S7; tasks T-E624-01..05) | none | 4 | `docs/config.md`, `docs/install.md`, `docs/arming.md`, `docs/http-mode.md` |
