# e710-sharp-upgrade

## Problem Statement

A checkout of this repository installs `sharp` 0.35.5, whose bundled libheif has high advisories, and `npm audit` does not
report them. The record in `docs/dependency-advisories.md` is wrong or silent in five more places, among them what a person
gets who installs agc through `npx`. With npm 12 a new checkout also has no SQLite binary, because that version runs an
install script only when `package.json` allows it. The version is raised, the record is corrected and the script is allowed.
No server code changes.

## User Stories

- As a contributor, I want a fresh install to bring the fixed `sharp` and a working SQLite package, so that I can run the suite with any current npm.
- As a person who releases, I want the record to hold every high advisory that was decided, so that the release script does not stop at one that was.
- As a user who installs through `npx`, I want the record to say which versions I get, so that I can judge the risk of HTTP mode.

## Acceptance Criteria

Ticket: docs/tickets/E710.md

S1, S2, S3, S4, S5.

No scenario was added at this cut.

## Design

The ticket's Context settles the content, and rulings R1, R2, R10 and R11 of
`docs/discussions/2026-12-25-doc-check-and-readme-highlights.md` are closed.

### The ready patch

`docs/discussions/2026-12-25-doc-check-and-readme-highlights/E710.diff` holds the whole change, for three files. There is no tests patch.

- sr-engineer applies it whole and once, with T-E710-02, from the worktree root: `patch --no-backup-if-mismatch -p1 < <file>`,
  never `git apply`. T-E710-03 checks and commits its own file and does not apply it again; until then that file stays
  uncommitted.
- The patch's words are the starting point. Change one only for a reason that the review can check, and name the reason in the
  hand-off note.

### The install

- After the patch and before any `npm` command that installs: `rm node_modules`. In this worktree it is a symlink to the
  primary checkout; remove only the link (no `-r`, no trailing slash), then run `npm ci`. An install through the link would
  delete the primary's packages.
- `package-lock.json` is in the patch and needs no new write. If it must be written again, only with
  `npx -y npm@10 install --package-lock-only`: newer versions add `libc` fields, which S1 forbids and at which a release stops.
- `npm ci` with npm 12 warns that the install scripts of `esbuild`, `fsevents` and `protobufjs` were not run. That is expected;
  only `better-sqlite3` is allowed by name.
- The build gate runs `npm run build` (no difference in `dist/`) and `npm audit --audit-level=high` (exit 0; the moderate and low
  findings stay).

### Tests

- No new test. Each of the five scenarios is verified by a command that the ticket names, and code-reviewer runs them.
  `test/dependency-overrides.test.mjs` already checks the lower limits of the overrides and stays as it is.
- qa-engineer writes `qa_reports/no-new-test_e710-sharp-upgrade.txt`, one line per scenario with the reason. There is no list of
  red tests.
- `docs/dependency-advisories.md` holds tables: `node scripts/check-md-tables.mjs` exits 0 after its commit.

### Tried

On a scratch copy of the lane's base commit, with npm 12.0.1:

| state | result |
|---|---|
| base | the commands of S1–S5 all exit 1 |
| patch applied | the commands of S1–S5 all exit 0; no reject and no leftover copy |
| after `npm ci` | exit 0; `sharp` 0.35.6 with libheif 1.23.7; `better-sqlite3` opens a database; `npm audit --audit-level=high` exits 0 |
| lock file written again with npm 10.9.11 | byte-identical to the patched one |
| `test/dependency-overrides.test.mjs` | 5 of 5 pass |

The full suite was not run for this cut; it runs before the review.

### No architecture step

A version, one key in `package.json` and a document: no interface, no data model. The next role is qa-engineer.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| advisories.record | the added lines of `E710.diff` for `docs/dependency-advisories.md`, named here and not copied | ticket E710, Context and S2–S4 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Replacing `@xenova/transformers` (R10): it changes the API that the RAG code uses and gets its own ticket.
- The moderate and low advisories, which the record keeps below the gate.
- The ids of the high `protobufjs` findings of an `npx` install: they stay out of the record on purpose, because the release
  script takes every id in that file as decided for this repository.
- The install commands in the README and the guides; tickets E716 and E717 change them.
- `test/**`, `dist/**` and every other file outside the ticket's allowed paths.

## Dependencies / Prerequisites

- None: the ticket depends on no other ticket.
- No external reference is open: the advisories are named by id in the ticket, and the record was checked before the approval.
- `npm ci` needs the npm registry and the download of the `better-sqlite3` binary.
- Visual Structural Assertions omitted: the ticket's `design` field is empty and there is no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E710-01 | qa-engineer: write the record that no new test is needed, one line per scenario S1–S5 | none | 0 | — |
| T-E710-02 | sr-engineer: apply the ready patch whole; remove the `node_modules` link and run `npm ci`; check and commit the two package files; commands of S1 and S5 exit 0 | T-E710-01 | 2 | `package.json`、`package-lock.json` |
| T-E710-03 | sr-engineer: check and commit the advisory record; commands of S2, S3 and S4 exit 0 | T-E710-02 | 1 | `docs/dependency-advisories.md` |
