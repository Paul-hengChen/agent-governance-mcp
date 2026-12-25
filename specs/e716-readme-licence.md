# e716-readme-licence

## Problem Statement

The README says what agc is and how a feature flows, but a visitor does not see what makes the project strong. Its install commands
fail with npm 12, which refuses packages from GitHub unless it is told otherwise, and they bring two packages that only HTTP mode
uses. It does not name the limits of HTTP mode and of automated waves, and its *Gates* row gives the wrong order of the checks.
The repository has no licence file, although the README and `package.json` name ISC. The page is corrected and the licence is added.
No code and no behaviour changes.

## User Stories

- As a visitor, I want to see the strengths of the project and one real example, so that I can judge whether it is worth a try.
- As a new user, I want install commands that work with npm 12 and bring only what I need, so that the first start succeeds.
- As a person who wants automated waves or HTTP mode, I want to know what they need and where they stop, so that I choose the right mode.
- As a person who wants to reuse the code, I want the licence text in the repository, so that I know what I may do.

## Acceptance Criteria

Ticket: docs/tickets/E716.md

S1, S2, S3, S4, S5, S6.

No scenario was added at this cut.

## Design

The ticket's Context settles the content; rulings R1–R13 of `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md` are
closed. For this ticket they are R3, R4, R5, R10 and R11.

### The ready patch

`docs/discussions/2026-12-25-doc-check-and-readme-highlights/E716.diff` holds the whole change: `README.md` and the new `LICENSE`.
There is no tests patch.

- sr-engineer applies it whole and once, with T-E716-02, from the worktree root: `patch --no-backup-if-mismatch -p1 < <file>`,
  never `git apply`.
- The human approved the sentences of the README. Do not change one. If a sentence has to change, stop the ticket; the only
  exception is a sentence with a wrong fact, and then name the fact and its source in the hand-off note.
- The line with `claude mcp add` stays the first line of the README that holds the version pin: the release script copies that line
  into the release notes.

### Tests

- No new test. Each of the six scenarios is verified by a command that the ticket names, and code-reviewer runs them.
- qa-engineer writes `qa_reports/no-new-test_e716-readme-licence.txt`, one line per scenario with the reason. There is no list of
  red tests.
- The command of S3 looks up a commit, so run it in the worktree, which has the git history.
- No test compares the text of this repository's README: the tests that name `README.md` or `LICENSE` make their own files. In
  `test/e541-extensionless-root-path.test.mjs` and `test/e296-manifest-tier.test.mjs`, `LICENSE` is a name in a fixture.
- `node scripts/check-md-tables.mjs` reads the README and must stay green after the commit.

### Tried

On scratch copies of the lane's base commit:

| state | result |
|---|---|
| base | the commands of S1–S6 all exit 1 |
| patch applied | two files, no reject and no leftover copy; the commands of S1–S6 all exit 0, S3 with this worktree's git history |
| relative links and heading anchors of the new README | all resolve in this tree; no patch of this run removes or renames a heading they point to |
| release script, its two functions that read the README | the release notes get the `claude mcp add` line; a version bump changes the pin in both install commands |
| `fanout.mjs check` with both files committed | exit 0, 2 files changed, 0 out of bounds |
| `check-md-tables`, `check-agent-map`, `check-transitions-sync`, `check-version`, `check-no-comments` | exit 0 before and after the patch |
| the 86 test files that name `README` or `LICENSE` or list the tracked files | 1265 of 1265 pass before and after |

The full suite was not run for this cut; it runs before the review.

### No architecture step

Two documents: no interface, no data model. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| readme.page | the added lines for `README.md` in `E716.diff`, named here and not copied | ticket E716, Context and S1–S6 |
| licence.text | the added lines for `LICENSE` in `E716.diff`, named here and not copied | ticket E716, S6; ruling R4 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- A comparison with other tools, version numbers beside the install pin, test counts and running totals.
- The install guide, the configuration guide and the HTTP mode guide; ticket E717 changes them.
- Fixes for the known limits of HTTP mode; ruling R10 leaves them to a later run.
- `package.json`, `test/**`, `dist/**`, all code and every other file outside the ticket's allowed paths.

## Dependencies / Prerequisites

- None: the ticket depends on no other ticket.
- Two pages that the README links to say all of it only after ticket E717, in the next wave: the notes of `docs/http-mode.md` do not
  yet say that one process serves one client and that part of the gates is missing, and `docs/install.md` does not yet show the npm
  flags. The links work now, and both waves merge before the release.
- No external reference is open: the GitHub links in the new README are part of its approved text, not sources for the build.
- Visual Structural Assertions omitted: the ticket's `design` field is empty and there is no design file.
- The Cut table cannot list `LICENSE` in its last column. The manifest tool takes a root file without an extension for a path only
  once git tracks it, and refuses the table before that. So the row names the file in its description and counts it. `LICENSE` is in
  the ticket's allowed paths and in this lane's row of the manifest.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E716-01 | qa-engineer: write the record that no new test is needed, one line per scenario S1–S6 | none | 0 | — |
| T-E716-02 | sr-engineer: apply the ready patch whole; check and commit the README and the new root file LICENSE; commands of S1–S6 exit 0 | T-E716-01 | 2 | `README.md` |
