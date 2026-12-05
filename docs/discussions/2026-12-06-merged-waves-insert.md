# Adding E513–E516 to the merged waves

Status: approved (2026-12-06); amended by R6 (2026-12-06), which splits wave 2 and makes eight waves.

Wave 1 of `specs/fanout-merged-waves.md` is on `main` (PR #271, merge `d13e9050`); waves 2–5 had not started when R1–R5 were made (R6 later grew the table to eight waves).
Four tickets cut after the merged-wave table was approved sit outside it: E513 and E514
(`2026-12-06-permission-prompts.md`, R13: a new fan-out after the five waves), E515
(`2026-12-06-conductor-refresh.md`, R4 and R8: after the five waves, outside the table) and E516
(`2026-12-06-spec-workshop-git-grant.md`, R5: merge before wave 2). This record puts all four into the table of
`2026-12-05-merged-waves.md`, which grows from five waves to seven.

## What already exists

- E513 and E514 list E499 in `depends on` (`4b9e2fe3:docs/tickets/E513.md:5`, `4b9e2fe3:docs/tickets/E514.md:5`) only because the
  tickets edit the same files: E499 owns `docs/ticket-format.md`, the compose goldens and
  `test/context-budget.test.mjs` (`2026-12-06-permission-prompts.md:40-41`). No code of E513 or E514 needs E499.
- Overlap of allowed paths, read from each ticket's front matter (pairs that do not overlap are not listed):
  - E513 × E499: `docs/ticket-format.md`. E513 × E505, and E513 × E508 through its glob `test/e443b-*.test.mjs`:
    `test/e443b-served-text.test.mjs`.
  - E514 × E516 and E514 × E499: the eleven compose goldens and `test/context-budget.test.mjs`; E514 × E516 also
    `content/const-15-core-tail.md`.
  - E516 × E499: compose goldens, `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs`.
    E516 × E505, E506, E508: `test/e492-stage6-any-host.test.mjs`, `test/e428-tracker-mirror.test.mjs`.
  - E515 × E505, E506, E507, E501: `content/skill-conductor.md`. E505 and E507 also `tools/conductor.ts`; E505, E506
    and E507 also `test/e466-prompt.test.mjs` and `test/fixtures/e466/skill-conductor.expected.md`; E505 and E506 also
    `test/e490-wave-done-host.test.mjs`; E506 also `test/e474-question-relay.test.mjs`,
    `test/e476-origin-main-reads.test.mjs` and `test/e493-launcher-precheck.test.mjs`.
  - E513 × E516: none by front matter, but E513's edit to `docs/ticket-format.md` moves the hash E516's
    `test/e428-tracker-mirror.test.mjs` stores (found after approval; see R6). E514 × E500, E505, E509: none.
- Each later wave's integrator redoes the pre-dispatch check on a `main` that holds the earlier waves
  (`specs/fanout-merged-waves.md:19`), so a ticket placed after another re-measures the shared pins and caps.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-06 | Q1 — order of E513 against E499 | E513 and E514 no longer depend on E499; E499 depends on E513 and E514 and re-measures the shared files after them | `2026-12-06-permission-prompts.md` R13 |
| R2 | 2026-12-06 | Q2 — E513 and E516 in one wave | E513 and E516 run together as the new wave 2; the old waves 2–5 move down one. E516 is a lane of that wave, not a separate run merged before it | `2026-12-06-spec-workshop-git-grant.md` R5 |
| R3 | 2026-12-06 | Q3 — wave of E514 | E514 joins E500, E505 and E509 in the new wave 3 (the old wave 2) | — |
| R4 | 2026-12-06 | Q4 — E515 in the table | E515 joins this table as the last wave, wave 7, after E501. The manual refresh of `conductor-refresh.md` R4 (the human closes the old conductor and opens a new one after each wave's PR merges) now covers waves 2–7 | `2026-12-06-conductor-refresh.md` R4 (its scheduling clause only) and R8 |
| R5 | 2026-12-06 | Q5 — where E515's S9 is checked | In a separate clone of the repository with its own git common dir and conductor state, opened with `conductor.mjs open --record <record> --target <scratch branch>`; its pull requests never target `main`. In this repository the wave-7 integrator stays open while E515 runs, and `open` refuses then (`tools/conductor.ts:84`) | — |
| R6 | 2026-12-06 | Q1 (second run) — E513 and E516 share `test/e428-tracker-mirror.test.mjs` | E513 adds `test/e428-tracker-mirror.test.mjs` to its allowed paths and depends on E516. Wave 2 is E516 alone; E513 is wave 3 alone; the old waves 3–7 move down one, eight waves in all. The wave-2 integrator's pre-dispatch check found that E513's edit to `docs/ticket-format.md` turns red the hash comparison at `test/e428-tracker-mirror.test.mjs:175`, a file E516 owns in the same wave (it also re-pins `:173`). E513 cannot join the next wave: it shares `test/e443b-served-text.test.mjs` and `test/e428-tracker-mirror.test.mjs` with E505. Wave numbers named in R3–R5 shift down one: E514 is in wave 4, E515 in wave 8, and the integrator R5 names is the wave-8 one | R2 (its pairing of E513 with E516 only); the wave numbers in R3–R5 |

Ticket edits that follow from R1–R5, drafted in this run:

- E513: `depends on` drops E499; the line-number note says only E483 merged first.
- E514: `depends on` = E513, E516 (E516 edits the same section 6 file, goldens and cap first); the line-number note
  names E513 and E516.
- E499: `depends on` adds E513, E514, E516.
- E515: `depends on` = E501, E505, E506, E507; its wave-placement line cites R4 here; S9 and a builder note say
  where S9 runs (R5).
- E516: its wave-placement line says it runs in the wave after wave 1, citing R2 here.

Ticket edits that follow from R6:

- E513: `allowed paths` adds `test/e428-tracker-mirror.test.mjs`; `depends on` adds E516; a builder note names the
  hash to re-pin; its wave-placement line cites R6.
- E515: its S9 note says the wave-8 integrator, not the wave-7 one.

For the integrator, after R6: the wave-2 integrator already open waits until this amendment's manifest is on
`origin/main`, then launches e516 only. E513 starts with wave 3, from a `main` that holds E516.

## Open questions

None.

## Wave table

depends on = each ticket's `depends on` field restricted to tickets of this table, plus the approved dependencies
of `2026-12-05-merged-waves.md`. Wave 1 is done.

| wave | ticket | depends on |
|---|---|---|
| 1 | E511a | — |
| 1 | E511b | — |
| 1 | E511c | — |
| 1 | E511d | — |
| 1 | E511e | — |
| 1 | E511f | — |
| 1 | E483 | — |
| 1 | E502 | — |
| 1 | E503 | — |
| 1 | E504 | — |
| 1 | E512 | — |
| 2 | E516 | — |
| 3 | E513 | E483, E502, E511a, E511b, E511c, E511d, E511e, E511f, E516 |
| 4 | E500 | E503 |
| 4 | E505 | — |
| 4 | E509 | — |
| 4 | E514 | E513, E516 |
| 5 | E499 | E500, E505, E513, E514, E516 |
| 5 | E507 | E505 |
| 5 | E510 | E509 |
| 6 | E506 | E505, E507, E499 |
| 7 | E508 | E506, E507, E500, E499 |
| 7 | E501 | E505, E506, E507 |
| 8 | E515 | E501, E505, E506, E507 |

## For the integrator

The conductor picks the next wave when it receives the `wave-done` report, reading the manifest from
`origin/main` (`tools/conductor.ts:279-288`, `:700-710`). PR #271 is merged; the human closed the wave-1 conductor and
integrator windows on 2026-12-06 without a `wave-done 1` report, so the conductor state still shows wave 1 at step
`integrator-open`. So:

- Whoever resumes the run sends `wave-done 1` only after the manifest change below is merged on `origin/main`.
  Sent earlier, it opens E500, E505 and E509 as wave 2.
- The manifest change, with a fresh `人類` Decisions row citing this record's approval:
  - lanes e513, e514, e515 and e516;
  - the new `波次` cells, and the `相依` cells of e499, e514 and e515 per the wave table above;
  - the title line (five waves, 20 tickets), the status line (next wave E500, E505, E509) and the line that says
    waves 2–5 redo the pre-dispatch check, now waves 2–7.

## Ticket review

2026-12-06 — full steps, ticket-reviewer subagent, two rounds: 6 challenges. Items 1 and 3–6 fixed in the drafts; item 2 closed by ruling R5. Round 2 ended `close`; its two non-blocking advice items (what the S9 clone holds, stale replaces wording in E515 and E516) were fixed in the tickets.

2026-12-06 (R6) — full steps, ticket-reviewer subagent, one round: `close`, 0 blocking challenges, 5 advice items. Fixed in the drafts: the E513 × E516 overlap line, the R3–R5 wave numbers (R6 replaces them) and E515’s wave-8 note, the cross-wave order e516 → e513, the integrator note and manifest status line; the Approval row the manifest cites is written on approval.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-06 | human | Rulings R1–R5 confirmed as the human's own (every recommendation was accepted unchanged); the seven-wave table and the edits to tickets E499, E513, E514, E515 and E516 | this session |
| 2026-12-06 | human | Ruling R6 confirmed as the human’s own (the recommendation was accepted unchanged); the eight-wave table, the edits to tickets E513 and E515, and the matching manifest update | this session |
