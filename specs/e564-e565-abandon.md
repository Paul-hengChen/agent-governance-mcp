# e564-e565-abandon

Lane e564, wave 1 of `specs/fanout-delete-specs-at-finish.md`. Ticket E565 (the second ticket of this lane;
E564 `--shipped` shipped in `specs/e564-finish-deletes-specs.md`).

## Problem Statement

`agc feature finish --abandoned` keeps everything a dropped lane wrote: it moves the lane's ticket-named
reports into `qa_reports/abandoned/<ticket>/` and `review_reports/abandoned/<ticket>/` in a commit on the kept
branch, copies git-ignored reports and every git-ignored spec into the primary checkout's `abandoned/` folders,
copies knowledge-mode specs to `specs/abandoned/<ticket>/`, and leaves the lane's tracked specs on the branch.
The human ruled (R9, R11, R13, R17, R18, R21 of `docs/discussions/2026-12-11-delete-specs-at-finish.md`) that a
re-picked ticket is re-planned from the current state, so this is all deleted instead; only the branch (its
code) is kept.

## User Stories

- As an integrator, I want `finish --abandoned` to delete the lane's tracked reports and the specs it added in
  one commit on the kept branch, so that the branch holds code and nothing stale that looks authoritative.
- As an integrator, I want specs the lane did not add (changed ones, fan-out manifests, specs merged in from
  the target branch) to stay on the branch, so that finish never deletes someone else's document.
- As an integrator, I want no `abandoned/` folder to appear in the primary checkout, so that dropped lanes
  leave no residue there.

## Acceptance Criteria

Ticket: docs/tickets/E565.md

Scenarios: S1, S2, S2a, S3, S4, S5, S6, and S7 (under `## Added during build`, added at this cut).

| scenario | implementation task | test task |
|---|---|---|
| S1 — tracked reports + added spec deleted in the kept branch's last commit, no `abandoned/` path, branch kept | T-E565-05 | T-E565-01 |
| S2 — changed spec and `specs/fanout-*.md` stay | T-E565-05 | T-E565-01 |
| S2a — spec merged in from the target branch stays | T-E565-05 | T-E565-01 |
| S3 — git-ignored reports and specs not copied to primary | T-E565-06 | T-E565-02 |
| S4 — knowledge mode copies no spec to `specs/abandoned/` | T-E565-06 | T-E565-02 |
| S5 — unknown fork point: no spec deleted, reports deleted, one line | T-E565-05 | T-E565-01 |
| S6 — usage text and docs describe the deletion | T-E565-07 | T-E565-02 |
| S7 — untracked report git does not ignore stays, worktree removal refuses, one line | T-E565-05 | T-E565-01 |

### Implementation notes (from the ticket's Context and the E564 code; no new behaviour)

- **Reuse, do not re-implement** the E564 lane-spec detection: `planShippedSpecRemoval({ repoRoot, base,
  branch, baseSha })` (`bin/agc-init.mjs`, commit `f55ddecc`) with `base` = `refs/heads/<branch>` (the ticket's
  "limited to files present at the branch head") and `baseSha` = `readLaneBaseSha(...)`. sr-engineer may rename
  it (for example `planLaneSpecRemoval`) and its doc comment so it names both callers; behaviour for
  `--shipped` must not change (the E564 tests stay green). `isLaneAddedSpecRel` is reused as is.
- **Reports**: the set `planAbandonEvidence` finds today (ticket-token files directly under `qa_reports/` and
  `review_reports/`). Tracked ones are removed with `git rm` in the lane worktree; the lane's added specs are
  removed in the same `git rm`; one commit on the branch with subject
  `chore(lane): abandon <t> — reports and specs removed`, only when something is staged (never an empty
  commit, as AC23 today). Untracked reports are neither moved nor copied: git-ignored ones go with the worktree;
  one git does not ignore stays where it is and makes `git worktree remove` refuse (S7; never `--force`), with
  the `e565.untracked-report-hint` line as the removal's hint. The `git mv` / `fs.renameSync` move and the
  `abandoned/<ticket>/` clash check go.
- **Order**: the spec plan is read-only and runs before the first mutation (`applyPendingOnAbandoned`), next to
  the other `--abandoned` plans. The dirty-tree precondition in `planAbandonEvidence` stays as it is.
- **Lines**: the removal is printed with the E547/E564 line shapes (`printReportRemoval(ticketId, branch,
  removal)`), naming the branch; `e564.fork-point-unknown-line` is printed when the fork point is unknown
  (S5); `committed evidence move on <branch>` becomes `e565.committed-line`. The `moved … -> …abandoned/…`
  lines and the e180/e216 harvest lines are no longer printed by `--abandoned`.
- **Removed, not left in place** (ticket Context): `ABANDON_HARVEST_DIRS`; `planAbandonEvidenceHarvest`,
  `applyAbandonEvidenceHarvest`, `evidenceAtRisk`; the generic ignored-evidence harvest that has no caller left
  after this change (`planEvidenceHarvestOutsideKnowledge`, `planIgnoredEvidenceHarvest`,
  `applyIgnoredEvidenceHarvest`, and any helper only they use — sr-engineer checks each with a grep);
  `isFinishOwnPath` drops its `abandoned` clause. `ABANDON_EVIDENCE_DIRS` stays (the `--shipped` report removal
  reads it); its comment changes.
- **Knowledge mode on** (R17): `planKnowledgeHarvest` with `--abandoned` skips every file under `specs/` whose
  bytes differ from its seed record or that has none (not copied, never a conflict); an unchanged seeded spec is
  still counted as unchanged. `design/`, `research/`, the ticket dir and `docs/backlog.md` keep today's
  `<dir>/abandoned/<lane>/` copy (R12).
- **dist**: the ticket's allowed paths list `dist/**`, the lane prompt forbids it. Decided: `dist/**` is not
  touched (`bin/agc-init.mjs` is not compiled; same as E564).
- **Line floors** (`docs/agent-map.md` cites these lines; `npm run check:agent-map` must exit 0, the map is not
  edited): `bin/agc-init.mjs` ≥ 4841 lines, `docs/lane-protocol.md` ≥ 177, `docs/install.md` ≥ 379.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e565.abandon-commit-subject | `chore(lane): abandon ${ticketId} — reports and specs removed` | ticket E565 Context |
| e565.removed-reports-line | `agc feature finish — removed ${n} tracked report(s) of ${ticketId} on ${branch}: ${rels.join(", ")}` | authored-here — the e547.removed-line shape, naming the kept branch instead of `--base` |
| e565.removed-specs-line | `agc feature finish — removed ${n} spec(s) lane ${ticketId} added on ${branch}: ${rels.join(", ")}` | authored-here — the e564.removed-specs-line shape, naming the kept branch |
| e564.fork-point-unknown-line (reused) | `agc feature finish — no spec removed: the fork point of lane ${ticketId} is unknown (no .current/${ticketId}/base-sha record)` | ticket E565 S5; text from `specs/e564-finish-deletes-specs.md` |
| e565.committed-line | `agc feature finish — committed the report and spec removal on ${branch}` | authored-here — replaces `committed evidence move on ${branch}`, which no longer describes the commit |
| e565.untracked-report-hint | `untracked report(s) git does not ignore stay in the worktree: ${rels.join(", ")} — git add + commit them in the lane and re-run, or remove the worktree by hand` | authored-here — replaces the `untracked evidence was moved but not committed` hint (S7) |
| e565.usage-abandoned | the `--abandoned` usage paragraph says the tracked reports and the specs the lane added are deleted in a commit on the branch and the branch is kept, and no longer says evidence moves to `abandoned/` or specs are copied to `specs/abandoned/`; the knowledge lines say `--abandoned` copies no spec (exact wording: sr-engineer, checked by S6) | ticket S6 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `finish --shipped` (E564, done); the kept branch itself and the worktree removal (R11).
- Fan-out manifests (E568); `design/`, `research/`, the backlog in knowledge mode (R12, unchanged);
  `abandoned/` and `specs/archive/` folders an earlier finish already made.
- `dist/**` (see Implementation notes), `docs/agent-map.md` (E569 re-points citations in wave 2),
  `docs/config.md` (its only `--abandoned` text, `:384`, is about the finish record and does not change).
- Release bookkeeping (CHANGELOG, backlog done-mark): integrator / release-engineer.

## Dependencies / Prerequisites

- None blocking. E564 is done on this branch (`949e2dde`); its `planShippedSpecRemoval` is the reused helper.
- Chain: v5 — qa-engineer writes/changes tests first and `qa_reports/expected-red_e564-e565-abandon.txt`
  (stating so when no red is expected); sr-engineer implements without editing qa's tests; code-reviewer judges.
- Resource audit: no external references (no URL, design link or external ticket in the ticket or rulings).
- Untracked, not-ignored reports (S7): the ticket's Context deletes the *tracked* reports in the branch commit
  and lets git-ignored ones go with the worktree; the existing rough edge for the third kind stays, without the
  move. Recorded as an added scenario, not a ruling (it decides no new behaviour).
- **Pins that change** (ticket Context; all in the lane's owned paths and E565's allowed paths):
  - `test/e180-abandoned-harvest.test.mjs` AC1–AC6, AC12 (`:107-298`, `:457-494`).
  - `test/e217-abandoned-specs-harvest.test.mjs` — every `specs/abandoned` copy case, AC-E217-2 (`:138-142`,
    tracked spec kept), AC-E217-12 (`:436-443`, the four usage lines byte-exact).
  - `test/agc-feature-lifecycle.test.mjs` AC22–AC25 (`:506-584`: moved lines, `abandoned/` paths, commit
    subject, "--abandoned never touches specs/").
  - `test/e213-shipped-ignored-shape.test.mjs` AC14–AC16 (`:487-539`).
  - `test/e335-symlinked-pending-harvest.test.mjs` `:293`, `:314` (the untracked report is no longer moved; the
    removal still refuses, S7).
  - `test/e351-lane-protocol-gaps.test.mjs:52-57` (`ABANDON_HARVEST_DIRS` removed).
  - `test/e447-lane-seed-finish.test.mjs` AC8 (`:343-357`).
  - `test/e205-primary-side-effects.test.mjs` — any case relying on `isFinishOwnPath` hiding `abandoned/<t>/`.
- Checked at the cut: the other suites that run `--abandoned` (`test/agc-feature-finish-history`, `e196`,
  `e225`, `e246`, `e287`, `e298`, `e383`, `e473`, `e504`, `feature-lease`) assert no moved line, `abandoned/`
  path or harvest line; `test/release-staging.test.mjs:668` is `deriveRangeSpecs` input data. qa-engineer still
  runs the full suite; a red outside the lane's owned paths is a stop condition, not a re-baseline.
- **New test files** (qa names within `test/e565-*.test.mjs`): `test/e565-abandon-deletes.test.mjs` (S1, S2,
  S2a, S5, S7 — a real git repo with a recorded `base-sha`) and `test/e565-abandon-no-copies.test.mjs` (S3, S4,
  S6; S6's docs half is a judge check, as E564 S7).

## Tasks

- [ ] T-E565-01 [P0] qa-engineer: write `test/e565-abandon-deletes.test.mjs` for S1, S2, S2a, S5, S7 and start `qa_reports/expected-red_e564-e565-abandon.txt` | depends_on: none
- [ ] T-E565-02 [P0] qa-engineer: write `test/e565-abandon-no-copies.test.mjs` for S3, S4, S6 (usage text) | depends_on: none
- [ ] T-E565-03 [P0] qa-engineer: re-baseline `test/e180-abandoned-harvest.test.mjs`, `test/e217-abandoned-specs-harvest.test.mjs`, `test/agc-feature-lifecycle.test.mjs` (AC22–AC25) | depends_on: T-E565-01, T-E565-02
- [ ] T-E565-04 [P0] qa-engineer: re-baseline `test/e213-shipped-ignored-shape.test.mjs` (AC14–AC16), `test/e335-symlinked-pending-harvest.test.mjs`, `test/e351-lane-protocol-gaps.test.mjs`, `test/e447-lane-seed-finish.test.mjs` (AC8), `test/e205-primary-side-effects.test.mjs` (only if red); finish the expected-red manifest | depends_on: T-E565-03
- [ ] T-E565-05 [P0] sr-engineer: `bin/agc-init.mjs` — `--abandoned` deletes the tracked ticket-named reports and the lane's added specs (reused E564 helper, branch head, base-sha) with `git rm` in one commit `chore(lane): abandon <t> — reports and specs removed`; no move; removal lines, unknown-fork-point line, committed line, untracked-report hint (S1, S2, S2a, S5, S7) | depends_on: T-E565-04
- [ ] T-E565-06 [P0] sr-engineer: `bin/agc-init.mjs` — drop every `--abandoned` copy into primary (`ABANDON_HARVEST_DIRS`, the abandon and generic ignored-evidence harvests and their now-unused helpers, `isFinishOwnPath`'s `abandoned` clause); `planKnowledgeHarvest --abandoned` copies no `specs/` file (S3, S4); file stays ≥ 4841 lines | depends_on: T-E565-05
- [ ] T-E565-07 [P1] sr-engineer: `--abandoned` usage paragraph and knowledge lines, the abandon move/copy comments in `bin/agc-init.mjs`; `docs/install.md` (`--abandoned` steps 1, 3, 4, rough edge, knowledge line; ≥ 379 lines), `docs/lane-protocol.md:44` (≥ 177 lines) (S6); `npm run check:agent-map` exit 0 | depends_on: T-E565-06

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E565 | `finish --abandoned` deletes the tracked ticket-named reports and the specs the lane added (reused E564 detection: base-sha, first-parent, non-merge, first level, no fan-out manifests, present at the branch head) in one commit on the kept branch; no copy into any `abandoned/` folder; knowledge mode copies no spec; unused harvest code removed; usage + docs (S1–S7) | — | 13 | `bin/agc-init.mjs`, `docs/install.md`, `docs/lane-protocol.md`, `test/e180-abandoned-harvest.test.mjs`, `test/e217-abandoned-specs-harvest.test.mjs`, `test/agc-feature-lifecycle.test.mjs`, `test/e213-shipped-ignored-shape.test.mjs`, `test/e335-symlinked-pending-harvest.test.mjs`, `test/e351-lane-protocol-gaps.test.mjs`, `test/e447-lane-seed-finish.test.mjs`, `test/e205-primary-side-effects.test.mjs`, `test/e565-*.test.mjs` | — |
