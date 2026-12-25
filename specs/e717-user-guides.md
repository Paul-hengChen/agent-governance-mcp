# e717-user-guides

## Problem Statement

The user guides describe installs, clients, settings and lanes in ways that the released version does not follow. Every install
command fails with npm 12, the HTTP guide offers one server to a team although one process serves one client session, and
`docs/config.md` says that overrides reach every lane, which gets a snapshot. The agent map cites lines that the first wave moved.
The guides, one adapter template and the map are corrected. No behaviour changes.

## User Stories

- As a new user, I want each command of the guide to work in the order it is given, so that I can install agc without help.
- As a person who runs HTTP mode, I want its limits named first, so that I do not promise a team what one process cannot give.
- As a person who sets up a workspace, I want to know who reads a setting and what a lane gets, so that I change the right copy.
- As an agent, I want the agent map to cite the lines it means, so that I read the right code.

## Acceptance Criteria

Ticket: docs/tickets/E717.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23.

No scenario was added at this cut.

## Design

The ticket's Context settles the content; rulings R1, R7, R10, R11 and R13 of
`docs/discussions/2026-12-25-doc-check-and-readme-highlights.md` are closed.

### The ready patches

Both are in `docs/discussions/2026-12-25-doc-check-and-readme-highlights/`. Each is applied whole and once, from the worktree root,
with `patch --no-backup-if-mismatch -p1 < <file>`, never `git apply`.

- `E717-tests.diff` (one new file, the test of S12): qa-engineer, with T-E717-01. qa-engineer does not read the other patch.
- `E717.diff` (eight files): sr-engineer, with T-E717-02. That task stages only its own files; the three files of T-E717-03 stay
  uncommitted until that task checks and commits them. T-E717-03 does not apply the patch again.
- The patch's words are the starting point. Change one only for a reason that the review can check, and name the reason in the
  hand-off note. `docs/lane-protocol.md` stays in Traditional Chinese.
- What the guides say about override files follows `bin/agc-init.mjs` as merged (`overrideNames`,
  `copyConfigAndOverridesIntoLane`), not the ready patch of E711. At this cut the patch's sentences agree with that code.

### Two corrections to the patch

1. **T-E717-02, `docs/install.md`, the eject table, row *(iii) host traces*.** The last sentence says that the knowledge exclude
   rules are kept. It does not say that the `/AGENTS.md` and `/.antigravityrules` rules, which `--knowledge=local` adds for the
   files agc creates, stay too. In `bin/agc-init.mjs`, `planExcludeEntries` removes only the artifact rules and the
   `CLAUDE.local.md` rule, so the omission is real. sr-engineer confirms it in the code, corrects that sentence and records it
   under `## Decisions made during the work` in the ticket file. code-reviewer checks the sentence against the code. Keep the
   row on its one line: the agent map cites lines of this file.
2. **T-E717-03, `docs/agent-map.md`.** The ticket's `--cites` command decides each number.
   - E711 was merged with three lines fewer than its patch, so the numbers that `E717.diff` gives for `bin/agc-init.mjs` below
     that place are three too high. Set each to the line the command names. For `bin/agc-init.mjs:3814-3818` the command names
     only the start and leaves the end to a check by hand; the same text is at `3811-3815`.
   - The checker reads a range or a list of lines, not both in one citation. It skips `bin/agc-init.mjs:1849-1888,1934` in the
     *Lane lifecycle* paragraph, and the patch leaves that one unchanged. At this cut `checkDesignFilesOnBase` is at
     `1881-1920` and its call at `1966`. The only other citation in that form, `.github/workflows/ci.yml:3-7,30-34`, is right.
   - For each line under `check by hand`, read the cited line and keep the number when it still shows what the sentence says.
     These lines alone do not make the command fail.

### Deleting the patches

T-E717-04 is the last build commit, before the review. By R13 the folder's files do not count toward the task size. Delete them by
their literal path and stage the deletion; the command of S23 reads the index, so it passes only after that. The record beside the
folder stays unchanged. No test and no script reads the folder.

### Tests

- S12 is the only automated test, `test/e717-adapter-guide-path.test.mjs`. It fails before the change, so it is the one entry of
  `qa_reports/expected-red_e717-user-guides.txt`.
- S1–S11 and S13–S23 are verified by the commands that the ticket names. S22 and S23 need the git history or the index: run them in
  the worktree.
- No existing test, golden or fixture needs a new baseline; see *Tried*.

### Tried

On scratch copies of the lane's base commit, S22 with this worktree's git history:

| state | result |
|---|---|
| base | the commands of S1–S11 and S13–S23 all exit 1 |
| tests patch applied | the test of S12 fails |
| both patches applied | no reject and no leftover copy; S1–S11 and S13–S21 exit 0, the test of S12 passes; S22 exits 1 for the line numbers above; S23 not tried, the folder is still in the index |
| `check:agent-map`, `check:md-tables`, `check:no-comments` with both patches | exit 0 |
| the 121 test files that name a changed file, `agc-init` or `docs`, before the patch and after it with the folder deleted | the same result: 1526 of 1532 pass, and the same 6 fail in both, in a copy without git |

The full suite was not run for this cut; it runs before the review.

### No architecture step

Seven documents and one template: no interface, no data model. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| guides.docs | the added lines of `E717.diff`, named here and not copied | ticket E717, Context and S1–S22 |
| guides.eject-rules | the corrected sentence of the eject table; sr-engineer writes it from the code | authored-here — corrects a fact, first of the two corrections above |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `README.md`, and every change of behaviour, the three defects of R10 included; the guides name them as limits.
- `CLAUDE.md`, whose agc block keeps its present sentence about the install guide: in this repository the path is right.
- `scripts/check-no-comments.mjs`, which skips a citation that mixes a range and a list; T-E717-03 corrects the one it hides.
- Every other file outside the ticket's allowed paths.

## Dependencies / Prerequisites

- E711, E713 and E715 are merged in the lane's base commit.
- No external reference is open: the ticket names only files and commits of this repository.
- Visual Structural Assertions omitted: the ticket's `design` field is empty and there is no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E717-01 | qa-engineer: apply the tests patch; commit the test of S12 and the red-test list | none | 1 | `test/e717-adapter-guide-path.test.mjs` |
| T-E717-02 | sr-engineer: apply the ready patch whole; check and commit the install, HTTP and arming guides, the change log's install line and the adapter template; correct the eject table's sentence; commands of S1–S11 exit 0, test of S12 passes | T-E717-01 | 5 | `docs/install.md`、`docs/http-mode.md`、`docs/arming.md`、`CHANGELOG.md`、`templates/agent-adapters/claude.md` |
| T-E717-03 | sr-engineer: check and commit the config guide, the lane protocol and the agent map; correct the map's line numbers; commands of S13–S22 exit 0 | T-E717-02 | 3 | `docs/config.md`、`docs/lane-protocol.md`、`docs/agent-map.md` |
| T-E717-04 | sr-engineer: delete the folder with the ready patches as the last build commit (outside the task size by R13); command of S23 exits 0 | T-E717-03 | 13 (deleted) | `docs/discussions/2026-12-25-doc-check-and-readme-highlights/**` |
