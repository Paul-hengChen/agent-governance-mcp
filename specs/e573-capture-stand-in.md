# e573-capture-stand-in

## Problem Statement
`scripts/capture-constitution-golden.mjs` writes the composed constitution raw, so the four
`build-full-*.txt` compose goldens receive this checkout's absolute install root (filled in by
`fillInstallRoot`) where the committed goldens hold `<AGC_INSTALL_ROOT>`. Every capture, in the
primary checkout or a lane worktree, rewrites those files and agents restore the stand-in by hand.
The script must replace the checkout root and its realpath (longest first, as
`test/compose-equivalence.test.mjs:24-32` does) with `<AGC_INSTALL_ROOT>` before writing any fixture.

## User Stories
- As an agent re-baselining compose goldens, I want the capture script to write the install-root stand-in itself, so that a capture changes no golden unless content changed.

## Acceptance Criteria
Ticket: docs/tickets/E573.md

- S1 — A capture changes no golden
- S2 — The realpath form of the root is replaced too

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces no user-facing strings (`<AGC_INSTALL_ROOT>` is the existing stand-in from `test/compose-equivalence.test.mjs`) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to golden content (`test/fixtures/compose-golden/**`), `fillInstallRoot` (`prompts/install-root.ts`), or `test/compose-equivalence.test.mjs`.
- Constraints kept: `const BUILD_MODES = [...]` with its eight `.txt` entries and the `captureHook("<file>"` / `writeFixture("<file>"` call forms (read by `test/e90-golden-capture-completeness.test.mjs`).

## Dependencies / Prerequisites
- None blocking. No `design/<feature>.md` (mode = no-design); Visual Structural Assertions omitted.
- S2's test runs the script on a scratch copy of the checkout reached through a symlink the test creates itself (Node resolves the main script's real path; a Linux CI temp dir has no symlink), never on the committed goldens; scratch dirs are removed with `fs.rmSync` (Constitution §6, no shell rm).
- Batch lane e573 of `specs/fanout-wave1-observations.md`; owned / forbidden paths per that lane row.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E573 | E573 S1–S2: qa writes `test/e573-capture-stand-in.test.mjs` (S2 scratch copy + symlink; S1 verified by its ticket command); sr makes the capture script replace the checkout root and its realpath (longest first) with `<AGC_INSTALL_ROOT>` before every fixture write, keeping the BUILD_MODES / captureHook / writeFixture shapes | none | 2 | `scripts/capture-constitution-golden.mjs`, `test/e573-capture-stand-in.test.mjs` | — |
