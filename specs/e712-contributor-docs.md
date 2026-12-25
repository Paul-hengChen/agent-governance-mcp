# e712-contributor-docs

## Problem Statement

`CLAUDE.md`, `CONTRIBUTING.md` and the project skills under `.claude/skills/` disagree with the code in places that send a
contributor or an agent the wrong way: who serves a prompt, what a state write passes first, which state write a blocked
releaser may make, and roles, gates and sections that no longer exist. Two leftovers, the folder `multi-agent-scripts/`
and `pnpm-lock.yaml`, are read by nothing. The texts are corrected and the leftovers are deleted. No server behaviour changes.

## User Stories

- As a contributor, I want the two entry documents to say what the code does, so that I change the right file and know which checks will stop me.
- As a person who releases by hand, I want the release skill to ask only for steps that work, so that a blocked release does not end in a rejected state write.
- As an agent with a role guide, I want the guide to name only roles, gates and sections that exist, so that I do not look for something that is gone.

## Acceptance Criteria

Ticket: docs/tickets/E712.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12.

No scenario was added at this cut.

## Design

The ticket's Context settles the content, and rulings R1, R6 and R13 of
`docs/discussions/2026-12-25-doc-check-and-readme-highlights.md` are closed.

### The ready patches

| patch | applied by | with task | files |
|---|---|---|---|
| `docs/discussions/2026-12-25-doc-check-and-readme-highlights/E712-tests.diff` | qa-engineer | T-E712-01 | the two test files and the five fixtures |
| `docs/discussions/2026-12-25-doc-check-and-readme-highlights/E712.diff` | sr-engineer | T-E712-03 | the two documents, the seven project-skill texts and the release script |

- From the worktree root: `patch --no-backup-if-mismatch -p1 < <file>`, never `git apply`. Each is applied whole and once, with
  the first task of its role; each later task checks and commits its own files and does not apply it again.
- No role applies both. qa-engineer does not read `E712.diff`; sr-engineer does not change qa-engineer's tests or fixtures.
- The patch's words are the starting point. Change one only for a reason that the review can check, and name the reason in the
  hand-off note. A skill text and its copy under `test/fixtures/` stay byte-equal (S7, S8, S10), so a changed word in one of
  those five skills goes back to qa-engineer for the copy.

### The deletion

- `E712.diff` leaves the six files out. sr-engineer deletes the five files of `multi-agent-scripts/` and `pnpm-lock.yaml` by
  their literal paths and stages the deletion with `git add`; S9 and S12 read `git ls-files`, so they turn green only then.
- By R13 these six files (2,111 lines) do not count toward the limit of five files and 300 lines, so they are one task. The judge
  checks them with the command of S9 instead of reading them. Every edited file counts as usual.

### Tests

- No new test file. S11 and S12 are the two existing tests that the ticket names; S1–S10 are the ticket's own commands, which
  code-reviewer runs.
- `qa_reports/expected-red_e712-contributor-docs.txt` holds the four tests that are red with only the tests patch applied; the
  ticket's Context names them. qa-engineer takes the list from a run, with the reason for each entry.
- S11 and the two other tests of the staging list turn green with `E712.diff`; S12 turns green with the deletion.
- Code and tests carry no comments (`npm run check:no-comments`).

### Tried

On a scratch copy of the lane's base commit, with 42 related test files (466 tests) and the commands of S1–S10:

| state | red tests | commands |
|---|---|---|
| base | none | S1–S10 all exit 1 |
| tests patch only | the four that the ticket names | not run |
| both patches | the test of S12 | S9 exits 1, the others 0 |
| both patches and the deletion | none | S1–S10 all exit 0 |

On the last state `check-agent-map`, `check-no-comments`, `check-md-tables` and `check-tickets` exit 0 too. The full suite was not
run for this cut; it runs before the review.

### No architecture step

Texts, one entry less in a list of folders, and a deletion: no interface, no data model. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| docs.contributor | the added lines of `E712.diff` for `CLAUDE.md` and `CONTRIBUTING.md`, named here and not copied | ticket E712, Context and S1–S4 |
| skills.texts | the added lines of `E712.diff` for `.claude/skills/**`, named here and not copied | ticket E712, Context, S5–S8 and S10 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- `docs/agent-map.md`; ticket E717 brings its line numbers up to date.
- The sentence at `.claude/skills/agc-architect/SKILL.md:11`, which the human put into a class of its own on 2026-12-16.
- Mentions of the deleted files in `CHANGELOG.md`, `docs/backlog.md`, older tickets and records: they are history, and S9 leaves them out.
- Any server code, `content/**`, `dist/**` and every other file outside the ticket's allowed paths.

## Dependencies / Prerequisites

- None: the ticket depends on no other ticket.
- No external reference: the ticket and the record name only files of this repository.
- Visual Structural Assertions omitted: the ticket's `design` field is empty and there is no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E712-01 | qa-engineer: apply the tests patch whole; check and commit the two test files (S11, S12); write the expected-red list from a run | none | 2 | `test/release-staging.test.mjs`、`test/e394-release-script.test.mjs` |
| T-E712-02 | qa-engineer: check and commit the five copies of the skill texts (S7, S8, S10) | T-E712-01 | 5 | `test/fixtures/e603/role-guide-body.txt`、`test/fixtures/e607/role-guide-body.txt`、`test/fixtures/e609/architect-body.txt`、`test/fixtures/e611/design-extract-body.txt`、`test/fixtures/e613/research-body.txt` |
| T-E712-03 | sr-engineer: apply the build patch whole; check and commit the two documents; commands of S1–S4 exit 0 | T-E712-02 | 2 | `CLAUDE.md`、`CONTRIBUTING.md` |
| T-E712-04 | sr-engineer: check and commit the release skill, its guide and the release script; commands of S5 and S6 exit 0, test of S11 green | T-E712-03 | 3 | `.claude/skills/agc-release-engineer/SKILL.md`、`.claude/skills/agc-release-engineer/references/release-cd.md`、`.claude/skills/agc-release-engineer/scripts/release.mjs` |
| T-E712-05 | sr-engineer: check and commit the five other project skills; commands of S7, S8 and S10 exit 0 | T-E712-04 | 5 | `.claude/skills/agc-architect/SKILL.md`、`.claude/skills/agc-design-extract/SKILL.md`、`.claude/skills/agc-pm/SKILL.md`、`.claude/skills/agc-research/SKILL.md`、`.claude/skills/agc-sr-engineer/SKILL.md` |
| T-E712-06 | sr-engineer: delete the six files by hand and commit (R13 exception); command of S9 exits 0, test of S12 green | T-E712-05 | 6 deleted | `multi-agent-scripts/**`、`pnpm-lock.yaml` |
