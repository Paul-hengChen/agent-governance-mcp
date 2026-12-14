# e586-bulk-delete

## Problem Statement

`specs/` and `research/` hold the plans and investigation reports of finished work (503 files tracked at
`daa628f2`, 502 of them still tracked at this lane's base `c0f17ea0`; `specs/fanout-wave1-observations.md` was
already deleted with its closed manifest). Eight dated docs (R9) and the root `NEW-TICKETS.md` (retired
2026-09-28, R13) are no longer used. Rulings R1, R2, R4, R7, R8, R9, R12 and R13 of
`docs/discussions/2026-12-14-specs-research-cleanup.md` delete them all; their content stays reachable with
`git show <commit>:<path>`. Three things still read some of these files and change in the same ticket:
`scripts/check-bookkeeping.mjs` check (3) reads `docs/v4.0.0-new-tickets.md` and exits 2 without it;
`test/agc-adapters.test.mjs` E104(ii) asserts this repo's `research/` has tracked files; and
`docs/lane-protocol-addendum.md` names `NEW-TICKETS.md` in §4 and §5.

## User Stories

- As a maintainer, I want the finished plans, research reports and retired docs out of the tree, so that the
  repository only carries files someone reads.
- As an integrator, I want `npm run check:bookkeeping` to keep running checks (1) and (4) after the queue file
  is gone, so that release step 7c does not stop on a missing retired file.

## Acceptance Criteria

Ticket: docs/tickets/E586.md

- S1 — No spec or research file that existed at the base remains
- S2 — The retired docs and NEW-TICKETS.md are gone
- S3 — The bookkeeping check runs without the queue file
- S4 — The bookkeeping check passes on this repository
- S5 — Only E104(ii) is removed from the research tests
- S6 — The addendum no longer names NEW-TICKETS.md
- S7 — The wave's own manifest is still tracked
- S8 — The agent map's citations still resolve
- S9 — The bookkeeping check's own tests are re-baselined for check (3)'s removal (`## Added during build`)

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string is introduced; the OK line of `check:bookkeeping` loses its queue count, an output-format detail left to qa-engineer (docs/ticket-format.md *Batch summary*) |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Spec pointers in code and test comments (R5), e.g. the `More: specs/e260e-comment-rationale.md` lines in
  `test/agc-adapters.test.mjs`.
- Pointers in `content/` and `tools/registry.ts` (E587, shipped); spec pointers in current docs (E588, shipped).
- Historical records (`CHANGELOG.md`, `docs/backlog.md`, `docs/tickets/`, `docs/discussions/`), `tasks.md`, and
  the frozen test fixtures that mention deleted docs (`test/fixtures/**`).
- `specs/fanout-specs-research-cleanup.md` (written after `daa628f2`; the next fan-out deletes it) and this spec.
- The `agc check` research-binary advisory in `bin/agc-init.mjs` and its fixture test E104(i): both stay.

## Dependencies / Prerequisites

- E588 merged into the base (`c0f17ea0` carries it): `docs/agent-map.md:138-140` cite specs in `git show` form,
  so S8 holds after the deletion (probe: `npm run check:agent-map` exit 0 in a scratch clone with the deletion).
- No external references (Resource Audit: the ticket and manifest cite only repo paths and commits).
- No Question Batch: every decision is a ruling in the ticket or the manifest's scope cell.
- Per R8 the deletion task T-E586-02 is exempt from the five-file `task_size` limit; every other task stays within it.

## PM probe (2026-12-14)

Scratch clone of `c0f17ea0` with the T-E586-02 deletion applied (502 `daa628f2`-listed files still tracked, the
eight R9 docs, `NEW-TICKETS.md`), full suite `node scripts/test-lock.mjs -- npm test`: 5392 tests, 5388 pass,
3 skipped, 1 fail. `npm run check:agent-map`, `node scripts/check-md-tables.mjs` and `agc check` exit 0;
`node scripts/check-bookkeeping.mjs` exits 2 (`docs/v4.0.0-new-tickets.md is unreadable`), as the ticket says.

| file | test red from the deletion | disposition |
|---|---|---|
| `test/agc-adapters.test.mjs` | `E104(ii): this repo has zero tracked binaries under research/ …` (sanity assertion: `research/` has no tracked files) | deleted by T-E586-01 (S5, R7) |

Tests that the check (3) removal moves (not red from the deletion; all in `test/e299-check-bookkeeping.test.mjs`):
the six `QUEUE-*` tests (deleted with check (3), R12); `EXIT-0-CLEAN` (its OK line counts queue rows) and
`EXIT-2` (its missing-queue-file case) are re-baselined, recorded as ticket scenario S9. The queue fixture lines
in `test/e158-range-subject.test.mjs:127` and `test/e549-cite-prs-remove-reports.test.mjs:44` stay green either
way and are removed per R12. No red test is in a forbidden file.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E586 | One `git rm` of every `daa628f2`-listed `specs/` and `research/` file, the eight R9 docs and `NEW-TICKETS.md` (R1, R4, R8, R9, R13); remove check (3) from `scripts/check-bookkeeping.mjs` and the queue fixtures from three tests (R12); delete E104(ii) (R7); delete the addendum's two `NEW-TICKETS.md` lines and the emptied §4 heading (R13); S1-S9 | e588 (merged in base) | 517 | `specs/**`, `research/**`, `NEW-TICKETS.md`, `docs/v4.0.0-new-tickets.md`, `docs/v4.0.0-execution-plan.md`, `docs/prompt-audit-2026-11-18.md`, `docs/prompt-audit-2026-11-18.diff`, `docs/agc-feedback-2026-09-08.md`, `docs/integrator-session-per-wave-2026-10-07.md`, `docs/integrator-revision-2026-10-08.md`, `docs/discussion-2026-11-10-gate-retro-and-full-auto.md`, `docs/lane-protocol-addendum.md`, `scripts/check-bookkeeping.mjs`, `test/e299-check-bookkeeping.test.mjs`, `test/e158-range-subject.test.mjs`, `test/e549-cite-prs-remove-reports.test.mjs`, `test/agc-adapters.test.mjs` | — |

## Tasks

- T-E586-01 [P0] qa-engineer: in `test/e299-check-bookkeeping.test.mjs` delete the six `QUEUE-*` tests and the queue fixture (`QUEUE_HEAD`, `queue`, `qrow`, the `docs/v4.0.0-new-tickets.md` entries), re-baseline `EXIT-0-CLEAN` and `EXIT-2` (S9), and add the S3 test (backlog present, no queue file: checks (1) and (4) run, no `cannot run`); remove the queue fixture from `test/e158-range-subject.test.mjs` (`:120`, `:127`) and `test/e549-cite-prs-remove-reports.test.mjs` (`:34`, `:44`, and the `:37` comment); delete the `E104(ii)` test in `test/agc-adapters.test.mjs` and reword its block comment (`:899-902`) to describe E104(i) only, keeping E104(i) (S5; a test-file change, so qa-owned). Fill S3's verification line in `docs/tickets/E586.md`. Write `qa_reports/expected-red_e586-bulk-delete.txt` (the S3 test and the re-pinned `EXIT-0-CLEAN` are red until T-E586-03). 4 test files. | depends_on: none
- T-E586-02 [P0] sr-engineer: one `git rm` of every file `git ls-tree -r --name-only daa628f2 -- specs research` lists that is still tracked (502; never the folders, so `specs/fanout-specs-research-cleanup.md` and `specs/e586-bulk-delete.md` stay), the eight R9 docs and root `NEW-TICKETS.md`. Implements S1, S2, S7, S8. Exempt from the five-file `task_size` limit per R8. Verify with the S1, S2, S7 commands and `npm run check:agent-map`. | depends_on: T-E586-01
- T-E586-03 [P0] sr-engineer: remove check (3) from `scripts/check-bookkeeping.mjs` (header comment, `QUEUE_REL_PATH`, `QUEUE_ID_RE`, `checkQueue`, its main-block read and call, the queue count in the OK line per the T-E586-01 tests; keep the (1)/(4) numbering note accurate); delete `docs/lane-protocol-addendum.md` §4's `NEW-TICKETS.md` line and its then-empty `## §4 新發現` heading, and §5's retired-findings-file line; §5 and §7 keep their numbers. Implements S3, S4, S6. Verify with `node --test test/e299-check-bookkeeping.test.mjs`, the S4 and S6 commands. 2 files. | depends_on: T-E586-01
