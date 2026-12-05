# e504-hyphen-ticket-id

## Problem Statement
Tracker ids often have the shape letters-hyphen-digits (`ABC-123`). The lane-name rule `TICKET_ID_RE` in
`tools/lane-paths.ts` wants a digit right after the letters, so a slug such as `ABC-123-fix` resolves to `_legacy`:
`agc feature start ABC-123-fix` is refused, and lane-status, the launcher and the conductor see no lane. Every
consumer (`resolveLaneName`, `resolveCurrentLane`, the task-section lane check, the legacy `tasks.md` split, the
pending-ticket scan) goes through the one pattern, so the fix is one change in `tools/lane-paths.ts`, governed by
rulings R3, R4, R7, R9 and R10 in `docs/discussions/2026-12-05-e503-e504.md`.

## User Stories
- As an adopter whose tracker issues ids like `ABC-123`, I want `agc feature start ABC-123-fix` to open lane
  `abc-123`, so that I can use my tracker ids as lane names.
- As an existing user, I want every slug that resolves today to resolve the same, so that no existing lane moves.

## Acceptance Criteria
Ticket: docs/tickets/E504.md

Scenarios: S1, S2, S3, S4, S5, S6 (one test or check each; the ticket file is the contract).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| install.feature-start.example | `` , `ABC-123-…` → lane `abc-123` `` (inserted right after `` `e73-…` → lane `e73` `` inside the same parentheses at `docs/install.md:224`) | docs/tickets/E504.md Copy / Strings; ruling R7 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Backlog-row ids (`tools/lane-ticket-allocation.ts`) and manifest lane ids (`LANE_ID_RE` in
  `tools/fanout-manifest.ts`, which already allows `-`).
- Any change to `bin/agc-init.mjs`, `tools/tasks-file.ts`, `tools/tasks-lane-migrate.ts`, `tools/lane-status.ts`,
  `tools/lane-launch.ts`, `tools/conductor.ts`: all take the lane from `tools/lane-paths.ts`.
- Lane directory layout; an exclusion list for slugs such as `wave-2-x` (R4: none).
- The stale `resolveLaneName` doc comment ("no production caller today") beyond what the regex change itself
  requires (ticket-reviewer: not in scope).
- Release bookkeeping (version bump, CHANGELOG, backlog marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
None blocking. Build-feasibility check done at the cut, all within the lane's owned paths:
- The pattern lives only in `tools/lane-paths.ts` (`TICKET_ID_RE`, used by `resolveLaneName` and
  `resolveCurrentLane`). A second alternative `[a-z]+-\d+` after the existing `[a-z]+\d[a-z0-9]*`, with the same
  `(?:-|$)` terminator, gives every S1/S2 result: the existing alternative is tried first (so `e163-2-fix` stays
  `e163`), `release-v4-wave9` and `abc-123x-fix` fail both alternatives, and `e-12` matches the new one. The result
  stays a safe path segment (`SAFE_LANE_RE` already allows `-`). The new alternative must keep the AC6 linear-time
  property pinned in `test/lane-paths.test.mjs` (anchored; one quantifier per character class).
- S4: `agc feature finish` compares `resolveLaneName(raw)` with `raw.toLowerCase()` (`bin/agc-init.mjs`), so
  `ABC-123` passes once the pattern accepts it; `feature start` derives the default path and the `lane:` line from
  `resolveLaneName`. No `bin/` edit.
- S5: `tools/tasks-lane-migrate.ts` resolves a `##` heading through `resolveLaneName`; `Phase-1 setup` fails the
  terminator (space after `Phase-1`) and stays legacy.
- Manifest prior check: `test/drift-archived-tasks.test.mjs:377/409` (`## Sprint-3`) must stay green — after E504 the
  heading resolves to lane `sprint-3`, whose `.current/sprint-3/tasks.md` does not exist in that fixture, so the
  section is not foreign and is still read. The existing suites `test/lane-paths.test.mjs` and the drift suite are
  left untouched (qa-engineer writes new tests only under `test/e504-*.test.mjs`).
- `dist/tools/lane-paths.*` is rebuilt with `npm run build` and committed (addendum §3).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E504 | Hyphenated ticket id (`ABC-123`) resolves to its own lane `abc-123`; existing results unchanged; `agc feature start`/`finish` accept it; task section headings follow the same rule; install guide shows the shape (S1–S6). T-E504-01 qa tests, T-E504-02 sr implementation + dist + install doc. | none | 7 | `tools/lane-paths.ts`, `dist/tools/lane-paths.*`, `docs/install.md`, `test/e504-*.test.mjs` | — |
