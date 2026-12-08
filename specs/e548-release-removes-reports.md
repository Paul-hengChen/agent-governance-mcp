# e548-release-removes-reports

## Problem Statement
`scripts/release.mjs` step 7a moves the shipped feature's root report files under `qa_reports/` and
`review_reports/` into `<dir>/archive/<feature>/`, derives `<CODES>` from them, and stops with
`EMPTY_BASELINE` (exit 20) when there is no baseline to diff against. Rulings R2, R5, R7, R14 and R17 of
the delete-evidence-reports discussion retire the report archive: the release must remove every file
directly under both folders in the release commit, with no archive folder, no `<CODES>` derivation and
no exit-20 stop, and the release-engineer SOP and the release guide must stop describing an evidence
archive. A claimed code review or QA round then cites the ticket's merged pull request number instead of
a report file.

## User Stories
- As the release-engineer (or the `Release` workflow), I want step 7a to remove the root report files in
  the release commit, so that `main` stops accumulating archived reports after every release.
- As the release-engineer, I want no `EMPTY_BASELINE` stop, so that a first release or a release with no
  previous tag is not blocked by report bookkeeping.
- As a reader of a release record, I want a claimed review or QA round to cite the ticket's merged pull
  request number, so that the claim stays checkable after the report files are gone.

## Acceptance Criteria
Ticket: docs/tickets/E548.md

Scenarios S1, S1a, S2, S3, S4, S5, S6 (the ticket file is the contract; no scenario is restated here).

Reading of the scenarios for the build (no new behaviour):
- "every file directly under" (ticket *Context*, S1) = every regular file at the first level of each tree.
  Subdirectories (`archive/`, `e135-evidence/` …) and their contents are not touched (S1's
  `qa_reports/archive/old/...` stays). A tracked file's removal is staged in the release commit; an
  untracked first-level file cannot be part of a commit, so step 7a deletes it from disk and it is not
  named by any stage path.
- S1a: the removal is staged by step 7a itself (the integrator's scope line: "S1a is solved by 7a's
  `git rm`"), not by `planStage`. Step 8a-1's "nothing to stage" branch must still treat 7a's staged
  removals as something staged, so a release whose only report change is the removal does not stop with
  `STAGING_INCOMPLETE`. Adding a `git rm` rule to `ALLOWED` is internal to `scripts/release.mjs` (an owned
  path), not an external contract.
- S2/S3: with the derivation gone, `prevTag` no longer matters to step 7a; an absent folder or a folder
  with no first-level file plans no action and the run continues.
- Exit status 20 is retired, not reused: `EXIT_CLASSES` loses the `[20, "EMPTY_BASELINE", "p"]` entry (42 →
  41 classes) and no other class takes code 20.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.record-integrity | the *Record integrity* bullet's report sentence becomes a requirement that a claimed code-review or QA round cites the merged pull request number of that ticket; the rest of the bullet, including `**Record integrity**: describe the diff, not the brief.`, stays byte-identical | docs/tickets/E548.md *Context* (`:21`), S4; ruling R7 |
| sop.artifact-removal | the Artifact list entry `qa_reports/archive/**` and `review_reports/archive/**` (move-only) becomes the removal of the root report files, still performed by `scripts/release.mjs` | docs/tickets/E548.md *Context* (`:29`) |
| sop.step12 | step 12's "archive evidence" names the removal instead; the line still starts `12. Prepare (` and still contains `staging and citation checks, release commit` and `check:bookkeeping` | docs/tickets/E548.md *Context* (`:48`); fanout manifest lane e548 scope line |
| sop.persona | the role summary's "evidence archive" names the removal instead | docs/tickets/E548.md *Context* (`:7`) |
| sop.escalation-20 | the `exit 20 EMPTY_BASELINE` row leaves the Escalation Routes table | docs/tickets/E548.md *Context* (`:75`) |
| release-cd.prepare | the `prepare` row's "archives the evidence" names the removal instead | docs/tickets/E548.md *Context*, S5 |
| release.7a-log | the exact transcript wording of step 7a's removal (if any) | authored-here — interface detail, left to qa-engineer/sr-engineer; no scenario pins it |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `agc feature finish` (E547, shipped in wave 1).
- `check:bookkeeping` (`scripts/check-bookkeeping.mjs`) and the deletion of this repository's existing
  reports, `qa_reports/archive/**` and `review_reports/archive/**` included (E549).
- `STAGE_PATHS`: `qa_reports/` and `review_reports/` stay stageable.
- Kept unchanged on purpose (tests in the forbidden column pin them): `planStage`'s `exists` filter and
  the `git add -- …` / `git add --update -- …` staging in step 8a-1 (`test/e166-template-defers-staging.test.mjs`,
  `test/e130-lane-default.test.mjs`); SOP step 12 starting `12. Prepare (` and containing
  `staging and citation checks, release commit`, plus the other render anchors `- \`package.json\` \`version\``,
  `- \`.current/.config.json\` \`driftBaselineIds\``, `13. Publish:`, `16. Close-out (`, the
  `**Record integrity**: describe the diff, not the brief.` sentence and the `CHANGELOG_CITATION` row
  (`test/render-structure.test.mjs`); the SOP still mentions `check:bookkeeping`
  (`test/e295-hop-cap-and-sop-halves.test.mjs:118`); `safeSegment` stays (used outside step 7a).
- No compose golden (`test/fixtures/compose-golden/**`) and no `test/context-budget.test.mjs` cap covers
  `content/skill-release-engineer.md` (verified by grep at cut time), so no shared generated artifact moves.
- Release bookkeeping (version bump, CHANGELOG, backlog done-mark) — integrator / release-engineer.

## Dependencies / Prerequisites
- Base `5c048714` (wave 1, E547, merged). No dependency on E549.
- Manifest `specs/fanout-delete-evidence-reports.md`, lane e548 row; dispatch pins pm, architect,
  qa-engineer, sr-engineer, code-reviewer = opus.
- No external references (Resource Audit: the ticket and manifest cite only repository paths and the
  discussion record `docs/discussions/2026-12-08-delete-evidence-reports.md`, which is in-repo).
- Routing: qa-engineer next (one script module plus one SOP and one doc; no new data model or
  cross-cutting API — architect skipped). Feature mode, not bugfix.
- Chain per the manifest: qa-engineer writes or re-baselines the tests and
  `qa_reports/expected-red_e548-release-removes-reports.txt`; sr-engineer implements and does not edit
  qa's tests; code-reviewer judges, runs S5's and S6's commands, writes PASS and `tw_complete_task`.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E548 | release step 7a removes every first-level file of `qa_reports/` and `review_reports/` in the release commit (no archive, no `<CODES>`, exit 20 `EMPTY_BASELINE` retired); release-engineer SOP cites the merged PR number (R7); release guide matches | none | 9 | `scripts/release.mjs`, `content/skill-release-engineer.md`, `docs/release-cd.md`, `test/release-staging.test.mjs`, `test/e394-release-script.test.mjs`, `test/e394-release-sop.test.mjs`, `test/feature-lease.test.mjs`, `test/e405-release-runner.test.mjs`, `test/e463-release-gh-checks.test.mjs`, `test/e548-release-removes-reports.test.mjs` | — |

## Tasks
Lane ledger `.current/e548/tasks.md` (qa tasks before sr tasks):

| task | role | scenarios | files |
|---|---|---|---|
| T-E548-01 | qa-engineer | S1, S1a, S2, S3, S4, S5 (new tests) | `test/e548-release-removes-reports.test.mjs` |
| T-E548-02 | qa-engineer | S2, S4, S6 (re-baseline the exit-20 / escalation pins and the first part of the step 7a block) | `test/release-staging.test.mjs` (:944-980, :1153-1340) |
| T-E548-03 | qa-engineer | S1, S2, S6 (re-baseline the step 7a block, middle) | `test/release-staging.test.mjs` (:1341-1600) |
| T-E548-04 | qa-engineer | S1, S2, S3, S6 (re-baseline the step 7a block, end; step-order pins) | `test/release-staging.test.mjs` (:1601-1862) |
| T-E548-05 | qa-engineer | S1, S2, S6 (re-baseline) | `test/e394-release-script.test.mjs` |
| T-E548-06 | qa-engineer | S4, S6 (re-baseline) + expected-red manifest | `test/e394-release-sop.test.mjs`, `test/feature-lease.test.mjs`, `test/e405-release-runner.test.mjs`, `test/e463-release-gh-checks.test.mjs` |
| T-E548-07 | sr-engineer | S1, S1a, S2, S3 | `scripts/release.mjs` |
| T-E548-08 | sr-engineer | S4, S5, S6 | `content/skill-release-engineer.md`, `docs/release-cd.md` (then the full suite) |
| T-E548-09 | sr-engineer | S1, S1a, S6 | `scripts/release.mjs` — after CI returned the lane: steps 7a/8a-1 must not hand git a pathspec that matches no indexed file once a report folder holds no tracked file (newer git exits 128); `planStage`'s `exists` filter and the `git add` staging forms stay unchanged |
