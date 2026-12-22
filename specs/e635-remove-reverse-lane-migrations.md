# e635-remove-reverse-lane-migrations

## Problem Statement

The three reverse lane migrations, `migrateLaneToFlat` (with its locked core `migrateLaneToFlatLocked`) in
`tools/lane-migrate.ts`, and `migratePrimaryReverse` and `migrateFeatReverse` in `tools/tasks-lane-migrate.ts`, have no
caller outside the tests. The human ruled (`docs/discussions/2026-12-03-stale-test-audit.md`, R2 and R6) to delete the
code and its tests together. This feature deletes the three functions, `migrateLaneToFlatLocked`, every helper, type,
constant and import only they use, the comments that name them, the tests that exercise them, and the document text that
describes a reverse migration, and rebuilds `dist/`.

## User Stories

- As an agc maintainer, I want dead reverse-migration code and its tests gone, so that the lane-migration surface and the
  suite only carry what a tool, CLI or server path actually runs.

## Acceptance Criteria

Ticket: docs/tickets/E635.md

Scenarios: S1, S2, S3, S4, S5.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| TASKS_LEDGER_ABSENT.message | `TASKS_LEDGER_ABSENT: lane ${lane} has no task ledger at ${lanePath}, but ${legacyPath} shows one must exist (${reason}) — restore ${lanePath} (e.g. from git); refusing to report an empty task list` | authored-here — the current message (`tools/tasks-lane-migrate.ts`, `TasksLedgerAbsentError`) with the ticket-ruled removal of the ` or run the tasks reverse migration` alternative (docs/tickets/E635.md, Context) |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The receipt `.current/tasks-index-receipt.json` and the forward code that writes it (`tools/tasks-lane-migrate.ts`
  forward stamp, `bin/agc-init.mjs`), and the tests that check it (`test/e475-init-clean.test.mjs`, e125c AC6). Only the
  text that says a reverse runner reads it changes.
- `test/fixtures/e177a/fanout-wave6.md` (historical text, input of `test/e177a-manifest.test.mjs`), `docs/backlog.md`,
  `CHANGELOG.md`, and every path outside the ticket's `allowed paths`.
- Any other comment cleanup in these files (lane e670 owns the comment-only deletion of `tools/lane-migrate.ts` and
  `tools/tasks-lane-migrate.ts` in a later wave).

## Dependencies / Prerequisites

None (manifest row e635 has no dependency). Visual Structural Assertions omitted: no `design/<feature>.md`, no design
source.

Line references re-verified against the lane base (`main` @ `9b22a636`); they match the ticket's: `tools/lane-migrate.ts`
`:4`, `:64`, `:93`, `:388`, `:446-461`; `tools/tasks-lane-migrate.ts` `:4`, `:6`, `:77`, `:164`, `:232-236`, `:282`,
`:519-677` (with `MARKER_LANE_RE` at `:525` kept, used at `:227`, `:439`); `tools/lane-paths.ts:30`, `:130`;
`tools/config.ts:682`; `docs/schema-versions.md:131-135`, `:185`, `:201-206`; `docs/lane-protocol-addendum.md:21`;
`test/lane-paths.test.mjs:132`. After the reverse tests go, the only reader of
`test/fixtures/e125c-frozen/tasks-index-receipt.json` is e125c AC10 (deleted), so the fixture and its `FROZEN` map entry
are deleted; `primary-tasks.md` and `root-tasks.md` in that directory stay (AC11 and `test/e522-check-doc-reads.test.mjs`
use them). The `TASKS_LEDGER_ABSENT` assertion naming the reverse migration (`test/lane-migrate.test.mjs:672`) sits in the
e125a AC2 block the ticket deletes.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E635 | Remove the reverse lane migrations, their tests and the docs that describe them; rebuild dist | none | 28 | `tools/lane-migrate.ts`, `tools/tasks-lane-migrate.ts`, `tools/lane-paths.ts`, `tools/config.ts`, `dist/tools/lane-migrate.js`, `dist/tools/lane-migrate.js.map`, `dist/tools/lane-migrate.d.ts`, `dist/tools/lane-migrate.d.ts.map`, `dist/tools/tasks-lane-migrate.js`, `dist/tools/tasks-lane-migrate.js.map`, `dist/tools/tasks-lane-migrate.d.ts`, `dist/tools/tasks-lane-migrate.d.ts.map`, `dist/tools/lane-paths.js`, `dist/tools/lane-paths.js.map`, `dist/tools/lane-paths.d.ts`, `dist/tools/lane-paths.d.ts.map`, `dist/tools/config.js`, `dist/tools/config.js.map`, `dist/tools/config.d.ts`, `dist/tools/config.d.ts.map`, `test/lane-migrate.test.mjs`, `test/e125a-lane-local-ledgers.test.mjs`, `test/e125c-index-compaction.test.mjs`, `test/e123b9-lane-flip.test.mjs`, `test/lane-paths.test.mjs`, `test/fixtures/e125c-frozen/tasks-index-receipt.json`, `docs/schema-versions.md`, `docs/lane-protocol-addendum.md` |
