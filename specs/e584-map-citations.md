# e584-map-citations

## Problem Statement

`docs/agent-map.md` cites line numbers in `tools/fanout-manifest.ts`, `tools/lane-launch.ts` and
`bin/agc-init.mjs`. Wave 1 of `specs/fanout-e580-e585.md` (E581, E583, E585, merged at `2b589f1d`)
changed all three files, and `npm run check:agent-map` only checks that a cited line exists, so the
shifted citations still pass while pointing at the wrong code. One sentence family (what
`agc feature finish` deletes from `qa_reports/` and `review_reports/`) is also incomplete after E585.

## User Stories

- As an agent reading the architecture map, I want every citation into the three changed files to land
  on the code its sentence describes, so that I can state how agc works without re-deriving it.
- As a maintainer, I want the map to keep passing `check:agent-map` under its 102,400-byte cap, so that
  `pretest` and CI stay green.

## Acceptance Criteria

Ticket: docs/tickets/E584.md

- **S1** — Citations match the merged code (`device-or-person`; the ticket ends
  `stopped — awaiting manual verification` after code-reviewer PASS).
- **S2** — Every citation resolves and the map stays under its cap (`command`, run verbatim by
  code-reviewer: `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400`).

### How each scenario is evidenced (test/** is forbidden in this lane)

- No test is added or changed: the ticket's only allowed path is `docs/agent-map.md`, and neither
  scenario has a `test` verification. `scripts/check-scenario-tests.mjs` looks up only `test`
  verifications, so it has nothing to check for E584.
- **S2**: its command. code-reviewer runs it verbatim and records it in the AC Execution Log
  (`result: pass` or `fail`).
- **S1**: a person. The builder-independent evidence a person (and code-reviewer) uses is qa-engineer's
  citation audit table, written BEFORE sr-engineer edits the map (T-E584-01):
  `qa_reports/citation-audit_e584-map-citations.md`, one row per citation into the three files:
  `map line | citation now | what the sentence says it points at | merged location (qa's own finding) | sentence wrong after merge? (yes/no + why)`.
  code-reviewer compares sr-engineer's re-pointed citations with that table row by row, reads each
  disputed target itself, and records S1 as `result: manual` in the AC Execution Log. A disagreement
  between table and edit that the reviewer resolves against sr-engineer is a FAIL.

### Probe findings (PM, at cut)

- The map has 45 backticked citations into the three files, all outside the generated blocks
  (generated blocks end at map line 122; citations sit at map lines 129–232). **Every citation this
  ticket touches is hand-written.** The generated blocks (`tools`, `prompts`, `gates`, `pipeline`,
  `composition`, produced by `npm run agent-map` from `tools/registry.ts`, `gates/registry.ts`,
  `tools/handoff-orchestrator.ts`, `prompts/*-manifest.ts`, `tools/role.ts`) cite none of the three
  files, none of their sources changed in wave 1, and `npm run check:agent-map` exits 0 at base, so
  `npm run agent-map` is NOT run and the generated blocks are not edited.
- A `git diff -U0 2b589f1d^1 2b589f1d` hunk mapping says most citations shifted by a fixed offset
  (e.g. `tools/lane-launch.ts:397-406` → about `423-432`; `bin/agc-init.mjs:2924-2945` → about
  `2930-2951`; `tools/fanout-manifest.ts:2940` → about `2993`). That mapping is a hint only:
  the base map may already have been stale, so each target is checked against its sentence.
- Citations that land inside a changed hunk (content changed, not just shifted), all E585's finish code:
  `bin/agc-init.mjs:4465-4470`, `bin/agc-init.mjs:4537-4540` (map line 139),
  `bin/agc-init.mjs:4470`, `bin/agc-init.mjs:4571-4572` (map line 143).
- Sentence candidates the merged behaviour makes wrong: map line 143 (`qa_reports/*` *Deleted:*
  "the tracked files named with the ticket id") — after E585 `finish --shipped` / `--abandoned` also
  `git rm` the tracked reports the lane's own non-merge commits added directly under `qa_reports/` and
  `review_reports/` after the recorded fork point (file-name match only when no fork point is recorded);
  map line 144 (`review_reports/*` *Deleted: as `qa_reports/*`*) follows from it and needs no own edit
  if line 143 is corrected. Any further sentence change is made only where the merged code contradicts
  the sentence, and is listed in the audit table.
- Size at base: 48,820 bytes (cap 102,400).
- Full-suite probe at base (`node scripts/test-lock.mjs -- npm test`): 5398 tests, 5395 pass, 0 fail,
  3 skipped, exit 0. Red tests per file: none. `npm run check:agent-map` exits 0 at base.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; the edited file is internal documentation |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The Rulings index line for this record (ticket Out of scope).
- Any other map text: sentences not contradicted by the merged code, citations into files other than the
  three, the generated blocks.
- Any change to `scripts/check-agent-map.mjs` (for example checking cited content, not only existence).
- `test/**`, `tools/**`, `bin/**`, `scripts/**`, `dist/**`, `content/**` (forbidden in this lane).

## Dependencies / Prerequisites

- E581, E583, E585 merged into `main` at `2b589f1d` (PR #369); this lane's base is `2b589f1d`.
- No `design/e584-map-citations.md`; mode = no-design, so Visual Structural Assertions are omitted.
- Resource Audit: the ticket's references are repo files (`docs/discussions/2026-12-14-wave1-review-followups.md`,
  `docs/discussions/2026-12-14-finish-reports-and-e580.md`, `scripts/check-agent-map.mjs`); no external
  reference, no `external_refs` entry.
- No question for the human: the ticket decides scope, sentence-change rule and verification.

## Tasks

- [ ] T-E584-01 [P0] qa-engineer: write `qa_reports/citation-audit_e584-map-citations.md` (one row per
  citation into the three files, columns above, merged locations found independently), `qa_reports/tests_e584-map-citations.md`
  (S1 → audit table + person, S2 → command; no new test, why), `qa_reports/no-new-test_e584-map-citations.txt`
  and `qa_reports/expected-red_e584-map-citations.txt` (no expected red, stated in a `#` comment) | depends_on: none
- [ ] T-E584-02 [P0] sr-engineer: re-point every map citation into `tools/fanout-manifest.ts` and
  `tools/lane-launch.ts` at the merged content it describes (S1, S2) | depends_on: T-E584-01
- [ ] T-E584-03 [P0] sr-engineer: re-point every map citation into `bin/agc-init.mjs` at the merged content
  it describes and correct the finish *Deleted:* sentences E585 made wrong (S1, S2); run
  `npm run check:agent-map` and the byte-cap check | depends_on: T-E584-01

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E584 | Re-point the agent map's citations into the three files E581, E583, E585 changed at the merged code; fix sentences the merge made wrong; S1 manual, S2 command | E581, E583, E585 (merged at base) | 1 | `docs/agent-map.md` | — |
