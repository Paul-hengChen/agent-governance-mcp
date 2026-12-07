# e534-docs-claude-contributing

## Problem Statement
`CLAUDE.md` (the repository guide) and `CONTRIBUTING.md` (the contributor guide) describe an older tool. They
carry version tags and "since vX" notes, tell history by ticket id, give stale counts and byte sizes, point at the
flat `.current/handoff.md` path, and name the wrong env-var and the wrong release steps. The human ruled (R6, R8,
R11, R18, R19, R21, R27 in `docs/discussions/2026-12-07-install-pins-e521.md`) that the living documents are
rewritten, from scratch if needed, to describe only the current tool. After wave 2 no test reads either file
(R11), so neither keeps a fixed line count, line position or pinned line. This feature rewrites both files, except
the `agc-adapter` block of `CLAUDE.md`, which stays byte for byte (R19).

## User Stories
- As an agent working inside this repo, I want `CLAUDE.md` to describe the server as it is, so that I do not act on a stale path, env-var or release step.
- As a contributor, I want `CONTRIBUTING.md` to describe the current layout, tests and release checks, so that I can make a change without reverse-engineering what is out of date.

## Acceptance Criteria
Ticket: docs/tickets/E534.md

Scenarios: S1, S2, S3. Each scenario's verification is the one the ticket gives, run verbatim from the worktree
root:

| scenario | verification (ticket) | kind |
|---|---|---|
| S1 | the ticket's S1 `node -e` command (compares the `agc-adapter` block of `CLAUDE.md` against `fd387d58:CLAUDE.md`; exit 0 = byte-identical) | command |
| S2 | the ticket's S2 `node -e` command (checks `AGC_SERVER_ROOT` present, no flat `.current/handoff.md`, no `v3.`/`v4.` label outside the adapter block, no "twelve tools"; exit 0 = clean) | command |
| S3 | device-or-person: the human reads `CLAUDE.md` and `CONTRIBUTING.md` in full on the pull request and accepts them | device-or-person |

`CLAUDE.md` and `CONTRIBUTING.md` are unchanged between `fd387d58` (where the ticket's line numbers were taken)
and this branch's base `d79f7275`, so every line number in the ticket's *Known errors* list still holds.

### What the rewrite must do (from the ticket's Context and rulings; not a new requirement)
Both files:
- Describe only the current tool: no version tag ("v3.6.0+", "(v3.4.0)"), no "since vX", no dated decision note,
  no history told by ticket id (R27).
- Every count written in the text matches the code at the time of writing (count from the code, not from the old
  text). Prefer wording that names the source of a count (e.g. "one entry per tool in `tools/registry.ts`") over a
  bare number where a number is not needed.

`CLAUDE.md` (text outside `<!-- BEGIN agc-adapter -->` … `<!-- END agc-adapter -->` only; the block, currently
`:238-252`, stays byte-identical):
- `:228-229` — the override env-var is `AGC_SERVER_ROOT`; `TEAMWORK_SERVER_ROOT` (and `SDD_SERVER_ROOT`) are
  aliases (`bin/agent-governance-context.mjs:7,16-18`).
- `:137` — `docs/backlog.md` is not the handoff's `prd_path`.
- `:158-160` — the three adapter stamps are rewritten by the release script (`scripts/release.mjs:603-618`), not a
  manual bump.
- Version tags at `:37`, `:84`, `:90-91`, `:109-110`, `:117`, `:121`, `:128`, `:130`, `:136`; dated decision notes
  at `:205`, `:212-213`.

`CONTRIBUTING.md`:
- `:3`, `:40`, `:139`, `:258` — the handoff path is `.current/<lane>/handoff.md` (`tools/lane-paths.ts:34-35`).
- `:16` — no pass count pinned to an old version.
- `:139` — there are 13 `tw_*` tools (`tools/registry.ts`), not twelve.
- `:53` — the test-first overlay no longer exists.
- `:165-180` — the golden fixtures are captured by `scripts/capture-constitution-golden.mjs` (`:26-33`,
  `:154-174`), not by a hand recipe.
- `:197-200` — byte sizes that no longer match.
- `:22` — `scripts/check-version.mjs` checks five places (`:3`, `:113-121`), not two.
- `:260` — the server's tools read git (`tools/lane-registry.ts:246`); they never write to it.
- `:36-62` — the `tools/` listing covers about half of `tools/`; make it complete or describe it without an
  exhaustive list.
- History at `:5`, `:121-132`, `:214-224`.

### Test placement (qa-engineer)
S1 and S2 are one-off command verifications given in the ticket. The ruling is that no test reads these documents
(R11), so **no new `test/` file is planned**. qa-engineer runs both commands on the unchanged files and records in
`qa_reports/` the commands and their status before the change: S1 is expected **green** before and after (the block
is untouched); S2 is expected **red** before the change (exit 1, listing at least `AGC_SERVER_ROOT`,
`CLAUDE flat handoff` / `CONTRIBUTING flat handoff`, the version labels and `twelve tools`) and green after.
S3 is device-or-person: after code-reviewer PASS the chain stops at `stopped — awaiting manual verification` and
the human reads both files on the pull request (R18).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | the feature rewrites prose documents as a whole; no user-facing string of the product changes. The rewritten text is judged by S2 and S3 (R18). |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `README.md` (R21), `AGENTS.md` (R8: a copy of `templates/agent-adapters/codex.md` apart from its stamp, no error),
  `content/**`, `templates/**` (R8), and every other document.
- The `agc-adapter` block of `CLAUDE.md` (R19).
- History records (`CHANGELOG.md`, `docs/backlog.md`, `docs/discussions/`, `docs/tickets/`, `specs/`, qa / review
  reports) (R6).
- Any code, test or `dist/` change.
- Release bookkeeping (version bump, CHANGELOG, backlog done-mark): integrator / release-engineer, not this lane.

## Dependencies / Prerequisites
- Wave 3 of `specs/fanout-install-pins-e521.md`; depends on e523–e531 (all merged into base `d79f7275`), so no test
  reads `CLAUDE.md` or `CONTRIBUTING.md`.
- No design file; mode = no-design (Visual Structural Assertions omitted).
- External references: none beyond repository files.
- Allowed paths: `CLAUDE.md`, `CONTRIBUTING.md`, plus lane bookkeeping (`specs/e534-*.md`, `.current/e534/**`,
  `qa_reports/`, `review_reports/`).

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E534-01 | qa-engineer: run the ticket's S1 and S2 commands on the unchanged files; record the commands and expected status (S1 green, S2 red) in `qa_reports/`; no new test file (R11) | none | 1 | — | — |
| T-E534-02 | sr-engineer: rewrite `CLAUDE.md` outside the `agc-adapter` block to describe only the current tool, fixing every `CLAUDE.md` item of the ticket's known-error list; S1 and the `CLAUDE.md` half of S2 green | T-E534-01 | 1 | `CLAUDE.md` | — |
| T-E534-03 | sr-engineer: rewrite `CONTRIBUTING.md` to describe only the current tool, fixing every `CONTRIBUTING.md` item of the ticket's known-error list; S2 green | T-E534-01 | 1 | `CONTRIBUTING.md` | — |
