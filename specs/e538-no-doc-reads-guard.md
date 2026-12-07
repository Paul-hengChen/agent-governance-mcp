# e538-no-doc-reads-guard

## Problem Statement
The human ruled that no test reads a document (R11, R13, R23 of `docs/discussions/2026-12-07-install-pins-e521.md`).
E522 added `scripts/check-doc-reads.mjs` and E523–E531 removed every such read, but nothing stops a new test from
adding one. This feature adds one test that runs the script on every `test/*.test.mjs` file and fails when any reads
a document. The test only runs the script; it reads no document itself.

## User Stories
- As a maintainer, I want the suite to fail when a test file starts reading a document, so that a wording change in a document can never turn the suite red again.

## Acceptance Criteria
Ticket: docs/tickets/E538.md

Scenarios: S1, S2.

| scenario | test in `test/e538-no-doc-reads.test.mjs` |
|---|---|
| S1 | runs the check on every `*.test.mjs` in `test/` and asserts exit 0 |
| S2 | runs the same check on a temporary directory holding one offending test file and asserts a non-zero exit and that stdout names that file |

Design guidance for qa-engineer (interface details stay yours):
- One helper takes a directory, lists its `*.test.mjs` files, and runs `node scripts/check-doc-reads.mjs <files...>`
  with the repository root as the working directory; S1 calls it on `test/`, S2 on a `fs.mkdtempSync` directory.
- The script treats `process.cwd()` as the repository root and maps a scanned file outside the repository to
  `test/<basename>`, so a temp-dir file that reads `docs/install.md` relative to the repository root is reportable.
- S2's offending file is written from joined string pieces, so this test file itself never contains a document path
  the script would report (S1 must stay green with the new file in `test/`).
- The temporary directory is removed with `fs.rmSync(dir, { recursive: true, force: true })`; no shell `rm`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces no user-facing string |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to `scripts/check-doc-reads.mjs` (E522); a false report from it is a finding against E522.
- Any change to another test file.
- The rule sentence in `docs/ticket-format.md` (E536).

## Dependencies / Prerequisites
- E521–E531 merged (lane base `d79f7275`); the S1 verification command exits 0 there (377 test files).
- No design file (mode = no-design); Visual Structural Assertions omitted.
- Tasks: `T-E538-01` only — test-only. qa-engineer writes the test; sr-engineer confirms there is nothing to build;
  code-reviewer judges.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E538 | Add one test that runs `scripts/check-doc-reads.mjs` on every `test/*.test.mjs` (S1, exit 0) and on a temp dir with one offending file (S2, fails and names it) | none | 2 | `test/e538-no-doc-reads.test.mjs`, `specs/e538-no-doc-reads-guard.md` | — |
