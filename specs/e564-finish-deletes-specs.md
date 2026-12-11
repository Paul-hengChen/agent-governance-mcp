# e564-finish-deletes-specs

Lane e564, wave 1 of `specs/fanout-delete-specs-at-finish.md`. Ticket E564 only (E565 `--abandoned` is a later
session of this lane, spec `specs/e564-e565-*.md`).

## Problem Statement

`agc feature finish --shipped` keeps every spec a lane wrote: git-ignored specs are copied into the primary
checkout's `specs/archive/<ticket>/` (`SHIPPED_EVIDENCE_DIRS`), with `"knowledge": "local"` every created or
changed spec is copied back to primary, and tracked specs stay on the base branch forever. Nothing reads a
feature spec once its lane is merged (rulings R2, R13, R16, R17, R18 of
`docs/discussions/2026-12-11-delete-specs-at-finish.md`), so finish should delete the specs the lane itself
added, the same way E547 already deletes the lane's reports.

## User Stories

- As an integrator, I want `finish --shipped` to remove the specs a lane added from the base branch in the
  same commit as its reports, so that `specs/` holds only live documents.
- As an integrator, I want specs a lane did not add (changed ones, fan-out manifests, specs merged in from the
  target branch, specs whose name merely contains the ticket id) to stay, so that finish never deletes
  someone else's document.
- As a user of `"knowledge": "local"`, I want a lane-created spec to be dropped at finish while a seeded spec
  the lane changed is still copied back, so that shared knowledge survives and per-lane specs do not pile up.

## Acceptance Criteria

Ticket: docs/tickets/E564.md

Scenarios: S1, S2, S3, S3a, S4, S5, S6, S7 (no `## Added during build` scenario at the cut).

| scenario | implementation task | test task |
|---|---|---|
| S1 — tracked lane spec removed on base, in finish's commit, listed | T-E564-04 | T-E564-01 |
| S2 — changed spec and `specs/fanout-*.md` kept | T-E564-04 | T-E564-01 |
| S3 — no file-name match, no spec line | T-E564-04 | T-E564-01 |
| S3a — spec merged in from the target branch kept | T-E564-04 | T-E564-01 |
| S4 — unknown fork point deletes nothing, one line | T-E564-04 | T-E564-01 |
| S5 — git-ignored specs not copied to `specs/archive/` | T-E564-05 | T-E564-02 |
| S6 — knowledge mode: created spec not copied back, changed seeded spec is | T-E564-05 | T-E564-02 |
| S7 — usage text and docs say the lane's specs are deleted | T-E564-06 | T-E564-02 |

### Implementation notes (from the ticket's Context; no new behaviour)

- **Lane's own specs** (R13, R18): `git log --first-parent --no-merges --diff-filter=A --name-only --format=
  <base-sha>..refs/heads/<branch> -- specs/`, kept only when the path is directly under `specs/` (no further
  `/`) and is not `specs/fanout-*.md`, then intersected with the blobs `git ls-tree <base>^{commit} -- specs/`
  lists (the `planShippedReportRemoval` read; a spec the lane added and later deleted drops out). The fork
  point is `readLaneBaseSha` (the worktree's `.current/<lane>/base-sha`), never the merge base. A failing
  `git log` over the recorded fork point is treated like `unknown` (no spec removed, the unknown line printed)
  — the same safe direction `readLaneBaseSha` already takes for an unreadable record.
- The spec set joins the E547 report set everywhere that set goes: `assertPrimaryWritable`'s rels, `git rm` in
  the lane-close commit (`executeLaneClose`), the own-commit path (`commitReportRemoval`, used by the
  alreadyClosed re-run and the no-tracked-close case) and the restore-on-failure path. Read-only planning stays
  before the first mutation.
- Knowledge mode on: specs are untracked, so the git set is empty; R17 applies in `planKnowledgeHarvest` for
  `--shipped` only — a first-level `specs/<name>` with no seed record entry and not `specs/fanout-*.md` is
  skipped (not copied, not counted as unchanged, never a conflict). `--abandoned` is untouched here (E565).
- Mode off: the `--shipped` ignored-evidence harvest of `specs/` into `specs/archive/<ticket>/` is removed
  (`SHIPPED_EVIDENCE_DIRS` and its `planEvidenceHarvestOutsideKnowledge` / `applyIgnoredEvidenceHarvest` call
  in the `--shipped` branch); `isFinishOwnPath` drops its `archive` clause. The shared harvest helpers stay
  for `--abandoned` (E565 decides their fate).
- `bin/agc-init.mjs` must stay ≥ 4844 lines and `docs/lane-protocol.md` ≥ 177 lines (`docs/agent-map.md` cites
  those lines; `npm run check:agent-map` exits 0). `docs/install.md` ≥ 381, `docs/config.md` ≥ 20 likewise.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e564.removed-specs-line | `agc feature finish — removed ${n} spec(s) lane ${ticketId} added on ${base}: ${rels.join(", ")}` | authored-here — ticket asks for one line "in the style of the report-removal line" (`e547.removed-line`); same prefix and list form |
| e564.fork-point-unknown-line | `agc feature finish — no spec removed: the fork point of lane ${ticketId} is unknown (no .current/${ticketId}/base-sha record)` | authored-here — ticket S4 "one line says no spec was deleted because the fork point is unknown" |
| e564.own-commit-subject | `chore(lanes): remove reports of lane ${ticketId} (shipped)` when only reports, `chore(lanes): remove specs of lane ${ticketId} (shipped)` when only specs, `chore(lanes): remove reports and specs of lane ${ticketId} (shipped)` when both | authored-here — extends the E547 subject; the reports-only subject is unchanged so E547 pins hold |
| e564.usage-shipped | the `--shipped` usage paragraph and the knowledge lines say the specs the lane added are deleted and no longer say specs are copied to `specs/archive/` (exact wording: sr-engineer, checked by S7) | ticket S7 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `finish --abandoned` (E565): its reports/specs, `ABANDON_HARVEST_DIRS`, `specs/abandoned/`, knowledge-mode
  `--abandoned` copies.
- Fan-out manifests (E568); specs no lane added and specs already on disk (R4); `design/`, `research/` (R12);
  existing `specs/archive/` folders.
- `dist/**` (bin/agc-init.mjs is not compiled), `docs/agent-map.md` (E569 re-points line citations in wave 2).
- Release bookkeeping (CHANGELOG, backlog done-mark): integrator / release-engineer.

## Dependencies / Prerequisites

- None blocking. Wave 1 of `specs/fanout-delete-specs-at-finish.md`, depends on nothing.
- Chain: v5 — qa-engineer writes/changes tests first and `qa_reports/expected-red_e564-finish-deletes-specs.txt`
  (stating so when no red is expected); sr-engineer implements without editing qa's tests; code-reviewer judges.
- Resource audit: no external references (no URL, design link or external ticket in the ticket or rulings).
- **Pins that must change** (ticket Context; all in the lane's owned paths):
  - `test/e547-finish-deletes-reports.test.mjs:139-155` (S1 asserts `specs/archive/e12/e12-login.md`).
  - `test/e213-shipped-ignored-shape.test.mjs` AC6 (`:289-315`), AC9 (`:368`), AC12 (`:442-471`), AC17a/AC17b
    (`:564-616`) — the `--shipped` `specs/archive` harvest.
  - `test/e447-mode-off.test.mjs:132` (`specs/archive/e9/lane-spec.md`).
  - `test/e447-lane-seed-finish.test.mjs` AC5 (`:219`), AC6 (`:248`), AC13 (`:431-440`) — `unchangedLine`
    counts and refusals that name a lane-created spec; AC8 (`:357`, `--abandoned`) is listed by the ticket but
    `--abandoned` is not changed by this cut — qa re-checks it and changes it only if it turns red.
  - `test/e351-lane-protocol-gaps.test.mjs:52-56` (`SHIPPED_EVIDENCE_DIRS` value; the constant is removed).
  - `test/e205-primary-side-effects.test.mjs` (any case relying on `isFinishOwnPath` hiding `specs/archive/<t>/`).
  - `test/e385-worktree-evidence.test.mjs`: the `agc check` warning text does not mention the harvest, so no
    change is expected; only the comments at `bin/agc-init.mjs:1113`, `:1132` change.
- **New test files** (qa names within `test/e564-*.test.mjs`): `test/e564-finish-deletes-specs.test.mjs`
  (S1, S2, S3, S3a, S4 — tracked specs on a real git repo with a recorded `base-sha`) and
  `test/e564-shipped-specs-not-copied.test.mjs` (S5, S6, S7).
- **Baseline probe** (`node scripts/test-lock.mjs -- npm test` at `6b50f8c4`, before any change): see the
  `### Baseline` subsection below.

### Baseline

`node scripts/test-lock.mjs -- npm test` at `6b50f8c4` (no change applied): exit 0 — 5334 tests, 5331 pass,
0 fail, 3 skipped. Red tests per file: none. No forbidden-path file is red.

## Tasks

- [ ] T-E564-01 [P0] qa-engineer: write `test/e564-finish-deletes-specs.test.mjs` for S1, S2, S3, S3a, S4 and start `qa_reports/expected-red_e564-finish-deletes-specs.txt` | depends_on: none
- [ ] T-E564-02 [P0] qa-engineer: write `test/e564-shipped-specs-not-copied.test.mjs` for S5, S6, S7; re-baseline `test/e213-shipped-ignored-shape.test.mjs`, `test/e447-mode-off.test.mjs` | depends_on: none
- [ ] T-E564-03 [P0] qa-engineer: re-baseline `test/e547-finish-deletes-reports.test.mjs`, `test/e447-lane-seed-finish.test.mjs`, `test/e351-lane-protocol-gaps.test.mjs`, `test/e205-primary-side-effects.test.mjs` (and `test/e385-worktree-evidence.test.mjs` only if red); finish the expected-red manifest | depends_on: T-E564-01, T-E564-02
- [ ] T-E564-04 [P0] sr-engineer: `bin/agc-init.mjs` — plan the lane's own added specs from `base-sha` (first-parent, non-merge, first level, no `fanout-*`, present on `--base`), join them to the E547 removal (precondition, lane-close commit, own commit, restore), print the spec line or the unknown-fork-point line (S1, S2, S3, S3a, S4) | depends_on: T-E564-03
- [ ] T-E564-05 [P0] sr-engineer: `bin/agc-init.mjs` — drop the `--shipped` `specs/archive/<t>/` harvest (`SHIPPED_EVIDENCE_DIRS`, `isFinishOwnPath` archive clause); `planKnowledgeHarvest --shipped` skips unseeded first-level specs except `specs/fanout-*.md` (S5, S6) | depends_on: T-E564-04
- [ ] T-E564-06 [P1] sr-engineer: usage text (`--shipped` paragraph, knowledge lines) and the finish-harvests-specs comments in `bin/agc-init.mjs`; `docs/install.md`, `docs/lane-protocol.md` (line count kept ≥ 177), `docs/config.md` (S7); `npm run check:agent-map` exit 0 | depends_on: T-E564-05

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E564 | `finish --shipped` deletes the specs its lane added (base-sha, first-parent, non-merge, first level, no fan-out manifests) in the report-removal commit; no `specs/archive/` copy; knowledge mode drops lane-created specs; usage + docs (S1–S7) | — | 12 | `bin/agc-init.mjs`, `docs/install.md`, `docs/lane-protocol.md`, `docs/config.md`, `test/e547-finish-deletes-reports.test.mjs`, `test/e213-shipped-ignored-shape.test.mjs`, `test/e447-mode-off.test.mjs`, `test/e447-lane-seed-finish.test.mjs`, `test/e351-lane-protocol-gaps.test.mjs`, `test/e385-worktree-evidence.test.mjs`, `test/e205-primary-side-effects.test.mjs`, `test/e564-*.test.mjs` | — |
