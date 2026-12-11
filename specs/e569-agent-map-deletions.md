# e569-agent-map-deletions

## Problem Statement
After wave 1 of the delete-specs-at-finish fan-out (E563–E568) merged, `docs/agent-map.md` is wrong in two ways. Five **Deleted** lines in the Artifact genealogy still say that the fan-out manifest, the feature spec and the architecture spec are never deleted, and they leave out the `--abandoned` deletion of `qa_reports/*` and `review_reports/*`. Separately, E564/E565 (`bin/agc-init.mjs`) and E567 (`scripts/release.mjs`) moved lines that the map cites by line number. `npm run check:agent-map` only checks that a cited line exists, so those shifted citations still pass while pointing at the wrong text.

## User Stories
- As an agent reading the architecture map, I want each artifact's **Deleted** line to state the deletion that the merged code performs, with `file:line` citations of that code, so that I do not reason from the old "never deleted" behaviour.
- As a maintainer, I want every map citation into a file that E563–E568 changed to point at the line it describes, so that the map can be checked by reading the cited line.

## Acceptance Criteria
Ticket: docs/tickets/E569.md

- S1 (device-or-person: a human reads the five entries and the re-pointed citations)
- S2 (command, run by code-reviewer: `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400`)

## Mechanism (edit list for sr-engineer)

All line numbers are for `docs/agent-map.md` at base `57c52708`, and for code files as merged at `57c52708`. The changed-file set is `git diff --name-only 6b50f8c4 57c52708`. The citation regex in `scripts/check-agent-map.mjs:80` accepts `path:N`, `path:N-M` or `path:N,M,...`. It does not accept a mix of ranges and commas, so give each range its own backticked citation.

### A. Deleted lines (Artifact genealogy, rulings R9, R11, R13–R17)

The prose below is the recommended wording. sr-engineer may reword it if every fact and every citation stays.

| map line | entry | old text (replace exactly this clause) | new clause |
|---|---|---|---|
| 130 | Wave table and fan-out manifest | `Deleted: never; closed by its status line at Stage 6 (`content/skill-integrator.md:206`).` | `Deleted: by the integrator at Stage 1 of the next fan-out, in the commit that writes the new manifest, once its status line reads `狀態：已結案` (`content/skill-integrator.md:94`; closed test `isManifestClosed`, `tools/fanout-manifest.ts:1204-1210`); a manifest whose status line names a next wave is kept; with `"knowledge": "local"` it is deleted from the primary checkout's `specs/`. Closed by its status line at Stage 6 (`content/skill-integrator.md:206`).` |
| 139 | Feature spec | `Deleted: never (the plan to stop producing it is paused, see Rulings index).` | `Deleted: a spec the lane added (a file directly under `specs/` that a non-merge commit on the lane branch added after the recorded fork point, never `specs/fanout-*.md`; `bin/agc-init.mjs:2566-2568`, `bin/agc-init.mjs:3352-3376`) is removed with `git rm` at `agc feature finish --shipped`, in the commit on `--base` (`bin/agc-init.mjs:4465-4470`), and at `--abandoned`, in one commit on the kept branch (`bin/agc-init.mjs:4537-4540`, `bin/agc-init.mjs:2924-2945`); with `"knowledge": "local"` it is not copied back (`bin/agc-init.mjs:2608,2612`). A release's own `specs/<active_feature>.md` is removed by release step 7a in the release commit (`scripts/release.mjs:431-460`), and step 8a-3 counts it as present (`scripts/release.mjs:833`).` |
| 140 | Architecture spec | `Deleted: never.` | `Deleted: as the feature spec when the lane added it (`bin/agc-init.mjs:2566-2568`); release step 7a names only `specs/<active_feature>.md` (`scripts/release.mjs:434`), so a release does not remove it.` |
| 143 | `qa_reports/*` | `Deleted: at `agc feature finish --shipped` (`bin/agc-init.mjs:1496-1498`) and by the release script (`scripts/release.mjs:405`).` | `Deleted: the tracked files named with the ticket id, with `git rm` at `agc feature finish --shipped` on `--base` (`bin/agc-init.mjs:3326-3341`, `bin/agc-init.mjs:4470`) and at `--abandoned` in one commit on the kept branch, where git-ignored ones go with the worktree (`bin/agc-init.mjs:4571-4572`, `bin/agc-init.mjs:2924-2945`); every root file by release step 7a (`scripts/release.mjs:410`, `scripts/release.mjs:431-460`).` |
| 144 | `review_reports/*` | `Deleted: as `qa_reports/*`.` | Unchanged: the new line 143 already covers `--abandoned`, and "as `qa_reports/*`" carries it over. |

Code citation sources (verified at `57c52708`):
- `bin/agc-init.mjs:2566-2568` is `isLaneAddedSpecRel`.
- `:3352-3376` is `planLaneSpecRemoval`.
- `:3326-3341` is `planShippedReportRemoval`.
- `:4465-4470` is the `--shipped` specPlan and removal.
- `:4537-4540` is the `--abandoned` specPlan.
- `:4571-4572` is the `--abandoned` report plan and `applyAbandonEvidence` call.
- `:2924-2945` is `applyAbandonEvidence`, which does the `git rm` and the commit on the branch.
- `:2608` and `:2612` are the knowledge-mode R17 skips for `--shipped` and `--abandoned`.
- `scripts/release.mjs:410` is the Step 7a header.
- `scripts/release.mjs:431-460` is `step7a`.
- `scripts/release.mjs:434` is the spec named from `active_feature`.
- `scripts/release.mjs:833` is the 8a-3 `specExists` rule.
- `content/skill-integrator.md:94` is Stage 1 step 6, the E568 sentence.
- `tools/fanout-manifest.ts:1204-1210` is `isManifestClosed`.

### B. Citation re-points (any section)

Only these citations into changed files moved. Every other one compares equal between `6b50f8c4` and `57c52708`. That includes `content/skill-integrator.md:94`, `docs/release-cd.md:10`, `tools/transitions.ts:177-335` and `tools/transitions.ts:177-407`, and the `content/skill-integrator.md:85-…` ranges: those lines were edited in place, and their positions and subjects are unchanged.

| map line | old citation | new citation | cited content |
|---|---|---|---|
| 141 | `bin/agc-init.mjs:1495-1496` | `bin/agc-init.mjs:1493-1494` | lane_closed pointer under `## Closed Lanes` |
| 141 | `bin/agc-init.mjs:1493-1494` | `bin/agc-init.mjs:1491-1492` | moves `.current/<lane>/` into history |
| 142 | `bin/agc-init.mjs:1493-1494` | `bin/agc-init.mjs:1491-1492` | same |
| 143 | (replaced by section A) | — | — |
| 145 | `bin/agc-init.mjs:4841-4844` | `bin/agc-init.mjs:4631-4634` | `eject --purge-knowledge` usage |
| 167 | `scripts/release.mjs:1236,1522` | `scripts/release.mjs:1277,1563` | opening and closing release-engineer state writes |
| 189 | `scripts/release.mjs:1462-1466` | `scripts/release.mjs:1503-1507` | s9 `npm test`, TEST_FAILED |
| 202 | `scripts/release.mjs:519` | `scripts/release.mjs:547` | step 7c `check-bookkeeping.mjs` |
| 209 | `scripts/release.mjs:1236,1522` | `scripts/release.mjs:1277,1563` | same as 167 |
| 216 | `bin/agc-init.mjs:1491-1499` | `bin/agc-init.mjs:1489-1502` | `feature finish --shipped` usage |
| 216 | `bin/agc-init.mjs:1500-1504` | `bin/agc-init.mjs:1503-1508` | `--abandoned` usage |
| 218 | `bin/agc-init.mjs:1514-1517` | `bin/agc-init.mjs:1519-1522` | mailbox deletion at finish |
| 220 | `bin/agc-init.mjs:1524-1527` | `bin/agc-init.mjs:1532-1535` | `feature reseed` usage |

Reproduce with: for each backticked `path:N…` in the map whose path is in the changed set, compare `git show 6b50f8c4:<path>` line N with `git show 57c52708:<path>` line N.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; the map text is documentation (section A gives the recommended wording) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Tasks
- T-E569-01: qa-engineer records no new test.
- T-E569-02: sr-engineer applies Mechanism A.
- T-E569-03: sr-engineer applies Mechanism B and runs S2.

## Out of Scope
- The Rulings index lines (`docs/agent-map.md:240-261`).
- All other map text. This includes the line-216 clause "which moves the evidence to `abandoned/<ticket-id>/`", which went stale under R11. Only its citation is re-pointed, and the stale clause is recorded as a finding in `.current/e569/pending-tickets.md`.
- The manifest entry's Instance `specs/fanout-agent-architecture-map.md`. That file is closed and will be deleted at the next fan-out's Stage 1. Changing the Instance is outside the ticket, so it is also recorded as a finding.
- Any file outside `docs/agent-map.md`. No test file is written, because `test/**` is forbidden.

## Dependencies / Prerequisites
- E563–E568 are merged at base `57c52708`.
- No external references: the Resource Audit found none.
- No design file (mode = no-design).
- Decisions made by the role (batch lane, recorded here):
  - (1) The stale prose at map line 216 and the closed-manifest Instance are not edited, because the ticket's Out of scope covers them. Each is filed as a pending finding.
  - (2) The `review_reports/*` Deleted line keeps "as `qa_reports/*`".
  - (3) The `transitions.ts` and `skill-integrator.md` range citations stay as they are, because their positions did not move.
- Verification: qa-engineer records "no new test" (`qa_reports/no-new-test_e569-agent-map-deletions.txt`). S2 is a command that code-reviewer runs. S1 is human-judged. After code-reviewer PASS the ticket stops at `stopped — awaiting manual verification`.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E569 | Agent map Deleted lines for the manifest, the specs and the reports (Mechanism A), and the shifted citations re-pointed (Mechanism B). qa-engineer records no new test: S2 is a command code-reviewer runs, S1 is human-judged, and `test/**` is forbidden. | E563, E564, E565, E566, E567, E568 (merged) | 1 | `docs/agent-map.md` | — |
