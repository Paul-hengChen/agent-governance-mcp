# e522-check-doc-reads

## Problem Statement
Editing a repository document turns tests red, because many test files read documents from the real checkout and pin their wording, structure, line counts or hashes. The human ruled that no test reads a document any more (R11) and that a check stops new ones (R13); the check comes in two halves (R23). This feature is the first half: a script, `scripts/check-doc-reads.mjs`, that statically scans named test files and lists those that read a repository document, so the next wave (E523–E531) can verify its own files and E538 can later guard all of `test/`.

## User Stories
- As a lane engineer in E523–E531, I want to run `node scripts/check-doc-reads.mjs <my test files>` and see exit 0, so that I can prove my lane removed every document read.
- As the E538 author, I want a script whose exit code is 0 only when no named test file reads a document, so that one test can guard the whole `test/` folder.

## Acceptance Criteria
Ticket: docs/tickets/E522.md

Scenarios: S1, S2, S3, S4, S5, S6 (the ticket file is the contract; each scenario carries its own verification line there).

### Precision target (S5 — the hard acceptance)
On the tree as it stands at lane start (`test/*.test.mjs` at base `3b36863d`, 378 files), the set of reported test files must equal **exactly** the test files named in the `allowed paths` of E523–E531, minus `test/e299-check-bookkeeping.test.mjs` and `test/e443a-wave-columns.test.mjs` (86 files at lane start). No missing file, no extra file. sr-engineer calibrates the detector against the real tree by running S5's verification command verbatim (from `docs/tickets/E522.md`) until it exits 0; precision and recall both matter.

### Detection guidance (sr-engineer has latitude; the scenarios, not this list, are the contract)
Static text analysis of each named test file — the script never executes the file:
- **Document** = a git-tracked file whose name ends in `.md`, outside `content/` and `templates/`. Tracking is judged against the repository that holds the script (or the git root of the working directory), not against the scanned file's own directory — the S1–S3 fake test files may live in a temporary directory.
- **Reported read forms** (R11): string literals ending in `.md`, or path segments joined to them, used as a read target relative to the repository root — `readFileSync` / `readFile` / `fs.promises.readFile` on `join` / `resolve` with a repository-root variable; local helpers that join the root to a document path; `git show <rev>:<doc>`; `git archive ... <doc>`; `readdirSync` of a document folder such as `specs/` followed by reading the `.md` files found (`test/e283-validate-handoff.test.mjs:301-305`, `test/e235b-relative-worktree.test.mjs:362-376`).
- **Not reported**: paths under `content/`, `templates/`, `test/fixtures/` (R28); paths only passed to `existsSync`; copies written into a `mkdtemp` directory and read back; copying the checkout or a folder of it into a temporary directory when no assertion reads a document's text (`test/e469-install-path.test.mjs` S2); reads made inside server code under test (`test/e446-doc-writer-close.test.mjs`); tests that run a script over the whole tree without naming a document (E525, E526, E531 delete those by hand).
- **Output**: one line per offending file, naming the file and each document it reads; exit 1. Exit 0 when no named file reads a document. Exit 2 with a usage line when no file is named or a named file cannot be read — the exit-code convention of `scripts/check-tickets.mjs` (its usage/fail line goes to stderr with exit 2).

### Constraint the test author must honour (S6)
`test/e522-check-doc-reads.test.mjs` is itself scanned in S6 and must exit 0. Therefore:
- The fake test files for S1–S3 must be written into `mkdtemp` directories (and their source text must not appear in the test file in a form the detector reports — e.g. build the read-target strings so the test's own source names no document as a repo-root read target).
- The test must NOT embed S5's command or otherwise read `docs/tickets/E52x.md` — that would be a document read. S5 is verified by its command line only, not by a test in `test/`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| usage.line | a usage line naming `node scripts/check-doc-reads.mjs <test file>...` | ticket E522 Context *Usage*; exact wording left to qa-engineer/sr-engineer (interface detail) |
| offender.line | one line per offending file naming the file and each document it reads | ticket E522 Context *Usage*; exact format left to qa-engineer/sr-engineer (interface detail) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Deleting or changing any existing test (E523–E531).
- The test that runs the script on all of `test/` (E538).
- Detecting tests that run a script over the whole tree without naming a document (deleted by hand in E525, E526, E531).
- Any change to `package.json` (no npm script entry), `CHANGELOG.md`, or `docs/**`.

## Dependencies / Prerequisites
- Base `3b36863d`; no lane dependency (wave 1). Fan-out manifest `specs/fanout-install-pins-e521.md`, lane row e522; Decisions 人類 row 2026-12-07.
- No architect hop: a single new script plus its test (< 3 modules, no data model, no cross-cutting API).
- External references: none (Resource Audit grep over the ticket found no hits).
- No `design/e522-check-doc-reads.md`; mode = no-design (Visual Structural Assertions omitted).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E522-01 | qa-engineer writes S1–S4 and S6 as tests over fake test files in `mkdtemp` dirs; sr-engineer builds `scripts/check-doc-reads.mjs` (exit 0/1/2) and calibrates against S5's command on the real tree | none | 2 | `scripts/check-doc-reads.mjs`, `test/e522-check-doc-reads.test.mjs` | — |
