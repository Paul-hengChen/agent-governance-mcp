# e715-process-docs

## Problem Statement

Six process and architecture documents say things that the server and the tools do not do. An agent that follows them writes a cut
letter or a closing report that the tools do not recognise, waits for an approval that nobody asks for, or runs a CI check that
passes without an answer from GitHub. A reader of the architecture pages finds the lock and the freshness check in the wrong
place, a weaker rule for a PASS than the real one, and nothing about the gates that do not work in SQLite mode. The documents are
corrected. No code and no behaviour changes.

## User Stories

- As an agent in a lane, I want the lane rules to match the tools, so that my letters and reports are recognised and I stop only when I must.
- As an integrator of this repository, I want the CI check to fail when GitHub does not answer, so that I do not merge unchecked work.
- As a contributor, I want the architecture pages to name the real order, files and conditions, so that I can find them in the code.
- As a person who runs HTTP mode, I want to know which gates do nothing or less there, so that I can judge what the server guards.

## Acceptance Criteria

Ticket: docs/tickets/E715.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15.

No scenario was added at this cut.

## Design

The ticket's Context settles the content; rulings R1–R13 of `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md` are
closed, and its *Settled while cutting* fixes one point for this ticket: the exception to a typed approval names the manifest tier only.

### The ready patch

`docs/discussions/2026-12-25-doc-check-and-readme-highlights/E715.diff` holds the whole change, for six files. There is no tests patch.

- sr-engineer applies it whole and once, with T-E715-02, from the worktree root: `patch --no-backup-if-mismatch -p1 < <file>`,
  never `git apply`. T-E715-03 checks and commits its own two files and does not apply the patch again; until then they stay
  uncommitted, and T-E715-02 stages only its own four files.
- The patch's words are the starting point. Change one only for a reason that the review can check, and name the reason in the
  hand-off note.
- `docs/lane-protocol.md` and `docs/lane-protocol-addendum.md` stay in Traditional Chinese.

### Tests

- No new test. Each of the fifteen scenarios is verified by a command that the ticket names, and code-reviewer runs them.
- qa-engineer writes `qa_reports/no-new-test_e715-process-docs.txt`, one line per scenario with the reason. There is no list of
  red tests.
- The commands of S5 and S7 need the git history, so run them in the worktree. S5 sets `GH_HOST` to a host that does not exist: the
  `FAIL: CI ground-truth` line it prints is the expected result.
- Two checks read the changed files and must stay green after the commits: `node scripts/check-transitions-sync.mjs` (the
  transition table in `docs/architecture.md`) and `node scripts/check-md-tables.mjs` (every tracked document with a table).

### Tried

On scratch copies of the lane's base commit:

| state | result |
|---|---|
| base | the commands of S1–S15 all exit 1 |
| patch applied | six files, no reject and no leftover copy; the commands of S1–S15 all exit 0, S5 and S7 with this worktree's git history |
| `check-transitions-sync`, `check-md-tables`, `check-agent-map` | exit 0 before and after the patch |
| the 47 test files that name one of the documents | the same result before and after: 444 of 446 pass; the other two list the tracked files, which a copy without git cannot do |

The full suite was not run for this cut; it runs before the review.

### No architecture step

Six documents: no interface, no data model. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| process.docs | the added lines of `E715.diff`, named here and not copied | ticket E715, Context and S1–S15 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `content/constitution-rationale.md`; ticket E714 changes it.
- The sentence of `docs/lane-protocol.md` on what a new lane gets, and the line numbers in `docs/agent-map.md`; ticket E717 changes them.
- Whether the auto-approval tier for small cuts holds in a lane; the record leaves it open.
- `test/**`, `dist/**`, all code and every other file outside the ticket's allowed paths.

## Dependencies / Prerequisites

- None: the ticket depends on no other ticket.
- No external reference is open: the ticket names only files and commits of this repository.
- Visual Structural Assertions omitted: the ticket's `design` field is empty and there is no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E715-01 | qa-engineer: write the record that no new test is needed, one line per scenario S1–S15 | none | 0 | — |
| T-E715-02 | sr-engineer: apply the ready patch whole; check and commit the lane protocol, its addendum, the ticket format and the gate review page; commands of S1–S7 exit 0 | T-E715-01 | 4 | `docs/lane-protocol.md`、`docs/lane-protocol-addendum.md`、`docs/ticket-format.md`、`docs/gate-retro-procedure.md` |
| T-E715-03 | sr-engineer: check and commit the architecture page and the schema versions page; commands of S8–S15 and `check-transitions-sync` exit 0 | T-E715-02 | 2 | `docs/architecture.md`、`docs/schema-versions.md` |
