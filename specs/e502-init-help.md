# e502-init-help

## Problem Statement
`agc init` recognises only `--artifacts`, `--adapter`, `--knowledge`, `--pr-host` and `--pr-auto-merge` and silently ignores every other argument (`parseInitArgs` in `bin/agc-init.mjs`). So `agc init --help` or `agc init -h` scaffolds the workspace and refreshes the adapter block in `CLAUDE.md`: a user who only wanted to see the options gets changed files. Rulings R2, R3 and R5 (`docs/discussions/2026-12-05-e483-e502.md`) decide the fix: help prints the existing usage text and writes nothing, and any other unrecognised argument is a usage error raised before anything is written.

## User Stories
- As an adopter, I want `agc init --help` / `-h` to print the options and change nothing, so that reading the help never modifies my repository.
- As an adopter, I want a mistyped or unknown argument to `agc init` to fail before anything is written, so that a typo never leaves a scaffold I did not ask for.

## Acceptance Criteria
Ticket: docs/tickets/E502.md

Scenarios: S1, S2, S2b, S3, S4. No scenario is added under `## Added during build`.

Each scenario is proved by tests in `test/e502-*.test.mjs` (file name and test titles are qa-engineer's choice; each test title names its scenario id):

| scenario | test file | what the test drives |
|---|---|---|
| S1 | `test/e502-*.test.mjs` | `agc init --help` in an empty git repository: usage on stdout, exit 0, directory tree byte-identical before/after |
| S2 | `test/e502-*.test.mjs` | `agc init --artifacts=local -h` in a repository where `agc init` already ran: usage on stdout, exit 0, `CLAUDE.md` and `.current/` byte-identical |
| S2b | `test/e502-*.test.mjs` | `agc init --artifacts=bogus --help` and `agc init --pr-host --help` in an empty git repository: each usage on stdout, exit 0, nothing created |
| S3 | `test/e502-*.test.mjs` | `agc init --bogus`, `-x`, `.`, `--`, `-` in an empty git repository: each exit 2, stderr starts with `agc init: unknown option <arg>` naming the argument and holds the usage text, nothing created |
| S4 | `test/e502-*.test.mjs` | `agc init --artifacts=local --pr-host none` in an empty git repository: scaffolds as before, exit 0 |

- **AC-suite** — the full suite stays green on the lane tree.
  proof: `npm test` exits 0.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| init.unknownOption | `agc init: unknown option <arg>` (then the usage text, on stderr) | docs/tickets/E502.md Context; ruling R3, `docs/discussions/2026-12-05-e483-e502.md` |
| init.usage | `STR_USAGE` in `bin/agc-init.mjs`, unchanged; printed to stdout on help, to stderr after the unknown-option line | docs/tickets/E502.md Context; ruling R2 (usage text itself out of scope) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `agc --help` and every other subcommand (ruling R2).
- The usage text `STR_USAGE` itself, including listing `--help` in it (review A10, not changed per ruling).
- The wording `option` for a positional argument in the error line (review A7, not changed per ruling).
- Changing the forms or value checks of the five recognised options.

## Dependencies / Prerequisites
- Base: `main` @ `501035a5`, branch `feat/e502-init-help`, batch lane `e502` of `specs/fanout-merged-waves.md` (wave 1, no dependency).
- Implementation constraints from the ticket: `--help` / `-h` are scanned for across all arguments before any is parsed (so a bad value elsewhere, or `--pr-host --help`, still yields help); the unknown-argument error is thrown before anything is written, with the same shape as `agc feature`'s unknown-option error; the comment above `parseInitArgs` that says other arguments are ignored is updated in the same change.
- Test impact (grep of `test/` on the base tree): every existing `agc init` invocation passes only recognised flags (`e106`, `e239`, `e444`, `e447`, `e453`, `e475`, `e498`, `e108`, `e250`, `agc-adapters`); no test reads `parseInitArgs` or pins its comment; tests reading `bin/agc-init.mjs` source (`agc-adapters`, `agc-feature-lifecycle`, `e196`, `e291`, `e298`, `e385`) read other regions. No existing test is expected to go red.
- Resource Audit: no external references (no URL, design link or tracker item in the ticket or rulings).
- Allowed paths: `bin/agc-init.mjs`, `test/e502-*.test.mjs`, plus bookkeeping `specs/e502-*.md`, `.current/e502/**`, `qa_reports/`, `review_reports/`.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E502-01 | qa-engineer: write scenarios S1, S2, S2b, S3, S4 as tests in `test/e502-*.test.mjs` (red against the base tree for S1, S2, S2b, S3) | none | 1 | `test/e502-*.test.mjs` | — |
| T-E502-02 | sr-engineer: in `bin/agc-init.mjs`, make `agc init` scan for `--help` / `-h` first (usage to stdout, exit 0, nothing written) and reject every other unrecognised argument with `agc init: unknown option <arg>` + usage (exit 2) before anything is written; update the comment above `parseInitArgs` | T-E502-01 | 1 | `bin/agc-init.mjs` | — |
