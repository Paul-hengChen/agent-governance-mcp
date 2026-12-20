# e627-delete-dated-reports

## Problem Statement

Eight dated reports under `docs/` are no longer read by anyone, and the retired transition-matrix document
(`docs/qa-flow-enforcement-architecture.md`, retired by E625) is still cited across the records. The human ruled
(discussion `docs/discussions/2026-12-20-doc-staleness-sweep.md`, R10, R12, R15, R18) that the eight reports are
deleted and that every citation of them and of the retired document is removed from `CHANGELOG.md`,
`docs/backlog.md`, the ticket files, the discussion records and one history task line.

## User Stories

- As a maintainer, I want the stale dated reports gone and no record pointing at them, so that the docs tree holds
  only documents someone reads and no citation leads to a missing file.

## Acceptance Criteria

Ticket: docs/tickets/E627.md

Scenarios: S1, S2, S3, S4, S5 (the ticket file is the contract; each carries its own verification line).

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces no user-facing string; it only removes citations (R12) |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Citation rule (R12, R15, R18) as applied here

1. Remove the path and the words that only introduce it ("see …", "per …", "source report …", "(… section 16.1)",
   "Mirrored into …"); keep the rest of the sentence and fix the punctuation the removal leaves (a dangling comma,
   "and", em dash or empty parentheses goes with it).
2. When a sentence says nothing without the path, remove the sentence.
3. Released `CHANGELOG.md` entries (every hit is below `## [Unreleased]`, line 17–172, so all 14 are released): only
   the path and its introducing words go, never more of the sentence. A bullet that is only the path plus a
   description (`:5132`) keeps the description.
4. Rulings tables (`2026-12-07-e539-dockerfile.md:19`, `2026-12-11-delete-specs-at-finish.md:20`,
   `2026-12-14-specs-research-cleanup.md:52`, `2026-12-17-role-guide-doc-writer.md:33`): edit the cell only; never
   delete or renumber a row (`docs/agent-map.md` Rulings index cites the ids, S3).
5. Ticket files (S4, `node scripts/check-tickets.mjs`): a scenario's `Given`, `When`, `Then` and `Verification:`
   lines are never dropped (the checker requires each); strip only the path from them. An `And` line that says
   nothing without the path is dropped (E539 S1 `:30`). An `allowed paths` list entry that is a cited path is
   removed from the list (the list stays non-empty in every case). E563 S4 is the one exception — see
   *Dependencies / Prerequisites*, item Q1.
6. `.current/history/2026-09/e232/tasks.md`: only line 10 changes — remove `docs/postmortem-visual-fidelity-gate.md`
   (and the `, ` before it) from the path list; keep the line, its checkbox and `T-E232-05`; line 7 stays (R15, R18).
7. Not edited: `docs/discussions/2026-12-20-doc-staleness-sweep.md`, `docs/tickets/E625.md`, `E627.md`, `E629.md`,
   `specs/fanout-e624-e629.md`, every other `.current/history/**` file, `docs/qa-flow-enforcement-architecture.md`
   itself (E625).

## Citation inventory

Taken 2026-12-20 on this branch (base `e82d03c0`) with the S2 `git grep` (nine names, `-n`). 76 hit lines in 22
files plus the history line; per file:

### Reports to delete (S1) — 8 files, 1245 lines

`docs/retro-2026-07-13-gate-fire.md` (59), `docs/retro-2026-07-15-gate-fire.md` (83),
`docs/retro-2026-12-14-gate-fire.md` (123), `docs/postmortem-visual-fidelity-gate.md` (114),
`docs/prompt-audit-2026-11-02.md` (481), `docs/agc-feedback-2026-11-20-tracked-claude-md.md` (103),
`docs/backlog-refactor-report.md` (215), `docs/existing-test-allowlist-drift-2026-10-19.md` (67). Whole-file
`git rm`: no line is authored, so the `task_size` line budget does not bind; the file budget does (4 per task).

### `CHANGELOG.md` — 14 lines (all released)

`:1084` prompt-audit-2026-11-02; `:1665` existing-test-allowlist-drift; `:3071` (end of a path list);
`:3306`; `:4017`; `:4033`; `:4056` (`…md:147` opens the bullet); `:4082` ("Mirrored in … — those three rows
only."); `:4199` (`…md:161` mirror cell); `:4226` (bold lead-in); `:4367` retro-2026-07-15; `:5106`
("Mirrored into …"); `:5132` postmortem bullet; `:5261` (bold lead-in). `:3306`–`:5261` except `:4367` and
`:5132` cite `specs/qa-flow-enforcement-architecture.md`.

### `docs/backlog.md` — 25 lines (S5 must stay green)

`:128` retro-2026-07-13; `:159` (3× qa-flow); `:165` (2× qa-flow); `:167` (2×); `:175`; `:180` (2×); `:184`
(2×); `:217`; `:226` (2× postmortem); `:514`, `:515`, `:516`, `:530` ("Source: …"); `:533`, `:534`, `:535`,
`:536`, `:537` ("filed by the coordinator from `…` G…" — keep the finding id and date); `:543` retro-2026-12-14
item 2; `:554`, `:558` (path lists); `:569` (2× agc-feedback, one in the last table cell — the cell becomes `—`);
`:693` (E563 row lead sentence); `:855`; `:1882` retro-2026-07-13 (wrapped prose line).

### Ticket files — 41 lines in 13 files (S4 must stay green)

- `E531.md:20` — list item whose subject is the qa-flow half of OVERLAY.
- `E539.md:14` (one sentence of the context), `:30` (`And` line, dropped).
- `E563.md` (12): `:6` (two allowed-paths entries), `:17`, `:20`, `:31`, `:45`, `:47`, `:52`, `:54`, `:55`,
  `:61`, `:67`, `:69`.
- `E588.md` (6): `:6` (allowed paths), `:25`, `:28`, `:56`, `:59` (inside a `node -e` file list — remove that one
  argument), `:65`.
- `E591.md:15`, `E592.md:16`, `E593.md:15` — "source report `…`, item N" clauses.
- `E612.md:6` (allowed paths), `:43`, `:87`, `:88`.
- `E613.md:6` (allowed paths), `:48`, `:70`.
- `E614.md:94`, `:158` (verification pathspec `':!docs/prompt-audit-2026-11-02.md'` — remove that one pathspec
  argument).
- `E615.md:6` (allowed paths), `:46`, `:104`.
- `E616.md:54`, `:55`.
- `E623.md:39`, `:40`, `:41`.

### Discussion records — 9 lines in 7 files (S3 must stay green)

- `2026-12-07-doc-audit.md:9` (prompt-audit in a list of dated records).
- `2026-12-07-e539-dockerfile.md:7` (prose), `:19` (rulings row R2 — cell only).
- `2026-12-11-delete-specs-at-finish.md:20` (rulings row R3 — cell only).
- `2026-12-14-gate-retro-followups.md:3` ("來源：…" line).
- `2026-12-14-specs-research-cleanup.md:15` (prose), `:52` (rulings row R11 — cell only).
- `2026-12-17-role-guide-doc-writer.md:33` (rulings row R6 — cell only).
- `2026-12-17-role-guide-release-engineer.md:30` (prose list).

### History — 1 line

- `.current/history/2026-09/e232/tasks.md:10` (postmortem path only; rule 6).

## Out of Scope

- Deleting `docs/qa-flow-enforcement-architecture.md` and its live readers (scripts, Dockerfile, code comments,
  tests) — E625.
- `docs/gate-retro-procedure.md`'s retro-file rule (R14).
- `specs/fanout-e624-e629.md`, `docs/agent-map.md`, `content/**`, `test/**`, other `.current/history/**` files.

## Dependencies / Prerequisites

None blocking; wave 1, no upstream lane. Visual Structural Assertions omitted: no design file (`design:` empty).

Q1 (needs human ruling, recommended answer given): `docs/tickets/E563.md` S4 ("No live reference names the old
path", `:64-69`) has the retired path in its `When` and `Verification:` lines, and nothing else. Rule 2 removes
both sentences, which leaves S4 without a `When` and a verification, so `check-tickets` (E627 S4) fails; stripping
only the path leaves `git grep -n '' -- …`, which prints every line and contradicts its own `Then it prints
nothing`. **Recommended:** remove E563's S4 scenario whole (heading and its four lines); E563 keeps S1–S3 and still
passes the checker. Alternative: keep S4 with the path stripped (a degenerate command in a done ticket).

Scenario coverage: S1 → T-E627-02, T-E627-03; S2 → T-E627-04 … T-E627-10; S3 → T-E627-09, T-E627-10;
S4 → T-E627-06, T-E627-07, T-E627-08; S5 → T-E627-05.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E627-01 | qa-engineer: run S1–S5 verifications on the pre-build tree; record expected-red (S1, S2) in `qa_reports/expected-red_e627-delete-dated-reports.txt`; no test file (all scenarios are command verifications, `test/**` not owned) | none | 0 | — |
| T-E627-02 | sr-engineer: `git rm` the three retros and the postmortem (S1) | T-E627-01 | 4 | `docs/retro-2026-07-13-gate-fire.md`, `docs/retro-2026-07-15-gate-fire.md`, `docs/retro-2026-12-14-gate-fire.md`, `docs/postmortem-visual-fidelity-gate.md` |
| T-E627-03 | sr-engineer: `git rm` the other four reports (S1) | T-E627-01 | 4 | `docs/prompt-audit-2026-11-02.md`, `docs/agc-feedback-2026-11-20-tracked-claude-md.md`, `docs/backlog-refactor-report.md`, `docs/existing-test-allowlist-drift-2026-10-19.md` |
| T-E627-04 | sr-engineer: remove the 14 released CHANGELOG citations, path only (S2) | T-E627-01 | 1 | `CHANGELOG.md` |
| T-E627-05 | sr-engineer: remove the 25 backlog citations; `npm run -s check:bookkeeping` exits 0 (S2, S5) | T-E627-01 | 1 | `docs/backlog.md` |
| T-E627-06 | sr-engineer: tickets E531, E539, E563, E588 citations (Q1 ruling applies to E563 S4); check-tickets on them (S2, S4) | T-E627-01 | 4 | `docs/tickets/E531.md`, `docs/tickets/E539.md`, `docs/tickets/E563.md`, `docs/tickets/E588.md` |
| T-E627-07 | sr-engineer: tickets E591, E592, E593, E612, E613 citations; check-tickets on them (S2, S4) | T-E627-01 | 5 | `docs/tickets/E591.md`, `docs/tickets/E592.md`, `docs/tickets/E593.md`, `docs/tickets/E612.md`, `docs/tickets/E613.md` |
| T-E627-08 | sr-engineer: tickets E614, E615, E616, E623 citations; check-tickets on them (S2, S4) | T-E627-01 | 4 | `docs/tickets/E614.md`, `docs/tickets/E615.md`, `docs/tickets/E616.md`, `docs/tickets/E623.md` |
| T-E627-09 | sr-engineer: discussion records doc-audit, e539-dockerfile, delete-specs-at-finish, gate-retro-followups; rulings cells only; `npm run -s check:agent-map` (S2, S3) | T-E627-01 | 4 | `docs/discussions/2026-12-07-doc-audit.md`, `docs/discussions/2026-12-07-e539-dockerfile.md`, `docs/discussions/2026-12-11-delete-specs-at-finish.md`, `docs/discussions/2026-12-14-gate-retro-followups.md` |
| T-E627-10 | sr-engineer: discussion records specs-research-cleanup, role-guide-doc-writer, role-guide-release-engineer, plus the e232 history line 10 (S2, S3) | T-E627-01 | 4 | `docs/discussions/2026-12-14-specs-research-cleanup.md`, `docs/discussions/2026-12-17-role-guide-doc-writer.md`, `docs/discussions/2026-12-17-role-guide-release-engineer.md`, `.current/history/2026-09/e232/tasks.md` |
