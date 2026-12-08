# Delete qa_reports/ and review_reports/ when work ends

Goal: fewer leftover files. The QA and code-review evidence reports are still written while a feature runs (the server's checks read them), then deleted when the work ends, in every project that uses agc and in this repository.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-08 | Fact: which projects track the reports in git (`"artifacts": "repo"`)? | Only this repository; every other project uses `"artifacts": "local"`. | — |
| R2 | 2026-12-08 | Fact: which projects use the release-engineer role? | Only this repository. | — |
| R3 | 2026-12-08 | Expected end state | Every project, `local` or `repo`, and this repository: `qa_reports/` and `review_reports/` are deleted when the work ends. | — |
| R4 | 2026-12-08 | Where does "work ends" happen? | `agc feature finish --shipped` deletes the lane's reports: `local` deletes the files, `repo` (this repository) removes them in a commit on the base branch. Deleting by commit is accepted. | — |
| R5 | 2026-12-08 | Does this repository keep the reports until release? | No. Releasing no longer needs the reports: `scripts/release.mjs` step 7a archiving and the release-engineer record-integrity rule (`content/skill-release-engineer.md:21`) are changed so nothing at release reads them. No exception for this repository. | — |
| R6 | 2026-12-08 | Projects working in the primary checkout without lanes (no `finish` step) | Out of scope; a later ticket. | — |
| R7 | 2026-12-08 | What replaces the release-engineer rule "never claim a review without its report"? | A claimed review cites the merged pull request number of that ticket instead of a report file. | — |
| R8 | 2026-12-08 | Backlog citations of report paths | Backlog rows cite the pull request number, not a `qa_reports/` / `review_reports/` path; `check:bookkeeping` drops its report-path check (`scripts/check-bookkeeping.mjs:54,373-374`); `content/coord-03-core-fallback.md:65` changes to match. | — |
| R9 | 2026-12-08 | Reports already in this repository (619 root files, 268 archive folders) | Deleted in one commit inside this work; older copies stay reachable by `git show v5.1.0:<path>`. | — |

| R10 | 2026-12-08 | Which files `finish --shipped` deletes | `local`: the harvest of `qa_reports/` and `review_reports/` stops, so the files go with the worktree; no matching needed. `repo`: `git rm` on the base branch of the files directly under `qa_reports/` and `review_reports/` whose name holds the ticket id as a token, case-insensitive — the rule `finish --abandoned` already uses (`bin/agc-init.mjs:2845`). | — |

| R11 | 2026-12-08 | The integrator's merge-review files (`review_reports/review_merge-<short-sha>.md`) | Out of scope; a later ticket. None exists today and no code reads or writes one. | — |
| R12 | 2026-12-08 | Code that reads `qa_reports/archive/` (`tools/evidence-lookup.ts:44-111`, `tools/lane-status.ts:257-383`) | Left as it is; with no archive it finds nothing and does not fail. A later cleanup ticket. | — |
| R13 | 2026-12-08 | Ticket split and waves | Three tickets: E547 (`finish --shipped`), E548 (release step 7a and the release-engineer rules), E549 (`check:bookkeeping`, `coord-03:65`, one-time deletion of this repository's reports), E549 after E547 because both change `content/coord-03-core-fallback.md` and its golden. | — |
| R14 | 2026-12-08 | Release step 7a, given that release work runs in the primary checkout without a lane | Step 7a changes from "move into `archive/<feature>/`" to "remove in the release commit every file directly under `qa_reports/` and `review_reports/`"; the `EMPTY_BASELINE` stop and the `<CODES>` derivation go. Narrows R5: release no longer reads the reports, it only deletes them. | R5 (in part) |
| R15 | 2026-12-08 | Conflict: `docs/agc-feedback-2026-09-08.md:93` (an adopter lost 4 of 7 tickets' evidence; E214 added the harvest at `finish`) | Confirmed: the harvest of `qa_reports/` and `review_reports/` is dropped on purpose. It existed because later steps read the reports; after R5/R14 nothing reads them once the work is merged. | — |
| R16 | 2026-12-08 | Correction to R9's counts (found by the ticket review) | The reports to delete are 2614 tracked files: 613 directly under the two folders, 8 under `qa_reports/e135-evidence/`, the rest under `archive/` (269 folder names). R9's ruling stands; only its counts change. | R9 (counts only) |
| R17 | 2026-12-08 | Ticket review B1: `content/**` is a shared generated artifact owned by one lane per wave (`docs/lane-protocol-addendum.md:14`, `content/skill-integrator.md:91`), and all three tickets change a `content/` file | Three waves, one ticket each: E547, then E548, then E549 (E549 still depends on E547). | R13 (waves only) |

## Tickets

- `docs/tickets/E547.md` — `agc feature finish --shipped` deletes the lane's reports (R4, R10, R15).
- `docs/tickets/E548.md` — the release removes the reports instead of archiving them; release-engineer rules cite pull requests (R5, R7, R14).
- `docs/tickets/E549.md` — `check:bookkeeping` drops report-path citations, coord-03 cites pull requests, this repository's existing reports are removed (R8, R9).

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E547 | — |
| 2 | E548 | — |
| 3 | E549 | E547 |

## Ticket review

| date | mode | challenges | how each was closed |
|---|---|---|---|
| 2026-12-08 | subagent `ticket-reviewer`, round 1 | 2 blocking, 8 advice | B1 → human ruling R17 (three waves); B2 → `content/skill-integrator.md` added to E549 with S3a; A1 → R16 counts; A2–A8 → factual fixes in E547/E548/E549 (new scenarios E547 S3a, E548 S1a) |
| 2026-12-08 | subagent `ticket-reviewer`, round 2 | 0 blocking, 2 advice; verdict `close` | A9 → `test/e463-release-gh-checks.test.mjs:489` cited in E548; A10 → R16/R17 cited in the ticket contexts |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-08 | human | Rulings R1–R17, ticket files E547–E549, the `docs/backlog.md` rows E547–E549 and the wave table (wave 1 E547, wave 2 E548, wave 3 E549 depending on E547) | this record, spec-workshop session 2026-12-08 |
