# e541-extensionless-root-path

## Problem Statement

The fan-out tools read a backtick span as a path only when it holds a `/` or ends in a file extension
(`isPathToken`, `tools/fanout-manifest.ts:520`). A root file with no extension that the repository tracks, such as
`Dockerfile`, is therefore dropped from a lane's owned and forbidden sets without a word: `fanout.mjs waves` never
checks who owns it, `fanout.mjs check --cut` refuses a cut that names it with `CUT_TOUCHES_MALFORMED_PATH`, and the
lane's end-of-work `fanout.mjs check` reports it as out of bounds. Under ruling R8, such a span is a path when the
repository has a tracked file of exactly that name at its root; every other bare span stays prose, as today.

## User Stories

- As an integrator, I want a lane that owns `Dockerfile` to be checked by `waves` like any other owned path, so that
  an owned root file outside the ticket's allowed paths is caught before dispatch.
- As a lane PM, I want `check --cut` to accept a cut that touches an owned tracked root file, so that the manifest
  tier is not lost to a tool limit.
- As an integrator closing a lane, I want `check` to treat an owned tracked root file as in bounds, so that no
  Decisions row is needed to excuse a false out-of-bounds report.

## Acceptance Criteria

Ticket: docs/tickets/E541.md

Scenarios: S1, S2, S3, S4, S6, S5.

Test mapping (one test per scenario, all in `test/e541-extensionless-root-path.test.mjs`, public CLI
`node scripts/fanout.mjs …` against temporary git repositories built in the test, except where noted):

| scenario | test |
|---|---|
| S1 | `waves`: lane owns `Dockerfile` + one other path, ticket allowed paths lack it → exit 1, `OWNED_OUTSIDE_ALLOWED` names `Dockerfile`; with `Dockerfile` added to the allowed paths → exit 0 |
| S2 | `check --cut`: spec in a git working tree that tracks root `Dockerfile`, lane owns it, cut touches it → no `CUT_TOUCHES_MALFORMED_PATH`, counted in bounds (0 out of bounds) |
| S3 | `check`: lane owns `Dockerfile`, repo tracks it, lane branch changes it → `Dockerfile` not reported as out of bounds |
| S4 | owned cell with `PROMPT_REGISTRY`, `LICENSE` (untracked file on disk allowed, not tracked) and `scripts` (tracked directory) beside one ordinary path: none counted as owned, no error; a cut touching any of them → `CUT_TOUCHES_MALFORMED_PATH` |
| S6 | forbidden cell lists `Dockerfile` in a repo tracking it → `Dockerfile` is in the lane's forbidden set (observable as the forbidden annotation on `check`'s out-of-bounds line, or via the parser's optional input; qa-engineer picks) |
| S5 | `check --cut` with `.`, `..` and a non-ASCII span, both in a non-git directory and in a git working tree → `CUT_TOUCHES_MALFORMED_PATH` |

Interface details the scenarios leave open (option name and shape of the new `parseManifest` input, the exact
`git ls-files` arguments) are decided by qa-engineer per the ticket.

Build constraints (from the integrator's scope cut and the PM red-test probe below):

- `parseManifest`, `validateManifest`, `isPathToken`, `pathTokens` and `ownedPathTokens` take any new input as an
  optional trailing argument; without it every result is byte-identical to today (`tools/conductor.ts`,
  `tools/lane-launch.ts`, `tools/fanout-handoff.ts`, `render`, `owners`, `validate` stay unchanged in behaviour).
- The root-file set is the repository's tracked paths that contain no `/`, read from the repository top level
  whichever subdirectory the command was pointed at. A span qualifies only when it already passes `PATH_TOKEN_RE`,
  does not start with `:` or `-`, and is not `.` or `..`; non-ASCII stays refused.
- `check` reads the set from the repository whose diff it reads (`--repo`, default the manifest's directory);
  `waves` from the primary it resolves (`--primary`, or from the manifest's directory); `check --cut` from the
  working tree holding the spec (the `findGitEntry` root it already uses). If that read fails, or there is no
  repository, the set is empty and the output is today's.
- `check --cut` runs its one read-only `git ls-files` **only** when the spec's working tree has a `.git` entry
  **and** at least one candidate bare span (no `/`, no extension, passes the rule above) appears in the manifest's
  Lanes owned or forbidden cells or in the spec's `touches` cells. Reason: `test/e500-cut-rebaseline.test.mjs` S8
  pins "no git command" for a plain git checkout whose fixtures hold no bare span, and that file is not owned by
  this lane. `test/e447-mode-off.test.mjs` AC10 and `test/e296-manifest-tier.test.mjs` AC11 run outside any git
  repository and stay green without this condition.
- The doc comment of `runCheckCut` (`tools/fanout-manifest.ts:3277-3283`) and of `malformedCutSpan` (`:2763-2777`)
  are updated to the new rule.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| cut.malformed.notPathToken | `is not a repo path token (a path with a / or a file extension, or the name of a file tracked at the repository root; no :line, #anchor, spaces, backslashes or non-ASCII) — write the file path alone, or move prose to desc` | authored-here — the ticket's Context says the refusal text of `malformedCutSpan` (`tools/fanout-manifest.ts:2780`) changes with the rule; the old text with the R8 clause inserted |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Spans with a `/` or an extension, glob rules, directories, files not at the repository root (ticket).
- The manifest format document (`docs/ticket-format.md`, forbidden) and `content/skill-pm.md:35` (E543, R12).
- `render`, `owners`, `validate` and `handoff` subcommands: they keep today's reading (no root-file input).
- `tools/conductor.ts`, `tools/lane-launch.ts`: untouched; they call `parseManifest` without the new input.

## Dependencies / Prerequisites

- Merged last in its wave (R9), because the integrator runs this tool from the primary checkout.
- PM red-test probe (2026-12-07, base `8936553e`): baseline `node --test` of `test/e296-manifest-tier.test.mjs`,
  `test/e381-owned-clause-tokens.test.mjs`, `test/e500-cut-rebaseline.test.mjs`, `test/e447-mode-off.test.mjs`,
  `test/e443a-wave-compare.test.mjs`, `test/e177a-check-cli.test.mjs`: 90/90 pass. By reading:
  - `test/e296-manifest-tier.test.mjs:398,466` (`Dockerfile`, `LICENSE` malformed) write the spec under
    `os.tmpdir()` outside any git repository, so under R11 they stay malformed — no re-baseline expected.
  - `test/e381-owned-clause-tokens.test.mjs` calls the token functions without the new input — unchanged.
  - `test/e500-cut-rebaseline.test.mjs` S8 (no git in a plain checkout) — kept green by the lazy-read constraint
    above; without it this non-owned test would go red (that would be a stop).
  - No test runs `check`, `waves` or `check --cut` against a committed `specs/fanout-*.md`; the only committed
    manifest owning `Dockerfile` is `specs/fanout-v510-tail.md` (lane e539), read by no test.
  - No test pins the old `malformedCutSpan` refusal text.
  Expected red set from existing tests: none. No re-baseline needed; none of a non-owned file.
- No external references (Resource Audit: the ticket cites only repository files and discussion records).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E541-01 | qa-engineer: write S1, S2, S3, S4, S6, S5 as tests (red where the rule is new) | none | 1 | `test/e541-extensionless-root-path.test.mjs` | — |
| T-E541-02 | sr-engineer: root-file rule in the token functions and parser (optional input), wired into `check`, `waves`, `check --cut` (lazy, fail-soft `git ls-files`); refusal text and doc comments; `npm run build` | T-E541-01 | 3 + dist | `tools/fanout-manifest.ts`、`tools/fanout-waves.ts`、`dist/tools/fanout-*` | — |
